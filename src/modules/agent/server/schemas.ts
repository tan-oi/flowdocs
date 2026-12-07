import { z } from "zod";

export const chartSchema = z.object({
  type: z
    .enum(["bar", "line", "donut"])
    .describe(
      "If the request names a chart type, use it. Otherwise pick by the data: bar compares categories, line shows change over time, donut shows parts of a whole (one series only).",
    ),
  series: z
    .array(
      z.object({
        label: z
          .string()
          .describe(
            "What the numbers measure, for example Tickets or Revenue. Never one of the row labels.",
          ),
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

export const writeChartSchema = reactiveChartSchema.extend({
  chart: chartSchema
    .nullable()
    .describe("Null when there are no numbers to chart for the instruction."),
});

export const refreshTextSchema = reactiveTextSchema.omit({ sources: true });
export const refreshChartSchema = reactiveChartSchema.omit({ sources: true });

export type AgentChart = z.infer<typeof chartSchema>;
export type AgentSources = z.infer<typeof sourcesSchema>;
