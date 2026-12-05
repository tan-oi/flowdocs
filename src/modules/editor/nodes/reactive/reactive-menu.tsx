import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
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
import { describe, type Issue } from "./reactive-issue";

export type SourceChip = {
  id: string;
  label: string;
  lost: boolean;
};

type ReactiveMenuProps = {
  busy: boolean;
  busyLabel: string;
  prompt: string;
  sources: SourceChip[];
  live: string[];
  onRegenerate: () => void;
  onOpenSource: (id: string) => void;
  onDelete: () => void;
  onHighlight: (ids: string[]) => void;
  issue: Issue | null;
  isChart: boolean;
};

export function ReactiveMenu({
  busy,
  busyLabel,
  prompt,
  sources,
  live,
  onRegenerate,
  onOpenSource,
  onDelete,
  onHighlight,
  issue,
  isChart,
}: ReactiveMenuProps) {
  const tone = busy ? "text-primary" : issue ? "text-error" : "text-quiet";
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const afterClose = useRef<(() => void) | null>(null);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) afterClose.current = null;
      }}
      onOpenChangeComplete={(open) => {
        if (!open) afterClose.current?.();
      }}
    >
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="xs" />}
        className={cn(
          "relative z-2 -ml-2 cursor-pointer font-normal xl:absolute xl:top-0.5 xl:left-full xl:ml-2.5",
          !isChart && "max-xl:-mt-3.5 max-xl:mb-2.5",
        )}
      >
        <span
          className={cn("pointer-events-none flex items-center gap-1", tone)}
        >
          {busy ? (
            <span
              key={busyLabel}
              className="animate-in duration-300 ease-out fade-in"
            >
              {busyLabel}…
            </span>
          ) : (
            labelOf(issue, sources.length)
          )}
          <ChevronDown />
        </span>
      </DropdownMenuTrigger>
      <FlowMenuContent
        side="bottom"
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
        {issue && <IssueNote issue={issue} />}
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
                      "text-error line-through data-disabled:opacity-100",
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

function IssueNote({ issue }: { issue: Issue }) {
  const { title, detail } = describe(issue);
  return (
    <div className="px-2.5 pb-2 text-xs leading-snug">
      <div className="text-foreground">{title}</div>
      <p className="mt-0.5 text-muted-foreground">{detail}</p>
    </div>
  );
}

function labelOf(issue: Issue | null, count: number): string {
  if (issue?.kind === "lost")
    return issue.lost.length > 1 ? "Sources missing" : "Source missing";
  if (issue) return issue.hasOutput ? "Update failed" : "Not written";
  if (count === 0) return "No sources";
  return count === 1 ? "1 source" : `${count} sources`;
}
