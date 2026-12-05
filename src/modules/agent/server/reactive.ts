import { createTool } from "@mastra/core/tools";
import type { ReactiveFormat } from "../../editor/api/types";
import { ask, logEmptyRun, runWithTools } from "./agent";
import { aliasDoc, type DocBlock } from "./alias-doc";
import {
  checkChart,
  describePrevious,
  hasNegative,
  toChartOutput,
} from "./chart";
import { AgentError } from "./errors";
import { askUserTool, calculateTool, MAX_ANSWERS, reported } from "./tools";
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
import {
  reactiveTextSchema,
  refreshChartSchema,
  refreshTextSchema,
  writeChartSchema,
  type AgentSources,
} from "./schemas";
import type {
  Access,
  OnStep,
  ReactiveRun,
  RefreshResult,
  Answer,
} from "./types";

const MAX_STEPS = 6;

type Written = Extract<ReactiveRun, { kind: "done" }>;

// The agent picks the format: submit_text for a sentence, submit_chart for a chart.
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

  const toIds = ({
    blockIds,
    reactiveId,
  }: AgentSources): { ids: string[] } | { error: string } => {
    const aliases = reactiveId ? [...blockIds, reactiveId] : blockIds;
    const unknown = aliases.filter((alias) => !toId(alias));
    if (unknown.length > 0)
      return {
        error: `These sources are not in the document: ${unknown.join(", ")}.`,
      };
    return { ids: [...new Set(aliases.map((alias) => toId(alias)!))] };
  };

  const submitText = createTool({
    id: "submit_text",
    description:
      "Save the finished text for this block. Use it unless the instruction asks for a chart, graph or plot, or compares several numbers.",
    inputSchema: reactiveTextSchema,
    execute: async ({ output, sources }) => {
      const sourceIds = toIds(sources);
      if ("error" in sourceIds)
        return reported(onStep, "", { ok: false, error: sourceIds.error });
      const text = cleanOutput(output);
      if (!text)
        return reported(onStep, "", {
          ok: false,
          error: "The output is empty.",
        });
      result = {
        kind: "done",
        output: text,
        sourceIds: sourceIds.ids,
        format: "text",
      };
      return reported(onStep, "Writing the block", {
        ok: true,
        message: "Saved.",
      });
    },
  });

  const submitChart = createTool({
    id: "submit_chart",
    description:
      "Save the finished chart for this block. Use it when the instruction asks for a chart, graph or plot, or compares several numbers, such as sales by region.",
    inputSchema: writeChartSchema,
    execute: async ({ chart, missing, sources }) => {
      const sourceIds = toIds(sources);
      if ("error" in sourceIds)
        return reported(onStep, "", { ok: false, error: sourceIds.error });
      if (chart && hasNegative(chart))
        return reported(onStep, "", {
          ok: false,
          error:
            "Charts can't show negative numbers. Use submit_text and write these numbers as text instead.",
        });
      if (chart) {
        const checked = checkChart(chart);
        if ("error" in checked)
          return reported(onStep, "", { ok: false, error: checked.error });
      }
      result = {
        kind: "done",
        output: toChartOutput(chart, missing),
        sourceIds: sourceIds.ids,
        format: "chart",
      };
      return reported(onStep, "Drawing the chart", {
        ok: true,
        message: "Saved.",
      });
    },
  });

  onStep(answers.length > 0 ? "Reading your answer" : "Reading the document");
  const run = await runWithTools(
    access,
    `${writeReactiveMessage(prompt, doc)}\n${WRITE_CHART_RULE}\n${NEW_CHART_RULE}\n${REACTIVE_TOOLS_RULE}` +
      answersSection(answers),
    {
      calculate: calculateTool(onStep),
      submit_text: submitText,
      submit_chart: submitChart,
      ...(answers.length < MAX_ANSWERS && {
        ask_user: askUserTool(onStep, (asked) => (question = asked)),
      }),
    },
    {
      maxSteps: MAX_STEPS,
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
    return { output: reactiveText(output) };
  }

  const { chart, missing } = await ask(
    access,
    `${message}\n${CHART_RULE}\n${SAME_CHART_RULE}`,
    refreshChartSchema,
    "medium",
  );
  return { output: toChartOutput(chart, missing) };
}

function cleanOutput(output: string): string | null {
  try {
    return reactiveText(output);
  } catch {
    return null;
  }
}
