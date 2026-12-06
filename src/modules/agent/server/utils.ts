import type { AgentSources } from "./schemas";

// The model sometimes echoes its sources into the text ("sourceIds: [b1, b4]", "(b2)"); readers should never see them.
export function withoutIds(output: string): string {
  return output
    .replace(/^\s*source\s*ids?\s*:.*$/gim, "")
    .replace(/\s*[[(]\s*[br]\d+(?:\s*,\s*[br]\d+)*\s*[\])]/g, "")
    .trim();
}

export function reactiveText(output: string): string {
  return withoutIds(output.replace(/^\s*sources?\s*:.*$/gim, ""));
}

export function cleanText(
  text: string | null,
): { text: string } | { error: string } {
  const cleaned = withoutIds(text ?? "");
  if (!cleaned) return { error: "The text is empty." };
  if (/\n/.test(cleaned))
    return {
      error:
        "The text has a line break. One block is one paragraph or one heading: split it into several blocks.",
    };
  return { text: cleaned };
}

export function toSourceIds(
  { blockIds, reactiveId }: AgentSources,
  toId: (alias: string) => string | null,
): { ids: string[] } | { error: string } {
  const aliases = reactiveId ? [...blockIds, reactiveId] : blockIds;
  const unknown = aliases.filter((alias) => !toId(alias));
  if (unknown.length > 0)
    return {
      error: `These sources are not in the document: ${unknown.join(", ")}.`,
    };
  return { ids: [...new Set(aliases.map((alias) => toId(alias)!))] };
}
