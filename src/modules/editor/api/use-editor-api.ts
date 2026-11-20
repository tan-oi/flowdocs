"use client";

import { useMemo } from "react";
import { useEditor, type Content } from "@tiptap/react";
import type { DocumentRepository } from "@/src/modules/documents/document-repository/document.repository";
import { editorExtensions } from "@/src/modules/editor/extensions";
import { SlashCommand } from "@/src/modules/editor/slash-menu/slash-command";
import { EditorApi } from "./editor-api";

export function useEditorApi(repo: DocumentRepository): EditorApi | null {
  const editor = useEditor({
    extensions: [...editorExtensions, SlashCommand],
    content: repo.content as Content,
    immediatelyRender: false,
    // ProseMirror attrs have a null prototype, which server actions silently drop; this makes them plain objects.
    onUpdate: ({ editor }) => {
      if (!editor.isInitialized) return;
      repo.updateState(JSON.parse(JSON.stringify(editor.getJSON())));
    },
  });
  return useMemo(() => (editor ? new EditorApi(editor) : null), [editor]);
}
