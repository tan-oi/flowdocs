import type { Editor } from "@tiptap/core";
import { Selection } from "@tiptap/pm/state";

export function moveCaret(editor: Editor, pos: number) {
  const { state, view } = editor;
  view.dispatch(state.tr.setSelection(Selection.near(state.doc.resolve(pos))));
  view.focus();
}
