import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { CURSOR_ALIAS } from "../alias-doc";
import { checkChart, hasNegative } from "../chart";
import { generateContext } from "../context";
import { chartSchema } from "../schemas";
import type { GeneratedBlock } from "../types";
import { cleanText } from "../utils";

const blockSchema = z.object({
  type: z.enum(["heading", "paragraph", "chart"]),
  text: z
    .string()
    .nullable()
    .describe("heading and paragraph only: the block's text. Null for chart."),
  chart: chartSchema
    .nullable()
    .describe("chart only: the chart to draw. Null for heading and paragraph."),
});

export const insertBlocksTool = createTool({
  id: "insert_blocks",
  description:
    "Write new blocks into the document. A heading, a paragraph and a chart are each one block.",
  inputSchema: z.object({
    after: z
      .string()
      .describe(
        `The id of the block the new blocks go after: a b id, an n id you added, or "${CURSOR_ALIAS}" for where the user is writing (the usual choice).`,
      ),
    blocks: z.array(blockSchema).min(1).max(5),
  }),
  requestContextSchema: generateContext,
  execute: async ({ after, blocks }, { requestContext }) => {
    const built = buildBlocks(blocks);
    if ("error" in built) return { ok: false, error: built.error };
    return requestContext.all.workspace.insert(after, built.blocks);
  },
});

function buildBlocks(
  blocks: z.infer<typeof blockSchema>[],
): { blocks: GeneratedBlock[] } | { error: string } {
  const built: GeneratedBlock[] = [];
  for (const [i, block] of blocks.entries()) {
    if (block.type === "chart") {
      if (!block.chart) return { error: `blocks.${i}: chart is missing.` };
      if (hasNegative(block.chart))
        return {
          error: `blocks.${i}: charts can't show negative numbers. Write these numbers as text instead.`,
        };
      const checked = checkChart(block.chart);
      if ("error" in checked)
        return { error: `blocks.${i}: ${checked.error} Nothing was added.` };
      built.push({ type: "chart", spec: checked.spec });
      continue;
    }
    const text = cleanText(block.text);
    if ("error" in text)
      return { error: `blocks.${i}: ${text.error} Nothing was added.` };
    built.push({ type: block.type, text: text.text });
  }
  return { blocks: built };
}
