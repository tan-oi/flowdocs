import type { Editor, Range } from "@tiptap/core";
import {
  ChartColumn,
  ChartNoAxesColumnIncreasing,
  ChartSpline,
  Code,
  Donut,
  Dot,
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
import { sampleChartSpec } from "@/src/modules/charts/sample-spec";
import type { ChartType } from "@/src/modules/charts/spec";

export type SlashItem = {
  title: string;
  description: string;
  group: "Basic" | "AI" | "Data";
  icon: LucideIcon;
  keywords: string[];
  run: (ctx: { editor: Editor; range: Range }) => void;
};

const chartItem = (
  title: string,
  type: ChartType,
  icon: LucideIcon,
  description: string
): SlashItem => ({
  title,
  description,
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
    title: "Generate block",
    description: "A paragraph(s) to get started",
    group: "AI",
    icon: Sparkle,
    keywords: ["generate", "ai", "first"],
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
    description: "A paragraph that keeps itself current",
    group: "AI",
    icon: Dot,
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
    description: "A chart that keeps itself current",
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
    description: "A plain paragraph",
    group: "Basic",
    icon: Pilcrow,
    keywords: ["paragraph", "plain"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    title: "Heading 1",
    description: "Start a new section",
    group: "Basic",
    icon: Heading1,
    keywords: ["h1", "title"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run(),
  },
  {
    title: "Heading 2",
    description: "A section inside it",
    group: "Basic",
    icon: Heading2,
    keywords: ["h2", "subtitle"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run(),
  },
  {
    title: "Heading 3",
    description: "A smaller subsection",
    group: "Basic",
    icon: Heading3,
    keywords: ["h3"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run(),
  },
  {
    title: "Bullet list",
    description: "Bulleted points",
    group: "Basic",
    icon: List,
    keywords: ["ul", "unordered"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    title: "Numbered list",
    description: "Steps in order",
    group: "Basic",
    icon: ListOrdered,
    keywords: ["ol", "ordered"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    title: "Quote",
    description: "Set a passage apart",
    group: "Basic",
    icon: Quote,
    keywords: ["blockquote"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setBlockquote().run(),
  },
  {
    title: "Code",
    description: "Monospaced, as written",
    group: "Basic",
    icon: Code,
    keywords: ["codeblock", "snippet"],
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setCodeBlock().run(),
  },

  chartItem("Bar chart", "bar", ChartColumn, "Compare values side by side"),
  chartItem("Line chart", "line", ChartSpline, "A trend over time"),
  chartItem("Donut chart", "donut", Donut, "Parts of a whole"),
];
