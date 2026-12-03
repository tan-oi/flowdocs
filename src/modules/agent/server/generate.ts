import { ask } from "./agent";
import { aliasDoc, CURSOR_ALIAS, type DocBlock } from "./alias-doc";
import { toChartSpec } from "./chart";
import { withoutIds } from "./utils";
import { generateMessage } from "./prompts";
import { generateSchema, type AgentEdit } from "./schemas";
import type { Access, GeneratedBlock, GenerateEdit } from "./types";

type Aliases = ReturnType<typeof aliasDoc>;

const EDITABLE_BLOCK_TYPES = new Set(["paragraph", "heading"]);
const DELETABLE_BLOCK_TYPES = new Set([...EDITABLE_BLOCK_TYPES, "chart"]);

export async function generateEdits(
  access: Access,
  prompt: string,
  snapshot: DocBlock[],
): Promise<GenerateEdit[]> {
  const aliases = aliasDoc(snapshot);
  const answer = await ask(
    access,
    generateMessage(prompt, aliases.doc),
    generateSchema,
  );
  const edits = answer.edits.flatMap((edit) =>
    edit.kind === "insert"
      ? (toInsert(edit, aliases) ?? [])
      : edit.kind === "replace"
        ? toReplace(edit, aliases)
        : { kind: "delete" as const, targetId: targetOf(edit, aliases) },
  );
  if (edits.length === 0) throw new Error("The agent returned nothing to add");
  const changed = edits.flatMap((edit) =>
    edit.kind === "insert" ? [] : edit.targetId,
  );
  if (new Set(changed).size !== changed.length)
    throw new Error("The agent changed the same block twice");
  return edits;
}

function targetOf({ id, kind }: AgentEdit, { toId, typeOf }: Aliases): string {
  const targetId = id && toId(id);
  if (!id || !targetId)
    throw new Error("The agent picked a block that isn't in the document");
  if (kind === "delete" && !DELETABLE_BLOCK_TYPES.has(typeOf(id) ?? ""))
    throw new Error("Only paragraphs, headings and charts can be removed");
  if (kind === "replace" && !EDITABLE_BLOCK_TYPES.has(typeOf(id) ?? ""))
    throw new Error("Only paragraphs and headings can be rewritten");
  return targetId;
}

function toReplace(edit: AgentEdit, aliases: Aliases): GenerateEdit {
  const targetId = targetOf(edit, aliases);
  const text = withoutIds(edit.text ?? "");
  if (!text) throw new Error("The agent returned no text");
  return { kind: "replace", targetId, text };
}

function toInsert(
  { after, blocks: newBlocks }: AgentEdit,
  { toId }: Aliases,
): GenerateEdit | null {
  const blocks = newBlocks.flatMap((block): GeneratedBlock[] => {
    if (block.type === "chart") {
      const spec = block.chart && toChartSpec(block.chart);
      return spec ? [{ type: "chart", spec }] : [];
    }
    const text = withoutIds(block.text ?? "");
    return text ? [{ type: block.type, text }] : [];
  });
  if (blocks.length === 0) return null;
  const afterId = after && after !== CURSOR_ALIAS ? toId(after) : null;
  return { kind: "insert", afterId, blocks };
}
