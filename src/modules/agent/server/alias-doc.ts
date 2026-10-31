import type { Block } from "../../editor/api/types";

export type DocBlock = Pick<Block, "id" | "type" | "text">;

// The AI sees short ids (b1, b2...) instead of UUIDs: fewer tokens, and it copies them back reliably.
export function aliasDoc(snapshot: DocBlock[]) {
  const aliases = new Map<string, string>();
  const doc = snapshot
    .filter((block) => block.text.trim())
    .map((block, i) => {
      const alias = `b${i + 1}`;
      aliases.set(alias, block.id);
      return `[${alias}] (${block.type}) ${block.text}`;
    })
    .join("\n");

  return {
    doc: doc || "(empty)",
    toId: (alias: string) => aliases.get(alias) ?? null,
  };
}
