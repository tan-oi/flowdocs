import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { generateContext } from "../context";
import { cleanText } from "../utils";

export const rewriteBlockTool = createTool({
  id: "rewrite_block",
  description:
    "Replace the full text of one paragraph or heading. Copy every part that should stay word for word and change only what the request asks.",
  inputSchema: z.object({
    id: z.string().describe("The block to rewrite: a b id or an n id."),
    text: z.string().describe("The block's full new text."),
  }),
  requestContextSchema: generateContext,
  execute: async ({ id, text }, { requestContext }) => {
    const cleaned = cleanText(text);
    if ("error" in cleaned) return { ok: false, error: cleaned.error };
    return requestContext.all.workspace.rewrite(id, cleaned.text);
  },
});
