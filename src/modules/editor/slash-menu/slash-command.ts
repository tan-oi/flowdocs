import { Extension } from "@tiptap/core";
import { ReactRenderer } from "@tiptap/react";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import { slashItems, type SlashItem } from "./items";
import { SlashMenu, type SlashMenuHandle } from "./slash-menu";

type MenuProps = SuggestionProps<SlashItem, SlashItem>;

function matches(item: SlashItem, query: string) {
  const search = query.toLowerCase();
  return [item.title, ...item.keywords].some((word) =>
    word.toLowerCase().includes(search)
  );
}

export const SlashCommand = Extension.create({
  name: "slashCommand",

  addProseMirrorPlugins() {
    return [
      Suggestion<SlashItem, SlashItem>({
        editor: this.editor,
        char: "/",
        floatingUi: { strategy: "fixed" },
        items: ({ query }) => slashItems.filter((item) => matches(item, query)),
        command: ({ editor, range, props }) => props.run({ editor, range }),
        render: () => {
          let menu: ReactRenderer<SlashMenuHandle, MenuProps> | null = null;
          let unmount: (() => void) | null = null;
          return {
            onStart: (props) => {
              menu = new ReactRenderer(SlashMenu, {
                props,
                editor: props.editor,
                className: "fixed top-0 left-0 z-50",
              });
              unmount = props.mount(menu.element);
            },
            onUpdate: (props) => menu?.updateProps(props),
            onKeyDown: (props) => menu?.ref?.onKeyDown(props) ?? false,
            onExit: () => {
              unmount?.();
              menu?.destroy();
            },
          };
        },
      }),
    ];
  },
});
