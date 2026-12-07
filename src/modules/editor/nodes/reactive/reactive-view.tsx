import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  NodeViewWrapper,
  useEditorState,
  type ReactNodeViewProps,
} from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { messageOf, toast } from "@/components/flow/toast";
import { cn } from "@/lib/utils";
import { describeChart } from "@/src/modules/editor/api/describe-chart";
import { acceptedText } from "@/src/modules/editor/api/normalize";
import { useEditorApiContext } from "@/src/modules/editor/api/editor-api-context";
import type {
  Dependency,
  ReactiveFormat,
} from "@/src/modules/editor/api/types";
import { startReactive } from "@/src/modules/agent/start";
import type { Pending } from "@/src/modules/agent/server/types";
import { useBlockStatus } from "@/src/modules/reactivity/block-status-context";
import {
  ReactiveIssueBar,
  ReactiveIssueHover,
  SQUIGGLE,
  type Issue,
} from "./reactive-issue";
import { ReactiveMenu, type SourceChip } from "./reactive-menu";
import { ReactiveOutput } from "./reactive-output";
import { AgentQuestion } from "../shared/agent-question";
import { BlockPrompt } from "../shared/block-prompt";
import { moveCaret } from "../shared/move-caret";
import { refreshBlock } from "./refresh-block";
import { highlightSources } from "./source-highlight";
import { useRotatingWord } from "./use-rotating-word";

type State = "asking" | "question" | "waiting" | "done" | "failed" | "lost";

export function ReactiveView({
  node,
  editor,
  getPos,
  updateAttributes,
  deleteNode,
}: ReactNodeViewProps) {
  const api = useEditorApiContext();
  const id: string = node.attrs.id;
  const prompt: string = node.attrs.prompt;
  const output: string = node.attrs.output;
  const format: ReactiveFormat = node.attrs.format;
  const dependencies: Dependency[] = node.attrs.dependencies;
  // Kept on the block until the run finishes, so the question survives a reload.
  const pending: Pending | null = node.attrs.pending;

  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState("");
  // The question card opens by itself only when the question has just arrived.
  const [justAsked, setJustAsked] = useState(false);
  const blockStatus = useBlockStatus();
  const readStatus = () => blockStatus.statusOf(id);
  const engineStatus = useSyncExternalStore(
    blockStatus.subscribe,
    readStatus,
    readStatus,
  );
  const busy = running || engineStatus === "in-flight";
  const refreshWord = useRotatingWord(engineStatus === "in-flight");
  const busyLabel = running ? step || "Starting" : refreshWord;
  const { sources, lost: lostSources } = useSources(editor, dependencies);
  const state = getState({
    prompt,
    output,
    asked: pending !== null,
    running: busy,
    failed: failed || engineStatus === "failed",
    lost: lostSources.length > 0,
  });

  const askAgent = async (answer?: string) => {
    setRunning(true);
    setFailed(false);
    setStep("");
    try {
      const answers =
        pending && answer
          ? [...pending.answers, { question: pending.question, answer }]
          : [];
      const question = await startReactive(api, id, setStep, answers);
      if (question) {
        api.setPending(id, { pending: { question, answers } });
        setJustAsked(true);
      }
    } catch (error) {
      setFailed(true);
      toast.error("Couldn't write this block", {
        detail: messageOf(error),
        // After an answer, the question box stays open and is the way to retry.
        action: answer ? undefined : { label: "Retry", run: () => askAgent() },
      });
    } finally {
      setRunning(false);
    }
  };

  const acceptInput = (text: string) => {
    const pos = getPos();
    if (typeof pos !== "number") return;
    updateAttributes({ prompt: text, pending: null });
    moveCaret(editor, pos + node.nodeSize);
    askAgent();
  };

  const cancel = (refocus: boolean) => {
    const pos = getPos();
    if (typeof pos !== "number") return;
    deleteNode();
    if (refocus) moveCaret(editor, pos);
  };

  const liveSources = sources
    .filter((source) => !source.lost)
    .map(({ id }) => id);
  const regenerate =
    liveSources.length > 0
      ? () => {
          setFailed(false);
          void refreshBlock(blockStatus.refresh, id);
        }
      : () => void askAgent();

  const lighting = useRef(false);
  const highlight = (ids: string[]) => {
    lighting.current = ids.length > 0;
    highlightSources(editor, ids);
  };
  useEffect(
    () => () => {
      if (lighting.current) queueMicrotask(() => highlightSources(editor, []));
    },
    [editor],
  );

  const isChart = format === "chart";
  const chartShown = isChart && (Boolean(output) || state === "waiting");
  const greyPrompt = <p className="text-quiet">{prompt}</p>;

  const issue: Issue | null =
    state === "lost"
      ? { kind: "lost", lost: lostSources, someLeft: liveSources.length > 0 }
      : state === "failed"
        ? { kind: "failed", hasOutput: Boolean(output) }
        : null;

  const draw = () => {
    if (issue) {
      const issueProps = {
        issue,
        onRegenerate: regenerate,
        onDelete: deleteNode,
      };
      if (isChart && output) {
        return (
          <>
            <div className="opacity-30">
              <ReactiveOutput format="chart" output={output} />
            </div>
            <ReactiveIssueBar {...issueProps} />
          </>
        );
      }
      return (
        <ReactiveIssueHover {...issueProps}>
          {output ? (
            <ReactiveOutput
              format="text"
              output={output}
              className={SQUIGGLE}
            />
          ) : (
            <p className={cn("text-quiet", SQUIGGLE)}>{prompt}</p>
          )}
        </ReactiveIssueHover>
      );
    }

    if (state === "asking") {
      return (
        <BlockPrompt
          autoFocus={editor.isFocused}
          example="Summarize the key points above"
          submitLabel="create"
          ariaLabel="Instruction for this reactive block"
          onSubmit={acceptInput}
          onCancel={cancel}
        />
      );
    }

    if (state === "question") return greyPrompt;

    if (state === "waiting") {
      return (
        <>
          {greyPrompt}
          {isChart && <ReactiveOutput format="chart" output="" loading />}
        </>
      );
    }

    return (
      <ReactiveOutput
        key={output}
        format={format}
        output={output}
        className={cn(busy && "text-quiet")}
      />
    );
  };

  return (
    <NodeViewWrapper
      contentEditable={false}
      className={cn("group relative", chartShown && "my-10")}
    >
      {draw()}
      {state === "question" && pending && (
        <AgentQuestion
          key={pending.question}
          question={pending.question}
          defaultOpen={justAsked}
          isChart={chartShown}
          onAnswer={(answer) => void askAgent(answer)}
        />
      )}
      {state !== "asking" && state !== "question" && (
        <ReactiveMenu
          busy={busy}
          busyLabel={busyLabel}
          issue={issue}
          isChart={chartShown}
          prompt={prompt}
          sources={sources}
          live={liveSources}
          onRegenerate={regenerate}
          onOpenSource={(sourceId) => api.focusBlock(sourceId)}
          onDelete={deleteNode}
          onHighlight={highlight}
        />
      )}
    </NodeViewWrapper>
  );
}

// Checked top to bottom; the first match wins. A run in progress hides an old failure or lost source.
function getState({
  prompt,
  output,
  asked,
  running,
  failed,
  lost,
}: {
  prompt: string;
  output: string;
  asked: boolean;
  running: boolean;
  failed: boolean;
  lost: boolean;
}): State {
  if (!prompt) return "asking";
  if (asked && !running) return "question";
  if (lost && !running) return "lost";
  if (failed && !running) return "failed";
  // No output and nothing running means the first run was cut short (a reload mid-generation).
  if (!output) return running ? "waiting" : "failed";
  return "done";
}

function useSources(editor: Editor, dependencies: Dependency[]) {
  return useEditorState({
    editor,
    selector: ({ editor }) => {
      const wanted = new Set(dependencies.map((dep) => dep.sourceId));
      const textById = new Map<string, string>();
      editor.state.doc.descendants((child) => {
        const childId: string | undefined = child.attrs.id;
        if (!childId || !wanted.has(childId)) return;
        textById.set(childId, sourceText(child));
      });

      const local = dependencies.filter((dep) => !dep.external);
      const sources: SourceChip[] = local.map((dep) => {
        const text = textById.get(dep.sourceId)?.trim();
        return {
          id: dep.sourceId,
          label: shorten(text || dep.lastUsedText),
          lost: !text,
        };
      });
      const lost = local.filter((_, i) => sources[i].lost);
      return { sources, lost };
    },
  });
}

function sourceText(node: Node): string {
  if (node.type.name === "reactive") return reactiveText(node.attrs);
  if (node.type.name === "chart")
    return describeChart(node.attrs.spec).split("\n")[0];
  return acceptedText(node);
}

function reactiveText(attrs: Record<string, unknown>): string {
  if (attrs.format === "chart")
    return describeChart(attrs.output) ? "Reactive chart" : "";
  return String(attrs.output || "");
}

function shorten(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "Empty block";
  const head = words.slice(0, 4).join(" ");
  return words.length > 4 ? `${head}…` : head;
}
