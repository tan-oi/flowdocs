import type { EditorApi } from "@/src/modules/editor/api/editor-api";
import type {
  Block,
  Dependency,
  ReactiveFormat,
} from "@/src/modules/editor/api/types";
import { hashText } from "./engine/classify-reactive-blocks";

export type GenerateRequest = {
  blockId: string;
  prompt: string;
  format: ReactiveFormat;
  snapshot: Block[];
};

export type GenerateResult = { sourceIds: string[]; output: string };

// Replaced by the Mastra agent. Until then every run fails, so blocks show "Couldn't generate".
async function generate(request: GenerateRequest): Promise<GenerateResult> {
  void request;
  throw new Error("The agent is not connected yet");
}

export async function startReactive(api: EditorApi, blockId: string) {
  const block = api.getBlock(blockId);
  if (!block || block.kind !== "reactive" || !block.prompt) return;

  // Baselines must be the text the agent saw, so they come from this snapshot, not a later one.
  const snapshot = api.getSnapshot();
  const { sourceIds, output } = await generate({
    blockId,
    prompt: block.prompt,
    format: block.format,
    snapshot,
  });
  if (!output) throw new Error("The agent returned no output");

  const textById = new Map(snapshot.map((source) => [source.id, source.text]));
  const dependencies: Dependency[] = sourceIds.flatMap((sourceId) => {
    const text = textById.get(sourceId);
    if (text === undefined) return [];
    return [
      {
        sourceId,
        external: false,
        lastUsedText: text,
        lastUsedHash: hashText(text),
      },
    ];
  });

  api.applyGeneration(blockId, { output, dependencies });
}
