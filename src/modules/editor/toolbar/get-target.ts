import type { EditorApi } from "@/src/modules/editor/api/editor-api";
import type { ReactiveFormat } from "@/src/modules/editor/api/types";

export type ToolbarTarget =
  | { kind: "text" }
  | { kind: "chart"; id: string }
  | { kind: "reactive"; id: string; format: ReactiveFormat }
  | null;

export function getTarget(api: EditorApi): ToolbarTarget {
  const block = api.getSelectedBlock();

  if (block) {
    if (block.type === "chart") return { kind: "chart", id: block.id };
    // A reactive block still asking for its prompt has nothing to act on yet.
    if (block.type === "reactive" && block.attrs.prompt) {
      return {
        kind: "reactive",
        id: block.id,
        format: block.attrs.format as ReactiveFormat,
      };
    }
    return null;
  }

  return api.hasTextSelection() ? { kind: "text" } : null;
}
