import type { ArticleBlock, Inline, InlineMark } from "../../types/article";

/**
 * Turns stored editor HTML into article blocks.
 *
 * The database accepts any text in body_html, so this is a strict whitelist
 * parser: only paragraphs, h2/h3, quotes, lists, bold/italic/underline/strike,
 * line breaks and http(s)/mailto links survive. Everything else is dropped
 * (script/style/iframe… including their content). The result is rendered as
 * React elements — the site never injects HTML.
 */

const MARKS: Record<string, InlineMark> = { strong: "b", b: "b", em: "i", i: "i", u: "u", s: "s", strike: "s", del: "s" };
const SKIP = new Set(["script", "style", "iframe", "object", "embed", "template", "noscript", "svg", "math", "textarea", "select", "head", "title"]);
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", "#39": "'" };

export function decodeEntities(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "";
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

export function safeHref(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const v = decodeEntities(raw).trim();
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" || u.protocol === "mailto:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

function attr(attrs: string, name: string) {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
}

const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)|</g;

type Kind = "p" | "h2" | "h3" | "quote" | "li";

export function htmlToBlocks(html: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  // (assertions keep TypeScript from narrowing these to null: they change inside the helpers below)
  let current = null as { kind: Kind; rich: Inline[] } | null;
  let list = null as { ordered: boolean; items: Inline[][] } | null;
  let inQuote = false;
  let quoteParas = 0;
  const marks: InlineMark[] = [];
  const hrefs: (string | undefined)[] = [];
  let skipping: string | null = null;

  const plain = (rich: Inline[]) =>
    rich
      .map((n) => ("br" in n ? " " : n.text))
      .join("")
      .replace(/\s+/g, " ")
      .trim();

  const tidy = (rich: Inline[]): Inline[] => {
    // trim edges, drop leading/trailing breaks, merge equal neighbours
    const out: Inline[] = [];
    for (const n of rich) {
      const prev = out[out.length - 1];
      if (prev && !("br" in prev) && !("br" in n) && prev.href === n.href && (prev.marks ?? []).join() === (n.marks ?? []).join()) {
        prev.text += n.text;
      } else out.push("br" in n ? n : { ...n });
    }
    while (out.length && ("br" in out[0] || !out[0].text.trim())) out.shift();
    while (out.length && ("br" in out[out.length - 1] || !(out[out.length - 1] as { text: string }).text.trim())) out.pop();
    const first = out[0];
    const last = out[out.length - 1];
    if (first && !("br" in first)) first.text = first.text.trimStart();
    if (last && !("br" in last)) last.text = last.text.trimEnd();
    return out;
  };

  const close = () => {
    if (!current) return;
    const rich = tidy(current.rich);
    const text = plain(rich);
    if (current.kind === "li") {
      if (list && text) list.items.push(rich);
    } else if (text) {
      if (current.kind === "p") blocks.push({ type: "paragraph", text, rich });
      else if (current.kind === "quote") blocks.push({ type: "quote", text, rich });
      else blocks.push({ type: "heading", text, level: current.kind === "h3" ? 3 : 2, rich });
    }
    current = null;
  };
  const open = (kind: Kind) => {
    close();
    current = { kind, rich: [] };
  };
  const closeList = () => {
    close();
    if (list && list.items.length) blocks.push({ type: "list", ordered: list.ordered, items: list.items });
    list = null;
  };
  const push = (n: Inline) => {
    if (!current) {
      if ("br" in n || !n.text.trim()) return;
      open(inQuote ? "quote" : list ? "li" : "p");
    }
    current!.rich.push(n);
  };

  for (const m of html.matchAll(TOKEN)) {
    const [, slash, rawTag, attrs = "", text] = m;
    const tag = rawTag?.toLowerCase();
    if (skipping) {
      if (slash && tag === skipping) skipping = null;
      continue;
    }
    if (text !== undefined || m[0] === "<") {
      const t = decodeEntities(text ?? "<").replace(/[\t\n\r ]+/g, " ");
      if (t) {
        const href = hrefs.findLast((h) => h !== undefined);
        push({ text: t, ...(marks.length ? { marks: [...new Set(marks)] } : {}), ...(href ? { href } : {}) });
      }
      continue;
    }
    if (!tag) continue; // comment
    if (SKIP.has(tag)) {
      if (!slash && !attrs.trim().endsWith("/")) skipping = tag;
      continue;
    }
    if (tag in MARKS) {
      if (slash) {
        const i = marks.lastIndexOf(MARKS[tag]);
        if (i >= 0) marks.splice(i, 1);
      } else marks.push(MARKS[tag]);
      continue;
    }
    switch (tag) {
      case "a":
        if (slash) hrefs.pop();
        else hrefs.push(safeHref(attr(attrs, "href")));
        break;
      case "br":
        push({ br: true });
        break;
      case "p":
      case "div":
        if (slash) {
          if (current && (current.kind === "p" || current.kind === "h2" || current.kind === "h3")) close();
        } else if (inQuote) {
          if (current && quoteParas++ > 0) current.rich.push({ br: true });
        } else if (list) {
          if (!current) open("li");
        } else open("p");
        break;
      case "h1":
      case "h2":
      case "h3":
      case "h4":
      case "h5":
      case "h6":
        if (slash) close();
        else if (!list && !inQuote) open(tag === "h1" || tag === "h2" ? "h2" : "h3");
        break;
      case "blockquote":
        if (slash) {
          close();
          inQuote = false;
        } else if (!list) {
          open("quote");
          inQuote = true;
          quoteParas = 0;
        }
        break;
      case "ul":
      case "ol":
        if (slash) closeList();
        else if (!list && !inQuote) {
          close();
          list = { ordered: tag === "ol", items: [] };
        }
        break;
      case "li":
        if (slash) close();
        else if (list) open("li");
        break;
      default:
        // any other tag: ignored, its text is kept
        break;
    }
  }
  if (list) closeList();
  close();
  return blocks;
}

/** Plain text of editor HTML (for summaries and reading time). */
export function htmlPlainText(html: string) {
  return htmlToBlocks(html)
    .map((b) => (b.type === "list" ? b.items.map((i) => i.map((n) => ("br" in n ? " " : n.text)).join("")).join(" ") : "text" in b ? b.text : ""))
    .join(" ");
}
