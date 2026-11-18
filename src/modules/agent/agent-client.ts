import type { Block, ReactiveFormat } from "../editor/api/types";
import type {
  GenerateEdit,
  ReactiveResult,
  RefreshResult,
} from "./server/agent";
import axios from "axios";
import { KEY_HEADER, MODEL_HEADER, readApiKey, readModel } from "./api-key";

export async function askForGenerateEdits(
  prompt: string,
  snapshot: Block[],
): Promise<GenerateEdit[]> {
  return callAgent<GenerateEdit[]>({
    mode: "generate",
    prompt,
    snapshot,
  });
}

export async function askForReactive(
  prompt: string,
  format: ReactiveFormat,
  snapshot: Block[],
): Promise<ReactiveResult> {
  return callAgent<ReactiveResult>({
    mode: "reactive",
    prompt,
    format,
    snapshot,
  });
}

export async function askForRefresh(
  prompt: string,
  format: ReactiveFormat,
  sources: Block[],
  previousOutput: string,
): Promise<RefreshResult> {
  return callAgent<RefreshResult>({
    mode: "refresh",
    prompt,
    format,
    snapshot: sources,
    previousOutput,
  });
}

async function callAgent<T>(body: object): Promise<T> {
  try {
    const { data } = await axios.post("/api/agent", body, {
      headers: { [KEY_HEADER]: readApiKey(), [MODEL_HEADER]: readModel() },
    });
    return data.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.data?.error?.message) {
      throw new Error(err.response.data.error.message);
    }
    throw new Error("Couldn't reach the agent. Check your connection.");
  }
}
