import StarterKit from "@tiptap/starter-kit";
import UniqueID from "@tiptap/extension-unique-id";
import { ChartNode } from "./nodes/chart/chart-node";
import { ReactiveNode } from "./nodes/reactive/reactive-node";

export const editorExtensions = [
  StarterKit,
  ReactiveNode,
  ChartNode,
  UniqueID.configure({ types: "all" }),
];
