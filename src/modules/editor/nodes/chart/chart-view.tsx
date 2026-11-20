import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { cn } from "@/lib/utils";
import { FlowDoxChart, type ChartSpec } from "@/src/modules/charts";

export function ChartView({ node, updateAttributes }: ReactNodeViewProps) {
  return (
    <NodeViewWrapper
      className={cn(
        "my-10",
        node.attrs.suggested && "outline-2 outline-offset-8 outline-primary/40",
      )}
    >
      <FlowDoxChart
        spec={node.attrs.spec}
        onSpecChange={(spec: ChartSpec) => updateAttributes({ spec })}
      />
    </NodeViewWrapper>
  );
}
