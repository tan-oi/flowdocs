import { Agent, type ToolsInput } from "@mastra/core/agent";
import { z } from "zod";
import { INSTRUCTIONS } from "./prompts";
import type { Access } from "./types";

function agentFor({ apiKey, model }: Access, tools: ToolsInput = {}) {
  return new Agent({
    id: "flowdocs-agent",
    name: "FlowDocs agent",
    instructions: INSTRUCTIONS,
    model: { id: `openrouter/${model}`, apiKey },
    tools,
  });
}

// Tool calls run one at a time: they edit the same working copy, in order.
// isDone ends the loop early, once a tool has the final result or a question.
// cutOff lists the tools the agent was still calling when maxSteps stopped it,
// or is null when it finished or isDone stopped it.
// text and tools are what the agent said and called, for logging a run that ended empty.
export async function runWithTools(
  access: Access,
  message: string,
  tools: ToolsInput,
  {
    maxSteps,
    effort = "low",
    isDone,
  }: {
    maxSteps: number;
    effort?: "low" | "medium";
    isDone?: () => boolean;
  },
): Promise<{ cutOff: string[] | null; text: string; tools: string[] }> {
  const result = await agentFor(access, tools).generate(message, {
    maxSteps,
    stopWhen: isDone && (() => isDone()),
    toolCallConcurrency: 1,
    abortSignal: access.signal,
    providerOptions: { openrouter: { reasoning: { effort } } },
  });
  const calls =
    result.steps.at(-1)?.toolCalls.map((call) => call.payload.toolName) ?? [];
  const stopped =
    result.steps.length >= maxSteps && calls.length > 0 && !isDone?.();
  return {
    cutOff: stopped ? calls : null,
    text: result.text,
    tools: result.steps.flatMap((step) =>
      step.toolCalls.map((call) => call.payload.toolName),
    ),
  };
}

// Dev only: the text can quote the visitor's document.
export function logEmptyRun(
  label: string,
  run: { text: string; tools: string[] },
) {
  if (process.env.NODE_ENV === "production") return;
  console.warn(`${label} ended with no result`, {
    tools: run.tools,
    text: run.text,
  });
}

export async function ask<T extends z.ZodType>(
  access: Access,
  message: string,
  schema: T,
  effort: "low" | "medium" = "low",
): Promise<z.infer<T>> {
  const result = await agentFor(access).generate(message, {
    structuredOutput: { schema },
    abortSignal: access.signal,
    providerOptions: { openrouter: { reasoning: { effort } } },
  });
  return result.object as z.infer<T>;
}
