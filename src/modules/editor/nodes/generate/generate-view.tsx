import { useState } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { RefreshCw, Trash2 } from "lucide-react";
import { SaveDot } from "@/components/flow/save-dot";
import { Button } from "@/components/ui/button";
import { runGenerateBlock } from "@/src/modules/agent/start";
import type { Pending } from "@/src/modules/agent/server/types";
import { useEditorApiContext } from "../../api/editor-api-context";
import { AgentQuestion } from "../shared/agent-question";
import { AgentStep } from "../shared/agent-step";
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
  // Kept on the block until the run finishes, so the question survives a reload.
  const pending: Pending | null = node.attrs.pending;
  const [prompt, setPrompt] = useState<string>(node.attrs.prompt);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState("");
  // The question card opens by itself only when the question has just arrived.
  const [justAsked, setJustAsked] = useState(false);

  const write = async (text: string, answer?: string) => {
    setError("");
    setStep("");
    setRunning(true);
    try {
      const answers =
        pending && answer
          ? [...pending.answers, { question: pending.question, answer }]
          : [];
      const question = await runGenerateBlock(api, id, text, setStep, answers);
      if (question) {
        api.setPending(id, { prompt: text, pending: { question, answers } });
        setJustAsked(true);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again.",
      );
    } finally {
      setRunning(false);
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

  if (pending && !running) {
    return (
      <NodeViewWrapper contentEditable={false} className="relative">
        <p className="text-quiet">{prompt}</p>
        <AgentQuestion
          key={pending.question}
          question={pending.question}
          error={error}
          defaultOpen={justAsked || Boolean(error)}
          onAnswer={(answer) => void write(prompt, answer)}
        />
      </NodeViewWrapper>
    );
  }

  // Nothing running and no question: never leave the block on "working".
  const problem = error || (running ? "" : "Couldn't finish. Try again.");

  return (
    <NodeViewWrapper contentEditable={false} className="relative">
      <SaveDot
        state={problem ? "failed" : "working"}
        className="top-2 -left-7"
      />
      <p className="text-quiet">
        {prompt}
        {!problem && <AgentStep text={step} />}
      </p>
      {problem && (
        <div className="mt-1 flex items-center gap-1 text-sm text-quiet">
          <span className="mr-1">{problem}</span>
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
