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

// Rule 3 lives in the shape: any number of normal blocks (b ids) plus at most one reactive block (an r id).
const sourcesSchema = z.object({
  blockIds: z.array(z.string().regex(/^b\d+$/)),
  reactiveId: z
    .string()
    .regex(/^r\d+$/)
    .nullable(),
});

const reactiveTextSchema = z.object({
  output: z.string(),
  sources: sourcesSchema,
});

// A slim chart shape for the AI; ids, version and options are filled in by us, so it can't get them wrong.
const reactiveChartSchema = z.object({
  sources: sourcesSchema,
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
  instructions:
    "You write new content for a document. Never mention block ids (like b2 or r1) or list your sources in the text you write.",
  model: "openrouter/deepseek/deepseek-v4.1-flash",
});

const refreshTextSchema = reactiveTextSchema.omit({ sources: true });
const refreshChartSchema = reactiveChartSchema.omit({ sources: true });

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
    `Base the content only on the document. In sources, list the normal blocks you used in blockIds (b ids, like b2), ` +
    `and set reactiveId to the one reactive block you used (an r id, like r1), or null. Use at most one reactive block.`;
  const toIds = ({ blockIds, reactiveId }: z.infer<typeof sourcesSchema>) => {
    const aliases = reactiveId ? [...blockIds, reactiveId] : blockIds;
    return [...new Set(aliases.flatMap((alias) => toId(alias) ?? []))];
  };

  if (format === "text") {
    const { output, sources } = await ask(message, reactiveTextSchema);
    const text = withoutIds(output);
    if (!text) throw new Error("The agent returned no text");
    return { output: text, sourceIds: toIds(sources) };
  }

  const { chart, sources } = await ask(message, reactiveChartSchema, "medium");
  return { output: toChartOutput(chart), sourceIds: toIds(sources) };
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
    const text = withoutIds(output);
    if (!text) throw new Error("The agent returned no text");
    return { output: text };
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

// The model sometimes echoes its sources into the text ("sourceIds: [b1, b4]", "(b2)"); readers should never see them.
function withoutIds(output: string): string {
  return output
    .replace(/^\s*source\s*ids?\s*:.*$/gim, "")
    .replace(/\s*[[(]\s*[br]\d+(?:\s*,\s*[br]\d+)*\s*[\])]/g, "")
    .trim();
}
