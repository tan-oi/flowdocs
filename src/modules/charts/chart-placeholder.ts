import type { ChartSpecInput, ChartType } from "./spec";

export function sampleChartSpec(type: ChartType): ChartSpecInput {
  return {
    version: 1,
    type,
    title: "Untitled chart",
    series: [{ id: "value", label: "Value" }],
    data: [
      { id: "q1", label: "Q1", values: [12] },
      { id: "q2", label: "Q2", values: [19] },
      { id: "q3", label: "Q3", values: [15] },
      { id: "q4", label: "Q4", values: [24] },
    ],
  };
}

export function emptyChart(message: string): string {
  return JSON.stringify({ empty: message });
}

export function readEmptyChart(output: string): string | null {
  try {
    const { empty } = JSON.parse(output);
    return typeof empty === "string" ? empty : null;
  } catch {
    return null;
  }
}
