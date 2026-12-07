"use client";

import { FlowdocsChart, type ChartSpecInput } from "@/src/modules/charts";
import { useHydrated } from "./use-demo";

const SIGNUPS_SPEC: ChartSpecInput = {
  version: 1,
  type: "line",
  series: [{ id: "signups", label: "Signups" }],
  data: [
    { id: "jul", label: "Jul", values: [32] },
    { id: "aug", label: "Aug", values: [41] },
    { id: "sep", label: "Sep", values: [38] },
    { id: "oct", label: "Oct", values: [52] },
    { id: "nov", label: "Nov", values: [61] },
    { id: "dec", label: "Dec", values: [74] },
  ],
  options: { height: 220, tooltip: false, crosshair: false, legend: false },
};

export function FeatureChart() {
  const hydrated = useHydrated();
  if (!hydrated) return <div className="h-55" />;
  return (
    <div inert>
      <FlowdocsChart spec={SIGNUPS_SPEC} />
    </div>
  );
}
