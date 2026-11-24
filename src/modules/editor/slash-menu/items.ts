import type { Editor, Range } from "@tiptap/core";
import {
  ChartColumn,
  ChartNoAxesColumnIncreasing,
  ChartSpline,
  Code,
  Donut,
  RefreshCcwDot,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Sparkle,
  type LucideIcon,
} from "lucide-react";
import { sampleChartSpec } from "@/src/modules/charts/chart-placeholder";
import type { ChartType } from "@/src/modules/charts/spec";

export type SlashItem = {
  title: string;
  description?: string;
  group: "Basic" | "AI" | "Data";
  icon: LucideIcon;
  keywords: string[];
  run: (ctx: { editor: Editor; range: Range }) => void;
};

const chartItem = (
  title: string,
  type: ChartType,
  icon: LucideIcon,
): SlashItem => ({
  title,
  group: "Data",
  icon,
  keywords: ["chart", "graph", type],

  run: ({ editor, range }) =>
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .insertContent([
        { type: "chart", attrs: { spec: sampleChartSpec(type) } },
        { type: "paragraph" },
      ])
      .run(),
});

export const slashItems: SlashItem[] = [
  {
    title: "Ask AI",
    description: "Write, rewrite or remove blocks",
    group: "AI",
    icon: Sparkle,
    keywords: ["ask", "ai", "generate", "write", "rewrite", "edit"],
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent([{ type: "generate" }, { type: "paragraph" }])
        .run(),
  },
  {
    title: "Reactive block",
    description: "Updates when its sources change",
    group: "AI",
    icon: RefreshCcwDot,
    keywords: ["live", "auto", "ai", "update"],
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent([{ type: "reactive" }, { type: "paragraph" }])
        .run(),
  },
  {
    title: "Reactive chart",
    description: "Redraws when its sources change",
    group: "AI",
    icon: ChartNoAxesColumnIncreasing,
    keywords: ["live", "auto", "ai", "chart", "graph"],
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent([
          { type: "reactive", attrs: { format: "chart" } },
          { type: "paragraph" },
        ])
        .run(),
  },
  {
    title: "Text",
    group: "Basic",
    icon: Pilcrow,
    keywords: ["paragraph", "plain"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    title: "Heading 1",
    group: "Basic",
    icon: Heading1,
    keywords: ["h1", "title"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run(),
  },
  {
    title: "Heading 2",
    group: "Basic",
    icon: Heading2,
    keywords: ["h2", "subtitle"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run(),
  },
  {
    title: "Heading 3",
    group: "Basic",
    icon: Heading3,
    keywords: ["h3"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run(),
  },
  {
    title: "Bullet list",
    group: "Basic",
    icon: List,
    keywords: ["ul", "unordered"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    title: "Numbered list",
    group: "Basic",
    icon: ListOrdered,
    keywords: ["ol", "ordered"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    title: "Quote",
    group: "Basic",
    icon: Quote,
    keywords: ["blockquote"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setBlockquote().run(),
  },
  {
    title: "Code",
    group: "Basic",
    icon: Code,
    keywords: ["codeblock", "snippet"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setCodeBlock().run(),
  },

  chartItem("Bar chart", "bar", ChartColumn),
  chartItem("Line chart", "line", ChartSpline),
  chartItem("Donut chart", "donut", Donut),
];
