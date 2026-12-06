import { createTool } from "@mastra/core/tools";
import { checkChart, hasNegative, toChartOutput } from "../chart";
import { reactiveContext } from "../context";
import { writeChartSchema } from "../schemas";
import { toSourceIds } from "../utils";

export const submitChartTool = createTool({
  id: "submit_chart",
  description:
    "Save the finished chart for this block. Use it when the instruction asks for a chart, graph or plot, or compares several numbers, such as sales by region.",
  inputSchema: writeChartSchema,
  requestContextSchema: reactiveContext,
  execute: async ({ chart, missing, sources }, { requestContext }) => {
    const { toId, onSubmit } = requestContext.all;
    const sourceIds = toSourceIds(sources, toId);
    if ("error" in sourceIds) return { ok: false, error: sourceIds.error };
    if (chart && hasNegative(chart))
      return {
        ok: false,
        error:
          "Charts can't show negative numbers. Use submit_text and write these numbers as text instead.",
      };
    if (chart) {
      const checked = checkChart(chart);
      if ("error" in checked) return { ok: false, error: checked.error };
    }
    onSubmit({
      kind: "done",
      output: toChartOutput(chart, missing),
      sourceIds: sourceIds.ids,
      format: "chart",
    });
    return { ok: true, message: "Saved." };
  },
});
