import type { Agent } from "@mastra/core/agent";
import { z } from "zod";
import { refreshAgent } from "./agents";
import {
  toRequestContext,
  type GenerateValues,
  type ReactiveValues,
} from "./context";
import { failed, stepText } from "./tools/steps";
import type { Access, OnStep } from "./types";

// Tool calls run one at a time: they edit the same working copy, in order.
// cutOff lists the tools the agent still wanted to call when maxSteps stopped it.
export async function runWithTools(
  agent: Agent,
  access: Access,
  message: string,
  values: GenerateValues | ReactiveValues,
  {
    onStep,
    maxSteps,
    activeTools,
    effort = "low",
    isDone,
  }: {
    onStep: OnStep;
    maxSteps: number;
    activeTools: string[];
    effort?: "low" | "medium";
    isDone: () => boolean;
  },
): Promise<{ cutOff: string[] | null; text: string; tools: string[] }> {
  const result = await agent.generate(message, {
    requestContext: toRequestContext(access, values),
    activeTools,
    maxSteps,
    stopWhen: isDone,
    toolCallConcurrency: 1,
    abortSignal: access.signal,
    providerOptions: { openrouter: { reasoning: { effort } } },
    hooks: {
      afterToolCall: ({ toolName, input, output, error }) =>
        onStep(
          failed(output, error)
            ? "Found a mistake, fixing it"
            : stepText(toolName, input),
        ),
    },
  });

  const lastCalls = toolNames(result.steps.at(-1));
  const usedAllSteps = result.steps.length >= maxSteps;
  const wantedMore = lastCalls.length > 0 && !isDone();
  return {
    cutOff: usedAllSteps && wantedMore ? lastCalls : null,
    text: result.text,
    tools: result.steps.flatMap((step) => toolNames(step)),
  };
}

function toolNames(step?: {
  toolCalls: { payload: { toolName: string } }[];
}): string[] {
  return step?.toolCalls.map((call) => call.payload.toolName) ?? [];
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
  const result = await refreshAgent.generate(message, {
    requestContext: toRequestContext(access),
    structuredOutput: { schema },
    abortSignal: access.signal,
    providerOptions: { openrouter: { reasoning: { effort } } },
  });
  return result.object as z.infer<T>;
}
