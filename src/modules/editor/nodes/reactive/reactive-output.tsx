import { FlowdocsChart } from "@/src/modules/charts";
import {
  readEmptyChart,
  sampleChartSpec,
} from "@/src/modules/charts/chart-placeholder";
import type { ReactiveFormat } from "@/src/modules/editor/api/types";
import { cn } from "@/lib/utils";

// A stand-in: the skeleton reads only its layout, and an empty chart shows it faded behind its note.
const SAMPLE_SPEC = sampleChartSpec("bar");

type ReactiveOutputProps = {
  format: ReactiveFormat;
  output: string;
  loading?: boolean;
  className?: string;
};

export function ReactiveOutput({
  format,
  output,
  loading = false,
  className,
}: ReactiveOutputProps) {
  if (format === "chart")
    return <ChartOutput output={output} loading={loading} />;
  return (
    <p
      className={cn(
        "animate-in whitespace-pre-line duration-500 ease-out fade-in slide-in-from-bottom-1.5",
        className,
      )}
    >
      {output}
    </p>
  );
}

function ChartOutput({
  output,
  loading,
}: {
  output: string;
  loading: boolean;
}) {
  if (loading) return <FlowdocsChart spec={SAMPLE_SPEC} status="loading" />;

  const note = readEmptyChart(output);
  if (note) return <EmptyChart note={note} />;

  return <FlowdocsChart spec={output} status="ready" />;
}

function EmptyChart({ note }: { note: string }) {
  return (
    <div className="relative">
      <div inert aria-hidden="true" className="opacity-15">
        <FlowdocsChart spec={SAMPLE_SPEC} status="ready" />
      </div>
      <p className="absolute inset-0 m-0! flex items-center justify-center px-6 text-center text-foreground">
        {note}
      </p>
    </div>
  );
}
