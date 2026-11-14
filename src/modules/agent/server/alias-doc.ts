import type { Block } from "../../editor/api/types";

export type DocBlock = Pick<Block, "id" | "type" | "text">;

export const CURSOR_TYPE = "cursor";
export const CURSOR_ALIAS = "here";

export function aliasDoc(snapshot: DocBlock[]) {
  const aliases = new Map<string, string>();
  let reactiveCount = 0;
  let blockCount = 0;
  const doc = snapshot
    .filter((block) => block.type === CURSOR_TYPE || block.text.trim())
    .map((block) => {
      if (block.type === CURSOR_TYPE) {
        aliases.set(CURSOR_ALIAS, block.id);
        return `[${CURSOR_ALIAS}] (the user is writing here)`;
      }
      const alias =
        block.type === "reactive" ? `r${++reactiveCount}` : `b${++blockCount}`;
      aliases.set(alias, block.id);
      return `[${alias}] (${block.type}) ${block.text}`;
    })
    .join("\n");

  return {
    doc: doc || "(empty)",
    toId: (alias: string) => aliases.get(alias) ?? null,
    typeOf: (alias: string) =>
      snapshot.find((block) => block.id === aliases.get(alias))?.type ?? null,
  };
}
