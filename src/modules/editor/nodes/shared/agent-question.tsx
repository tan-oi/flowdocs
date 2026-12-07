import { useState, type SubmitEvent } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Sits where the reactive label does and opens a small glass card with the question.
export function AgentQuestion({
  question,
  error,
  defaultOpen,
  isChart = false,
  onAnswer,
}: {
  question: string;
  error?: string;
  defaultOpen: boolean;
  isChart?: boolean;
  onAnswer: (answer: string) => void;
}) {
  const [draft, setDraft] = useState("");

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft.trim()) onAnswer(draft.trim());
  };

  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger
        render={<Button variant="ghost" size="xs" />}
        className={cn(
          "relative z-2 -ml-2 cursor-pointer font-normal xl:absolute xl:top-0.5 xl:left-full xl:ml-2.5",
          !isChart && "max-xl:-mt-3.5 max-xl:mb-2.5",
        )}
      >
        <span className="pointer-events-none flex items-center gap-1.5 text-quiet">
          <span aria-hidden className="size-1.5 rounded-full bg-primary" />
          Needs an answer
          <ChevronDown />
        </span>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        className="w-72 gap-0 rounded-xl bg-popover/70 px-4 pt-3.5 pb-3 text-[14px] leading-normal shadow-none ring-white/7 backdrop-blur-md backdrop-saturate-125"
      >
        <form onSubmit={submit}>
          <p className="mb-3 text-foreground">{question}</p>
          {error && <p className="mb-2 text-xs text-error">{error}</p>}
          <Input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Your answer"
            aria-label={question}
            className="h-auto rounded-none border-0 border-b border-quiet/50 bg-transparent p-0 pb-1 text-[length:inherit] leading-[inherit] text-quiet transition-colors hover:border-quiet/70 focus:text-foreground focus-visible:border-quiet/80 focus-visible:ring-0 md:text-[length:inherit]"
          />
          <div className="mt-2 text-xs text-quiet">
            Enter to answer · Esc to close
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
