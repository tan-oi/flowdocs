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
import { askForBlocks, askForReactive } from "./agent-client";
import type { InsertBlock } from "./server/agent";

export async function startInsert(
  api: EditorApi,
  blockId: string,
  prompt: string
) {
  const result = await askForBlocks(prompt, api.getSnapshot(blockId));
  if (!api.has(blockId)) return;

  if (result.action === "replace") {
    if (!api.suggestBlockText(result.targetId, result.text))
      throw new Error("Couldn't suggest that change. Try again.");
    api.deleteBlock(blockId);
    api.focusBlock(result.targetId);
    return;
  }

  const blocks = result.blocks.map(toNewBlock);
  if (!result.afterId || !api.has(result.afterId)) {
    api.replaceBlockWith(blockId, blocks);
    return;
  }
  let afterId = result.afterId;
  for (const block of blocks)
    afterId = api.insertBlock(afterId, block) ?? afterId;
  api.deleteBlock(blockId);
}

function toNewBlock(block: InsertBlock): NewBlock {
  if (block.type === "heading") {
    return { type: "heading", attrs: { level: 2 }, text: block.text };
  }
  return { type: "paragraph", text: block.text };
}

export async function startReactive(api: EditorApi, blockId: string) {
  const block = api.getBlock(blockId);
  if (!block || block.kind !== "reactive" || !block.prompt) return;

  const snapshot = api.getSnapshot();
  const blocked = downstreamOf(snapshot, blockId);
  const candidates = snapshot.filter((source) => !blocked.has(source.id));
  const { sourceIds, output } = await askForReactive(
    block.prompt,
    block.format,
    candidates
  );

  const textById = new Map(
    candidates.map((source) => [source.id, source.text])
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

  api.applyGeneration(blockId, { output, dependencies });
}

// The block itself plus everything that reads from it (directly or through a chain), so a source pick can't make a cycle.
function downstreamOf(snapshot: Block[], blockId: string) {
  const { reverseIndex } = indexSnapshot(snapshot);
  const found = new Set([blockId]);
  const queue = [blockId];
  while (queue.length > 0) {
    for (const dependent of reverseIndex.get(queue.shift()!) ?? []) {
      if (found.has(dependent)) continue;
      found.add(dependent);
      queue.push(dependent);
    }
  }
  return found;
}
