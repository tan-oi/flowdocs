import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type ReactiveToolsProps = {
  selected: boolean;
  onDelete: () => void;
};

export function ReactiveTools({ selected, onDelete }: ReactiveToolsProps) {
  return (
    <div
      className={cn(
        "absolute -top-1 -right-2 z-1 flex gap-0.5 rounded-lg bg-background p-0.5 opacity-0 transition-opacity group-hover:opacity-100",
        selected && "opacity-100",
      )}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Delete reactive block"
              onClick={onDelete}
              className="text-quiet hover:text-foreground"
            />
          }
        >
          <Trash2 />
        </TooltipTrigger>
        <TooltipContent>Delete reactive block</TooltipContent>
      </Tooltip>
    </div>
  );
}
