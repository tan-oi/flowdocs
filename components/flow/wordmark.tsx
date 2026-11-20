import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-baseline font-medium tracking-[-0.045em] text-foreground",
        className,
      )}
    >
      flowdocs
      <span
        aria-hidden="true"
        className="ml-[0.08em] inline-block size-[0.2em] shrink-0 rounded-full bg-primary"
      />
    </span>
  );
}
