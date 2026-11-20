"use client";

import { useState } from "react";
import { ChevronDown, KeyRound } from "lucide-react";
import { toast } from "@/components/flow/toast";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  readApiKey,
  readModel,
  saveApiKey,
  saveModel,
} from "@/src/modules/agent/api-key";
import {
  DEFAULT_MODEL,
  MODELS,
  toModel,
  type ModelId,
} from "@/src/modules/agent/models";

export function ApiKeyDialog({
  trigger,
  children,
}: {
  trigger?: React.ReactElement;
  children?: React.ReactNode;
} = {}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState(false);
  const [model, setModel] = useState<ModelId>(DEFAULT_MODEL);
  const current = MODELS.find((option) => option.id === model)!;

  const save = (key: string) => {
    saveApiKey(key);
    saveModel(model);
    toast.done(key ? "Key saved" : "Key removed");
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          const key = readApiKey();
          setDraft(key);
          setSaved(Boolean(key));
          setModel(readModel());
        }
        setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          trigger ?? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="OpenRouter key"
              className="text-quiet hover:text-foreground"
            />
          )
        }
      >
        {children ?? <KeyRound />}
      </DialogTrigger>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            save(draft.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>Your OpenRouter key</DialogTitle>
            <DialogDescription>
              The agent runs on your own OpenRouter key. It stays in this
              browser. The app sends it only with agent requests.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="openrouter-key">Key</Label>
            <Input
              id="openrouter-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="sk-or-..."
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Model</Label>
            <DropdownMenu>
              <DropdownMenuTrigger
                disabled={!draft.trim()}
                render={
                  <Button variant="outline" className="justify-between" />
                }
              >
                {current.name}
                <ChevronDown />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup
                  value={model}
                  onValueChange={(id) => setModel(toModel(String(id)))}
                >
                  {MODELS.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.id}
                      value={option.id}
                      closeOnClick
                    >
                      {option.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <DialogFooter>
            {saved && (
              <Button
                type="button"
                variant="ghost"
                className="text-quiet hover:text-foreground"
                onClick={() => save("")}
              >
                Remove
              </Button>
            )}
            <DialogClose render={<Button type="button" variant="ghost" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={!draft.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
