import { Extension, type Editor } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

const key = new PluginKey<DecorationSet>("sourceHighlight");
const LIT = "rounded-md bg-orange-soft shadow-[0_0_0_6px_var(--orange-soft)]";

export const SourceHighlight = Extension.create({
  name: "sourceHighlight",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            const ids: string[] | undefined = tr.getMeta(key);
            if (ids === undefined) return set.map(tr.mapping, tr.doc);
            if (ids.length === 0) return DecorationSet.empty;
            const wanted = new Set(ids);
            const lit: Decoration[] = [];
            tr.doc.descendants((node, pos) => {
              if (!wanted.has(node.attrs.id)) return;
              lit.push(
                Decoration.node(pos, pos + node.nodeSize, { class: LIT })
              );
              return false;
            });
            return DecorationSet.create(tr.doc, lit);
          },
        },
        props: {
          decorations: (state) => key.getState(state),
        },
      }),
    ];
  },
});

export function highlightSources(editor: Editor, ids: string[]) {
  if (editor.isDestroyed) return;
  editor.view.dispatch(editor.state.tr.setMeta(key, ids));
}
