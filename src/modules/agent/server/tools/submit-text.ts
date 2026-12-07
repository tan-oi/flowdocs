import { createTool } from "@mastra/core/tools";
import { reactiveContext } from "../context";
import { reactiveTextSchema } from "../schemas";
import { reactiveText, toSourceIds } from "../utils";

export const submitTextTool = createTool({
  id: "submit_text",
  description:
    "Save the finished text for this block. Use it unless the instruction asks for a chart, graph or plot, or compares several numbers.",
  inputSchema: reactiveTextSchema,
  requestContextSchema: reactiveContext,
  execute: async ({ output, sources }, { requestContext }) => {
    const { toId, onSubmit } = requestContext.all;
    const sourceIds = toSourceIds(sources, toId);
    if ("error" in sourceIds) return { ok: false, error: sourceIds.error };
    const text = reactiveText(output);
    if (!text) return { ok: false, error: "The output is empty." };
    onSubmit({
      kind: "done",
      output: text,
      sourceIds: sourceIds.ids,
      format: "text",
    });
    return { ok: true, message: "Saved." };
  },
});
