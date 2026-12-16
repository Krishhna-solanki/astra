// Editor HTML → article blocks (Step 7). Run: npm run test:html
import { htmlToBlocks, htmlPlainText, safeHref } from "../src/lib/data/html.ts";

let failures = 0;
const ok = (cond, msg) => {
  if (!cond) failures++;
  console.log(cond ? "  PASS" : "  FAIL", msg);
};
const j = (v) => JSON.stringify(v);

const tiptap =
  '<p>सागर में <strong>नया बस स्टैंड</strong> खुला &amp; <em>यात्री</em> खुश।</p><p></p>' +
  "<h2>मुख्य बिंदु</h2><h3>Sub</h3>" +
  '<ul><li><p>पहला</p></li><li><p><a target="_blank" rel="noopener noreferrer nofollow" href="https://example.com/a?b=1&amp;c=2">लिंक</a></p></li></ul>' +
  "<ol><li><p>one</p></li></ol>" +
  "<blockquote><p>पहली पंक्ति</p><p>दूसरी पंक्ति</p></blockquote>" +
  "<p>line<br>break <u>under</u> <s>old</s></p>";
const b = htmlToBlocks(tiptap);
ok(b.map((x) => x.type).join() === "paragraph,heading,heading,list,list,quote,paragraph", "block types: " + b.map((x) => x.type).join());
ok(b[0].text === "सागर में नया बस स्टैंड खुला & यात्री खुश।", "plain text + entities: " + b[0].text);
ok(j(b[0].rich) === j([{ text: "सागर में " }, { text: "नया बस स्टैंड", marks: ["b"] }, { text: " खुला & " }, { text: "यात्री", marks: ["i"] }, { text: " खुश।" }]), "bold/italic runs");
ok(b[1].level === 2 && b[2].level === 3, "h2 / h3 levels");
ok(b[3].ordered === false && b[3].items.length === 2 && b[3].items[1][0].href === "https://example.com/a?b=1&c=2", "bullet list with safe link");
ok(b[4].ordered === true && b[4].items[0][0].text === "one", "numbered list");
ok(j(b[5].rich) === j([{ text: "पहली पंक्ति" }, { br: true }, { text: "दूसरी पंक्ति" }]), "quote paragraphs joined with a line break");
ok(j(b[6].rich) === j([{ text: "line" }, { br: true }, { text: "break " }, { text: "under", marks: ["u"] }, { text: " " }, { text: "old", marks: ["s"] }]), "br, underline, strike");

console.log("Hostile input");
const evil = htmlToBlocks(
  '<p onclick="x()">ok<script>alert(1)</script><style>p{}</style><iframe src="https://e.vil"></iframe></p>' +
    '<p><a href="javascript:alert(1)">js</a> <a href=" JaVaScRiPt:alert(1)">js2</a> <a href="data:text/html,x">data</a> <img src=x onerror=alert(1)>end</p>' +
    "<p>&lt;b&gt;not bold&lt;/b&gt; &#60;i&#62; &#x3c;svg&#x3e;</p><svg><text>svgtext</text></svg><p>after</p><p>unclosed <b>bold",
);
const s = j(evil);
ok(evil[0].text === "ok" && !s.includes("onclick") && !s.includes("e.vil"), "scripts/styles/iframes and their content dropped");
ok(!s.includes("alert(1)</script") && !s.includes("p{}") && !s.includes("svgtext"), "no script/style/svg content: " + s.slice(0, 120));
ok(evil[1].rich.every((n) => !n.href), "javascript:/data: links removed (text kept)");
ok(evil[2].text === "<b>not bold</b> <i> <svg>", "escaped markup stays text: " + evil[2].text);
ok(evil[evil.length - 1].text === "unclosed bold", "unclosed tags handled");
ok(safeHref("mailto:a@b.com") === "mailto:a@b.com" && safeHref("//evil.com") === undefined && safeHref("http://x.com") === "http://x.com/", "safeHref");

console.log("Edge cases");
ok(htmlToBlocks("").length === 0 && htmlToBlocks("<p></p><p> </p>").length === 0, "empty body → no blocks");
ok(htmlToBlocks("just text").length === 1 && htmlToBlocks("just text")[0].type === "paragraph", "bare text becomes a paragraph");
ok(htmlPlainText(tiptap).includes("पहला लिंक"), "plain text of whole body");
ok(htmlToBlocks("<p>&#0;&#xD800;&#1114112;x</p>")[0].text === "x", "invalid character references dropped");
const big = "<p>" + "शब्द ".repeat(40000) + "</p>";
const t0 = performance.now();
htmlToBlocks(big);
ok(performance.now() - t0 < 500, `200 KB body parsed in ${Math.round(performance.now() - t0)} ms`);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
