import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { generateContext } from "../context";

export const deleteBlockTool = createTool({
  id: "delete_block",
  description:
    "Remove one whole paragraph, heading or chart. To remove only part of a block, use rewrite_block.",
  inputSchema: z.object({
    id: z.string().describe("The block to remove: a b id or an n id."),
  }),
  requestContextSchema: generateContext,
  execute: async ({ id }, { requestContext }) =>
    requestContext.all.workspace.remove(id),
});
