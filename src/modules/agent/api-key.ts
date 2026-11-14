import { DEFAULT_MODEL, toModel, type ModelId } from "./models";

export const KEY_HEADER = "x-openrouter-key";
export const MODEL_HEADER = "x-openrouter-model";
const STORAGE_KEY = "flowdocs.openrouter-key";
const MODEL_STORAGE_KEY = "flowdocs.openrouter-model";

export function readApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveApiKey(key: string) {
  try {
    if (key) localStorage.setItem(STORAGE_KEY, key);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function readModel(): ModelId {
  try {
    return toModel(localStorage.getItem(MODEL_STORAGE_KEY));
  } catch {
    return DEFAULT_MODEL;
  }
}

export function saveModel(model: ModelId) {
  try {
    localStorage.setItem(MODEL_STORAGE_KEY, model);
  } catch {}
}
