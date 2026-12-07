import { RequestContext } from "@mastra/core/request-context";
import { z } from "zod";
import { MODELS, type ModelId } from "../models";
import type { Access, Written } from "./types";
import type { Workspace } from "./workspace";

const fn = <T>() => z.custom<T>((value) => typeof value === "function");

export const modelContext = z.object({
  apiKey: z.string(),
  model: z.custom<ModelId>((value) => MODELS.some(({ id }) => id === value)),
});

export const toolContext = z.object({
  onAsk: fn<(question: string) => void>(),
});

export const generateContext = toolContext.extend({
  workspace: z.custom<Workspace>(
    (value) => typeof value === "object" && value !== null,
  ),
});

export const reactiveContext = toolContext.extend({
  toId: fn<(alias: string) => string | null>(),
  onSubmit: fn<(written: Written) => void>(),
});

export type ModelValues = z.infer<typeof modelContext>;
export type GenerateValues = z.infer<typeof generateContext>;
export type ReactiveValues = z.infer<typeof reactiveContext>;

export function toRequestContext(
  { apiKey, model }: Access,
  values: GenerateValues | ReactiveValues | Record<string, never> = {},
): RequestContext {
  return new RequestContext(Object.entries({ apiKey, model, ...values }));
}
