import { AnimatePresence, motion } from 'motion/react';
import { LinePath } from '@visx/shape';
import { curveMonotoneX } from 'd3-shape';
import { BarChart } from './bklit/bar-chart';
import { Bar } from './bklit/bar';
import { BarXAxis } from './bklit/bar-x-axis';
import { Grid } from './bklit/grid';
import { YAxis } from './bklit/y-axis';
import { BarLoadingSkeleton, LineLoadingSweep } from './bklit/loading-sweep';
import { ChartTooltip } from './bklit/tooltip/chart-tooltip';
import { useChart, useChartStable } from './bklit/chart-context';
import type { ChartType } from './spec';
import {
  formatChartValue,
  formatWithUnit,
  type ChartOptions as Options,
  type ChartRendererProps,
} from './model';
import { TooltipContent } from './bklit/tooltip/tooltip-content';
import { cartesianMargin, chartMotion, getBarGeometry } from './layout';

function HoverDot({
  dataKey,
  stroke,
  x,
}: {
  dataKey: string;
  stroke: string;
  x: (row: Record<string, unknown>) => number;
}) {
  const { tooltipData, yScale } = useChart();
  if (!tooltipData) return null;
  return (
    <circle
      cx={x(tooltipData.point)}
      cy={yScale(Number(tooltipData.point[dataKey]))}
      r={4}
      fill={stroke}
      stroke="var(--background)"
      strokeWidth={2}
    />
  );
}

function SeriesShape({
  dataKey,
  stroke,
  type,
  options,
  animate,
}: {
  dataKey: string;
  stroke: string;
  type: ChartType;
  options: Options;
  animate: boolean;
}) {
  const { data, barScale, barXAccessor, yScale, lines } = useChartStable();
  const duration = animate ? options.durationMs / 1000 : 0;
  const category = (row: Record<string, unknown>) =>
    (barScale?.(barXAccessor?.(row) ?? '') ?? 0) + (barScale?.bandwidth() ?? 0) / 2;
  return (
    <AnimatePresence initial={false}>
      <motion.g
        key={type}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: animate ? chartMotion.switchSeconds : 0 }}
      >
        {type === 'bar' ? (
          <Bar
            dataKey={dataKey}
            fill={stroke}
            stroke={stroke}
            lineCap={options.barRadius}
            groupGap={getBarGeometry(barScale?.bandwidth() ?? 0, lines.length).gap}
            animate={animate}
            updateDurationMs={options.durationMs}
            staggerDelay={animate ? 0.025 : 0}
          />
        ) : (
          <LinePath
            data={data}
            curve={curveMonotoneX}
            x={(r) => category(r)}
            y={(r) => yScale(Number(r[dataKey]))}
          >
            {({ path }) => {
              const line = path(data) || '';
              return (
                <>
                  <motion.path
                    fill="none"
                    stroke={stroke}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d={line}
                    initial={{ pathLength: animate ? 0 : 1 }}
                    animate={{ pathLength: 1, d: line }}
                    transition={{ duration, ease: chartMotion.easeOut }}
                  />
                  <HoverDot dataKey={dataKey} stroke={stroke} x={category} />
                </>
              );
            }}
          </LinePath>
        )}
      </motion.g>
    </AnimatePresence>
  );
}

export function CartesianChart({
  spec,
  model,
  animate,
  status = 'ready',
  renderTooltip,
}: ChartRendererProps) {
  const o = spec.options;
  return (
    <BarChart
      status={status}
      loadingContent={<CartesianLoading spec={spec} model={model} animate={animate} />}
      data={model.rows}
      xDataKey="label"
      aspectRatio="auto"
      className="size-full [&>div]:size-full"
      margin={cartesianMargin}
      barGap={o.barGap}
      edgeToEdge={spec.type !== 'bar'}
      valueMax={o.axisMax ? Math.max(o.axisMax, model.maximum) : undefined}
      animationDuration={animate ? chartMotion.revealMs : 0}
      enterTransition={{
        type: 'tween',
        duration: animate ? chartMotion.enterSeconds : 0,
        ease: chartMotion.easeOut,
      }}
    >
      {model.visible.map((s) => (
        <SeriesShape
          key={s.id}
          dataKey={s.key}
          stroke={s.color}
          type={spec.type}
          options={o}
          animate={animate}
        />
      ))}
      {o.grid && (
        <Grid
          numTicksRows={o.ticks}
          fadeHorizontal={false}
          stroke="var(--muted-foreground)"
          strokeOpacity={0.2}
        />
      )}
      {o.axis && <YAxis numTicks={o.ticks} formatValue={(value) => formatChartValue(value, o)} />}
      {o.labels && <BarXAxis />}
      {o.tooltip && (
        <ChartTooltip
          className="w-max max-w-[min(260px,90%)] [&>div]:w-max [&>div]:max-w-full [&>div]:rounded-md [&>div]:shadow-popover"
          showDatePill={false}
          showDots={false}
          showCrosshair={o.crosshair}
          content={({ index }) =>
            renderTooltip ? (
              renderTooltip({
                row: spec.data[index],
                series: model.visible,
                formatValue: (value) => formatChartValue(value, o),
              })
            ) : (
              <TooltipContent
                title={spec.data[index].label}
                rows={model.visible.map((s) => ({
                  color: s.color,
                  label: s.label,
                  value: formatWithUnit(spec.data[index].values[s.valueIndex], o),
                }))}
              />
            )
          }
        />
      )}
    </BarChart>
  );
}

function CartesianLoading({ spec, model, animate }: ChartRendererProps) {
  const { innerWidth, innerHeight } = useChartStable();
  if (spec.type !== 'bar') {
    return (
      <LineLoadingSweep
        animate={animate}
        durationSeconds={chartMotion.loadingCycleSeconds}
        curve={curveMonotoneX}
        stroke={model.series[0].color}
      />
    );
  }
  return (
    <BarLoadingSkeleton
      animate={animate}
      barCount={model.rows.length || 12}
      fill={model.series[0].color}
      barFraction={1 - spec.options.barGap}
      durationSeconds={chartMotion.loadingCycleSeconds}
      innerWidth={innerWidth}
      innerHeight={innerHeight}
    />
  );
}
