import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { GenerateView } from "./generate-view";
export const GenerateNode = Node.create({
  name: "generate",
  group: "block",
  atom: true,

  addAttributes() {
    return {
      prompt: { default: "", rendered: false },
      pending: { default: null, rendered: false },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-generate]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-generate": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(GenerateView);
  },
});
