import { FlowDoxChart } from "@/src/modules/charts";
import { sampleChartSpec } from "@/src/modules/charts/sample-spec";
import type { ReactiveFormat } from "@/src/modules/editor/api/types";
import { cn } from "@/lib/utils";

// The skeleton only reads this for its layout; its numbers are never shown.
const LOADING_SPEC = sampleChartSpec("bar");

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
  if (format === "chart") {
    return (
      <FlowDoxChart
        spec={loading ? LOADING_SPEC : output}
        status={loading ? "loading" : "ready"}
      />
    );
  }
  return (
    <p
      className={cn(
        "animate-in whitespace-pre-line duration-500 ease-out fade-in slide-in-from-bottom-1.5",
        className
      )}
    >
      {output}
    </p>
  );
}
