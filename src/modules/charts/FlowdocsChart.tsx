'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { safeParseChartSpec, type ChartSpec } from './spec';
import {
  prepareChartModel,
  type ChartRendererProps,
  type TooltipRenderer,
} from './model';
import { chartRenderers } from './registry';
import { chartMotion } from './layout';

export interface FlowdocsChartProps {
  /** Validated here; accepts a spec object or a complete JSON string. */
  spec: unknown;
  status?: 'ready' | 'loading' | 'error';
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
  /** The parent owns edits when provided; otherwise legend visibility is local. */
  onSpecChange?: (spec: ChartSpec) => void;
  renderTooltip?: TooltipRenderer;
}

export function FlowdocsChart({ spec: input, className = '', ...props }: FlowdocsChartProps) {
  const parsed = useMemo(() => safeParseChartSpec(input), [input]);
  if (!parsed.success) {
    return (
      <div className={cn('min-w-0 text-left text-[13px] leading-normal text-foreground', className)} role="alert">
        <strong>Invalid chart specification</strong>
        <ul>
          {parsed.errors.map((error, index) => (
            <li key={index}>{error}</li>
          ))}
        </ul>
      </div>
    );
  }
  return <ChartShell spec={parsed.data} className={className} {...props} />;
}

function ChartShell({
  spec,
  status = 'ready',
  errorMessage = 'Unable to load chart data.',
  onRetry,
  className,
  onSpecChange,
  renderTooltip,
}: Omit<FlowdocsChartProps, 'spec'> & { spec: ChartSpec }) {
  const reducedMotion = useReducedMotion();
  const visibilitySignature = spec.series
    .map((series) => `${series.id}:${series.visible}`)
    .join('|');
  // Local hide/show only applies to the series visibility it was made for, so new spec visibility resets it.
  const [local, setLocal] = useState({ signature: visibilitySignature, visibility: {} as Record<string, boolean> });
  const visibility = local.signature === visibilitySignature ? local.visibility : {};

  const current = {
    ...spec,
    series: spec.series.map((series) => ({
      ...series,
      visible: onSpecChange ? series.visible : (visibility[series.id] ?? series.visible),
    })),
  };
  const model = prepareChartModel(current);
  const animate = spec.options.animation && !reducedMotion;
  const circular = spec.type === 'donut';
  const variables = {
    '--chart-line-primary': model.series[0].color,
    '--chart-crosshair': model.series[0].color,
    ...(spec.series[0].color && { '--chart-1': spec.series[0].color }),
  } as CSSProperties;

  function toggleSeries(id: string) {
    const series = current.series.find((item) => item.id === id);
    if (!series) return;
    if (onSpecChange) {
      onSpecChange({
        ...spec,
        series: spec.series.map((item) =>
          item.id === id ? { ...item, visible: !series.visible } : item,
        ),
      });
    } else {
      setLocal({ signature: visibilitySignature, visibility: { ...visibility, [id]: !series.visible } });
    }
  }

  return (
    <section
      className={cn('min-w-0 text-left text-[13px] leading-normal text-foreground', className)}
      data-theme={spec.options.theme}
      data-motion={animate}
      style={variables}
      aria-label={spec.title || `${spec.type} chart`}
    >
      <div
        className="relative w-full min-w-0"
        style={{ height: spec.options.height }}
        aria-busy={status === 'loading'}
      >
        {status === 'loading' && (
          <span className="sr-only" role="status">
            Loading chart…
          </span>
        )}
        <ChartBody
          spec={current}
          model={model}
          animate={animate}
          status={status}
          errorMessage={errorMessage}
          onRetry={onRetry}
          renderTooltip={renderTooltip}
        />
      </div>
      {!circular && spec.options.legend && model.series.length > 1 && (
        <div className="flex flex-wrap gap-3 pt-3.5">
          {model.series.map((series) => (
            <button
              type="button"
              key={series.id}
              aria-pressed={series.visible}
              onClick={() => toggleSeries(series.id)}
              className="flex cursor-pointer items-center gap-1.5 py-1 text-[11px] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--chart-line-primary) aria-[pressed=false]:line-through aria-[pressed=false]:opacity-45"
            >
              <i className="inline-block size-2 shrink-0 rounded-xs" style={{ background: series.color }} />
              {series.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ChartBody({
  spec,
  model,
  animate,
  status,
  errorMessage,
  onRetry,
  renderTooltip,
}: Omit<ChartRendererProps, 'status'> &
  Pick<FlowdocsChartProps, 'status' | 'errorMessage' | 'onRetry'>) {
  if (status === 'error') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground" role="alert">
        {errorMessage}
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        )}
      </div>
    );
  }
  if (status !== 'loading' && !spec.data.length) {
    return <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">No chart data yet</div>;
  }
  const circular = spec.type === 'donut';
  if (status !== 'loading' && !circular && !model.visible.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">All series are hidden. Select a legend item to show it.</div>
    );
  }
  const Renderer = chartRenderers[spec.type];
  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.div
        className="size-full"
        key={circular ? 'circular' : 'cartesian'}
        initial={{ opacity: 0, y: animate ? 6 : 0 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: animate ? -6 : 0 }}
        transition={{ duration: animate ? chartMotion.switchSeconds : 0 }}
      >
        <Renderer
          spec={spec}
          model={model}
          animate={animate}
          status={status === 'loading' ? 'loading' : 'ready'}
          renderTooltip={renderTooltip}
        />
      </motion.div>
    </AnimatePresence>
  );
}
