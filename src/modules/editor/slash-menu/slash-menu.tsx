import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import type { SlashItem } from "./items";

export type SlashMenuHandle = { onKeyDown: (props: SuggestionKeyDownProps) => boolean };

type SlashMenuProps = SuggestionProps<SlashItem, SlashItem> & { ref?: Ref<SlashMenuHandle> };

export function SlashMenu({ items, command, ref }: SlashMenuProps) {
  const [value, setValue] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const groups = Map.groupBy(items, (item) => item.group);
  const ordered = [...groups.values()].flat();
  const active = ordered.some((item) => item.title === value) ? value : (ordered[0]?.title ?? "");

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (ordered.length === 0) return false;
      const index = ordered.findIndex((item) => item.title === active);
      if (event.key === "ArrowDown") {
        setValue(ordered[(index + 1) % ordered.length].title);
        return true;
      }
      if (event.key === "ArrowUp") {
        setValue(ordered[(index - 1 + ordered.length) % ordered.length].title);
        return true;
      }
      if (event.key === "Enter") {
        command(ordered[index]);
        return true;
      }
      return false;
    },
  }));

  useEffect(() => {
    listRef.current?.querySelector("[data-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <Command
      value={active}
      onValueChange={setValue}
      shouldFilter={false}
      className="h-auto w-56 rounded-lg! bg-popover shadow-popover"
    >
      <CommandList ref={listRef}>
        <CommandEmpty className="py-3 text-[13px] text-muted-foreground">No blocks</CommandEmpty>
        {[...groups].map(([group, groupItems]) => (
          <CommandGroup key={group} heading={group} className="p-0">
            {groupItems.map((item) => (
              <CommandItem
                key={item.title}
                value={item.title}
                onSelect={() => command(item)}
                className="h-7 cursor-pointer gap-2 px-2.5 py-0 text-[13px] text-muted-foreground data-selected:bg-accent"
              >
                <item.icon />
                {item.title}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </Command>
  );
}
