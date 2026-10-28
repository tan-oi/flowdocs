import type { ReactNode } from "react";
import { TriangleAlert, Unlink } from "lucide-react";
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
  { kind: "lost"; lost: Dependency[] } | { kind: "failed"; hasOutput: boolean };

type IssueProps = {
  issue: Issue;
  busy: boolean;
  onRegenerate: () => void;
  onDelete: () => void;
};

function describe(issue: Issue) {
  if (issue.kind === "failed") {
    return {
      Icon: TriangleAlert,
      title: "Couldn't update",
      detail: issue.hasOutput
        ? "The last update failed, so the old text is kept."
        : "The agent couldn't write this block.",
      action: "Try again",
    };
  }
  return {
    Icon: Unlink,
    title: "Lost its source",
    detail:
      issue.lost.length > 1
        ? `${issue.lost.length} blocks it read were deleted.`
        : `"${issue.lost[0].lastUsedText}" was deleted.`,
    action: "Regenerate",
  };
}

function IssueBody({ issue, busy, onRegenerate, onDelete }: IssueProps) {
  const { Icon, title, detail, action } = describe(issue);

  return (
    <div role="alert" className="flex gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-error" />
      <div className="min-w-0 flex-1">
        <div className="text-sm text-foreground">{title}</div>
        <div className="mt-0.5 line-clamp-2 text-xs text-quiet">{detail}</div>
        <div className="mt-2.5 flex gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={onRegenerate}
          >
            {action}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onDelete}
            className="text-quiet hover:text-foreground"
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
        className="w-80 p-3 shadow-popover ring-0"
      >
        <IssueBody {...props} />
      </HoverCardContent>
    </HoverCard>
  );
}

export function ReactiveIssueBar(props: IssueProps) {
  return (
    <div className="absolute inset-0 z-1 flex items-center justify-center">
      <div className="w-96 rounded-lg bg-popover p-3 shadow-popover">
        <IssueBody {...props} />
      </div>
    </div>
  );
}
