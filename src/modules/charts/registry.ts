import type { ComponentType } from 'react';
import type { ChartType } from './spec';
import type { ChartRendererProps } from './model';
import { CartesianChart } from './CartesianChart';
import { CircularChart } from './CircularChart';

/** Shared family identities preserve chart containers when the type changes. */
export const chartRenderers = {
  bar: CartesianChart,
  line: CartesianChart,
  donut: CircularChart,
} satisfies Record<ChartType, ComponentType<ChartRendererProps>>;
