import { RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ReactiveToolsProps = {
  selected: boolean;
  running: boolean;
  onRegenerate?: () => void;
  onDelete: () => void;
};

export function ReactiveTools({
  selected,
  running,
  onRegenerate,
  onDelete,
}: ReactiveToolsProps) {
  return (
    <div
      className={cn(
        "absolute -top-1 -right-2 z-1 flex gap-0.5 rounded-lg bg-background p-0.5 opacity-0 transition-opacity group-hover:opacity-100",
        selected && "opacity-100",
      )}
    >
      {onRegenerate && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Regenerate"
          disabled={running}
          onClick={onRegenerate}
          className="text-quiet hover:text-foreground"
        >
          <RefreshCw className={cn(running && "animate-spin")} />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Delete block"
        onClick={onDelete}
        className="text-quiet hover:text-foreground"
      >
        <Trash2 />
      </Button>
    </div>
  );
}
