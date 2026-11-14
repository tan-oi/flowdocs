"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EditorApi } from "@/src/modules/editor/api/editor-api";

export function SuggestionBar({
  editor,
  api,
}: {
  editor: Editor;
  api: EditorApi;
}) {
  const count = useEditorState({
    editor,
    selector: () => api.countSuggestions(),
  });
  if (!count) return null;

  return (
    <div
      role="region"
      aria-label="Suggested edits"
      className="fixed bottom-20 left-1/2 z-40 flex h-10 -translate-x-1/2 items-center gap-1 rounded-full bg-popover pr-1.5 pl-4 shadow-popover"
    >
      <span className="mr-2 text-[13px] whitespace-nowrap text-foreground">
        {count === 1 ? "1 suggested edit" : `${count} suggested edits`}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="rounded-full text-quiet hover:text-foreground"
        onClick={() => api.resolveSuggestions(false)}
      >
        <X />
        Reject
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="rounded-full bg-orange-soft text-primary hover:bg-primary/20 hover:text-primary"
        onClick={() => api.resolveSuggestions(true)}
      >
        <Check />
        Accept
      </Button>
    </div>
  );
}
