"use client";

import { useRef } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SaveDot } from "@/components/flow/save-dot";
import { cn } from "@/lib/utils";
import { DemoCursor, type CursorKind } from "./demo-cursor";
import { DemoStage } from "./demo-stage";
import { useCursorTargets, useDemo, type Frame } from "./use-demo";

const PROMPT = "Make it shorter and add the date";
const EASE = [0.23, 1, 0.32, 1] as const;

type Scene = {
  typed: string;
  step: "empty" | "typing" | "working" | "review";
  pendingEdits: 0 | 1 | 2;
  cursorAt: "rest" | "prompt" | "accept";
  cursorKind: CursorKind;
  pressed: boolean;
};

const START_SCENE: Scene = {
  typed: "",
  step: "empty",
  pendingEdits: 2,
  cursorAt: "rest",
  cursorKind: "pointer",
  pressed: false,
};

function animatedFrames(): Frame<Scene>[] {
  const atPrompt = {
    ...START_SCENE,
    cursorAt: "prompt" as const,
    cursorKind: "ibeam" as const,
  };
  const typing = PROMPT.split(" ").map((_, i, words) => ({
    scene: {
      ...atPrompt,
      step: "typing" as const,
      typed: words.slice(0, i + 1).join(" "),
    },
    ms: 150 + words[i].length * 35,
  }));
  const review = { ...START_SCENE, step: "review" as const, typed: PROMPT };
  const atAccept = { ...review, cursorAt: "accept" as const };
  return [
    { scene: START_SCENE, ms: 1200 },
    { scene: atPrompt, ms: 760 },
    { scene: { ...atPrompt, pressed: true }, ms: 100 },
    { scene: { ...atPrompt, step: "typing", typed: "" }, ms: 300 },
    ...typing,
    { scene: { ...atPrompt, step: "typing", typed: PROMPT }, ms: 380 },
    { scene: { ...START_SCENE, step: "working", typed: PROMPT }, ms: 1500 },
    { scene: review, ms: 1100 },
    { scene: atAccept, ms: 900 },
    { scene: { ...atAccept, pressed: true }, ms: 110 },
    { scene: { ...atAccept, pendingEdits: 1 }, ms: 1300 },
    { scene: { ...atAccept, pendingEdits: 1, pressed: true }, ms: 110 },
    { scene: { ...atAccept, pendingEdits: 0 }, ms: 600 },
    { scene: { ...review, pendingEdits: 0 }, ms: 2200 },
  ];
}

function reducedFrames(): Frame<Scene>[] {
  const review = { ...START_SCENE, step: "review" as const, typed: PROMPT };
  return [
    { scene: START_SCENE, ms: 1800 },
    { scene: { ...START_SCENE, step: "typing", typed: PROMPT }, ms: 1400 },
    { scene: { ...START_SCENE, step: "working", typed: PROMPT }, ms: 1400 },
    { scene: review, ms: 2200 },
    { scene: { ...review, pendingEdits: 1 }, ms: 1600 },
    { scene: { ...review, pendingEdits: 0 }, ms: 3000 },
  ];
}

const buildFrames = (reduced: boolean) =>
  reduced ? reducedFrames() : animatedFrames();

const COLLAPSE = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.32, ease: EASE },
};

function Inserted({
  accepted,
  children,
}: {
  accepted: boolean;
  children: string;
}) {
  return (
    <span
      className={cn(
        "rounded-[3px] text-foreground transition-colors duration-500 ease-out",
        accepted ? "bg-transparent text-body" : "bg-orange-soft",
      )}
    >
      {children}
    </span>
  );
}

function Deleted({ children }: { children: string }) {
  return (
    <span className="text-quiet line-through decoration-error/70">
      {children}
    </span>
  );
}

export function GenerateDemo() {
  const stageRef = useRef<HTMLDivElement>(null);
  const { scene, loopCount, playing, reduced, toggle } = useDemo(
    buildFrames,
    stageRef,
  );
  const { targetRef, pointOf, layoutVersion } = useCursorTargets<
    "prompt" | "accept" | "rest"
  >(stageRef);
  const review = scene.step === "review";
  const firstPending = review && scene.pendingEdits === 2;
  const secondPending = review && scene.pendingEdits >= 1;
  const bothPending = scene.pendingEdits === 2;

  return (
    <DemoStage
      stageRef={stageRef}
      playing={playing}
      onToggle={toggle}
      caption="Live demo"
      className="rounded-2xl border border-border/60 bg-background shadow-raised"
      description="Demo: a short launch note has a wordy second sentence. A Generate block is asked to make it shorter and add the date. The agent suggests replacing next week with on Tuesday, 24 November, and replacing the wordy sentence with a short thank-you. Insertions are highlighted and deletions are struck through. Both suggestions are accepted one at a time."
    >
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={loopCount}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="relative min-h-92"
          >
            <div className="mx-auto w-full max-w-130 px-9 pt-9 pb-24 text-sm leading-6.5 text-body sm:px-10">
              <div className="mb-4 text-2xl font-medium tracking-tight text-foreground">
                Launch note
              </div>
              <p className="mb-4">
                The new editor ships{" "}
                {review ? (
                  <>
                    <AnimatePresence initial={false}>
                      {firstPending && (
                        <motion.span
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <Deleted>next week</Deleted>{" "}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    <Inserted accepted={!firstPending}>
                      on Tuesday, 24 November
                    </Inserted>
                  </>
                ) : (
                  "next week"
                )}
                .
              </p>
              <AnimatePresence initial={false}>
                {(!review || secondPending) && (
                  <motion.div key="old" {...COLLAPSE}>
                    <p className="pb-4">
                      {secondPending ? (
                        <Deleted>
                          It has been a long road, and the team has worked very
                          hard on every single part of it.
                        </Deleted>
                      ) : (
                        "It has been a long road, and the team has worked very hard on every single part of it."
                      )}
                    </p>
                  </motion.div>
                )}
                {review && (
                  <motion.div key="new" {...COLLAPSE}>
                    <p className="pb-4">
                      <Inserted accepted={!secondPending}>
                        Thanks to everyone who built it.
                      </Inserted>
                    </p>
                  </motion.div>
                )}
                {!review && (
                  <motion.div key="prompt" {...COLLAPSE}>
                    <Prompt scene={scene} fieldRef={targetRef("prompt")} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <span
              ref={targetRef("rest")}
              className="absolute right-12 bottom-32 size-px"
            />
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>
          {review && scene.pendingEdits > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="absolute inset-x-0 bottom-4 flex justify-center"
            >
              <div className="flex h-10 items-center gap-1 rounded-full bg-popover px-1.5 shadow-popover">
                {bothPending && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    tabIndex={-1}
                    className="rounded-full text-quiet"
                    disabled
                  >
                    <ChevronLeft />
                  </Button>
                )}
                <span className="mx-2 text-[13px] whitespace-nowrap text-foreground tabular-nums">
                  {bothPending ? "1 of 2" : "1 suggested edit"}
                </span>
                {bothPending && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    tabIndex={-1}
                    className="rounded-full text-quiet"
                  >
                    <ChevronRight />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  tabIndex={-1}
                  className="rounded-full text-quiet max-sm:hidden"
                >
                  <X />
                  Reject
                </Button>
                <Button
                  ref={targetRef("accept")}
                  variant="ghost"
                  size="sm"
                  tabIndex={-1}
                  className={cn(
                    "rounded-full bg-orange-soft text-primary transition-[background-color,scale] duration-150",
                    scene.cursorAt === "accept" && "bg-primary/20",
                    scene.pressed && "scale-96",
                  )}
                >
                  <Check />
                  Accept
                </Button>
                {bothPending && (
                  <>
                    <Separator
                      orientation="vertical"
                      className="my-2 max-sm:hidden"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      tabIndex={-1}
                      className="rounded-full text-quiet max-sm:hidden"
                    >
                      Accept all
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <DemoCursor
          locate={() =>
            scene.cursorAt === "accept"
              ? pointOf("accept", 0.82, 0.7)
              : scene.cursorAt === "prompt"
                ? pointOf("prompt", 0.95, 0.5)
                : pointOf("rest")
          }
          kind={scene.cursorKind}
          pressed={scene.pressed}
          hidden={reduced}
          moveKey={`${scene.cursorAt}-${scene.pendingEdits}-${loopCount}-${layoutVersion}`}
        />
      </MotionConfig>
    </DemoStage>
  );
}

function Prompt({
  scene,
  fieldRef,
}: {
  scene: Scene;
  fieldRef: (node: HTMLElement | null) => void;
}) {
  if (scene.step === "working") {
    return (
      <div className="relative pb-4">
        <SaveDot state="working" className="top-1.5 -left-7" />
        <p className="text-quiet">{scene.typed}</p>
      </div>
    );
  }
  return (
    <div className="pb-3.5">
      <div
        ref={fieldRef}
        className="relative border-b border-quiet/50 pb-1 text-quiet"
      >
        {scene.step === "typing" ? (
          <span className="text-foreground">
            {scene.typed}
            <span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-primary" />
          </span>
        ) : (
          "Try: write an intro on pricing"
        )}
      </div>
      <div
        className={cn(
          "mt-1.5 text-xs text-quiet transition-opacity",
          scene.typed && "opacity-0",
        )}
      >
        Tab to use the example · Enter to write · Esc to cancel
      </div>
    </div>
  );
}
