import {
  Bold,
  ChartColumn,
  ChartLine,
  ChartPie,
  Heading2,
  Heading3,
  Italic,
  Pilcrow,
  RefreshCw,
  ScrollText,
  SlidersHorizontal,
  Table2,
  TextQuote,
  Trash2,
  Underline,
  type LucideIcon,
} from "lucide-react";
import type { ComponentType } from "react";
import { startReactive } from "@/src/modules/agent/start";
import { ChartSpecSchema, type ChartSpec } from "@/src/modules/charts/spec";
import type { EditorApi } from "@/src/modules/editor/api/editor-api";
import type {
  Dependency,
  Mark,
  TextStyle,
} from "@/src/modules/editor/api/types";
import { ChartDataDialog } from "./chart-data-dialog";
import type { ToolbarTarget } from "./get-target";

type Target = NonNullable<ToolbarTarget>;
export type TargetKind = Target["kind"];

export type ItemContext<K extends TargetKind = TargetKind> = {
  api: EditorApi;
  target: Extract<Target, { kind: K }>;
};

type Option = { id: string; name: string; icon: LucideIcon };

type Setting<K extends TargetKind> = {
  id: string;
  name: string;
  isShown?: (context: ItemContext<K>) => boolean;
  isActive: (context: ItemContext<K>) => boolean;
  onToggle: (context: ItemContext<K>, on: boolean) => void;
};

export type ToolbarItem<K extends TargetKind = TargetKind> =
  | {
      type: "toggle";
      label: string;
      icon: LucideIcon;
      shortcut?: string;
      isActive: (context: ItemContext<K>) => boolean;
      onToggle: (context: ItemContext<K>) => void;
    }
  | {
      type: "button";
      label: string;
      icon: LucideIcon;
      onClick: (context: ItemContext<K>) => void;
    }
  | {
      type: "menu";
      label: string;
      options: Option[];
      current: (context: ItemContext<K>) => string;
      onSelect: (context: ItemContext<K>, id: string) => void;
    }
  | {
      type: "settings";
      label: string;
      icon: LucideIcon;
      settings: Setting<K>[];
    }
  | {
      type: "dialog";
      label: string;
      icon: LucideIcon;
      // Rendered outside the floating toolbar, which hides as soon as focus moves into the dialog.
      dialog: ComponentType<{ context: ItemContext<K>; onClose: () => void }>;
    }
  | {
      type: "info";
      label: string;
      icon: LucideIcon;
      title: string;
      lines: (context: ItemContext<K>) => string[];
    }
  | { type: "separator" };

const TEXT_STYLES: Option[] = [
  { id: "paragraph", name: "Text", icon: Pilcrow },
  { id: "heading", name: "Heading", icon: Heading2 },
  { id: "subheading", name: "Subheading", icon: Heading3 },
  { id: "quote", name: "Quote", icon: TextQuote },
];

const CHART_TYPES: Option[] = [
  { id: "bar", name: "Bar", icon: ChartColumn },
  { id: "line", name: "Line", icon: ChartLine },
  { id: "donut", name: "Donut", icon: ChartPie },
];

function mark(
  name: Mark,
  label: string,
  icon: LucideIcon,
  shortcut: string,
): ToolbarItem<"text"> {
  return {
    type: "toggle",
    label,
    icon,
    shortcut,
    isActive: ({ api }) => api.isMarkActive(name),
    onToggle: ({ api }) => api.toggleMark(name),
  };
}

function chartSpec({ api }: ItemContext<"chart">): ChartSpec | null {
  const parsed = ChartSpecSchema.safeParse(api.getSelectedBlock()?.attrs.spec);
  return parsed.success ? parsed.data : null;
}

function updateChart(
  context: ItemContext<"chart">,
  change: (spec: ChartSpec) => ChartSpec,
) {
  const spec = chartSpec(context);
  if (spec)
    context.api.setBlockAttrs(context.target.id, { spec: change(spec) });
}

function chartSetting(
  id: "legend" | "grid" | "valueLabels",
  name: string,
  isShown: (spec: ChartSpec) => boolean,
): Setting<"chart"> {
  return {
    id,
    name,
    isShown: (context) => {
      const spec = chartSpec(context);
      return spec ? isShown(spec) : false;
    },
    isActive: (context) => chartSpec(context)?.options[id] ?? false,
    onToggle: (context, on) =>
      updateChart(context, (spec) => ({
        ...spec,
        options: { ...spec.options, [id]: on },
      })),
  };
}

function reactiveSources({ api }: ItemContext<"reactive">): string {
  const dependencies =
    (api.getSelectedBlock()?.attrs.dependencies as Dependency[]) ?? [];
  if (dependencies.length === 0) return "Reads nothing yet";
  const names = dependencies.map(
    (dependency) =>
      api.getBlock(dependency.sourceId)?.text.trim() || "a missing block",
  );
  return `Reads from ${names.join(", ")}`;
}

export const toolbarItems: { [K in TargetKind]: ToolbarItem<K>[] } = {
  text: [
    {
      type: "menu",
      label: "Text style",
      options: TEXT_STYLES,
      current: ({ api }) => api.getTextStyle(),
      onSelect: ({ api }, id) => api.setTextStyle(id as TextStyle),
    },
    { type: "separator" },
    mark("bold", "Bold", Bold, "⌘B"),
    mark("italic", "Italic", Italic, "⌘I"),
    mark("underline", "Underline", Underline, "⌘U"),
  ],
  chart: [
    {
      type: "menu",
      label: "Chart type",
      options: CHART_TYPES,
      current: (context) => chartSpec(context)?.type ?? "bar",
      onSelect: (context, id) =>
        updateChart(context, (spec) => ({
          ...spec,
          type: id as ChartSpec["type"],
        })),
    },
    {
      type: "dialog",
      label: "Edit data",
      icon: Table2,
      dialog: ChartDataDialog,
    },
    {
      type: "settings",
      label: "Chart settings",
      icon: SlidersHorizontal,
      settings: [
        chartSetting(
          "legend",
          "Legend",
          (spec) => spec.type === "donut" || spec.series.length > 1,
        ),
        chartSetting("grid", "Grid lines", (spec) => spec.type !== "donut"),
        chartSetting("valueLabels", "Values", (spec) => spec.type === "donut"),
      ],
    },
    { type: "separator" },
    {
      type: "button",
      label: "Delete chart",
      icon: Trash2,
      onClick: ({ api, target }) => api.deleteBlock(target.id),
    },
  ],
  reactive: [
    {
      type: "button",
      label: "Refresh",
      icon: RefreshCw,
      onClick: ({ api, target }) =>
        void startReactive(api, target.id).catch(console.error),
    },
    {
      type: "info",
      label: "Instruction",
      icon: ScrollText,
      title: "Keeps current",
      lines: (context) => [
        (context.api.getSelectedBlock()?.attrs.prompt as string) ?? "",
        reactiveSources(context),
      ],
    },
  ],
};
