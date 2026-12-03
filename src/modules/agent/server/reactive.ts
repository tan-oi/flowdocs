import type { ReactiveFormat } from "../../editor/api/types";
import { ask } from "./agent";
import { aliasDoc, type DocBlock } from "./alias-doc";
import { describePrevious, toChartOutput } from "./chart";
import { reactiveText } from "./utils";
import {
  CHART_RULE,
  NEW_CHART_RULE,
  refreshReactiveMessage,
  SAME_CHART_RULE,
  writeReactiveMessage,
} from "./prompts";
import {
  reactiveChartSchema,
  reactiveTextSchema,
  refreshChartSchema,
  refreshTextSchema,
  type AgentSources,
} from "./schemas";
import type { Access, ReactiveResult, RefreshResult } from "./types";

export async function writeReactive(
  access: Access,
  prompt: string,
  format: ReactiveFormat,
  snapshot: DocBlock[],
): Promise<ReactiveResult> {
  const { doc, toId } = aliasDoc(snapshot);
  const message = writeReactiveMessage(prompt, doc);
  const toIds = ({ blockIds, reactiveId }: AgentSources) => {
    const aliases = reactiveId ? [...blockIds, reactiveId] : blockIds;
    return [...new Set(aliases.flatMap((alias) => toId(alias) ?? []))];
  };

  if (format === "text") {
    const { output, sources } = await ask(access, message, reactiveTextSchema);
    return { output: reactiveText(output), sourceIds: toIds(sources) };
  }

  const { chart, missing, sources } = await ask(
    access,
    `${message}\n${CHART_RULE}\n${NEW_CHART_RULE}`,
    reactiveChartSchema,
    "medium",
  );
  return {
    output: toChartOutput(chart, missing),
    sourceIds: toIds(sources),
  };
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
