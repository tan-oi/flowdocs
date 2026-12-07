import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { cn } from "@/lib/utils";
import { FlowdocsChart, type ChartSpec } from "@/src/modules/charts";

const SUGGESTED_LABEL: Record<string, string> = {
  insert: "New chart",
  delete: "Will be removed",
};

export function ChartView({ node, updateAttributes }: ReactNodeViewProps) {
  const suggested = node.attrs.suggested as string | null;
  return (
    <NodeViewWrapper
      className={cn(
        "my-10",
        suggested && "rounded-xl p-4",
        suggested === "insert" && "bg-orange-soft",
      )}
    >
      {suggested && (
        <span
          className={cn(
            "mb-2 block text-[13px]",
            suggested === "insert" ? "text-primary" : "text-error",
          )}
        >
          {SUGGESTED_LABEL[suggested]}
        </span>
      )}
      <div className={cn(suggested === "delete" && "opacity-40 grayscale")}>
        <FlowdocsChart
          spec={node.attrs.spec}
          onSpecChange={(spec: ChartSpec) => updateAttributes({ spec })}
        />
      </div>
    </NodeViewWrapper>
  );
}
