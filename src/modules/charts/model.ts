import type { ReactNode } from 'react';
import type { ChartSpec } from './spec';
import type { ChartStatFlowFormat } from './bklit/chart-stat-flow';

export const defaultColors = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];
export type ChartOptions = ChartSpec['options'];
export type ChartDatum = { id: string; label: string; [key: string]: string | number };
export type ChartSeries = ChartSpec['series'][number] & {
  key: string;
  color: string;
  valueIndex: number;
};
export type TooltipRenderer = (context: {
  row: ChartSpec['data'][number];
  series: ChartSpec['series'];
  formatValue: (value: number) => string;
}) => ReactNode;
export interface ChartModel {
  rows: ChartDatum[];
  series: ChartSeries[];
  visible: ChartSeries[];
  pieSeries: ChartSeries;
  maximum: number;
}
export interface ChartRendererProps {
  spec: ChartSpec;
  model: ChartModel;
  animate: boolean;
  status?: 'ready' | 'loading';
  renderTooltip?: TooltipRenderer;
}

export function prepareChartModel(spec: ChartSpec): ChartModel {
  const series = spec.series.map((s, i) => ({
    ...s,
    key: `series_${i}`,
    valueIndex: i,
    color: s.color || defaultColors[i % defaultColors.length],
  }));
  const visible = series.filter((s) => s.visible);
  const pieSeries = series.find((s) => s.id === spec.options.pieSeries) ?? visible[0] ?? series[0];
  const rows: ChartDatum[] = spec.data.map((r) =>
    Object.assign(
      { id: r.id, label: r.label },
      ...r.values.map((value, i) => ({ [`series_${i}`]: value })),
    ),
  );
  const maximum = Math.max(
    1,
    ...spec.data.flatMap((r) => visible.map((s) => r.values[s.valueIndex])),
  );
  return { rows, series, visible, pieSeries, maximum };
}

export function numberFormat(options: ChartOptions): {
  formatOptions: ChartStatFlowFormat;
  suffix?: string;
} {
  const digits = {
    minimumFractionDigits: options.decimals,
    maximumFractionDigits: options.decimals,
  };
  if (options.format === 'compact') return { formatOptions: { notation: 'compact', ...digits } };
  if (options.format === 'currency') {
    return { formatOptions: { style: 'currency', currency: options.currency, ...digits } };
  }
  return { formatOptions: digits, suffix: options.format === 'percent' ? '%' : undefined };
}

export function formatChartValue(value: number, options: ChartOptions): string {
  const { formatOptions, suffix = '' } = numberFormat(options);
  return new Intl.NumberFormat('en-US', formatOptions).format(value) + suffix;
}

export function formatWithUnit(value: number, options: ChartOptions): string {
  const formatted = formatChartValue(value, options);
  return options.unit ? `${formatted} ${options.unit}` : formatted;
}
