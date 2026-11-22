"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { MODELS } from "@/src/modules/agent/models";
import { SQUIGGLE } from "@/src/modules/editor/nodes/reactive/reactive-issue";
import { ReactivePebble } from "@/src/modules/editor/nodes/reactive/reactive-pebble";
import { CARD } from "./styles";

function MenuRow({
  active = false,
  children,
}: {
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex h-8 items-center justify-between rounded-md px-2.5 text-sm text-foreground",
        active && "bg-accent",
      )}
    >
      {children}
    </div>
  );
}

export function SourcesPreview({ className }: { className?: string }) {
  return (
    <div inert className={cn(CARD, "px-9 py-7", className)}>
      <p className="rounded-md bg-orange-soft shadow-[0_0_0_6px_var(--orange-soft)]">
        Pricing starts at $12 a seat each month, billed yearly.
      </p>
      <div className="relative mt-4">
        <ReactivePebble
          state="here"
          className="top-1.5 -left-6"
          onHover={() => {}}
        />
        <p>A team of ten pays $1,440 a year.</p>
      </div>
      <div className="mt-4 ml-auto w-56 max-w-full rounded-xl bg-popover p-1 shadow-popover">
        <div className="px-2.5 pt-1.5 pb-2">
          <div className="text-xs text-quiet">Prompt</div>
          <p className="text-sm leading-snug text-body">
            Yearly cost for a team of ten
          </p>
        </div>
        <div className="mx-1 my-1 h-px bg-border" />
        <MenuRow>Regenerate</MenuRow>
        <MenuRow active>
          Sources
          <ChevronRight className="size-3.5 text-quiet" />
        </MenuRow>
        <MenuRow>Delete</MenuRow>
      </div>
    </div>
  );
}

export function MissingSourcePreview({ className }: { className?: string }) {
  return (
    <div inert className={cn(CARD, "px-9 py-7", className)}>
      <div className="relative">
        <ReactivePebble
          state="failed"
          className="top-1.5 -left-6"
          onHover={() => {}}
        />
        <p className={SQUIGGLE}>A team of ten pays $1,440 a year.</p>
      </div>
      <div className="mt-4 w-72 max-w-full rounded-xl bg-popover p-3.5 shadow-popover">
        <div className="flex gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm leading-snug font-medium text-foreground">
              Source deleted
            </div>
            <div className="mt-0.5 text-xs leading-snug text-muted-foreground">
              Regenerate to pick new ones from this page.
            </div>
            <div className="mt-2.5 truncate rounded-md bg-accent/50 px-2 py-1 text-xs text-quiet line-through decoration-error/60">
              Pricing starts at $12 a seat each month
            </div>
            <div className="mt-3 flex gap-1">
              <Button
                size="xs"
                tabIndex={-1}
                className="rounded-full bg-orange-soft px-2.5 text-primary"
              >
                Regenerate
              </Button>
              <Button
                size="xs"
                variant="ghost"
                tabIndex={-1}
                className="rounded-full px-2.5 text-quiet"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function KeyDialogPreview({ className }: { className?: string }) {
  return (
    <div inert className={cn(CARD, "grid gap-4 p-6", className)}>
      <div>
        <div className="text-base font-medium text-foreground">
          Your OpenRouter key
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          It stays in this browser.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="landing-key">Key</Label>
        <Input
          id="landing-key"
          type="password"
          readOnly
          tabIndex={-1}
          defaultValue="sk-or-v1-0000000000000000"
        />
      </div>
      <div className="grid gap-2">
        <Label>Model</Label>
        <Button variant="outline" tabIndex={-1} className="justify-between">
          {MODELS[0].name}
          <ChevronDown />
        </Button>
      </div>
    </div>
  );
}

const EXAMPLE_JOBS = [
  {
    label: "Totals",
    prompt: "Add up the units in the paragraph above",
    output: "275 units sold across three regions.",
  },
  {
    label: "Summaries",
    prompt: "Summarize this section in two lines",
    output:
      "Every region grew in Q3. North led with 150 units, West trailed at 45.",
  },
  {
    label: "Recommendations",
    prompt: "Which plan fits a team of twelve?",
    output: "Team, at $12 a seat: $1,728 a year, billed yearly.",
  },
  {
    label: "Status lines",
    prompt: "Where do the launch tasks stand?",
    output: "Four of six tasks are done. Docs and the pricing page are left.",
  },
  {
    label: "Chains",
    prompt: "North’s share of the total above",
    output: "North brought in 55% of them.",
  },
];

export function JobList({ className }: { className?: string }) {
  return (
    <ul className={cn("border-t border-border", className)}>
      {EXAMPLE_JOBS.map((job) => (
        <li
          key={job.label}
          className="grid gap-x-8 gap-y-1.5 border-b border-border py-6 sm:grid-cols-[9rem_minmax(0,1fr)]"
        >
          <span className="text-sm text-muted-foreground">{job.label}</span>
          <div className="min-w-0">
            <p className="text-sm text-quiet">“{job.prompt}”</p>
            <p className="relative mt-1.5 pl-6 text-base text-pretty text-foreground">
              <ReactivePebble
                state="here"
                className="top-1.5 left-0"
                onHover={() => {}}
              />
              {job.output}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
