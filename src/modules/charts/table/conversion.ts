/*
  The same chart in both shapes.

  Spec (what the chart block stores):
    {
      version: 1,
      type: "bar",
      title: "Untitled chart",
      series: [
        { id: "revenue", label: "Revenue", color: "#f97316" },
        { id: "cost", label: "Cost" },
      ],
      data: [
        { id: "q1", label: "Q1", values: [12, 8] },
        { id: "q2", label: "Q2", values: [19, 11] },
      ],
      options: { grid: true, legend: true, ... },
    }

  ChartTable (what the Edit data modal edits):
    {
      columns: [
        { id: "__label", label: "Label" },
        { id: "revenue", label: "Revenue" },
        { id: "cost", label: "Cost" },
      ],
      rows: [
        { id: "q1", values: { __label: "Q1", revenue: "12", cost: "8" } },
        { id: "q2", values: { __label: "Q2", revenue: "19", cost: "11" } },
      ],
    }

  On screen:
    | Label | Revenue | Cost |
    | Q1    | 12      | 8    |
    | Q2    | 19      | 11   |

  Mapping:
    each series            -> one column { id: series.id, label: series.label }
    (none)                 -> first column { id: "__label", label: "Label" }; "_" can't start a series id, so no clash
    each data row          -> one row with the same id
    data[i].label          -> values.__label
    data[i].values[n]      -> values[series[n].id]   (list by position -> lookup by column id)
    numbers                -> strings (the table edits text)

  Not in the table: version, type, title, color, options. tableToSpec copies them back from the old spec.
*/

import { safeParseChartSpec, type ChartSpec } from "../spec";

export type TableColumn = { id: string; label: string };
export type TableRow = { id: string; values: Record<string, string> };
export type ChartTable = { columns: TableColumn[]; rows: TableRow[] };

export const LABEL_COLUMN = "__label";

export function specToTable(spec: ChartSpec): ChartTable {
  return {
    columns: [
      { id: LABEL_COLUMN, label: "Label" },
      ...spec.series.map((series) => ({ id: series.id, label: series.label })),
    ],

    rows: spec.data.map((row) => ({
      id: row.id,
      values: {
        [LABEL_COLUMN]: row.label,
        ...Object.fromEntries(
          spec.series.map((series, index) => [
            series.id,
            row.values[index].toString(),
          ]),
        ),
      },
    })),
  };
}

export function tableToSpec(spec: ChartSpec, table: ChartTable) {
  const valueColumns = table.columns.filter(
    (column) => column.id !== LABEL_COLUMN,
  );
  const filledRows = table.rows.filter((row) =>
    Object.values(row.values).some((value) => value.trim() !== ""),
  );

  const errors = filledRows.flatMap((row, index) => {
    const name = (row.values[LABEL_COLUMN] ?? "").trim() || `Row ${index + 1}`;
    return valueColumns
      .filter((column) => Number.isNaN(toNumber(row.values[column.id])))
      .map((column) => `${name}: ${column.label.trim()} needs a number`);
  });
  if (errors.length) return { success: false as const, errors };

  const series = valueColumns.map((column) => ({
    ...spec.series.find((old) => old.id === column.id),
    id: column.id,
    label: column.label.trim(),
  }));

  const data = filledRows.map((row) => ({
    id: row.id,
    label: (row.values[LABEL_COLUMN] ?? "").trim(),
    values: valueColumns.map((column) => toNumber(row.values[column.id])),
  }));

  const pieSeries = series.some((s) => s.id === spec.options.pieSeries)
    ? spec.options.pieSeries
    : null;

  return safeParseChartSpec({
    ...spec,
    series,
    data,
    options: { ...spec.options, pieSeries },
  });
}

function toNumber(text = ""): number {
  const cleaned = text.replace(/[$,%\s]/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
}
