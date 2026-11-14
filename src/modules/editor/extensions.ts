import StarterKit from "@tiptap/starter-kit";
import UniqueID from "@tiptap/extension-unique-id";
import { ChartNode } from "./nodes/chart/chart-node";
import { ReactiveNode } from "./nodes/reactive/reactive-node";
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
  UniqueID.configure({ types: "all" }),
];
