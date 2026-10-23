import type { Editor, Range } from "@tiptap/core";
import { Code, Heading1, Heading2, Heading3, List, ListOrdered, Minus, Pilcrow, Quote, type LucideIcon } from "lucide-react";

export type SlashItem = {
  title: string;
  group: "Basic" | "Reactive" | "Data";
  icon: LucideIcon;
  keywords: string[];
  run: (ctx: { editor: Editor; range: Range }) => void;
};

export const slashItems: SlashItem[] = [
  {
    title: "Text",
    group: "Basic",
    icon: Pilcrow,
    keywords: ["paragraph", "plain"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    title: "Heading 1",
    group: "Basic",
    icon: Heading1,
    keywords: ["h1", "title"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run(),
  },
  {
    title: "Heading 2",
    group: "Basic",
    icon: Heading2,
    keywords: ["h2", "subtitle"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run(),
  },
  {
    title: "Heading 3",
    group: "Basic",
    icon: Heading3,
    keywords: ["h3"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run(),
  },
  {
    title: "Bullet list",
    group: "Basic",
    icon: List,
    keywords: ["ul", "unordered"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    title: "Numbered list",
    group: "Basic",
    icon: ListOrdered,
    keywords: ["ol", "ordered"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    title: "Quote",
    group: "Basic",
    icon: Quote,
    keywords: ["blockquote"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setBlockquote().run(),
  },
  {
    title: "Code",
    group: "Basic",
    icon: Code,
    keywords: ["codeblock", "snippet"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setCodeBlock().run(),
  },
  {
    title: "Divider",
    group: "Basic",
    icon: Minus,
    keywords: ["hr", "line", "separator"],
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
];
