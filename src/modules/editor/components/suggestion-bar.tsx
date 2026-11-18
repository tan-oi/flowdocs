"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { EditorApi } from "@/src/modules/editor/api/editor-api";

export function SuggestionBar({
  editor,
  api,
}: {
  editor: Editor;
  api: EditorApi;
}) {
  const ids = useEditorState({
    editor,
    selector: () => api.suggestedBlockIds(),
  });
  const [index, setIndex] = useState(0);
  if (ids.length === 0) return null;

  const at = Math.min(index, ids.length - 1);
  const many = ids.length > 1;

  const step = (to: number) => {
    setIndex(to);
    api.focusBlock(ids[to]);
  };

  const resolve = (accept: boolean) => {
    const next = ids[at + 1] ?? ids[at - 1];
    api.resolveSuggestions(accept, ids[at]);
    if (next) api.focusBlock(next);
  };

  return (
    <div
      role="region"
      aria-label="Suggested edits"
      className="fixed bottom-20 left-1/2 z-40 flex h-10 -translate-x-1/2 items-center gap-1 rounded-full bg-popover px-1.5 shadow-popover"
    >
      {many && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous suggested edit"
          className="rounded-full text-quiet hover:text-foreground"
          disabled={at === 0}
          onClick={() => step(at - 1)}
        >
          <ChevronLeft />
        </Button>
      )}
      <span className="mx-2 text-[13px] whitespace-nowrap text-foreground tabular-nums">
        {many ? `${at + 1} of ${ids.length}` : "1 suggested edit"}
      </span>
      {many && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next suggested edit"
          className="rounded-full text-quiet hover:text-foreground"
          disabled={at === ids.length - 1}
          onClick={() => step(at + 1)}
        >
          <ChevronRight />
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="rounded-full text-quiet hover:text-foreground"
        onClick={() => resolve(false)}
      >
        <X />
        Reject
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="rounded-full bg-orange-soft text-primary hover:bg-primary/20 hover:text-primary"
        onClick={() => resolve(true)}
      >
        <Check />
        Accept
      </Button>
      {many && (
        <>
          <Separator orientation="vertical" className="my-2" />
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full text-quiet hover:text-foreground"
            onClick={() => api.resolveSuggestions(true)}
          >
            Accept all
          </Button>
        </>
      )}
    </div>
  );
}
