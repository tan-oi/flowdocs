import { cn } from "@/lib/utils";

export type PebbleState = "here" | "working" | "failed";

export function ReactivePebble({
  state,
  className,
  onHover,
}: {
  state: PebbleState;
  className?: string;
  onHover: (hovering: boolean) => void;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      className={cn(
        "absolute size-3 text-body transition-colors duration-200",
        state === "working" &&
          "animate-spin text-primary [animation-duration:2.4s] motion-reduce:[animation-duration:6s]",
        state === "failed" && "text-destructive",
        className,
      )}
    >
      <path
        fill="currentColor"
        d="M5.2 2.1c1.9-.5 4.3.2 5 2.2.8 2.1-.4 4.6-2.6 5.3-2.3.8-5-.1-5.6-2.3-.6-2 .9-4.6 3.2-5.2z"
      />
    </svg>
  );
}
