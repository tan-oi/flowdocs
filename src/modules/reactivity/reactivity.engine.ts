import type { Block } from "../editor/api/types";
import { detectStaleBlocks, indexSnapshot } from "./engine/classify-reactive-blocks";

export class ReactivityEngine {
  processDocument(blocks: Block[]) {
    const { reactiveBlocks, blocksById } = indexSnapshot(blocks);
    const { jobs, lostBlocks } = detectStaleBlocks(reactiveBlocks, blocksById);

    return { jobs, lost: lostBlocks };
  }
}
