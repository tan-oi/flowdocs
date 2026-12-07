import type { Block, ReactiveFormat } from "../editor/api/types";
import type {
  AgentEvent,
  GenerateRun,
  OnStep,
  ReactiveRun,
  RefreshResult,
  Answer,
} from "./server/types";
import { KEY_HEADER, MODEL_HEADER, readApiKey, readModel } from "./api-key";

const OFFLINE = "Couldn't reach the agent. Check your connection.";

export async function askForGenerateEdits(
  prompt: string,
  snapshot: Block[],
  onStep?: OnStep,
  answers?: Answer[],
): Promise<GenerateRun> {
  return callAgent<GenerateRun>(
    { mode: "generate", prompt, snapshot, answers },
    onStep,
  );
}

export async function askForReactive(
  prompt: string,
  snapshot: Block[],
  onStep?: OnStep,
  answers?: Answer[],
): Promise<ReactiveRun> {
  return callAgent<ReactiveRun>(
    { mode: "reactive", prompt, snapshot, answers },
    onStep,
  );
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

async function callAgent<T>(body: object, onStep?: OnStep): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/agent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [KEY_HEADER]: readApiKey(),
        [MODEL_HEADER]: readModel(),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(OFFLINE);
  }
  if (!response.ok || !response.body) {
    const failure = await response.json().catch(() => null);
    throw new Error(failure?.error?.message ?? OFFLINE);
  }

  for await (const event of readEvents(response.body)) {
    if (event.type === "step") onStep?.(event.text);
    else if (event.type === "done") return event.data as T;
    else throw new Error(event.message);
  }
  throw new Error(OFFLINE);
}

async function* readEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<AgentEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    let chunk: ReadableStreamReadResult<Uint8Array>;
    try {
      chunk = await reader.read();
    } catch {
      throw new Error(OFFLINE);
    }
    if (chunk.done) return;
    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim()) yield JSON.parse(line) as AgentEvent;
    }
  }
}
