import type { ChartSpec } from "../../charts/spec";
import type { ReactiveFormat } from "../../editor/api/types";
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
export type ReactiveRun =
  | {
      kind: "done";
      output: string;
      sourceIds: string[];
      format: ReactiveFormat;
    };
export type RefreshResult = { output: string };
export type OnStep = (text: string) => void;
