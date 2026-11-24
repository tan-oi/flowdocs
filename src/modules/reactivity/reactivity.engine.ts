import { askForRefresh } from "../agent/agent-client";
import type { EditorApi } from "../editor/api/editor-api";
import type { Block } from "../editor/api/types";
import type {
  BlockStatus,
  ReactiveStatus,
  RefreshResult,
} from "./block-status-context";
import {
  buildJob,
  detectStaleBlocks,
  hashText,
  indexSnapshot,
  type job,
} from "./engine/classify-reactive-blocks";

export class ReactivityEngine implements BlockStatus {
  #api: EditorApi;
  #inFlight = new Set<string>();
  #failed = new Set<string>();
  #listeners = new Set<() => void>();
  constructor(api: EditorApi) {
    this.#api = api;
  }
  // Arrow functions so they keep `this` when handed out as callbacks (useSyncExternalStore, the toolbar).
  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  #notify() {
    this.#listeners.forEach((listener) => listener());
  }

  statusOf = (blockId: string): ReactiveStatus => {
    if (this.#failed.has(blockId)) return "failed";
    if (this.#inFlight.has(blockId)) return "in-flight";
    return "ready";
  };

  processDocument(blocks: Block[]) {
    const { reactiveBlocks, blocksById } = indexSnapshot(blocks);
    const { jobs, lostBlocks } = detectStaleBlocks(reactiveBlocks, blocksById);

    const staleIds = new Set(jobs.map((job) => job.id));
    let cleared = false;
    for (const id of this.#failed) {
      if (staleIds.has(id)) continue;
      this.#failed.delete(id);
      cleared = true;
    }
    if (cleared) this.#notify();

    for (const job of jobs) void this.#run(job);
    return { jobs, lost: lostBlocks };
  }

  refresh = async (id: string): Promise<RefreshResult> => {
    const { reactiveBlocks, blocksById } = indexSnapshot(
      this.#api.getSnapshot(),
    );
    const block = reactiveBlocks.get(id);

    if (!block) return { ok: true };
    const jobData = buildJob(block, blocksById, true);
    if (!jobData || jobData.job.inputs.length === 0) return { ok: true };

    return this.#run(jobData.job);
  };

  async #run(job: job): Promise<RefreshResult> {
    if (this.#failed.has(job.id)) {
      this.#failed.delete(job.id);
      this.#notify();
    }
    if (this.#inFlight.has(job.id)) return { ok: true };
    this.#inFlight.add(job.id);
    this.#notify();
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
        job.currentOutput,
      );

      const textNow = new Map(
        this.#api.getSnapshot().map((block) => [block.id, block.text]),
      );
      discarded = job.inputs.some((input) => {
        const text = textNow.get(input.sourceId);
        return text === undefined || hashText(text) !== input.hash;
      });
      if (discarded) return { ok: true };

      this.#api.applyGeneration(job.id, {
        output,
        dependencies: job.inputs.map((input) => ({
          sourceId: input.sourceId,
          external: false,
          lastUsedText: input.content,
          lastUsedHash: input.hash,
        })),
      });
      return { ok: true };
    } catch (error) {
      this.#failed.add(job.id);
      console.error("Couldn't update reactive block", job.id, error);
      return { ok: false, error };
    } finally {
      this.#inFlight.delete(job.id);
      this.#notify();
      if (discarded) this.processDocument(this.#api.getSnapshot());
    }
  }
}
