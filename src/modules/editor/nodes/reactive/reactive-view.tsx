import { useState, useSyncExternalStore } from "react";
import {
  NodeViewWrapper,
  useEditorState,
  type ReactNodeViewProps,
} from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import { SaveDot } from "@/components/flow/save-dot";
import { cn } from "@/lib/utils";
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
import { ReactiveOutput } from "./reactive-output";
import { BlockPrompt } from "../shared/block-prompt";
import { moveCaret } from "../shared/move-caret";
import { ReactiveTools } from "./reactive-tools";

type State = "asking" | "waiting" | "done" | "failed" | "lost";

export function ReactiveView({
  node,
  editor,
  getPos,
  selected,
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
  const lostSources = useLostSources(editor, dependencies);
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
    } catch {
      setFailed(true);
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
            <ReactiveTools
              selected={selected}
              running={busy}
              onDelete={deleteNode}
            />
            {greyPrompt}
            {isChart && <ReactiveOutput format="chart" output="" loading />}
          </>
        );

      case "done":
        return (
          <>
            <ReactiveTools
              selected={selected}
              running={busy}
              onRegenerate={askAgent}
              onDelete={deleteNode}
            />
            <ReactiveOutput key={output} format={format} output={output} />
          </>
        );

      case "failed":
      case "lost": {
        const issue: Issue =
          state === "lost"
            ? { kind: "lost", lost: lostSources }
            : { kind: "failed", hasOutput: Boolean(output) };
        const issueProps = {
          issue,
          busy,
          onRegenerate: askAgent,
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
    }
  };

  return (
    <NodeViewWrapper
      contentEditable={false}
      className={cn("group relative", chartShown && "my-10")}
    >
      <SaveDot
        state={
          busy || state === "waiting"
            ? "working"
            : state === "failed" || state === "lost"
              ? "failed"
              : "here"
        }
        className={cn(
          "-left-7 opacity-30 transition-opacity group-hover:opacity-100",
          isChart && output ? "top-0.5" : "top-2",
          (state !== "done" || busy || selected) && "opacity-100",
        )}
      />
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
  if (!output) return "waiting";
  return "done";
}

// The dependencies whose source block is no longer in the document. Works for every update or change in the editor.
// NOTE : HAS TO BE EDITED INTO SMTH BETTER
function useLostSources(editor: Editor, dependencies: Dependency[]) {
  return useEditorState({
    editor,
    selector: ({ editor }) => {
      const ids = new Set<string>();
      editor.state.doc.descendants((child) => {
        if (child.attrs.id) ids.add(child.attrs.id);
      });
      return dependencies.filter(
        (dependency) => !dependency.external && !ids.has(dependency.sourceId),
      );
    },
  });
}
