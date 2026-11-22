"use client";

import { useLayoutEffect, useRef } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { MousePointer2, TextCursor } from "lucide-react";
import { cn } from "@/lib/utils";

export type CursorKind = "pointer" | "ibeam";
type Point = { x: number; y: number };

const TRAVEL_EASE = [0.45, 0, 0.1, 1] as const;

export function DemoCursor({
  locate,
  kind,
  pressed,
  hidden,
  moveKey,
}: {
  locate: () => Point | null;
  kind: CursorKind;
  pressed: boolean;
  hidden: boolean;
  moveKey: string;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const hasPlaced = useRef(false);

  useLayoutEffect(() => {
    const target = locate();
    if (!target) return;
    if (!hasPlaced.current) {
      x.jump(target.x);
      y.jump(target.y);
      hasPlaced.current = true;
      return;
    }
    const options = { duration: 0.7, ease: TRAVEL_EASE };
    const moveX = animate(x, target.x, options);
    const moveY = animate(y, target.y, options);
    return () => {
      moveX.stop();
      moveY.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveKey]);

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-30"
      style={{ x, y }}
      animate={{ opacity: hidden ? 0 : 1 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        animate={{ scale: pressed ? 0.86 : 1 }}
        transition={{ duration: 0.12, ease: "easeOut" }}
        className="relative"
      >
        <MousePointer2
          strokeWidth={1.5}
          className={cn(
            "absolute -top-1 -left-1 size-5 fill-foreground text-background transition-opacity duration-150",
            kind !== "pointer" && "opacity-0",
          )}
        />
        <TextCursor
          strokeWidth={1.75}
          className={cn(
            "absolute -top-2.5 -left-2.5 size-5 text-foreground transition-opacity duration-150",
            kind !== "ibeam" && "opacity-0",
          )}
        />
      </motion.div>
    </motion.div>
  );
}
