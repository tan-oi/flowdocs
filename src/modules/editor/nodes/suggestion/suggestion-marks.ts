import { Mark, mergeAttributes } from "@tiptap/core";
import {
  SUGGEST_DELETE,
  SUGGEST_INSERT,
} from "@/src/modules/editor/api/suggestions";

export const SuggestInsert = Mark.create({
  name: SUGGEST_INSERT,
  inclusive: false,

  parseHTML() {
    return [{ tag: "ins[data-suggestion]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "ins",
      mergeAttributes(HTMLAttributes, {
        "data-suggestion": "",
        class: "rounded-[3px] bg-orange-soft text-foreground no-underline",
      }),
      0,
    ];
  },
});

export const SuggestDelete = Mark.create({
  name: SUGGEST_DELETE,
  inclusive: false,

  parseHTML() {
    return [{ tag: "del[data-suggestion]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "del",
      mergeAttributes(HTMLAttributes, {
        "data-suggestion": "",
        class: "text-quiet line-through decoration-error/70",
      }),
      0,
    ];
  },
});
