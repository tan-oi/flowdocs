import { useState } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { RefreshCw, Trash2 } from "lucide-react";
import { SaveDot } from "@/components/flow/save-dot";
import { Button } from "@/components/ui/button";
import { runGenerateBlock } from "@/src/modules/agent/start";
import { useEditorApiContext } from "../../api/editor-api-context";
import { BlockPrompt } from "../shared/block-prompt";
import { moveCaret } from "../shared/move-caret";

export function GenerateView({
  node,
  editor,
  getPos,
  deleteNode,
}: ReactNodeViewProps) {
  const api = useEditorApiContext();
  const id: string = node.attrs.id;
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");

  const write = async (text: string) => {
    setError("");
    try {
      await runGenerateBlock(api, id, text);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again.",
      );
    }
  };

  const acceptInput = (text: string) => {
    const pos = getPos();
    if (typeof pos !== "number") return;
    setPrompt(text);
    moveCaret(editor, pos + node.nodeSize);
    write(text);
  };

  const cancel = (refocus: boolean) => {
    const pos = getPos();
    if (typeof pos !== "number") return;
    deleteNode();
    if (refocus) moveCaret(editor, pos);
  };

  if (!prompt) {
    return (
      <NodeViewWrapper contentEditable={false}>
        <BlockPrompt
          autoFocus={editor.isFocused}
          example="Write an intro on pricing"
          submitLabel="write"
          ariaLabel="What to write"
          onSubmit={acceptInput}
          onCancel={cancel}
        />
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper contentEditable={false} className="relative">
      <SaveDot state={error ? "failed" : "working"} className="top-2 -left-7" />
      <p className="text-quiet">{prompt}</p>
      {error && (
        <div className="mt-1 flex items-center gap-1 text-sm text-quiet">
          <span className="mr-1">{error}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Try again"
            onClick={() => void write(prompt)}
            className="text-quiet hover:text-foreground"
          >
            <RefreshCw />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Remove"
            onClick={deleteNode}
            className="text-quiet hover:text-foreground"
          >
            <Trash2 />
          </Button>
        </div>
      )}
    </NodeViewWrapper>
  );
}
