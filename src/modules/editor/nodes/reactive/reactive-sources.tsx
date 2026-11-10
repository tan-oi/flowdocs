import { Button } from "@/components/ui/button";

export type SourceChip = {
  id: string;
  label: string;
  lost: boolean;
};

export function ReactiveSources({
  chips,
  onOpen,
}: {
  chips: SourceChip[];
  onOpen: (id: string) => void;
}) {
  if (chips.length === 0) return null;
  return (
    <div className="flex-wrap items-center gap-1 text-xs text-quiet group-hover:flex group-hover:mt-2 hidden">
      <span className="mr-0.5">Reads</span>
      {chips.map((chip) =>
        chip.lost ? (
          <span
            key={chip.id}
            className="rounded-md px-2 py-1 text-error line-through"
          >
            {chip.label}
          </span>
        ) : (
          <Button
            key={chip.id}
            variant="secondary"
            size="xs"
            className="max-w-48 font-normal text-muted-foreground hover:text-foreground"
            onClick={() => onOpen(chip.id)}
          >
            <span className="truncate">{chip.label}</span>
          </Button>
        )
      )}
    </div>
  );
}
