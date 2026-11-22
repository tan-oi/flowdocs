"use client";

import { useRef, type ReactNode } from "react";
import {
  MotionConfig,
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "./use-demo";

const EASE = [0.22, 1, 0.36, 1] as const;

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 0.6, ease: EASE, delay }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export type TaglinePart = string | { icon: ReactNode; label: string };

function ScrollWord({
  progress,
  range,
  children,
}: {
  progress: MotionValue<number>;
  range: [number, number];
  children: ReactNode;
}) {
  const opacity = useTransform(progress, range, [0.3, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {children}
    </motion.span>
  );
}

export function InlineIcon({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "mx-[0.06em] inline-grid size-[0.82em] translate-y-[0.08em] place-items-center rounded-[0.24em] bg-orange-soft align-baseline text-primary [&_svg]:size-[0.5em]",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Tagline({
  parts,
  className,
}: {
  parts: TaglinePart[];
  className?: string;
}) {
  const taglineRef = useRef<HTMLParagraphElement>(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({
    target: taglineRef,
    offset: ["start 85%", "end 45%"],
  });

  const words = parts.flatMap((part): TaglinePart[] =>
    typeof part === "string" ? part.split(" ").filter(Boolean) : [part],
  );
  const wordShare = 1 / words.length;

  return (
    <p ref={taglineRef} className={className}>
      {words.map((word, i) => {
        const content =
          typeof word === "string" ? (
            word
          ) : (
            <InlineIcon label={word.label}>{word.icon}</InlineIcon>
          );
        const space = i < words.length - 1 ? " " : "";
        if (reduced)
          return (
            <span key={i}>
              {content}
              {space}
            </span>
          );
        return (
          <ScrollWord
            key={i}
            progress={scrollYProgress}
            range={[i * wordShare, (i + 1) * wordShare]}
          >
            {content}
            {space}
          </ScrollWord>
        );
      })}
    </p>
  );
}
