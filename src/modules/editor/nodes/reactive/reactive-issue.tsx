import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import type { Dependency } from "@/src/modules/editor/api/types";

export const SQUIGGLE =
  "underline decoration-error/80 decoration-wavy decoration-1 underline-offset-4";

export type Issue =
  | { kind: "lost"; lost: Dependency[]; someLeft: boolean }
  | { kind: "failed"; hasOutput: boolean };

type IssueProps = {
  issue: Issue;
  busy: boolean;
  onRegenerate: () => void;
  onDelete: () => void;
};

const SHOWN_SOURCES = 2;

function describe(issue: Issue) {
  if (issue.kind === "failed") {
    return issue.hasOutput
      ? {
          title: "Update failed",
          detail: "Showing the last version.",
          action: "Try again",
        }
      : {
          title: "Couldn't write this",
          detail: "The agent didn't return anything.",
          action: "Try again",
        };
  }
  return {
    title:
      issue.lost.length > 1
        ? "Sources empty or deleted"
        : "Source empty or deleted",
    detail: issue.someLeft
      ? "Regenerate to use the sources that are left."
      : "Regenerate to pick new ones from this page.",
    action: "Regenerate",
  };
}

function IssueBody({ issue, busy, onRegenerate, onDelete }: IssueProps) {
  const { title, detail, action } = describe(issue);
  const lost = issue.kind === "lost" ? issue.lost : [];
  const hidden = lost.length - SHOWN_SOURCES;

  return (
    <div role="alert" className="flex gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-[13px] leading-snug font-medium text-foreground">
          {title}
        </div>
        <div className="mt-0.5 text-xs leading-snug text-muted-foreground">
          {detail}
        </div>
        {lost.length > 0 && (
          <ul className="mt-2.5 space-y-1">
            {lost.slice(0, SHOWN_SOURCES).map((dependency) => (
              <li
                key={dependency.sourceId}
                className="truncate rounded-md bg-accent/50 px-2 py-1 text-xs text-quiet line-through decoration-error/60"
              >
                {dependency.lastUsedText}
              </li>
            ))}
            {hidden > 0 && (
              <li className="px-2 text-xs text-quiet">+{hidden} more</li>
            )}
          </ul>
        )}
        <div className="mt-3 flex gap-1">
          <Button
            size="xs"
            disabled={busy}
            onClick={onRegenerate}
            className="rounded-full bg-orange-soft px-2.5 text-primary transition-[background-color,transform] duration-150 hover:bg-primary/20 active:scale-95"
          >
            {action}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={onDelete}
            className="rounded-full px-2.5 text-quiet transition-[background-color,color,transform] duration-150 hover:bg-accent hover:text-foreground active:scale-95 dark:hover:bg-accent"
          >
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ReactiveIssueHover({
  children,
  ...props
}: IssueProps & { children: ReactNode }) {
  return (
    <HoverCard>
      <HoverCardTrigger delay={150} render={<div />}>
        {children}
      </HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="start"
        alignOffset={0}
        className="w-72 rounded-xl p-3.5 shadow-popover ring-0"
      >
        <IssueBody {...props} />
      </HoverCardContent>
    </HoverCard>
  );
}

export function ReactiveIssueBar(props: IssueProps) {
  return (
    <div className="absolute inset-0 z-1 flex items-center justify-center">
      <div className="w-72 rounded-xl bg-popover p-3.5 shadow-popover">
        <IssueBody {...props} />
      </div>
    </div>
  );
}
