import { Wordmark } from "@/components/flow/wordmark";
import { cn } from "@/lib/utils";
import { PAGE_WIDTH } from "./styles";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div
        className={cn(
          PAGE_WIDTH,
          "flex flex-col gap-4 py-8 text-sm text-quiet sm:flex-row sm:items-center sm:justify-between",
        )}
      >
        <Wordmark className="text-lg" />
      </div>
    </footer>
  );
}
