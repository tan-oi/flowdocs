import { Agent } from "@mastra/core/agent";
import { z } from "zod";
import { ChartSpecSchema } from "../../charts/spec";
import type { ReactiveFormat } from "../../editor/api/types";
import { aliasDoc, type DocBlock } from "./alias-doc";

const insertSchema = z.object({
  blocks: z
    .array(
      z.object({
        type: z.enum(["heading", "paragraph"]),
        text: z.string(),
      })
    )
    .min(1)
    .max(5),
});

const reactiveTextSchema = z.object({
  output: z.string(),
  sourceIds: z.array(z.string()),
});

// A slim chart shape for the AI; ids, version and options are filled in by us, so it can't get them wrong.
const reactiveChartSchema = z.object({
  sourceIds: z.array(z.string()),
  chart: z.object({
    type: z.enum(["bar", "line", "donut"]),
    series: z
      .array(z.object({ label: z.string() }))
      .min(1)
      .max(5),
    rows: z
      .array(z.object({ label: z.string(), values: z.array(z.number()) }))
      .min(1)
      .max(20),
  }),
});

const agent = new Agent({
  id: "flowdocs-agent",
  name: "FlowDocs agent",
  instructions: "You write new content for a document.",
  model: "openrouter/deepseek/deepseek-v4.1-flash",
});

const refreshTextSchema = reactiveTextSchema.omit({ sourceIds: true });
const refreshChartSchema = reactiveChartSchema.omit({ sourceIds: true });

export type InsertResult = z.infer<typeof insertSchema>;
export type ReactiveResult = { output: string; sourceIds: string[] };
export type RefreshResult = { output: string };

async function ask<T extends z.ZodType>(
  message: string,
  schema: T,
  effort: "low" | "medium" = "low"
): Promise<z.infer<T>> {
  const result = await agent.generate(message, {
    structuredOutput: { schema },
    providerOptions: { openrouter: { reasoning: { effort } } },
  });
  return result.object as z.infer<T>;
}

export async function writeBlocks(
  prompt: string,
  snapshot: DocBlock[]
): Promise<InsertResult> {
  const { doc } = aliasDoc(snapshot);
  return ask(`Request: ${prompt}\n\nDocument:\n${doc}`, insertSchema);
}

export async function writeReactive(
  prompt: string,
  format: ReactiveFormat,
  snapshot: DocBlock[]
): Promise<ReactiveResult> {
  const { doc, toId } = aliasDoc(snapshot);
  const message =
    `Instruction for a block that keeps itself up to date: ${prompt}\n\n` +
    `Document:\n${doc}\n\n` +
    `Base the content only on the document. In sourceIds, list the ids (like b2) of the blocks you used.`;
  const toIds = (aliases: string[]) => [
    ...new Set(aliases.flatMap((alias) => toId(alias) ?? [])),
  ];

  if (format === "text") {
    const { output, sourceIds } = await ask(message, reactiveTextSchema);
    if (!output.trim()) throw new Error("The agent returned no text");
    return { output, sourceIds: toIds(sourceIds) };
  }

  const { chart, sourceIds } = await ask(
    message,
    reactiveChartSchema,
    "medium"
  );
  return { output: toChartOutput(chart), sourceIds: toIds(sourceIds) };
}

export async function refreshReactive(
  prompt: string,
  format: ReactiveFormat,
  sources: DocBlock[],
  previousOutput: string
): Promise<RefreshResult> {
  const { doc } = aliasDoc(sources);
  const message =
    `Instruction for a block that keeps itself up to date: ${prompt}\n\n` +
    `Its sources, as they are now:\n${doc}\n\n` +
    `What the block said before, written from older versions of those sources:\n${describePrevious(
      format,
      previousOutput
    )}\n\n` +
    `Update it so it matches the sources now. Keep the same form, length and tone, and change only what the new sources require.`;

  if (format === "text") {
    const { output } = await ask(message, refreshTextSchema);
    if (!output.trim()) throw new Error("The agent returned no text");
    return { output };
  }

  const { chart } = await ask(message, refreshChartSchema, "medium");
  return { output: toChartOutput(chart) };
}

type AgentChart = z.infer<typeof reactiveChartSchema>["chart"];

function toChartOutput(chart: AgentChart): string {
  const spec = ChartSpecSchema.safeParse({
    version: 1,
    type: chart.type,
    series: chart.series.map((series, i) => ({
      id: `s${i + 1}`,
      label: series.label,
    })),
    data: chart.rows.map((row, i) => ({
      id: `r${i + 1}`,
      label: row.label,
      values: row.values,
    })),
  });
  if (!spec.success) throw new Error("The agent returned an invalid chart");
  return JSON.stringify(spec.data);
}

function describePrevious(format: ReactiveFormat, output: string): string {
  if (format === "text") return output || "(nothing yet)";
  const spec = ChartSpecSchema.safeParse(
    (() => {
      try {
        return JSON.parse(output);
      } catch {
        return null;
      }
    })()
  );
  if (!spec.success) return "(nothing yet)";
  return JSON.stringify({
    type: spec.data.type,
    series: spec.data.series.map((series) => series.label),
    rows: spec.data.data.map((row) => ({
      label: row.label,
      values: row.values,
    })),
  });
}
