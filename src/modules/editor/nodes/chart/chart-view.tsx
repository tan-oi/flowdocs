import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { FlowDoxChart, type ChartSpec } from "@/src/modules/charts";

export function ChartView({ node, updateAttributes }: ReactNodeViewProps) {
  return (
    <NodeViewWrapper className="my-10">
      <FlowDoxChart spec={node.attrs.spec} onSpecChange={(spec: ChartSpec) => updateAttributes({ spec })} />
    </NodeViewWrapper>
  );
}
