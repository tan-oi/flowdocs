import type { EditorApi } from "@/src/modules/editor/api/editor-api";
import type {
  Block,
  Dependency,
  NewBlock,
} from "@/src/modules/editor/api/types";
import {
  hashText,
  indexSnapshot,
} from "@/src/modules/reactivity/engine/classify-reactive-blocks";
import { askForGenerateEdits, askForReactive } from "./agent-client";
import type { Answer, GeneratedBlock, OnStep } from "./server/types";

export async function runGenerateBlock(
  api: EditorApi,
  generateBlockId: string,
  prompt: string,
  onStep?: OnStep,
  answers: Answer[] = [],
): Promise<string | null> {
  const run = await askForGenerateEdits(
    prompt,
    api.getSnapshot(generateBlockId),
    onStep,
    answers,
  );
  if (!api.has(generateBlockId)) return null;
  if (run.kind === "asked") return run.question;
  const { edits } = run;

  const lastInsertedAfter = new Map<string, string>();
  let anyEditApplied = false;
  let firstChangedBlockId: string | null = null;

  for (const edit of edits) {
    switch (edit.kind) {
      case "replace":
        if (!api.suggestBlockText(edit.targetId, edit.text)) continue;
        firstChangedBlockId ??= edit.targetId;
        anyEditApplied = true;
        break;
      case "delete":
        if (
          !api.suggestBlockText(edit.targetId, "") &&
          !api.suggestChartDelete(edit.targetId)
        )
          continue;
        firstChangedBlockId ??= edit.targetId;
        anyEditApplied = true;
        break;
      case "insert": {
        const requestedAfterId =
          edit.afterId && api.has(edit.afterId)
            ? edit.afterId
            : generateBlockId;
        let insertAfterId =
          lastInsertedAfter.get(requestedAfterId) ?? requestedAfterId;
        for (const block of edit.blocks.map(toNewBlock)) {
          const id = api.insertBlock(insertAfterId, block, { suggested: true });
          if (!id) continue;
          insertAfterId = id;
          firstChangedBlockId ??= id;
          anyEditApplied = true;
        }
        lastInsertedAfter.set(requestedAfterId, insertAfterId);
        break;
      }
    }
  }

  if (!anyEditApplied)
    throw new Error("Couldn't apply that change. Try again.");
  api.deleteBlock(generateBlockId);
  if (firstChangedBlockId) api.focusBlock(firstChangedBlockId);
  return null;
}

function toNewBlock(block: GeneratedBlock): NewBlock {
  if (block.type === "chart") {
    return { type: "chart", attrs: { spec: block.spec } };
  }
  if (block.type === "heading") {
    return { type: "heading", attrs: { level: 2 }, text: block.text };
  }
  return { type: "paragraph", text: block.text };
}

// Returns the agent's question, if it asked one; the view saves it on the block.
export async function startReactive(
  api: EditorApi,
  blockId: string,
  onStep?: OnStep,
  answers: Answer[] = [],
): Promise<string | null> {
  const block = api.getBlock(blockId);
  if (!block || block.kind !== "reactive" || !block.prompt) return null;

  const snapshot = api.getSnapshot();
  const dependentIds = findDependents(snapshot, blockId);
  const allowedSources = snapshot.filter(
    (source) => !dependentIds.has(source.id),
  );
  const run = await askForReactive(
    block.prompt,
    allowedSources,
    onStep,
    answers,
  );
  if (run.kind === "asked") return run.question;
  const { sourceIds, output, format } = run;

  const textById = new Map(
    allowedSources.map((source) => [source.id, source.text]),
  );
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

  // The answers become part of the instruction, so every refresh follows them too.
  const prompt =
    answers.length > 0
      ? `${block.prompt} (${answers.map(({ question, answer }) => `${question} ${answer}`).join("; ")})`
      : undefined;
  api.applyGeneration(blockId, { output, dependencies, format, prompt });
  return null;
}

function findDependents(snapshot: Block[], blockId: string) {
  const { reverseIndex } = indexSnapshot(snapshot);
  const dependentIds = new Set([blockId]);
  const queue = [blockId];
  while (queue.length > 0) {
    for (const dependent of reverseIndex.get(queue.shift()!) ?? []) {
      if (dependentIds.has(dependent)) continue;
      dependentIds.add(dependent);
      queue.push(dependent);
    }
  }
  return dependentIds;
}
