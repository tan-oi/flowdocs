import { safeParseChartSpec } from "@/src/modules/charts/spec";

const TYPE_NAMES = { bar: "Bar", line: "Line", donut: "Donut" } as const;

export function describeChart(spec: unknown): string {
  const parsed = safeParseChartSpec(spec);
  if (!parsed.success) return "";
  const { type, title, series, data } = parsed.data;

  const name = `${TYPE_NAMES[type]} chart${title ? ` "${title}"` : ""}`;
  const columns = series.map((column) => column.label).join(", ");
  const rows = data.map((row) => {
    if (series.length === 1) return `${row.label}: ${row.values[0]}`;
    const values = row.values.map(
      (value, i) => `${series[i]?.label ?? `series ${i + 1}`} ${value}`
    );
    return `${row.label}: ${values.join(", ")}`;
  });

  return [`${name} (series: ${columns})`, ...rows].join("\n");
}
