import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  NodeViewWrapper,
  useEditorState,
  type ReactNodeViewProps,
} from "@tiptap/react";
import type { Editor } from "@tiptap/core";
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
import { useBlockStatus } from "@/src/modules/reactivity/block-status-context";
import {
  ReactiveIssueBar,
  ReactiveIssueHover,
  SQUIGGLE,
  type Issue,
} from "./reactive-issue";
import { ReactiveMenu, type SourceChip } from "./reactive-menu";
import { ReactiveOutput } from "./reactive-output";
import { ReactivePebble } from "./reactive-pebble";
import { BlockPrompt } from "../shared/block-prompt";
import { moveCaret } from "../shared/move-caret";
import { refreshBlock } from "./refresh-block";
import { highlightSources } from "./source-highlight";

type State = "asking" | "waiting" | "done" | "failed" | "lost";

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

  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const blockStatus = useBlockStatus();
  const readStatus = () => blockStatus.statusOf(id);
  const engineStatus = useSyncExternalStore(
    blockStatus.subscribe,
    readStatus,
    readStatus,
  );
  const busy = running || engineStatus === "in-flight";
  const { chips, lost: lostSources } = useSources(editor, dependencies);
  const state = getState({
    prompt,
    output,
    running: busy,
    failed: failed || engineStatus === "failed",
    lost: lostSources.length > 0,
  });

  const askAgent = async () => {
    setRunning(true);
    setFailed(false);
    try {
      await startReactive(api, id);
    } catch (error) {
      setFailed(true);
      toast.error("Couldn't write this block", {
        detail: messageOf(error),
        action: { label: "Retry", run: askAgent },
      });
    } finally {
      setRunning(false);
    }
  };

  const acceptInput = (text: string) => {
    const pos = getPos();
    if (typeof pos !== "number") return;
    updateAttributes({ prompt: text });
    moveCaret(editor, pos + node.nodeSize);
    askAgent();
  };

  const cancel = (refocus: boolean) => {
    const pos = getPos();
    if (typeof pos !== "number") return;
    deleteNode();
    if (refocus) moveCaret(editor, pos);
  };

  const liveSources = chips.filter((chip) => !chip.lost).map(({ id }) => id);
  const regenerate =
    liveSources.length > 0
      ? () => {
          setFailed(false);
          void refreshBlock(blockStatus.refresh, id);
        }
      : askAgent;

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

  const draw = () => {
    switch (state) {
      case "asking":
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

      case "waiting":
        return (
          <>
            {greyPrompt}
            {isChart && <ReactiveOutput format="chart" output="" loading />}
          </>
        );

      case "done":
        return <ReactiveOutput key={output} format={format} output={output} />;

      case "failed":
      case "lost": {
        const issue: Issue =
          state === "lost"
            ? {
                kind: "lost",
                lost: lostSources,
                someLeft: liveSources.length > 0,
              }
            : { kind: "failed", hasOutput: Boolean(output) };
        const issueProps = {
          issue,
          busy,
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
          <>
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
          </>
        );
      }
    }
  };

  return (
    <NodeViewWrapper
      contentEditable={false}
      className={cn("group relative", chartShown && "my-10")}
    >
      <ReactivePebble
        state={
          busy || state === "waiting"
            ? "working"
            : state === "failed" || state === "lost"
              ? "failed"
              : "here"
        }
        className={cn("-left-6", isChart && output ? "top-0.5" : "top-2")}
        onHover={(hovering) => highlight(hovering ? liveSources : [])}
      />
      {state !== "asking" && (
        <ReactiveMenu
          busy={busy}
          prompt={prompt}
          sources={chips}
          onRegenerate={regenerate}
          onOpenSource={(sourceId) => api.focusBlock(sourceId)}
          onDelete={deleteNode}
          onHighlight={highlight}
        />
      )}
      {draw()}
    </NodeViewWrapper>
  );
}

// Checked top to bottom; the first match wins. A run in progress hides an old failure or lost source.
function getState({
  prompt,
  output,
  running,
  failed,
  lost,
}: {
  prompt: string;
  output: string;
  running: boolean;
  failed: boolean;
  lost: boolean;
}): State {
  if (!prompt) return "asking";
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
        textById.set(
          childId,
          child.type.name === "reactive"
            ? reactiveText(child.attrs)
            : child.type.name === "chart"
              ? describeChart(child.attrs.spec).split("\n")[0]
              : acceptedText(child),
        );
      });

      const local = dependencies.filter((dep) => !dep.external);
      const chips: SourceChip[] = local.map((dep) => {
        const text = textById.get(dep.sourceId);
        return {
          id: dep.sourceId,
          label: shorten(text?.trim() ? text : dep.lastUsedText),
          lost: !text?.trim(),
        };
      });
      const lost = local.filter((dep) => !textById.get(dep.sourceId)?.trim());
      return { chips, lost };
    },
  });
}

function reactiveText(attrs: Record<string, unknown>): string {
  if (attrs.format === "chart")
    return describeChart(attrs.output) && "Reactive chart";
  return String(attrs.output || "");
}

function shorten(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "Empty block";
  const head = words.slice(0, 4).join(" ");
  return words.length > 4 ? `${head}…` : head;
}
