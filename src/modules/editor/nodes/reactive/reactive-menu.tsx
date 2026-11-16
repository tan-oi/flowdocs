import { useRef, useState } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuSub,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FlowMenuContent,
  FlowMenuItem,
  FlowMenuSeparator,
  FlowMenuSubContent,
  FlowMenuSubTrigger,
} from "@/components/flow/menu";
import { cn } from "@/lib/utils";

export type SourceChip = {
  id: string;
  label: string;
  lost: boolean;
};

type ReactiveMenuProps = {
  busy: boolean;
  prompt: string;
  sources: SourceChip[];
  onRegenerate: () => void;
  onOpenSource: (id: string) => void;
  onDelete: () => void;
  onHighlight: (ids: string[]) => void;
};

export function ReactiveMenu({
  busy,
  prompt,
  sources,
  onRegenerate,
  onOpenSource,
  onDelete,
  onHighlight,
}: ReactiveMenuProps) {
  const live = sources.filter((source) => !source.lost).map(({ id }) => id);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const afterClose = useRef<(() => void) | null>(null);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) afterClose.current = null;
        else onHighlight([]);
      }}
      onOpenChangeComplete={(open) => {
        if (!open) afterClose.current?.();
      }}
    >
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" />}
        aria-label="Reactive block options"
        className={cn(
          "cursor-pointer absolute top-0 -right-9 z-1 text-quiet opacity-0 transition-opacity group-hover:opacity-100 hover:bg-transparent hover:text-foreground focus-visible:border-transparent focus-visible:ring-0 aria-expanded:bg-transparent data-popup-open:text-foreground data-popup-open:opacity-100 dark:hover:bg-transparent"
        )}
      >
        <Ellipsis />
      </DropdownMenuTrigger>
      <FlowMenuContent
        side="right"
        align="start"
        finalFocus={() => afterClose.current === null}
        className="w-64"
      >
        <div className="px-2.5 pt-1.5 pb-2">
          <div className="text-[11px] text-quiet">Prompt</div>
          <p className="line-clamp-3 text-[13px] leading-snug text-body">
            {prompt}
          </p>
        </div>
        <FlowMenuSeparator />
        <FlowMenuItem disabled={busy} onClick={onRegenerate}>
          Regenerate
        </FlowMenuItem>
        {sources.length > 0 && (
          <DropdownMenuSub
            onOpenChange={(open) => {
              setSourcesOpen(open);
              onHighlight(open ? live : []);
            }}
          >
            <FlowMenuSubTrigger>Sources</FlowMenuSubTrigger>
            <FlowMenuSubContent>
              {sources.map((source) => (
                <FlowMenuItem
                  key={source.id}
                  disabled={source.lost}
                  onClick={() => {
                    afterClose.current = () => onOpenSource(source.id);
                  }}
                  onPointerEnter={() =>
                    !source.lost && onHighlight([source.id])
                  }
                  // A closing submenu still fires leave events while it animates out.
                  onPointerLeave={() => sourcesOpen && onHighlight(live)}
                  className={cn(
                    source.lost &&
                      "text-error line-through data-disabled:opacity-100"
                  )}
                >
                  <span className="truncate">{source.label}</span>
                </FlowMenuItem>
              ))}
            </FlowMenuSubContent>
          </DropdownMenuSub>
        )}
        <FlowMenuSeparator />
        <FlowMenuItem onClick={onDelete}>Delete</FlowMenuItem>
      </FlowMenuContent>
    </DropdownMenu>
  );
}
