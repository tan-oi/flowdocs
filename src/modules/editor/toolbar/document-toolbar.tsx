"use client";

import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu, type BubbleMenuProps } from "@tiptap/react/menus";
import { ChevronDown } from "lucide-react";
import { useCallback, useState, type ReactElement } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { EditorApi } from "@/src/modules/editor/api/editor-api";
import { FontSizeSlider } from "./font-size-slider";
import { getTarget } from "./get-target";
import {
  toolbarItems,
  type ItemContext,
  type ToolbarItem,
} from "./toolbar-items";

type DialogItem = Extract<ToolbarItem, { type: "dialog" }>;
type OpenDialog = (item: DialogItem, context: ItemContext) => void;

const toolbarPosition: BubbleMenuProps["options"] = {
  placement: "top-start",
  offset: 10,
  flip: false,
  shift: { crossAxis: true, padding: 16 },
  hide: true,
};

export function DocumentToolbar({
  editor,
  api,
}: {
  editor: Editor;
  api: EditorApi;
}) {
  const [layer, setLayer] = useState<HTMLDivElement | null>(null);
  const [dialog, setDialog] = useState<{
    item: DialogItem;
    context: ItemContext;
  } | null>(null);

  // Text sits on its paragraph, not on the selected words: a paragraph grows downward, so resizing its text never moves the toolbar.
  const paragraphAnchor = useCallback(() => {
    const { selection } = editor.state;
    if (selection instanceof NodeSelection || selection.$from.depth === 0)
      return null;
    const paragraph = editor.view.nodeDOM(selection.$from.before());
    if (!(paragraph instanceof HTMLElement)) return null;
    return {
      getBoundingClientRect: () => paragraph.getBoundingClientRect(),
      getClientRects: () => [paragraph.getBoundingClientRect()],
    };
  }, [editor]);

  const shouldShow = useCallback<NonNullable<BubbleMenuProps["shouldShow"]>>(
    ({ view, element }) =>
      (view.hasFocus() || element.contains(document.activeElement)) &&
      getTarget(api) !== null,
    [api],
  );

  useEditorState({ editor, selector: ({ editor }) => editor.state });
  const target = getTarget(api);
  const items = target ? (toolbarItems[target.kind] as ToolbarItem[]) : [];

  return (
    <>
      <BubbleMenu
        editor={editor}
        className="z-50"
        updateDelay={0}
        resizeDelay={0}
        shouldShow={shouldShow}
        getReferencedVirtualElement={paragraphAnchor}
        options={toolbarPosition}
      >
        <TooltipProvider delay={400}>
          <div
            role="toolbar"
            aria-label="Block toolbar"
            className="flex items-center gap-1 rounded-lg bg-popover p-1 shadow-popover"
          >
            {target &&
              items.map((item, i) => (
                <Item
                  key={i}
                  item={item}
                  context={{ api, target }}
                  layer={layer}
                  openDialog={(item, context) => setDialog({ item, context })}
                />
              ))}
          </div>
          <div ref={setLayer} />
        </TooltipProvider>
      </BubbleMenu>
      {/* Outside BubbleMenu: the toolbar hides once focus moves into the dialog, and would take the dialog with it. */}
      {dialog && (
        <dialog.item.dialog
          context={dialog.context}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

function Item({
  item,
  context,
  layer,
  openDialog,
}: {
  item: ToolbarItem;
  context: ItemContext;
  layer: HTMLElement | null;
  openDialog: OpenDialog;
}) {
  if (item.type === "separator") {
    return <Separator orientation="vertical" className="my-1" />;
  }

  if (item.type === "toggle") {
    return (
      <Hint label={item.label} shortcut={item.shortcut}>
        <Toggle
          size="sm"
          aria-label={item.label}
          className="text-muted-foreground aria-pressed:bg-orange-soft aria-pressed:text-primary"
          pressed={item.isActive(context)}
          onPressedChange={() => item.onToggle(context)}
        >
          <item.icon />
        </Toggle>
      </Hint>
    );
  }

  if (item.type === "button" || item.type === "dialog") {
    const button = item.type === "button" ? item : null;
    return (
      <Hint label={item.label}>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={item.label}
          disabled={button?.isDisabled?.(context) ?? false}
          onClick={() =>
            item.type === "button"
              ? item.onClick(context)
              : openDialog(item, context)
          }
        >
          <item.icon />
        </Button>
      </Hint>
    );
  }

  if (item.type === "size") {
    return (
      <FontSizeSlider
        value={item.value(context)}
        onChange={(px) => item.onChange(context, px)}
      />
    );
  }

  if (item.type === "menu") {
    const current =
      item.options.find((option) => option.id === item.current(context)) ??
      item.options[0];
    return (
      <DropdownMenu>
        <Hint label={item.label}>
          <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
            <current.icon />
            {current.name}
            <ChevronDown />
          </DropdownMenuTrigger>
        </Hint>
        <DropdownMenuContent container={layer} className="w-44">
          <DropdownMenuRadioGroup
            value={current.id}
            onValueChange={(id) => item.onSelect(context, String(id))}
          >
            {item.options.map((option) => (
              <DropdownMenuRadioItem
                key={option.id}
                value={option.id}
                closeOnClick
              >
                <option.icon />
                {option.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <Popover>
      <Hint label={item.label}>
        <PopoverTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label={item.label} />
          }
        >
          <item.icon />
        </PopoverTrigger>
      </Hint>
      <PopoverContent container={layer} align="start" className="w-56">
        {item.settings
          .filter((setting) => setting.isShown?.(context) ?? true)
          .map((setting) => (
            <div key={setting.id} className="flex items-center justify-between">
              <Label htmlFor={`toolbar-${setting.id}`}>{setting.name}</Label>
              <Switch
                id={`toolbar-${setting.id}`}
                size="sm"
                checked={setting.isActive(context)}
                onCheckedChange={(on) => setting.onToggle(context, on)}
              />
            </div>
          ))}
      </PopoverContent>
    </Popover>
  );
}

function Hint({
  label,
  shortcut,
  children,
}: {
  label: string;
  shortcut?: string;
  children: ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent>
        {label}
        {shortcut && <Kbd>{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}
