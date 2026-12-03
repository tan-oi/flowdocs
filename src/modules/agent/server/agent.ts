import { Agent } from "@mastra/core/agent";
import { z } from "zod";
import { INSTRUCTIONS } from "./prompts";
import type { Access } from "./types";

function agentFor({ apiKey, model }: Access) {
  return new Agent({
    id: "flowdocs-agent",
    name: "FlowDocs agent",
    instructions: INSTRUCTIONS,
    model: { id: `openrouter/${model}`, apiKey },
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
    providerOptions: { openrouter: { reasoning: { effort } } },
  });
  return result.object as z.infer<T>;
}
