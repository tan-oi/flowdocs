import type { Node } from "@tiptap/pm/model";
import { describeChart } from "./describe-chart";
import { hasSuggestion, SUGGEST_INSERT } from "./suggestions";
import type { Block } from "./types";

const WHOLE_BLOCKS = new Set(["orderedList", "bulletList", "blockquote"]);
export function normalize(doc: Node, cursorId?: string): Block[] {
  const blocks: Block[] = [];
  doc.descendants((node) => {
    const id = node.attrs.id as string | undefined;
    if (cursorId && id === cursorId) {
      blocks.push({ id, kind: "text", type: "cursor", text: "" });
      return false;
    }
    if (node.type.name === "reactive" && id) {
      const { format, prompt, output, dependencies } = node.attrs;
      blocks.push({
        id,
        kind: "reactive",
        type: "reactive",
        format,
        prompt,
        output,
        dependencies,
        text: format === "chart" ? describeChart(output) : output,
      });
      return false;
    }
    if (node.type.name === "chart" && id) {
      if (node.attrs.suggested === "insert") return false;
      blocks.push({
        id,
        kind: "text",
        type: "chart",
        text: describeChart(node.attrs.spec),
      });
      return false;
    }
    if (WHOLE_BLOCKS.has(node.type.name) && id) {
      const text = node.textBetween(0, node.content.size, "\n");
      blocks.push({
        id,
        kind: "text",
        type: node.type.name,
        text: text,
      });
      return false;
    }
    if (node.isTextblock && id) {
      blocks.push({
        id,
        kind: "text",
        type: node.type.name,
        text: acceptedText(node),
      });
      return false;
    }
    return true;
  });
  return blocks;
}

// A pending suggestion still reads as the old text, so nothing reacts to it yet.
export function acceptedText(node: Node): string {
  if (!hasSuggestion(node)) return node.textContent;
  let text = "";
  node.forEach((child) => {
    if (!child.marks.some((mark) => mark.type.name === SUGGEST_INSERT))
      text += child.textContent;
  });
  return text;
}
