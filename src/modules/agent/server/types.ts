import type { ChartSpec } from "../../charts/spec";
import type { ModelId } from "../models";

export type Access = { apiKey: string; model: ModelId };
export type GeneratedBlock =
  | { type: "heading" | "paragraph"; text: string }
  | { type: "chart"; spec: ChartSpec };
export type GenerateEdit =
  | { kind: "insert"; afterId: string | null; blocks: GeneratedBlock[] }
  | { kind: "replace"; targetId: string; text: string }
  | { kind: "delete"; targetId: string };
export type GenerateRun = { kind: "done"; edits: GenerateEdit[] };
export type ReactiveResult = { output: string; sourceIds: string[] };
export type RefreshResult = { output: string };
export type OnStep = (text: string) => void;
