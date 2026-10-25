import { useId, useState } from 'react';
import { arc } from 'd3-shape';
import { PieChart } from './bklit/pie-chart';
import { PieSlice } from './bklit/pie-slice';
import { usePieStable } from './bklit/pie-context';
import { PieCenter } from './bklit/pie-center';
import { ChartStatFlow } from './bklit/chart-stat-flow';
import { LoadingSweepMask } from './bklit/loading-sweep';
import { Legend } from './bklit/legend/legend';
import { LegendItem } from './bklit/legend/legend-item';
import { LegendLabel } from './bklit/legend/legend-label';
import { LegendMarker } from './bklit/legend/legend-marker';
import { LegendValue } from './bklit/legend/legend-value';
import { defaultColors, formatChartValue, numberFormat, type ChartRendererProps } from './model';
import { chartMotion } from './layout';

/** Loading and data use one PieChart instance and exactly the same geometry. */
export function CircularChart({ spec, model, animate, status }: ChartRendererProps) {
  const options = spec.options;
  const loading = status === 'loading';
  const series = model.pieSeries;
  const [hover, setHover] = useState<number | null>(null);
  const data = spec.data.map((item, index) => ({
    label: item.label,
    value: item.values[series.valueIndex],
    color:
      options.sliceColors[index] ||
      (index === 0 ? series.color : defaultColors[index % defaultColors.length]),
  }));
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const share = (value: number) => `${Math.round((value / total) * 100)}%`;
  const placeholders = Array.from({ length: data.length || 8 }, (_, index) => ({
    label: `placeholder-${index}`,
    value: 1,
  }));
  const chartData = loading ? placeholders : data;

  if (!loading && total === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
        No values to show<p className="text-[11px]">The selected series has a total of zero.</p>
      </div>
    );
  }

  return (
    <div
      className="relative grid h-full grid-cols-[auto_minmax(0,200px)] grid-rows-[100%] items-center justify-center gap-10 data-[legend=false]:grid-cols-[auto] max-[480px]:gap-2"
      data-legend={options.legend}
      onPointerLeave={() => setHover(null)}
    >
      <div className="aspect-square h-full min-w-0 [&>div]:size-full [&>div>div]:grid [&>div>div]:place-items-center">
        <PieChart
          data={chartData}
          innerRadius={options.donutHole}
          padAngle={0.018}
          cornerRadius={Math.min(options.barRadius, 8)}
          hoveredIndex={loading ? null : hover}
          onHoverChange={loading ? undefined : setHover}
          hoverOffset={animate ? 5 : 0}
          enterTransition={{
            type: 'tween',
            duration: animate ? options.durationMs / 1000 : 0,
            ease: chartMotion.easeOut,
          }}
          enterStaggerScale={animate ? 0.4 : 0}
        >
          {loading ? (
            <CircularSkeleton animate={animate} color={series.color} />
          ) : (
            data.map((_, index) => (
              <PieSlice
                key={spec.data[index].id}
                index={index}
                animate={animate}
                showGlow={false}
                hoverEffect={animate ? 'translate' : 'none'}
              />
            ))
          )}
          {!loading && options.centerTotal && (
            <PieCenter defaultLabel={series.label}>
              {({ value, label, isHovered }) => (
                <div className="flex flex-col items-center text-center">
                  <ChartStatFlow
                    value={value}
                    label={isHovered ? `${label} · ${share(value)}` : label}
                    valueClassName="text-2xl font-medium tabular-nums leading-none"
                    labelClassName="text-xs"
                    {...numberFormat(options)}
                  />
                </div>
              )}
            </PieCenter>
          )}
        </PieChart>
      </div>
      {options.legend && (
        <div className="relative min-w-0">
          {loading ? (
            <LegendSkeleton count={chartData.length} />
          ) : (
            <Legend
              items={data.map((item) => ({ ...item, maxValue: total }))}
              hoveredIndex={hover}
              onHoverChange={setHover}
              className="gap-0.5"
            >
              <LegendItem className="flex items-center gap-2 px-1.5 py-1">
                <LegendMarker className="size-2" />
                <LegendLabel className="flex-1 text-xs" />
                <LegendValue
                  className="text-xs tabular-nums"
                  formatValue={(value) =>
                    options.valueLabels ? formatChartValue(value, options) : share(value)
                  }
                />
              </LegendItem>
            </Legend>
          )}
        </div>
      )}
    </div>
  );
}

function CircularSkeleton({ animate, color }: { animate: boolean; color: string }) {
  const id = `round-loading-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { arcs, innerRadius, outerRadius, center, padAngle, cornerRadius } = usePieStable();
  const shape = arc()
    .innerRadius(innerRadius)
    .outerRadius(outerRadius)
    .padAngle(padAngle)
    .cornerRadius(cornerRadius);
  const paths = arcs.map((item) => shape({ ...item, innerRadius, outerRadius }) || '');
  const silhouette = paths.map((d, index) => <path key={index} d={d} />);

  return (
    <g data-loading-shape="circular" aria-hidden="true">
      {animate && (
        <defs>
          <LoadingSweepMask
            chartId={id}
            width={center * 2}
            height={center * 2}
            durationSeconds={chartMotion.loadingCycleSeconds}
          />
        </defs>
      )}
      <g fill={color} opacity={0.12}>
        {silhouette}
      </g>
      {animate && (
        <g transform={`translate(${-center},${-center})`} mask={`url(#${id}-mask)`}>
          <g transform={`translate(${center},${center})`} fill={color} opacity={0.45}>
            {silhouette}
          </g>
        </g>
      )}
    </g>
  );
}

function LegendSkeleton({ count }: { count: number }) {
  return (
    <div className="grid max-h-[260px] gap-3 overflow-hidden py-2" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex h-3 items-center gap-2">
          <i className="block size-2 rounded-xs bg-border" />
          <span
            className="block h-1.5 rounded-xs bg-border"
            style={{ width: `${42 + ((index * 17) % 35)}%` }}
          />
          <b className="ml-auto block h-1.5 w-5 rounded-xs bg-border" />
        </div>
      ))}
    </div>
  );
}
