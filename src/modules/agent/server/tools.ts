import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { CURSOR_ALIAS } from "./alias-doc";
import { checkChart, hasNegative } from "./chart";
import { evaluate } from "./math";
import { chartSchema } from "./schemas";
import type { GeneratedBlock, OnStep } from "./types";
import { withoutIds } from "./utils";
import type { Workspace } from "./workspace";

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

const insertInput = z.object({
  after: z
    .string()
    .describe(
      `The id of the block the new blocks go after: a b id, an n id you added, or "${CURSOR_ALIAS}" for where the user is writing (the usual choice).`,
    ),
  blocks: z.array(blockSchema).min(1).max(5),
});
const rewriteInput = z.object({
  id: z.string().describe("The block to rewrite: a b id or an n id."),
  text: z.string().describe("The block's full new text."),
});
const deleteInput = z.object({
  id: z.string().describe("The block to remove: a b id or an n id."),
});

type Result = { ok: true; message: string } | { ok: false; error: string };

// Every failed call shows up as a step, so the user sees the agent fix itself.
export function reported(onStep: OnStep, step: string, result: Result) {
  onStep(result.ok ? step : "Found a mistake, fixing it");
  return result;
}

export function calculateTool(onStep: OnStep) {
  return createTool({
    id: "calculate",
    description:
      "Work out arithmetic exactly: + - * / and brackets. Use it for every total, difference, average or percentage instead of doing the math yourself.",
    inputSchema: z.object({
      expression: z.string().describe("For example: (120 + 95 + 140) / 3"),
    }),
    execute: async ({ expression }) => {
      try {
        const value = evaluate(expression);
        onStep(`Calculating ${shorten(expression)}`);
        return { ok: true, value };
      } catch (err) {
        return reported(onStep, "", {
          ok: false,
          error: err instanceof Error ? err.message : "Invalid expression.",
        });
      }
    },
  });
}

export const MAX_ANSWERS = 5;

// The run stops after this call and the question goes to the browser.
export function askUserTool(onStep: OnStep, onAsk: (question: string) => void) {
  return createTool({
    id: "ask_user",
    description:
      "Ask the user one short question when the request is unclear in a way that changes the result, and you cannot do it well without the answer. Most requests are clear: then never ask.",
    inputSchema: z.object({
      question: z
        .string()
        .trim()
        .min(1)
        .describe(
          "One short question, with the choices when there are some. Example: Units or revenue?",
        ),
    }),
    execute: async ({ question }) => {
      onAsk(question);
      onStep("Asking you a question");
      return {
        ok: true,
        message:
          "The question is shown to the user. Their answer comes in the next message.",
      };
    },
  });
}

function editActions(workspace: Workspace) {
  return {
    insert_blocks: ({ after, blocks }: z.infer<typeof insertInput>): Result => {
      const built = buildBlocks(blocks);
      if ("error" in built) return { ok: false, error: built.error };
      return workspace.insert(after, built.blocks);
    },
    rewrite_block: ({ id, text }: z.infer<typeof rewriteInput>): Result => {
      const cleaned = cleanText(text);
      if ("error" in cleaned) return { ok: false, error: cleaned.error };
      return workspace.rewrite(id, cleaned.text);
    },
    delete_block: ({ id }: z.infer<typeof deleteInput>): Result =>
      workspace.remove(id),
  };
}

export function editingTools(workspace: Workspace, onStep: OnStep) {
  const actions = editActions(workspace);
  return {
    calculate: calculateTool(onStep),

    read_document: createTool({
      id: "read_document",
      description:
        "Read the document as it is now, with your changes so far. Each block has an id in brackets.",
      inputSchema: z.object({}),
      execute: async () => {
        onStep("Checking the result");
        return workspace.read();
      },
    }),

    insert_blocks: createTool({
      id: "insert_blocks",
      description:
        "Write new blocks into the document. A heading, a paragraph and a chart are each one block.",
      inputSchema: insertInput,
      execute: async (input) =>
        reported(
          onStep,
          input.blocks.length === 1
            ? `Writing a ${input.blocks[0].type}`
            : `Writing ${input.blocks.length} blocks`,
          actions.insert_blocks(input),
        ),
    }),

    rewrite_block: createTool({
      id: "rewrite_block",
      description:
        "Replace the full text of one paragraph or heading. Copy every part that should stay word for word and change only what the request asks.",
      inputSchema: rewriteInput,
      execute: async (input) =>
        reported(onStep, "Rewriting a block", actions.rewrite_block(input)),
    }),

    delete_block: createTool({
      id: "delete_block",
      description:
        "Remove one whole paragraph, heading or chart. To remove only part of a block, use rewrite_block.",
      inputSchema: deleteInput,
      execute: async (input) =>
        reported(onStep, "Removing a block", actions.delete_block(input)),
    }),
  };
}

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

function cleanText(text: string | null): { text: string } | { error: string } {
  const cleaned = withoutIds(text ?? "");
  if (!cleaned) return { error: "The text is empty." };
  if (/\n/.test(cleaned))
    return {
      error:
        "The text has a line break. One block is one paragraph or one heading: split it into several blocks.",
    };
  return { text: cleaned };
}

function shorten(expression: string): string {
  const flat = expression.replace(/\s+/g, " ").trim();
  return flat.length > 40 ? `${flat.slice(0, 39)}…` : flat;
}
