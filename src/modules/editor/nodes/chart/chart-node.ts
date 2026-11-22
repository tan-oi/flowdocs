import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ChartView } from "./chart-view";

export const ChartNode = Node.create({
  name: "chart",
  group: "block",
  atom: true,

  addAttributes() {
    return {
      spec: {
        default: null,
        parseHTML: (element) =>
          JSON.parse(element.getAttribute("data-spec") ?? "null"),
        renderHTML: (attributes) => ({
          "data-spec": JSON.stringify(attributes.spec),
        }),
      },
      suggested: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-suggested"),
        renderHTML: (attributes) =>
          attributes.suggested
            ? { "data-suggested": attributes.suggested }
            : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-chart]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-chart": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ChartView);
  },
});
