import { Agent } from "@mastra/core/agent";
import { z } from "zod";
import { ChartSpec, ChartSpecSchema } from "../../charts/spec";
import { emptyChart } from "../../charts/chart-placeholder";
import type { ReactiveFormat } from "../../editor/api/types";
import type { ModelId } from "../models";
import { aliasDoc, CURSOR_ALIAS, type DocBlock } from "./alias-doc";
const chartSchema = z.object({
  type: z
    .enum(["bar", "line", "donut"])
    .describe(
      "If the request names a chart type, use it. Otherwise pick by the data: bar compares categories, line shows change over time, donut shows parts of a whole (one series only).",
    ),
  series: z
    .array(
      z.object({
        label: z.string().describe("1 to 80 characters, never empty."),
      }),
    )
    .min(1)
    .max(5)
    .describe(
      "What is measured, one entry per measure. Example: [Units], or [2024, 2025] to compare two years.",
    ),
  rows: z
    .array(
      z.object({
        label: z
          .string()
          .describe(
            "The category on the axis, e.g. North. 1 to 80 characters, and no two rows share a label.",
          ),
        values: z
          .array(z.number())
          .min(1)
          .max(5)
          .describe(
            "Exactly one number per series, in the same order as series, each 0 or more. Example: [120] for one series, [120, 140] for two.",
          ),
      }),
    )
    .min(1)
    .max(20)
    .describe(
      "One entry per category on the axis. Example: North, South, West.",
    ),
});
const generateSchema = z.object({
  edits: z
    .array(
      z.object({
        kind: z.enum(["insert", "replace", "delete"]),
        after: z
          .string()
          .nullable()
          .describe(
            `insert only: the id of the block the new blocks go after, or "${CURSOR_ALIAS}". Null otherwise.`,
          ),
        blocks: z
          .array(
            z.object({
              type: z
                .enum(["heading", "paragraph", "chart"])
                .describe("What kind of block this is."),
              text: z
                .string()
                .nullable()
                .describe(
                  "heading and paragraph only: the block's text. Null for chart.",
                ),
              chart: chartSchema
                .nullable()
                .describe(
                  "chart only: the chart to draw. Null for heading and paragraph.",
                ),
            }),
          )
          .max(5)
          .describe(
            "insert only: the blocks to write, in order. Empty otherwise.",
          ),
        id: z
          .string()
          .nullable()
          .describe(
            "replace: the id of the one paragraph or heading to rewrite. delete: the id of the one paragraph, heading or chart to remove. Null for insert.",
          ),
        text: z
          .string()
          .nullable()
          .describe(
            "replace only: that block's full new text. Null otherwise.",
          ),
      }),
    )
    .min(1),
});

type GenerateAnswer = z.infer<typeof generateSchema>;
type Edit = GenerateAnswer["edits"][number];
type Aliases = ReturnType<typeof aliasDoc>;

const EDITABLE_BLOCK_TYPES = new Set(["paragraph", "heading"]);
const DELETABLE_BLOCK_TYPES = new Set([...EDITABLE_BLOCK_TYPES, "chart"]);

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

const reactiveChartSchema = z.object({
  sources: sourcesSchema,
  chart: chartSchema
    .nullable()
    .describe(
      "Null when there are no numbers to chart for the instruction, or when any of them is below 0.",
    ),
  missing: z
    .string()
    .nullable()
    .describe(
      "When chart is null, one plain sentence that says what is missing. Null otherwise.",
    ),
});

const INSTRUCTIONS = [
  "You write content for a document editor.",
  'Write plain, specific prose in the document\'s own voice. No preamble ("Here is..."), no sign-off, no markdown headings.',
  "Use only facts from the document or the request. Don't invent numbers, names or dates.",
  "Never mention block ids (like b2 or r1) or list your sources in the text you write.",
].join("\n");

const REACTIVE_RULE =
  "Answer every part of the instruction that the document supports. If it does not contain some or all of what the instruction asks for, say what is missing in one plain sentence. Do only what the instruction asks: do not calculate new figures, such as a total, a difference or a surplus, unless it asks for them. Never describe this block, its layout, or how it updates.";

const CHART_RULE =
  "Chart only numbers the instruction covers. Every number must be stated in the document, or calculated from its numbers when the instruction asks for that. Never guess. Every row has exactly one number for every series. If a series has no numbers at all, leave out that series. If only some rows lack a number, leave out those rows. Never fill a gap with 0. If any number to chart is below 0, set chart to null and say in missing that charts can't show negative numbers. If there are no numbers to chart, set chart to null and say what is missing in missing. When there is a chart, set missing to null and never put notes in labels.";

const NEW_CHART_RULE =
  "For a simple list of numbers, use one series and one row per item.";

const SAME_CHART_RULE = [
  "The chart before is the template. These rules override how you would choose a chart yourself:",
  "1. Use the same type. Never change it, even if another type fits the data better.",
  "2. Except where rule 4 removes one, keep every series and row label exactly as written, in the same order. If the sources rename an item, use the new name in the same place. Never swap series and rows, rename for any other reason, merge, split or regroup them.",
  "3. Change a value only when the sources changed that number or a number it is calculated from. Keep its unit and meaning: never turn amounts into percentages, shares or totals.",
  "4. Add a series or row only for an item the sources added, and put it last. Remove one only when the sources no longer state its numbers or, if it is calculated, the numbers it is calculated from. When you remove a series, remove both its label and its number from every row.",
  "5. The chart before is not a source: a number that is only there is gone.",
  "If there is no chart before, choose the chart yourself.",
].join("\n");

const refreshTextSchema = reactiveTextSchema.omit({ sources: true });
const refreshChartSchema = reactiveChartSchema.omit({ sources: true });

export type GeneratedBlock =
  | { type: "heading" | "paragraph"; text: string }
  | { type: "chart"; spec: ChartSpec };
export type GenerateEdit =
  | { kind: "insert"; afterId: string | null; blocks: GeneratedBlock[] }
  | { kind: "replace"; targetId: string; text: string }
  | { kind: "delete"; targetId: string };
export type ReactiveResult = { output: string; sourceIds: string[] };
export type RefreshResult = { output: string };
export type Access = { apiKey: string; model: ModelId };

function agentFor({ apiKey, model }: Access) {
  return new Agent({
    id: "flowdocs-agent",
    name: "FlowDocs agent",
    instructions: INSTRUCTIONS,
    model: { id: `openrouter/${model}`, apiKey },
  });
}

async function ask<T extends z.ZodType>(
  access: Access,
  message: string,
  schema: T,
  effort: "low" | "medium" = "low",
): Promise<z.infer<T>> {
  const result = await agentFor(access).generate(message, {
    structuredOutput: { schema },
    providerOptions: { openrouter: { reasoning: { effort } } },
  });
  return result.object as z.infer<T>;
}

export async function generateEdits(
  access: Access,
  prompt: string,
  snapshot: DocBlock[],
): Promise<GenerateEdit[]> {
  const { doc, toId, typeOf } = aliasDoc(snapshot);
  const message =
    `Request: ${prompt}\n\n` +
    `Document:\n${doc}\n\n` +
    `Answer with one or more edits, as few as the request needs. One insert holds at most 5 blocks: for more, use several inserts with the same after, in order.\n` +
    `- insert: write new blocks. Set after to the id of the block they go after, or "${CURSOR_ALIAS}" for where the user is writing (the usual choice), ` +
    `and put the new blocks in blocks. Leave id and text null.\n` +
    `- replace: when the request asks to change, fix, shorten or rewrite something already in the document. ` +
    `Set id to that one paragraph or heading (a b id) and text to its full new text: copy every part that should stay ` +
    `word for word and change only what the request asks. Leave after null and blocks empty.\n` +
    `- delete: when the request asks to remove a whole paragraph, heading or chart. Set id to that block (a b id). ` +
    `Leave after and text null and blocks empty. To remove only part of a block, use replace.\n` +
    `Lists, quotes, code blocks and reactive blocks (r ids) can't be replaced or deleted. Leave them as they are and make the other edits.\n` +
    `A heading or title is always its own block: an insert edit with a block of type heading. ` +
    `Never put a heading inside a paragraph's text, and never use line breaks in text: one block is one paragraph or one heading.\n` +
    `A chart is its own block too: a block of type chart with chart filled in and text null. Use one when the request asks for a chart or graph, ` +
    `and take every number from the document or the request. Charts can't show negative numbers: if any number is below 0, write it as text instead. ` +
    `A chart can't be replaced: to change one, delete it and insert the new chart after it.\n` +
    `To write in two places, use two insert edits. To change or remove two blocks, use one edit for each. ` +
    `Never replace or delete the same block twice.`;
  const answer = await ask(access, message, generateSchema);
  const aliases = { doc, toId, typeOf };
  const edits = answer.edits.flatMap((edit) =>
    edit.kind === "insert"
      ? (toInsert(edit, aliases) ?? [])
      : edit.kind === "replace"
        ? toReplace(edit, aliases)
        : { kind: "delete" as const, targetId: targetOf(edit, aliases) },
  );
  if (edits.length === 0) throw new Error("The agent returned nothing to add");
  const changed = edits.flatMap((edit) =>
    edit.kind === "insert" ? [] : edit.targetId,
  );
  if (new Set(changed).size !== changed.length)
    throw new Error("The agent changed the same block twice");
  return edits;
}

function targetOf({ id, kind }: Edit, { toId, typeOf }: Aliases): string {
  const targetId = id && toId(id);
  if (!id || !targetId)
    throw new Error("The agent picked a block that isn't in the document");
  if (kind === "delete" && !DELETABLE_BLOCK_TYPES.has(typeOf(id) ?? ""))
    throw new Error("Only paragraphs, headings and charts can be removed");
  if (kind === "replace" && !EDITABLE_BLOCK_TYPES.has(typeOf(id) ?? ""))
    throw new Error("Only paragraphs and headings can be rewritten");
  return targetId;
}

function toReplace(edit: Edit, aliases: Aliases): GenerateEdit {
  const targetId = targetOf(edit, aliases);
  const text = withoutIds(edit.text ?? "");
  if (!text) throw new Error("The agent returned no text");
  return { kind: "replace", targetId, text };
}

function toInsert(
  { after, blocks: newBlocks }: Edit,
  { toId }: Aliases,
): GenerateEdit | null {
  const blocks = newBlocks.flatMap((block): GeneratedBlock[] => {
    if (block.type === "chart") {
      const spec = block.chart && toChartSpec(block.chart);
      return spec ? [{ type: "chart", spec }] : [];
    }
    const text = withoutIds(block.text ?? "");
    return text ? [{ type: block.type, text }] : [];
  });
  if (blocks.length === 0) return null;
  const afterId = after && after !== CURSOR_ALIAS ? toId(after) : null;
  return { kind: "insert", afterId, blocks };
}

export async function writeReactive(
  access: Access,
  prompt: string,
  format: ReactiveFormat,
  snapshot: DocBlock[],
): Promise<ReactiveResult> {
  const { doc, toId } = aliasDoc(snapshot);
  const message =
    `Instruction for a block that keeps itself up to date: ${prompt}\n\n` +
    `Document:\n${doc}\n\n` +
    `Base the content only on the document. In sources, list the normal blocks you used in blockIds (b ids, like b2), ` +
    `and set reactiveId to the one reactive block you used (an r id, like r1), or null. Use at most one reactive block.\n` +
    `Use normal blocks by default. Use a reactive block only when the instruction refers to it, or needs a result that only it states, such as a total it calculated. ` +
    `If the normal blocks it was written from are enough, use those instead. Never list a reactive block and the blocks it was written from for the same fact.\n` +
    REACTIVE_RULE;
  const toIds = ({ blockIds, reactiveId }: z.infer<typeof sourcesSchema>) => {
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
  const message =
    `Instruction for a block that keeps itself up to date: ${prompt}\n\n` +
    `Its sources, as they are now:\n${doc}\n\n` +
    `What the block said before, written from older versions of those sources:\n${describePrevious(
      format,
      previousOutput,
    )}\n\n` +
    `Update it so it matches the sources now. Keep the same form, length and tone, and change only what the new sources require.\n` +
    REACTIVE_RULE;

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

type AgentChart = z.infer<typeof chartSchema>;

function toChartOutput(
  chart: AgentChart | null,
  missing: string | null,
): string {
  if (!chart)
    return emptyChart(
      withoutIds(missing ?? "") || "There are no numbers to chart.",
    );
  if (chart.rows.some((row) => row.values.some((value) => value < 0)))
    return emptyChart("Charts can't show negative numbers yet.");
  const spec = toChartSpec(chart);
  if (!spec) throw new Error("The agent returned an invalid chart");
  return JSON.stringify(spec);
}

function toChartSpec(chart: AgentChart): ChartSpec | null {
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
  if (spec.success) return spec.data;
  // Only the shape: labels come from the visitor's document.
  console.error(
    "chart rejected",
    JSON.stringify({
      issues: spec.error.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`,
      ),
      type: chart.type,
      series: chart.series.length,
      valuesPerRow: chart.rows.map((row) => row.values.length),
      labelLengths: chart.rows.map((row) => row.label.length),
    }),
  );
  return null;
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
    })(),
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

function reactiveText(output: string): string {
  const text = withoutIds(output.replace(/^\s*sources?\s*:.*$/gim, ""));
  if (!text) throw new Error("The agent returned no text");
  return text;
}
