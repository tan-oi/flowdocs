import { z } from "zod";
import { CURSOR_ALIAS } from "./alias-doc";

export const chartSchema = z.object({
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

export const generateSchema = z.object({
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

export const sourcesSchema = z.object({
  blockIds: z.array(z.string().regex(/^b\d+$/)),
  reactiveId: z
    .string()
    .regex(/^r\d+$/)
    .nullable(),
});

export const reactiveTextSchema = z.object({
  output: z.string(),
  sources: sourcesSchema,
});

export const reactiveChartSchema = z.object({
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

export const refreshTextSchema = reactiveTextSchema.omit({ sources: true });
export const refreshChartSchema = reactiveChartSchema.omit({ sources: true });

export type AgentChart = z.infer<typeof chartSchema>;
export type AgentEdit = z.infer<typeof generateSchema>["edits"][number];
export type AgentSources = z.infer<typeof sourcesSchema>;
