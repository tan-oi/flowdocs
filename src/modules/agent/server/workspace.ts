import { CURSOR_ALIAS, CURSOR_TYPE, type DocBlock } from "./alias-doc";
import type { GeneratedBlock, GenerateEdit } from "./types";

const REWRITABLE = new Set(["paragraph", "heading"]);
const DELETABLE = new Set([...REWRITABLE, "chart"]);

type Entry =
  | {
      alias: string;
      id: string;
      type: string;
      text: string;
      change: "none" | "rewritten" | "deleted";
    }
  | { alias: string; block: GeneratedBlock; change: "new" };

type Result = { ok: true; message: string } | { ok: false; error: string };

// The agent's working copy of the document. Its tools edit this copy, and
// every call is checked here, so a bad call comes back to the model as an
// error it can fix instead of failing the whole request.
export function createWorkspace(snapshot: DocBlock[]) {
  let reactiveCount = 0;
  let blockCount = 0;
  let newCount = 0;
  const entries: Entry[] = snapshot
    .filter((block) => block.type === CURSOR_TYPE || block.text.trim())
    .map((block) => ({
      alias:
        block.type === CURSOR_TYPE
          ? CURSOR_ALIAS
          : block.type === "reactive"
            ? `r${++reactiveCount}`
            : `b${++blockCount}`,
      id: block.id,
      type: block.type,
      text: block.text,
      change: "none" as const,
    }));

  const find = (alias: string) =>
    entries.findIndex((entry) => entry.alias === alias);

  function read(): string {
    if (entries.length === 0) return "(empty)";
    return entries
      .map((entry) => {
        if (entry.change === "new") {
          const { block } = entry;
          const body =
            block.type === "chart" ? describeChart(block.spec) : block.text;
          return `[${entry.alias}] (${block.type}, new) ${body}`;
        }
        if (entry.type === CURSOR_TYPE)
          return `[${CURSOR_ALIAS}] (the user is writing here)`;
        const note = entry.change === "none" ? "" : `, ${entry.change}`;
        return `[${entry.alias}] (${entry.type}${note}) ${entry.text}`;
      })
      .join("\n");
  }

  function insert(after: string, blocks: GeneratedBlock[]): Result {
    let index = find(after);
    if (index === -1) return unknown(after);
    // A second insert after the same original block goes below the first one.
    if (entries[index].change !== "new")
      while (entries[index + 1]?.change === "new") index++;
    const aliases = blocks.map(() => `n${++newCount}`);
    entries.splice(
      index + 1,
      0,
      ...blocks.map((block, i) => ({
        alias: aliases[i],
        block,
        change: "new" as const,
      })),
    );
    return { ok: true, message: `Added ${aliases.join(", ")}.` };
  }

  function rewrite(alias: string, text: string): Result {
    const entry = entries[find(alias)];
    if (!entry) return unknown(alias);
    if (entry.change === "new") {
      if (entry.block.type === "chart")
        return fail(`${alias} is a chart. Delete it and insert a new one.`);
      entry.block = { type: entry.block.type, text };
      return { ok: true, message: `Rewrote ${alias}.` };
    }
    if (!REWRITABLE.has(entry.type))
      return fail(
        `${alias} is a ${entry.type}. Only paragraphs and headings can be rewritten.`,
      );
    if (entry.change === "deleted")
      return fail(`${alias} is deleted. Insert a new block instead.`);
    entry.text = text;
    entry.change = "rewritten";
    return { ok: true, message: `Rewrote ${alias}.` };
  }

  function remove(alias: string): Result {
    const index = find(alias);
    const entry = entries[index];
    if (!entry) return unknown(alias);
    if (entry.change === "new") {
      entries.splice(index, 1);
      return { ok: true, message: `Removed ${alias}.` };
    }
    if (!DELETABLE.has(entry.type))
      return fail(
        `${alias} is a ${entry.type}. Only paragraphs, headings and charts can be deleted.`,
      );
    entry.change = "deleted";
    return { ok: true, message: `Deleted ${alias}.` };
  }

  // Each run of new blocks becomes one insert after the block before it.
  // Rewrites keep their position, so the editor can show them in place.
  function toEdits(): GenerateEdit[] {
    const edits: GenerateEdit[] = [];
    let anchorId: string | null = null;
    let pending: GeneratedBlock[] = [];
    const flush = () => {
      if (pending.length === 0) return;
      edits.push({ kind: "insert", afterId: anchorId, blocks: pending });
      pending = [];
    };
    for (const entry of entries) {
      if (entry.change === "new") {
        pending.push(entry.block);
        continue;
      }
      flush();
      anchorId = entry.type === CURSOR_TYPE ? null : entry.id;
      if (entry.change === "rewritten")
        edits.push({ kind: "replace", targetId: entry.id, text: entry.text });
      if (entry.change === "deleted")
        edits.push({ kind: "delete", targetId: entry.id });
    }
    flush();
    return edits;
  }

  return { read, insert, rewrite, remove, toEdits };
}

export type Workspace = ReturnType<typeof createWorkspace>;

function fail(error: string): Result {
  return { ok: false, error };
}

function unknown(alias: string): Result {
  return fail(`There is no block ${alias}. Call read_document to see the ids.`);
}

function describeChart(
  spec: Extract<GeneratedBlock, { type: "chart" }>["spec"],
) {
  return JSON.stringify({
    type: spec.type,
    series: spec.series.map((series) => series.label),
    rows: spec.data.map((row) => ({ label: row.label, values: row.values })),
  });
}
