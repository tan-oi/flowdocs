import { askForRefresh } from "../agent/agent-client";
import type { EditorApi } from "../editor/api/editor-api";
import type { Block } from "../editor/api/types";
import {
  detectStaleBlocks,
  hashText,
  indexSnapshot,
  type job,
} from "./engine/classify-reactive-blocks";

export class ReactivityEngine {
  #api: EditorApi;
  // Blocks with a request out right now: one request per block at a time.
  #inFlight = new Set<string>();

  constructor(api: EditorApi) {
    this.#api = api;
  }

  processDocument(blocks: Block[]) {
    const { reactiveBlocks, blocksById } = indexSnapshot(blocks);
    const { jobs, lostBlocks } = detectStaleBlocks(reactiveBlocks, blocksById);
    for (const job of jobs) void this.#run(job);
    return { jobs, lost: lostBlocks };
  }

  async #run(job: job) {
    if (this.#inFlight.has(job.id)) return;
    this.#inFlight.add(job.id);

    let discarded = false;
    try {
      const sourceIds = new Set(job.inputs.map((input) => input.sourceId));
      const sources = this.#api
        .getSnapshot()
        .filter((block) => sourceIds.has(block.id));
      const { output } = await askForRefresh(
        job.prompt,
        job.format,
        sources,
        job.currentOutput
      );

      const textNow = new Map(
        this.#api.getSnapshot().map((block) => [block.id, block.text])
      );
      discarded = job.inputs.some((input) => {
        const text = textNow.get(input.sourceId);
        return text === undefined || hashText(text) !== input.hash;
      });
      if (discarded) return;

      this.#api.applyGeneration(job.id, {
        output,
        dependencies: job.inputs.map((input) => ({
          sourceId: input.sourceId,
          external: false,
          lastUsedText: input.content,
          lastUsedHash: input.hash,
        })),
      });
    } catch (error) {
      console.error("Couldn't update reactive block", job.id, error);
    } finally {
      this.#inFlight.delete(job.id);
      if (discarded) this.processDocument(this.#api.getSnapshot());
    }
  }
}
