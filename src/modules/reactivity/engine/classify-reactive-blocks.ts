import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import type { Block, ReactiveBlock } from "../../editor/api/types";

type depInput = {
  sourceId: string;
  content: string;
  hash: string;
};

export type job = {
  id: string;
  currentOutput: string;
  prompt: string;
  inputs: depInput[];
  format: "text" | "chart";
};

export function indexSnapshot(blocks: Block[]) {
  const reactiveBlocks = new Map<string, ReactiveBlock>();
  const blocksById = new Map<string, Block>();

  blocks.forEach((block) => {
    if (block.kind === "reactive") {
      reactiveBlocks.set(block.id, block);
    }
    blocksById.set(block.id, block);
  });

  const reverseIndex = buildReverseIndex(reactiveBlocks);

  return { reactiveBlocks, blocksById, reverseIndex };
}

function buildReverseIndex(reactiveBlocks: Map<string, ReactiveBlock>) {
  const reverseIndex = new Map<string, Set<string>>();

  for (const [reactiveId, block] of reactiveBlocks) {
    for (const dependency of block.dependencies) {
      const dependencyId = dependency.sourceId;
      if (!reverseIndex.has(dependencyId)) {
        reverseIndex.set(dependencyId, new Set());
      }

      reverseIndex.get(dependencyId)!.add(reactiveId);
    }
  }

  return reverseIndex;
}

export function hashText(text: string): string {
  return bytesToHex(sha256(utf8ToBytes(text)));
}

export function detectStaleBlocks(
  reactiveBlocks: Map<string, ReactiveBlock>,
  blocksById: Map<string, Block>,
): { jobs: job[]; lostBlocks: Set<string> } {
  const lostBlocks = new Set<string>();
  const jobs: job[] = [];

  for (const [id, block] of reactiveBlocks) {
    const value = buildJob(block, blocksById);
    if (value === null) {
      lostBlocks.add(id);
      continue;
    }

    if (value.changed) {
      jobs.push(value.job);
    }
  }

  return { jobs, lostBlocks };
}

export function buildJob(
  block: ReactiveBlock,
  blocksById: Map<string, Block>,
  skipLost = false,
): { job: job; changed: boolean } | null {
  const inputs = [];
  let changed = false;
  for (const dependency of block.dependencies) {
    if (dependency.external) continue;

    const currentBlock = blocksById.get(dependency.sourceId);
    if (!currentBlock?.text.trim()) {
      if (skipLost) continue;
      return null;
    }
    const currentHash = hashText(currentBlock.text);

    if (currentHash !== dependency.lastUsedHash) changed = true;
    inputs.push({
      sourceId: currentBlock.id,
      content: currentBlock.text,
      hash: currentHash,
    });
  }

  const job = {
    id: block.id,
    prompt: block.prompt,
    currentOutput: block.output,
    format: block.format,
    inputs,
  };
  return { job, changed };
}
