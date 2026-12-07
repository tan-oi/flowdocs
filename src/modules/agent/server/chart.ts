import { ChartSpec, ChartSpecSchema } from "../../charts/spec";
import { emptyChart } from "../../charts/chart-placeholder";
import type { ReactiveFormat } from "../../editor/api/types";
import { withoutIds } from "./utils";
import type { AgentChart } from "./schemas";

export function toChartOutput(
  chart: AgentChart | null,
  missing: string | null,
): string {
  if (!chart)
    return emptyChart(
      withoutIds(missing ?? "") || "There are no numbers to chart.",
    );
  if (hasNegative(chart))
    return emptyChart("Charts can't show negative numbers yet.");
  const spec = toChartSpec(chart);
  if (!spec) throw new Error("The agent returned an invalid chart");
  return JSON.stringify(spec);
}

export function hasNegative(chart: AgentChart): boolean {
  return chart.rows.some((row) => row.values.some((value) => value < 0));
}

// For the agent's tools: the issues go back to the model so it can fix the chart.
export function checkChart(
  chart: AgentChart,
): { spec: ChartSpec } | { error: string } {
  const spec = parseChart(chart);
  if (spec.success) return { spec: spec.data };
  return {
    error: spec.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; "),
  };
}

function parseChart(chart: AgentChart) {
  return ChartSpecSchema.safeParse({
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
}

export function toChartSpec(chart: AgentChart): ChartSpec | null {
  const spec = parseChart(chart);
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

export function describePrevious(
  format: ReactiveFormat,
  output: string,
): string {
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
