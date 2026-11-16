import type { EditorApi } from "@/src/modules/editor/api/editor-api";

export type ToolbarTarget =
  { kind: "text" } | { kind: "chart"; id: string } | null;

// Reactive blocks carry their own menu, so they get no toolbar.
export function getTarget(api: EditorApi): ToolbarTarget {
  const block = api.getSelectedBlock();

  if (block) {
    return block.type === "chart" ? { kind: "chart", id: block.id } : null;
  }

  return api.hasTextSelection() ? { kind: "text" } : null;
}
