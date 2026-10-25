import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { motion } from "motion/react";
import type {
  SuggestionKeyDownProps,
  SuggestionProps,
} from "@tiptap/suggestion";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import type { SlashItem } from "./items";

export type SlashMenuHandle = {
  onKeyDown: (props: SuggestionKeyDownProps) => boolean;
};

type SlashMenuProps = SuggestionProps<SlashItem, SlashItem> & {
  ref?: Ref<SlashMenuHandle>;
};

function Title({ title, query }: { title: string; query: string }) {
  const at = query ? title.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return title;
  return (
    <span>
      {title.slice(0, at)}
      <mark className="bg-transparent text-foreground underline decoration-primary underline-offset-3">
        {title.slice(at, at + query.length)}
      </mark>
      {title.slice(at + query.length)}
    </span>
  );
}

export function SlashMenu({ items, query, command, ref }: SlashMenuProps) {
  const [value, setValue] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const groups = Map.groupBy(items, (item) => item.group);
  const ordered = [...groups.values()].flat();
  const active = ordered.some((item) => item.title === value)
    ? value
    : ordered[0]?.title ?? "";
  const activeItem = ordered.find((item) => item.title === active);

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
    listRef.current
      ?.querySelector(`[cmdk-item][data-value="${CSS.escape(active)}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (ordered.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
    >
      <Command
        value={active}
        onValueChange={setValue}
        shouldFilter={false}
        className="h-auto w-[252px] rounded-[12px]! bg-popover p-1 shadow-popover"
      >
        <CommandList ref={listRef} className="max-h-[304px]">
          {[...groups].map(([group, groupItems], index) => (
            <div key={group}>
              {index > 0 && !query && (
                <CommandSeparator className="mx-2.5 my-1 bg-border" />
              )}
              <CommandGroup className="p-0">
                {groupItems.map((item) => (
                  <CommandItem
                    key={item.title}
                    value={item.title}
                    onSelect={() => command(item)}
                    className="z-[1] h-[30px] cursor-pointer gap-2.5 rounded-[8px] py-0 pr-2.5 pl-6 text-[13px] text-body transition-colors duration-100 data-selected:bg-transparent data-selected:text-foreground *:[svg]:text-quiet data-selected:*:[svg]:text-muted-foreground"
                  >
                    {/* One plate slides to the highlighted row and carries the orange dot. */}
                    {item.title === active && (
                      <motion.span
                        layoutId="slash-plate"
                        transition={{
                          type: "spring",
                          duration: 0.26,
                          bounce: 0.1,
                        }}
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 rounded-[8px] bg-accent shadow-raised"
                      >
                        <span className="absolute top-[12.5px] left-[9px] size-[5px] rounded-full bg-primary ring-2 ring-orange-soft" />
                      </motion.span>
                    )}
                    <item.icon className="size-[15px]" strokeWidth={1.5} />
                    <Title title={item.title} query={query} />
                  </CommandItem>
                ))}
              </CommandGroup>
            </div>
          ))}
        </CommandList>
        <div className="mt-1 flex h-[30px] items-center gap-2 border-t border-border px-2.5 text-[12px] text-quiet">
          <motion.span
            key={activeItem?.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.12 }}
            className="min-w-0 flex-1 truncate"
          >
            {activeItem?.description}
          </motion.span>
          <kbd className="font-sans">↵</kbd>
        </div>
      </Command>
    </motion.div>
  );
}
