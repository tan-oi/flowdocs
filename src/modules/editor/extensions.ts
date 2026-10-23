import StarterKit from "@tiptap/starter-kit";
import UniqueID from "@tiptap/extension-unique-id";

export const editorExtensions = [StarterKit, UniqueID.configure({ types: "all" })];
