import { useState, type KeyboardEvent, type SubmitEvent } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type BlockPromptProps = {
  autoFocus: boolean;
  example: string;
  submitLabel: string;
  ariaLabel: string;
  onSubmit: (prompt: string) => void;
  onCancel: (refocus: boolean) => void;
};

export function BlockPrompt({
  autoFocus,
  example,
  submitLabel,
  ariaLabel,
  onSubmit,
  onCancel,
}: BlockPromptProps) {
  const [draft, setDraft] = useState("");

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft.trim()) onSubmit(draft.trim());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel(true);
    } else if (event.key === "Tab" && !draft.trim()) {
      event.preventDefault();
      setDraft(example);
    }
  };

  const handleBlur = () => {
    if (!draft.trim() && document.hasFocus()) onCancel(false);
  };

  return (
    <form onSubmit={submit} className="mb-3.5">
      <Input
        autoFocus={autoFocus}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={`Try: ${example.toLowerCase()}`}
        aria-label={ariaLabel}
        className="h-auto rounded-none border-0 border-b border-quiet/50 bg-transparent p-0 pb-1 text-[length:inherit] leading-[inherit] text-quiet transition-colors hover:border-quiet/70 focus:text-foreground focus-visible:border-quiet/80 focus-visible:ring-0 md:text-[length:inherit]"
      />
      <div
        className={cn(
          "mt-1.5 text-xs text-quiet transition-opacity",
          draft && "opacity-0",
        )}
      >
        Tab to use the example · Enter to {submitLabel} · Esc to cancel
      </div>
    </form>
  );
}
