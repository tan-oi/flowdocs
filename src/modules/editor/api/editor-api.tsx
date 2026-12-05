import type { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import type { Node } from "@tiptap/pm/model";
import {
  NodeSelection,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import { SuggestionBar } from "../components/suggestion-bar";
import { DocumentToolbar } from "../toolbar/document-toolbar";
import { normalize } from "./normalize";
import {
  hasSuggestion,
  resolveSuggestions,
  SUGGEST_INSERT,
  suggestedBlockIds,
  suggestText,
} from "./suggestions";
import type {
  Block,
  Dependency,
  Mark,
  NewBlock,
  ReactiveFormat,
  SelectedBlock,
  Source,
  TextStyle,
} from "./types";

export class EditorApi {
  #editor: Editor;

  constructor(editor: Editor) {
    this.#editor = editor;
  }

  Content = () => <EditorContent editor={this.#editor} />;

  Toolbar = () => <DocumentToolbar editor={this.#editor} api={this} />;

  Suggestions = () => <SuggestionBar editor={this.#editor} api={this} />;

  getSnapshot(cursorId?: string): Block[] {
    return normalize(this.#editor.state.doc, cursorId);
  }

  getBlock(id: string): Block | null {
    return this.getSnapshot().find((block) => block.id === id) ?? null;
  }

  has(id: string): boolean {
    return this.#findBlock(id) !== null;
  }

  getCurrentBlockId(): string | null {
    const { selection } = this.#editor.state;
    if (selection instanceof NodeSelection)
      return selection.node.attrs.id ?? null;
    const { $from } = selection;
    for (let depth = $from.depth; depth > 0; depth--) {
      const id = $from.node(depth).attrs.id;
      if (id) return id;
    }
    return null;
  }

  getSelectedBlock(): SelectedBlock | null {
    const { selection } = this.#editor.state;
    if (!(selection instanceof NodeSelection)) return null;
    const { node } = selection;
    return {
      id: node.attrs.id,
      type: node.type.name,
      attrs: { ...node.attrs },
    };
  }

  getBlockAttrs(id: string): Record<string, unknown> | null {
    const found = this.#findBlock(id);
    return found ? { ...found.node.attrs } : null;
  }

  hasTextSelection(): boolean {
    const { selection } = this.#editor.state;
    return !selection.empty && !(selection instanceof NodeSelection);
  }

  isMarkActive(mark: Mark): boolean {
    return this.#editor.isActive(mark);
  }

  toggleMark(mark: Mark) {
    this.#editor.chain().focus().toggleMark(mark).run();
  }

  // Text without its own size shows the rendered size of its block.
  getFontSize(): number {
    const own = this.#editor.getAttributes("textStyle").fontSize;
    if (own) return Math.round(parseFloat(own));
    const { view, state } = this.#editor;
    const { node } = view.domAtPos(state.selection.from);
    const element = node instanceof Element ? node : node.parentElement;
    return element
      ? Math.round(parseFloat(getComputedStyle(element).fontSize))
      : 16;
  }

  setFontSize(px: number) {
    this.#editor.chain().setFontSize(`${px}px`).run();
  }

  getTextStyle(): TextStyle {
    if (this.#editor.isActive("blockquote")) return "quote";
    if (this.#editor.isActive("heading", { level: 2 })) return "heading";
    if (this.#editor.isActive("heading", { level: 3 })) return "subheading";
    return "paragraph";
  }

  setTextStyle(style: TextStyle) {
    const chain = this.#editor.chain().focus().clearNodes();
    if (style === "heading") chain.setHeading({ level: 2 });
    if (style === "subheading") chain.setHeading({ level: 3 });
    if (style === "quote") chain.toggleBlockquote();
    chain.run();
  }

  setBlockAttrs(id: string, attrs: Record<string, unknown>): boolean {
    const found = this.#findBlock(id);
    if (!found) return false;
    const tr = this.#editor.state.tr.setNodeMarkup(found.pos, undefined, {
      ...found.node.attrs,
      ...attrs,
    });
    this.#dispatch(tr);
    return true;
  }

  focusBlock(id: string): boolean {
    const found = this.#findBlock(id);
    if (!found) return false;
    const { state, view } = this.#editor;
    const selection = found.node.isTextblock
      ? TextSelection.create(state.doc, found.pos + found.node.nodeSize - 1)
      : NodeSelection.create(state.doc, found.pos);
    this.#dispatch(state.tr.setSelection(selection));
    view.focus();
    const dom = view.nodeDOM(found.pos);
    if (dom instanceof HTMLElement)
      dom.scrollIntoView({ block: "center", behavior: "smooth" });
    return true;
  }

  suggestBlockText(id: string, text: string): boolean {
    const found = this.#findBlock(id);
    if (!found || !found.node.isTextblock || hasSuggestion(found.node))
      return false;
    const tr = this.#editor.state.tr;
    if (!suggestText(tr, found.node, found.pos, text)) return false;
    this.#dispatch(tr);
    return true;
  }

  suggestChartDelete(id: string): boolean {
    const found = this.#findBlock(id);
    if (found?.node.type.name !== "chart" || found.node.attrs.suggested)
      return false;
    return this.setBlockAttrs(id, { suggested: "delete" });
  }

  suggestedBlockIds(): string[] {
    return suggestedBlockIds(this.#editor.state.doc);
  }

  resolveSuggestions(accept: boolean, id?: string) {
    const found = id ? this.#findBlock(id) : null;
    if (id && !found) return;
    const tr = this.#editor.state.tr;
    resolveSuggestions(
      tr,
      accept,
      found
        ? { from: found.pos, to: found.pos + found.node.nodeSize }
        : undefined,
    );
    if (tr.docChanged) this.#dispatch(tr);
  }

  deleteBlock(id: string): boolean {
    const found = this.#findBlock(id);
    if (!found) return false;
    const tr = this.#editor.state.tr.delete(
      found.pos,
      found.pos + found.node.nodeSize,
    );
    this.#dispatch(tr);
    return true;
  }

  insertBlock(
    afterId: string | null,
    block: NewBlock,
    { suggested = false }: { suggested?: boolean } = {},
  ): string | null {
    const node = this.#buildNode(block, suggested);
    if (!node) return null;
    const tr = this.#editor.state.tr.insert(
      this.#insertPosition(afterId),
      node,
    );
    this.#dispatch(tr);
    return node.attrs.id;
  }

  replaceBlockWith(id: string, blocks: NewBlock[]): boolean {
    const found = this.#findBlock(id);
    if (!found) return false;
    const nodes = blocks
      .map((block) => this.#buildNode(block))
      .filter((node) => node !== null);
    if (nodes.length === 0) return false;
    const tr = this.#editor.state.tr.replaceWith(
      found.pos,
      found.pos + found.node.nodeSize,
      nodes,
    );
    this.#dispatch(tr);
    return true;
  }

  insertReactiveBlock(
    afterId: string | null,
    { format, prompt }: { format: ReactiveFormat; prompt: string },
  ): string | null {
    return this.insertBlock(afterId, {
      type: "reactive",
      attrs: { format, prompt, output: "", dependencies: [] },
    });
  }

  setReactiveSources(id: string, sources: Source[]): Dependency[] | null {
    const found = this.#findReactive(id);
    if (!found) return null;
    const existing = new Set(this.getSnapshot().map((block) => block.id));
    const dependencies = sources
      .filter(
        (source) =>
          source.external ||
          (source.sourceId !== id && existing.has(source.sourceId)),
      )
      .map((source) => ({ ...source, lastUsedText: "", lastUsedHash: "" }));
    const tr = this.#editor.state.tr.setNodeMarkup(found.pos, undefined, {
      ...found.node.attrs,
      dependencies,
    });
    this.#dispatch(tr);
    return dependencies;
  }

  // The agent's open question lives on its block. Like the agent's output, it
  // stays off the undo history: Cmd+Z only undoes what the user did.
  setPending(id: string, attrs: Record<string, unknown>): boolean {
    const found = this.#findBlock(id);
    if (!found) return false;
    const tr = this.#editor.state.tr
      .setNodeMarkup(found.pos, undefined, { ...found.node.attrs, ...attrs })
      .setMeta("addToHistory", false);
    this.#dispatch(tr);
    return true;
  }

  // A finished run also clears a question the agent was waiting on.
  applyGeneration(
    id: string,
    {
      output,
      dependencies,
      format,
      prompt,
    }: {
      output: string;
      dependencies: Dependency[];
      format?: ReactiveFormat;
      prompt?: string;
    },
  ): boolean {
    const found = this.#findReactive(id);
    if (!found) return false;
    const tr = this.#editor.state.tr
      .setNodeMarkup(found.pos, undefined, {
        ...found.node.attrs,
        output,
        dependencies,
        pending: null,
        ...(format && { format }),
        ...(prompt && { prompt }),
      })
      .setMeta("addToHistory", false);
    this.#dispatch(tr);
    return true;
  }

  #buildNode(block: NewBlock, suggested = false): Node | null {
    const marks = suggested ? [{ type: SUGGEST_INSERT }] : undefined;
    const nodeSuggested = suggested && block.type === "chart";
    try {
      const node = this.#editor.schema.nodeFromJSON({
        type: block.type,
        attrs: {
          ...block.attrs,
          id: crypto.randomUUID(),
          ...(nodeSuggested && { suggested: "insert" }),
        },
        content: block.text
          ? [{ type: "text", text: block.text, marks }]
          : undefined,
      });
      node.check();
      return node;
    } catch {
      return null;
    }
  }

  #findBlock(id: string): { node: Node; pos: number } | null {
    let found: { node: Node; pos: number } | null = null;
    this.#editor.state.doc.descendants((node, pos) => {
      if (found) return false;
      if (node.attrs.id === id) found = { node, pos };
    });
    return found;
  }

  #dispatch(tr: Transaction) {
    this.#editor.view.dispatch(tr);
  }

  #findReactive(id: string): { node: Node; pos: number } | null {
    let found: { node: Node; pos: number } | null = null;
    this.#editor.state.doc.descendants((node, pos) => {
      if (found) return false;
      if (node.type.name === "reactive" && node.attrs.id === id)
        found = { node, pos };
    });
    return found;
  }

  // Inserts land after the top-level block that contains afterId, so a new block never ends up inside a list or table.
  #insertPosition(afterId: string | null): number {
    const { doc } = this.#editor.state;
    let position = doc.content.size;
    if (!afterId) return position;
    doc.forEach((node, offset) => {
      if (position !== doc.content.size) return;
      if (node.attrs.id === afterId || containsId(node, afterId))
        position = offset + node.nodeSize;
    });
    return position;
  }
}

function containsId(node: Node, id: string): boolean {
  let found = false;
  node.descendants((child) => {
    if (found) return false;
    if (child.attrs.id === id) found = true;
  });
  return found;
}
