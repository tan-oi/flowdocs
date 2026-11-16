import StarterKit from "@tiptap/starter-kit";
import UniqueID from "@tiptap/extension-unique-id";
import { ChartNode } from "./nodes/chart/chart-node";
import { ReactiveNode } from "./nodes/reactive/reactive-node";
import { SourceHighlight } from "./nodes/reactive/source-highlight";
import { GenerateNode } from "./nodes/generate/generate-node";
import {
  SuggestDelete,
  SuggestInsert,
} from "./nodes/suggestion/suggestion-marks";

export const editorExtensions = [
  StarterKit,
  ReactiveNode,
  ChartNode,
  GenerateNode,
  SuggestInsert,
  SuggestDelete,
  SourceHighlight,
  UniqueID.configure({ types: "all" }),
];
