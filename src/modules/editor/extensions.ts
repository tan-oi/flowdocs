import StarterKit from "@tiptap/starter-kit";
import UniqueID from "@tiptap/extension-unique-id";
import { ChartNode } from "./nodes/chart/chart-node";

export const editorExtensions = [StarterKit, ChartNode, UniqueID.configure({ types: "all" })];
