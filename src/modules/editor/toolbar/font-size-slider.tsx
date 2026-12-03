"use client";

import { useEffect, useRef, useState } from "react";

const MIN = 6;
const MAX = 120;
const STEPS = 1000;
const THUMB_MIN = 8;
const THUMB_MAX = 128;

// Square-root scale: most of the track covers the small sizes people pick most.
const toSlider = (px: number) => Math.sqrt((px - MIN) / (MAX - MIN)) * STEPS;
const fromSlider = (step: number) =>
  Math.round(MIN + (step / STEPS) ** 2 * (MAX - MIN));
const clamp = (px: number) =>
  Math.min(MAX, Math.max(MIN, Math.round(px) || MIN));

export function FontSizeSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (px: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [open]);

  const position = Math.sqrt((value - MIN) / (MAX - MIN));
  const thumb = THUMB_MIN + position * (THUMB_MAX - THUMB_MIN);
  const labelOpacity = 0.2 + Math.max(0, Math.min(1, (thumb - 38) / 24)) * 0.52;

  return (
    <div
      ref={ref}
      data-open={open || undefined}
      className="group relative flex h-7 w-10 cursor-pointer items-center overflow-hidden rounded-md text-foreground transition-[width,background-color] duration-200 ease-out not-data-open:hover:bg-muted focus-within:bg-muted data-open:w-[178px] data-open:cursor-default data-open:bg-muted"
      onClick={() => setOpen(true)}
    >
      <div className="relative h-7 w-0 shrink-0 overflow-hidden opacity-0 transition-[width,opacity] duration-200 ease-out group-data-open:w-34 group-data-open:opacity-100 group-data-open:delay-50">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0.75 left-0.75 rounded-[5px] bg-accent"
          style={{ width: thumb - 3 }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-2 z-10 h-3 w-0.5 -translate-x-1/2 rounded-xs bg-foreground/80"
          style={{ left: thumb }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 left-2.5 z-10 text-xs/5 text-muted-foreground"
          style={{ opacity: labelOpacity }}
        >
          Size
        </span>
        <input
          type="range"
          min={0}
          max={STEPS}
          value={toSlider(value)}
          tabIndex={open ? 0 : -1}
          aria-label="Drag to change font size"
          className="absolute inset-0 z-20 m-0 size-full cursor-ew-resize opacity-0"
          onChange={(event) => onChange(fromSlider(Number(event.target.value)))}
        />
      </div>
      <input
        type="number"
        inputMode="numeric"
        min={MIN}
        max={MAX}
        value={draft ?? value}
        aria-label="Font size in pixels"
        className="relative z-20 h-7 w-10 shrink-0 cursor-[inherit] [appearance:textfield] bg-transparent p-0 text-center text-[13px]/5 tabular-nums outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setDraft(event.target.value);
          if (event.target.value) onChange(clamp(Number(event.target.value)));
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== "Escape") return;
          event.stopPropagation();
          setOpen(false);
          event.currentTarget.blur();
        }}
      />
    </div>
  );
}
