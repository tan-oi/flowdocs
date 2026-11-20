"use client";

import { useSyncExternalStore } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  readApiKey,
  readModel,
  subscribeAgentSettings,
} from "@/src/modules/agent/api-key";
import { DEFAULT_MODEL, MODELS } from "@/src/modules/agent/models";
import { ApiKeyDialog } from "./api-key-dialog";

const LOOK = {
  row: "w-full justify-start gap-2.5 rounded-md px-3 text-[13px] font-normal text-muted-foreground hover:text-foreground",
  hero: "h-10 gap-2 px-4 text-base font-normal text-muted-foreground hover:text-foreground",
};

export function KeyStatus({ look = "row" }: { look?: keyof typeof LOOK }) {
  const hasKey = useSyncExternalStore(
    subscribeAgentSettings,
    () => readApiKey() !== "",
    () => true,
  );
  const model = useSyncExternalStore(
    subscribeAgentSettings,
    readModel,
    () => DEFAULT_MODEL,
  );
  const name = MODELS.find((option) => option.id === model)?.name;
  const label =
    look === "row"
      ? hasKey
        ? name
        : "Add OpenRouter key"
      : hasKey
        ? "Key added"
        : "Add key";

  return (
    <ApiKeyDialog
      trigger={
        <Button
          variant="ghost"
          size={look === "hero" ? "lg" : "default"}
          aria-label={hasKey ? `AI model: ${name}` : "Add your OpenRouter key"}
          className={LOOK[look]}
        />
      }
    >
      <KeyRound className={look === "hero" ? "size-4" : "size-3.5"} />
      <span
        className={cn("min-w-0 truncate text-left", look === "row" && "flex-1")}
      >
        {label}
      </span>
      {!hasKey && look !== "hero" && (
        <span className="size-1.5 shrink-0 rounded-full bg-primary" />
      )}
    </ApiKeyDialog>
  );
}
