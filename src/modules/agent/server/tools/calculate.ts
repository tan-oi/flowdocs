import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { evaluate } from "../math";

export const calculateTool = createTool({
  id: "calculate",
  description:
    "Work out arithmetic exactly: + - * / and brackets. Use it for every total, difference, average or percentage instead of doing the math yourself.",
  inputSchema: z.object({
    expression: z.string().describe("For example: (120 + 95 + 140) / 3"),
  }),
  execute: async ({ expression }) => {
    try {
      return { ok: true, value: evaluate(expression) };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Invalid expression.",
      };
    }
  },
});
