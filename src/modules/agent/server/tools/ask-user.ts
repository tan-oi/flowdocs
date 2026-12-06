import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { toolContext } from "../context";
import type { Answer } from "../types";

export const MAX_ANSWERS = 5;

// The run stops after this call and the question goes to the browser.
export const askUserTool = createTool({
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
  requestContextSchema: toolContext,
  execute: async ({ question }, { requestContext }) => {
    requestContext.all.onAsk(question);
    return {
      ok: true,
      message:
        "The question is shown to the user. Their answer comes in the next message.",
    };
  },
});

export function activeTools(tools: object, answers: Answer[]): string[] {
  const names = Object.keys(tools);
  return answers.length < MAX_ANSWERS
    ? names
    : names.filter((name) => name !== "ask_user");
}
