"use client";

import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { useT } from "../i18n";
import { Input, Modal } from "../ui";

/** Formatting allowed in news copy. No raw HTML, images or code — media is attached separately. */
const extensions = (placeholder?: string) => [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: {
      openOnClick: false,
      autolink: true,
      defaultProtocol: "https",
      protocols: ["http", "https", "mailto"],
      HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
    },
  }),
  Placeholder.configure({ placeholder: placeholder ?? "" }),
];

export const proseClasses =
  "astra-prose max-w-none text-[1.05rem] text-ink [&_a]:text-electric-600 [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-flame-600 [&_blockquote]:pl-4 [&_blockquote]:text-navy-800 [&_blockquote]:italic [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-navy-950 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6";

interface ToolProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function Tool({ icon: Icon, label, active, disabled, onClick }: ToolProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "rounded p-1.5 text-navy-800 transition-colors hover:bg-silver-100 disabled:opacity-35",
        active && "bg-navy-800 text-white hover:bg-navy-900",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const { t } = useT();
  const T = t.toolbar;
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const [linkError, setLinkError] = useState("");

  const chain = () => editor.chain().focus();

  const applyLink = () => {
    const value = href.trim();
    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    } catch {
      setLinkError(T.linkError);
      return;
    }
    chain().extendMarkRange("link").setLink({ href: value }).run();
    setLinkOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-silver-200 bg-silver-50 px-2 py-1.5" role="toolbar" aria-label={T.label}>
      <Tool icon={Bold} label={T.bold} active={s.bold} onClick={() => chain().toggleBold().run()} />
      <Tool icon={Italic} label={T.italic} active={s.italic} onClick={() => chain().toggleItalic().run()} />
      <Tool icon={Underline} label={T.underline} active={s.underline} onClick={() => chain().toggleUnderline().run()} />
      <span className="mx-1 h-5 w-px bg-silver-300" aria-hidden="true" />
      <Tool icon={Heading2} label={T.h2} active={s.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
      <Tool icon={Heading3} label={T.h3} active={s.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
      <Tool icon={List} label={T.bullet} active={s.bullet} onClick={() => chain().toggleBulletList().run()} />
      <Tool icon={ListOrdered} label={T.ordered} active={s.ordered} onClick={() => chain().toggleOrderedList().run()} />
      <Tool icon={Quote} label={T.quote} active={s.quote} onClick={() => chain().toggleBlockquote().run()} />
      <span className="mx-1 h-5 w-px bg-silver-300" aria-hidden="true" />
      <Tool
        icon={Link2}
        label={T.link}
        active={s.link}
        onClick={() => {
          setHref((editor.getAttributes("link").href as string | undefined) ?? "");
          setLinkError("");
          setLinkOpen(true);
        }}
      />
      <Tool icon={Link2Off} label={T.unlink} disabled={!s.link} onClick={() => chain().unsetLink().run()} />
      <span className="flex-1" />
      <Tool icon={Undo2} label={T.undo} disabled={!s.canUndo} onClick={() => chain().undo().run()} />
      <Tool icon={Redo2} label={T.redo} disabled={!s.canRedo} onClick={() => chain().redo().run()} />

      <Modal open={linkOpen} onClose={() => setLinkOpen(false)} title={T.link}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyLink();
          }}
        >
          <Input
            autoFocus
            type="url"
            lang="en"
            placeholder="https://"
            value={href}
            onChange={(e) => setHref(e.target.value)}
            aria-label={T.linkAddress}
            aria-invalid={!!linkError}
          />
          {linkError && <p className="mt-1.5 text-xs font-semibold text-flame-700">{linkError}</p>}
          <p className="mt-2 text-xs text-silver-600">{T.linkHint}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setLinkOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit">{T.linkApply}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  lang,
  label,
  invalid,
}: {
  value: string;
  onChange: (html: string, text: string) => void;
  placeholder?: string;
  lang: "hi" | "en";
  label: string;
  invalid?: boolean;
}) {
  const editor = useEditor({
    extensions: extensions(placeholder),
    content: value,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        lang,
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
        class: cn(proseClasses, "min-h-72 px-4 py-3 focus:outline-none"),
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML(), e.getText()),
  });

  return (
    <div
      className={cn(
        "overflow-hidden rounded-md border bg-white focus-within:border-electric-500 focus-within:ring-2 focus-within:ring-electric-500/20",
        invalid ? "border-flame-500" : "border-silver-300",
      )}
    >
      {editor ? (
        <>
          <Toolbar editor={editor} />
          <EditorContent editor={editor} />
        </>
      ) : (
        <div className="min-h-80 animate-pulse bg-silver-50" aria-hidden="true" />
      )}
    </div>
  );
}

/** Read-only rendering of editor HTML. Content is parsed through the same schema, so only allowed formatting shows. */
export function RichTextView({ html, lang, className }: { html: string; lang: "hi" | "en"; className?: string }) {
  const editor = useEditor(
    {
      extensions: extensions(),
      content: html,
      editable: false,
      immediatelyRender: false,
      editorProps: { attributes: { lang, class: cn(proseClasses, className) } },
    },
    [html],
  );
  return editor ? <EditorContent editor={editor} /> : <div className="min-h-24" aria-hidden="true" />;
}

/** Plain text of editor HTML (for length checks). */
export function htmlText(html: string) {
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]+>/g, " ");
  // DOMParser documents are inert: no scripts or event handlers run.
  return new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";
}
