export const MODELS = [
  { id: "deepseek/deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash" },
  { id: "anthropic/claude-opus-5.5", name: "Claude Opus 5.5" },
  { id: "anthropic/claude-sonnet-5.5", name: "Claude Sonnet 5.5" },
  { id: "anthropic/claude-haiku-5.5", name: "Claude Haiku 5.5" },
  { id: "openai/gpt-6.1-sol", name: "GPT-6.1 Sol" },
  { id: "google/gemini-3.8-flash", name: "Gemini 3.8 Flash" },
  { id: "moonshotai/kimi-k3.1-pro", name: "Kimi K3.1 Pro" },
] as const;

export type ModelId = (typeof MODELS)[number]["id"];

export const DEFAULT_MODEL: ModelId = MODELS[0].id;

export function toModel(id: string | null | undefined): ModelId {
  return MODELS.find((model) => model.id === id)?.id ?? DEFAULT_MODEL;
}
