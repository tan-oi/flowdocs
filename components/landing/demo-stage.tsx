"use client";

import type { ReactNode, RefObject } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function DemoStage({
  stageRef,
  playing,
  onToggle,
  description,
  caption,
  className,
  footerClassName,
  children,
}: {
  stageRef: RefObject<HTMLDivElement | null>;
  playing: boolean;
  onToggle: () => void;
  description: string;
  caption: string;
  className?: string;
  footerClassName?: string;
  children: ReactNode;
}) {
  return (
    <figure>
      <p className="sr-only">{description}</p>
      <div
        ref={stageRef}
        inert
        className={cn("relative overflow-hidden select-none", className)}
      >
        {children}
      </div>
      <figcaption
        className={cn(
          "mt-4 flex items-center justify-between gap-4 text-sm text-quiet",
          footerClassName,
        )}
      >
        <span className="text-pretty">{caption}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          aria-label={playing ? "Pause demo" : "Play demo"}
          className="-mr-2.5 shrink-0 text-quiet hover:text-foreground"
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : "Play"}
        </Button>
      </figcaption>
    </figure>
  );
}
