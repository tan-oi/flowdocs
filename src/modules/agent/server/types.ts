import type { ChartSpec } from "../../charts/spec";
import type { ReactiveFormat } from "../../editor/api/types";
import type { ModelId } from "../models";

// signal stops the run when the visitor leaves.
export type Access = { apiKey: string; model: ModelId; signal?: AbortSignal };
export type GeneratedBlock =
  | { type: "heading" | "paragraph"; text: string }
  | { type: "chart"; spec: ChartSpec };
export type GenerateEdit =
  | { kind: "insert"; afterId: string | null; blocks: GeneratedBlock[] }
  | { kind: "replace"; targetId: string; text: string }
  | { kind: "delete"; targetId: string };
export type Answer = { question: string; answer: string };
// Saved on the block while the agent waits: its question and the answers it already got.
export type Pending = { question: string; answers: Answer[] };
export type Asked = { kind: "asked"; question: string };
export type GenerateRun = { kind: "done"; edits: GenerateEdit[] } | Asked;
export type ReactiveRun =
  | {
      kind: "done";
      output: string;
      sourceIds: string[];
      format: ReactiveFormat;
    }
  | Asked;
export type Written = Extract<ReactiveRun, { kind: "done" }>;
export type RefreshResult = { output: string };
export type OnStep = (text: string) => void;
// The route streams these as one JSON object per line.
export type AgentEvent =
  | { type: "step"; text: string }
  | { type: "done"; data: unknown }
  | { type: "error"; message: string };
