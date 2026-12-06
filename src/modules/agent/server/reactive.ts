import type { ReactiveFormat } from "../../editor/api/types";
import { reactiveAgent, reactiveTools } from "./agents";
import { aliasDoc, type DocBlock } from "./alias-doc";
import { describePrevious, toChartOutput } from "./chart";
import { AgentError } from "./errors";
import { ask, logEmptyRun, runWithTools } from "./run";
import { activeTools } from "./tools/ask-user";
import { reactiveText } from "./utils";
import {
  answersSection,
  CHART_RULE,
  NEW_CHART_RULE,
  REACTIVE_TOOLS_RULE,
  refreshReactiveMessage,
  SAME_CHART_RULE,
  WRITE_CHART_RULE,
  writeReactiveMessage,
} from "./prompts";
import { refreshChartSchema, refreshTextSchema } from "./schemas";
import type {
  Access,
  OnStep,
  ReactiveRun,
  RefreshResult,
  Answer,
  Written,
} from "./types";

const MAX_STEPS = 6;

export async function writeReactive(
  access: Access,
  prompt: string,
  snapshot: DocBlock[],
  onStep: OnStep,
  answers: Answer[] = [],
): Promise<ReactiveRun> {
  const { doc, toId } = aliasDoc(snapshot);
  let result: Written | null = null;
  let question: string | null = null;

  onStep(answers.length > 0 ? "Reading your answer" : "Reading the document");
  const run = await runWithTools(
    reactiveAgent,
    access,
    `${writeReactiveMessage(prompt, doc)}\n${WRITE_CHART_RULE}\n${NEW_CHART_RULE}\n${REACTIVE_TOOLS_RULE}` +
      answersSection(answers),
    {
      onAsk: (asked) => (question = asked),
      toId,
      onSubmit: (written) => (result = written),
    },
    {
      onStep,
      maxSteps: MAX_STEPS,
      activeTools: activeTools(reactiveTools, answers),
      effort: "medium",
      isDone: () => result !== null || question !== null,
    },
  );
  if (result) return result;
  if (question !== null) return { kind: "asked", question };
  logEmptyRun("reactive", run);
  throw new AgentError(
    run.cutOff
      ? "The agent ran out of steps before it finished. Try again."
      : "The agent did not finish this block. Try again.",
  );
}

export async function refreshReactive(
  access: Access,
  prompt: string,
  format: ReactiveFormat,
  sources: DocBlock[],
  previousOutput: string,
): Promise<RefreshResult> {
  const { doc } = aliasDoc(sources);
  const message = refreshReactiveMessage(
    prompt,
    doc,
    describePrevious(format, previousOutput),
  );

  if (format === "text") {
    const { output } = await ask(access, message, refreshTextSchema);
    const text = reactiveText(output);
    if (!text) throw new Error("The agent returned no text");
    return { output: text };
  }

  const { chart, missing } = await ask(
    access,
    `${message}\n${CHART_RULE}\n${SAME_CHART_RULE}`,
    refreshChartSchema,
    "medium",
  );
  return { output: toChartOutput(chart, missing) };
}
