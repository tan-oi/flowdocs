import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ReactiveView } from "./reactive-view";

export const ReactiveNode = Node.create({
  name: "reactive",
  group: "block",
  atom: true,

  addAttributes() {
    return {
      prompt: {
        default: "",
      },
      format: {
        default: "text",
      },
      output: {
        default: "",
      },
      dependencies: {
        default: [],
      },
      pending: {
        default: null,
        rendered: false,
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[reactive-component]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "reactive-component": "" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ReactiveView);
  },
});
