"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import NumberFlow from "@number-flow/react";
import { cn } from "@/lib/utils";
import { FlowdocsChart, type ChartSpecInput } from "@/src/modules/charts";
import { ReactivePebble } from "@/src/modules/editor/nodes/reactive/reactive-pebble";
import { DemoCursor, type CursorKind } from "./demo-cursor";
import { DemoStage } from "./demo-stage";
import { useCursorTargets, useDemo, useHydrated, type Frame } from "./use-demo";

const SOUTH = 80;
const WEST = 45;

type Scene = {
  northText: string;
  northSelected: boolean;
  showCaret: boolean;
  cursorAt: "rest" | "north" | "aside";
  cursorKind: CursorKind;
  pressed: boolean;
  saving: boolean;
  highlighted: "none" | "para" | "total";
  regenerating: "none" | "first" | "share";
  total: number;
  share: number;
  chartNorth: number;
};

function restingScene(north: number): Scene {
  const total = north + SOUTH + WEST;
  return {
    northText: String(north),
    northSelected: false,
    showCaret: false,
    cursorAt: "rest",
    cursorKind: "pointer",
    pressed: false,
    saving: false,
    highlighted: "none",
    regenerating: "none",
    total,
    share: Math.round((north / total) * 100),
    chartNorth: north,
  };
}

function editFrames(from: number, to: number, pauseMs: number): Frame<Scene>[] {
  const before = restingScene(from);
  const after = restingScene(to);
  const typed = String(to);
  const atNorth = {
    ...before,
    cursorAt: "north" as const,
    cursorKind: "ibeam" as const,
  };
  const afterTyping = {
    ...before,
    northText: typed,
    showCaret: true,
    cursorKind: "pointer" as const,
  };
  return [
    { scene: before, ms: pauseMs },
    { scene: atNorth, ms: 760 },
    { scene: { ...atNorth, pressed: true }, ms: 90 },
    { scene: atNorth, ms: 70 },
    { scene: { ...atNorth, pressed: true, northSelected: true }, ms: 90 },
    { scene: { ...atNorth, northSelected: true }, ms: 520 },
    ...typed.split("").map((_, i) => ({
      scene: {
        ...atNorth,
        cursorAt: "aside" as const,
        northText: typed.slice(0, i + 1),
        showCaret: true,
      },
      ms: 130,
    })),
    {
      scene: {
        ...atNorth,
        cursorAt: "aside",
        northText: typed,
        showCaret: true,
      },
      ms: 420,
    },
    { scene: { ...afterTyping, saving: true, cursorAt: "rest" }, ms: 520 },
    {
      scene: { ...afterTyping, highlighted: "para", regenerating: "first" },
      ms: 1150,
    },
    {
      scene: {
        ...after,
        showCaret: true,
        highlighted: "total",
        regenerating: "share",
        share: before.share,
      },
      ms: 850,
    },
    { scene: { ...after, showCaret: true }, ms: 2100 },
  ];
}

function reducedEditFrames(from: number, to: number): Frame<Scene>[] {
  const before = restingScene(from);
  const after = restingScene(to);
  const afterTyping = { ...before, northText: String(to) };
  return [
    { scene: before, ms: 2400 },
    {
      scene: { ...afterTyping, highlighted: "para", regenerating: "first" },
      ms: 1300,
    },
    {
      scene: {
        ...after,
        highlighted: "total",
        regenerating: "share",
        share: before.share,
      },
      ms: 1000,
    },
    { scene: after, ms: 2600 },
  ];
}

const buildFrames = (reduced: boolean) =>
  reduced
    ? [...reducedEditFrames(120, 150), ...reducedEditFrames(150, 120)]
    : [...editFrames(120, 150, 1100), ...editFrames(150, 120, 700)];

function chartSpec(north: number, height: number): ChartSpecInput {
  return {
    version: 1,
    type: "bar",
    series: [{ id: "units", label: "Units" }],
    data: [
      { id: "north", label: "North", values: [north] },
      { id: "south", label: "South", values: [SOUTH] },
      { id: "west", label: "West", values: [WEST] },
    ],
    options: {
      height,
      axisMax: 160,
      ticks: 5,
      legend: false,
      tooltip: false,
      crosshair: false,
      durationMs: 700,
    },
  };
}

const HIGHLIGHT = "bg-orange-soft shadow-[0_0_0_6px_var(--orange-soft)]";
const NO_HIGHLIGHT = "shadow-[0_0_0_6px_transparent]";

function Highlightable({
  highlighted,
  className,
  children,
}: {
  highlighted: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative rounded-md transition-[background-color,box-shadow] duration-300 ease-out",
        highlighted ? HIGHLIGHT : NO_HIGHLIGHT,
        className,
      )}
    >
      {children}
    </div>
  );
}

function ReactiveBlock({
  regenerating,
  highlighted = false,
  chart = false,
  instruction,
  className,
  children,
}: {
  regenerating: boolean;
  highlighted?: boolean;
  chart?: boolean;
  instruction: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Highlightable highlighted={highlighted} className={className}>
      <ReactivePebble
        state={regenerating ? "working" : "here"}
        className={cn("-left-6", chart ? "top-0.5" : "top-2.5")}
        onHover={() => {}}
      />
      <div
        className={cn(
          "transition-colors duration-300",
          regenerating && !chart && "text-quiet",
        )}
      >
        {children}
      </div>
      <span
        className={cn(
          "absolute left-full ml-10 hidden w-46 text-xs leading-5 text-pretty text-quiet md:block",
          chart ? "top-0" : "top-1.5",
        )}
      >
        {instruction}
      </span>
    </Highlightable>
  );
}

const CHART_HEIGHT = 200;
const TICKS = [0, 50, 100, 150];

function ChartPlaceholder({ north }: { north: number }) {
  const rows = [
    { label: "North", value: north },
    { label: "South", value: SOUTH },
    { label: "West", value: WEST },
  ];
  return (
    <div
      aria-hidden
      className="relative text-xs text-chart-label"
      style={{ height: CHART_HEIGHT }}
    >
      <div className="absolute top-2 right-4 bottom-9 left-10">
        {TICKS.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 border-t border-dashed border-muted-foreground/20"
            style={{ bottom: `${(tick / 160) * 100}%` }}
          >
            <span className="absolute right-full mr-2 -translate-y-1/2">
              {tick}
            </span>
          </div>
        ))}
        {rows.map((row, i) => (
          <div
            key={row.label}
            className="absolute bottom-0 w-[21.2%]"
            style={{
              left: `${((0.3 + i) / 3.3) * 100}%`,
              height: `${(row.value / 160) * 100}%`,
            }}
          >
            <div className="size-full rounded-md bg-chart-1" />
            <span className="absolute top-full mt-2 w-full text-center">
              {row.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReactiveDemo() {
  const stageRef = useRef<HTMLDivElement>(null);
  const { scene, reduced, playing, toggle } = useDemo(buildFrames, stageRef);
  const { targetRef, pointOf, layoutVersion } = useCursorTargets<
    "north" | "rest"
  >(stageRef);
  const spec = useMemo(
    () => chartSpec(scene.chartNorth, CHART_HEIGHT),
    [scene.chartNorth],
  );
  const hydrated = useHydrated();

  return (
    <DemoStage
      stageRef={stageRef}
      playing={playing}
      onToggle={toggle}
      caption="Live demo. The blocks marked in the margin read the paragraph above them."
      className="py-2 pl-8"
      footerClassName="pl-8"
      description="Demo: a document says North sold 120 units, South 80 and West 45. A reactive block below it reads 245 units in total, a second reads North's share of 49 percent, and a bar chart shows the three regions. The North figure is edited to 150. The source paragraph lights up, the total rewrites to 275 units and the chart's North bar grows, then the share block rewrites to 55 percent."
    >
      <MotionConfig reducedMotion="user">
        <div className="relative w-full max-w-2xl">
          <div className="mb-5 text-3xl font-medium tracking-tight text-foreground">
            Q3 sales
          </div>
          <div className="max-w-md text-lg leading-8 text-body">
            <Highlightable
              highlighted={scene.highlighted === "para"}
              className="mb-4"
            >
              <p>
                Units sold in Q3: North{" "}
                <span ref={targetRef("north")} className="relative">
                  <span
                    className={cn(
                      "rounded-xs transition-colors duration-100",
                      scene.northSelected && "bg-primary/30",
                    )}
                  >
                    {scene.northText}
                  </span>
                  {scene.showCaret && (
                    <span className="absolute top-[0.3em] -right-px h-[1.1em] w-px bg-primary" />
                  )}
                </span>
                , South {SOUTH}, West {WEST}.
              </p>
            </Highlightable>
            <ReactiveBlock
              regenerating={scene.regenerating === "first"}
              highlighted={scene.highlighted === "total"}
              instruction="“Total units sold”"
              className="mb-4"
            >
              <p>
                <NumberFlow value={scene.total} className="tabular-nums" />{" "}
                units sold across three regions.
              </p>
            </ReactiveBlock>
            <ReactiveBlock
              regenerating={scene.regenerating === "share"}
              instruction="“North’s share of the total”"
              className="mb-4"
            >
              <p>
                North brought in{" "}
                <NumberFlow
                  value={scene.share}
                  suffix="%"
                  className="tabular-nums"
                />{" "}
                of them.
              </p>
            </ReactiveBlock>
            <ReactiveBlock
              regenerating={scene.regenerating === "first"}
              chart
              instruction="“Units by region, as a bar chart”"
              className="mt-8"
            >
              {hydrated ? (
                <FlowdocsChart spec={spec} />
              ) : (
                <ChartPlaceholder north={scene.chartNorth} />
              )}
            </ReactiveBlock>
          </div>
          <span
            ref={targetRef("rest")}
            className="absolute right-10 bottom-24 size-px"
          />
        </div>
        <DemoCursor
          locate={() =>
            scene.cursorAt === "north"
              ? pointOf("north", 0.7, 0.55)
              : scene.cursorAt === "aside"
                ? pointOf("north", 1.4, -0.7)
                : pointOf("rest")
          }
          kind={scene.cursorKind}
          pressed={scene.pressed}
          hidden={reduced}
          moveKey={`${scene.cursorAt}-${layoutVersion}`}
        />
      </MotionConfig>
    </DemoStage>
  );
}
