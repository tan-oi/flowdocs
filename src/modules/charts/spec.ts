import { z } from 'zod';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a six-digit hex color');
const Series = z
  .object({
    id: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/)
      .refine((id) => !['__proto__', 'constructor', 'prototype'].includes(id), 'Reserved ID'),
    label: z.string().min(1).max(80),
    color: hex.optional(),
    visible: z.boolean().default(true),
  })
  .strict();
const Row = z
  .object({
    id: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/)
      .refine((id) => !['__proto__', 'constructor', 'prototype'].includes(id), 'Reserved ID'),
    label: z.string().min(1).max(80),
    values: z.array(z.number().finite().min(0).max(1e12)).min(1).max(8),
  })
  .strict();

/** JSON only. No JSX, HTML, callback names, URLs or executable expressions. */
export const ChartSpecSchema = z
  .object({
    version: z.literal(1),
    type: z.enum(['bar', 'line', 'donut']),
    title: z.string().max(160).default(''),
    description: z.string().max(500).default(''),
    series: z.array(Series).min(1).max(8),
    data: z.array(Row).max(200),
    options: z
      .object({
        theme: z.enum(['light', 'dark']).default('light'),
        height: z.number().int().min(200).max(800).default(320),
        barRadius: z.number().min(0).max(20).default(6),
        barGap: z.number().min(0.1).max(0.75).default(0.3),
        labels: z.boolean().default(true),
        grid: z.boolean().default(true),
        axis: z.boolean().default(true),
        ticks: z.number().int().min(2).max(10).default(5),
        axisMax: z.number().positive().max(1e12).nullable().default(null),
        valueLabels: z.boolean().default(false),
        legend: z.boolean().default(true),
        tooltip: z.boolean().default(true),
        crosshair: z.boolean().default(true),
        format: z.enum(['number', 'compact', 'percent', 'currency']).default('number'),
        currency: z
          .string()
          .regex(/^[A-Z]{3}$/)
          .default('USD'),
        decimals: z.number().int().min(0).max(3).default(0),
        unit: z.string().max(40).default(''),
        animation: z.boolean().default(true),
        durationMs: z.number().int().min(0).max(1500).default(280),
        pieSeries: z.string().max(64).nullable().default(null),
        donutHole: z.number().min(0.35).max(0.75).default(0.6),
        centerTotal: z.boolean().default(true),
        sliceColors: z.array(hex).max(200).default([]),
      })
      .strict()
      .prefault({}),
  })
  .strict()
  .superRefine((spec, ctx) => {
    const add = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: 'custom', path, message });
    if (new Set(spec.series.map((s) => s.id)).size !== spec.series.length)
      add(['series'], 'Series IDs must be unique');
    if (new Set(spec.data.map((r) => r.id)).size !== spec.data.length)
      add(['data'], 'Row IDs must be unique');
    if (new Set(spec.data.map((r) => r.label)).size !== spec.data.length)
      add(['data'], 'Row labels must be unique');
    spec.data.forEach((row, i) => {
      if (row.values.length !== spec.series.length)
        add(['data', i, 'values'], 'Supply one value for each series, in series order');
    });
    if (spec.options.pieSeries && !spec.series.some((s) => s.id === spec.options.pieSeries))
      add(['options', 'pieSeries'], 'Select an existing series ID');
  });

export type ChartSpec = z.output<typeof ChartSpecSchema>;
export type ChartSpecInput = z.input<typeof ChartSpecSchema>;
export type ChartType = ChartSpec['type'];

export function parseChartSpec(input: unknown): ChartSpec {
  return ChartSpecSchema.parse(typeof input === 'string' ? JSON.parse(input) : input);
}
export function safeParseChartSpec(
  input: unknown,
): { success: true; data: ChartSpec } | { success: false; errors: string[] } {
  try {
    return { success: true, data: parseChartSpec(input) };
  } catch (error) {
    return {
      success: false,
      errors:
        error instanceof z.ZodError
          ? error.issues.map((i) => `${i.path.join('.') || 'spec'}: ${i.message}`)
          : ['Invalid JSON'],
    };
  }
}
// Cross-field checks above run at runtime; JSON Schema expresses the structural contract.
export const chartSpecJsonSchema = z.toJSONSchema(ChartSpecSchema, { io: 'input' });
