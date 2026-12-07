import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { generateContext } from "../context";

export const readDocumentTool = createTool({
  id: "read_document",
  description:
    "Read the document as it is now, with your changes so far. Each block has an id in brackets.",
  inputSchema: z.object({}),
  requestContextSchema: generateContext,
  execute: async (_input, { requestContext }) =>
    requestContext.all.workspace.read(),
});
