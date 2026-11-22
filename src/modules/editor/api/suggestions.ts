import type { Node } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { diffWordsWithSpace, type ChangeObject } from "diff";

type Change = Pick<ChangeObject<string>, "value" | "added" | "removed">;

export const SUGGEST_INSERT = "suggestInsert";
export const SUGGEST_DELETE = "suggestDelete";
const SUGGESTION_MARKS = new Set([SUGGEST_INSERT, SUGGEST_DELETE]);

export function hasSuggestion(node: Node): boolean {
  const { marks } = node.type.schema;
  return [SUGGEST_INSERT, SUGGEST_DELETE].some((name) =>
    node.rangeHasMark(0, node.content.size, marks[name]),
  );
}

export function suggestedBlockIds(doc: Node): string[] {
  const ids: string[] = [];
  doc.descendants((node) => {
    if (node.attrs.suggested) {
      ids.push(node.attrs.id);
      return false;
    }
    if (!node.isTextblock) return;
    if (hasSuggestion(node)) ids.push(node.attrs.id);
    return false;
  });
  return ids;
}

export function suggestText(
  tr: Transaction,
  node: Node,
  pos: number,
  after: string,
): boolean {
  const before = plainText(node);
  const changes = mergeChanges(diffWordsWithSpace(before, after));
  if (!changes.some((change) => change.added || change.removed)) return false;

  const { schema } = tr.doc.type;
  const insertMark = schema.marks[SUGGEST_INSERT].create();
  const deleteMark = schema.marks[SUGGEST_DELETE].create();
  const positionOf = textPositions(node, pos);

  let offset = before.length;
  for (const change of changes.toReversed()) {
    if (change.added) {
      const at = positionOf(offset);
      const marks = tr.doc
        .resolve(at)
        .marks()
        .filter((mark) => !SUGGESTION_MARKS.has(mark.type.name));
      tr.insert(at, schema.text(change.value, [...marks, insertMark]));
      continue;
    }
    const start = offset - change.value.length;
    if (change.removed)
      tr.addMark(positionOf(start), positionOf(offset), deleteMark);
    offset = start;
  }
  return true;
}

export function resolveSuggestions(
  tr: Transaction,
  accept: boolean,
  range?: { from: number; to: number },
) {
  const from = range?.from ?? 0;
  const to = range?.to ?? tr.doc.content.size;
  const drop = accept ? SUGGEST_DELETE : SUGGEST_INSERT;
  const keep = accept ? SUGGEST_INSERT : SUGGEST_DELETE;
  const ranges: [number, number][] = [];
  const blocks = new Set<number>();
  const suggestedNodes: number[] = [];
  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (node.attrs.suggested) {
      suggestedNodes.push(pos);
      return false;
    }
    if (!node.isInline) return;
    if (!node.marks.some((mark) => mark.type.name === drop)) return;
    ranges.push([pos, pos + node.nodeSize]);
    blocks.add(tr.doc.resolve(pos).before());
  });
  const steps = tr.steps.length;
  for (const [start, end] of ranges.reverse()) tr.delete(start, end);
  tr.removeMark(
    from,
    tr.mapping.slice(steps).map(to),
    tr.doc.type.schema.marks[keep],
  );

  for (const before of [...blocks].reverse()) {
    const pos = tr.mapping.slice(steps).map(before);
    const node = tr.doc.nodeAt(pos);
    if (!node?.isTextblock || node.content.size > 0) continue;
    if (tr.doc.resolve(pos).parent.childCount === 1) continue;
    tr.delete(pos, pos + node.nodeSize);
  }

  for (const before of suggestedNodes.toReversed()) {
    const pos = tr.mapping.slice(steps).map(before);
    const node = tr.doc.nodeAt(pos);
    if (!node) continue;
    if (accept === (node.attrs.suggested === "delete")) {
      tr.delete(pos, pos + node.nodeSize);
    } else {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, suggested: null });
    }
  }
}

// Not node.textContent: leaf nodes add text there, which would put offsets out of line with textPositions.
function plainText(node: Node): string {
  let text = "";
  node.forEach((child) => {
    if (child.isText) text += child.text;
  });
  return text;
}

function textPositions(node: Node, pos: number) {
  const runs: { start: number; size: number; at: number }[] = [];
  let start = 0;
  node.forEach((child, offset) => {
    if (!child.isText || !child.text) return;
    runs.push({ start, size: child.text.length, at: pos + 1 + offset });
    start += child.text.length;
  });
  return (target: number) => {
    for (const run of runs) {
      if (target <= run.start + run.size) return run.at + target - run.start;
    }
    return pos + node.nodeSize - 1;
  };
}

function mergeChanges(changes: Change[]): Change[] {
  const merged: Change[] = [];
  let removed = "";
  let added = "";
  const flush = () => {
    if (removed) merged.push({ value: removed, added: false, removed: true });
    if (added) merged.push({ value: added, added: true, removed: false });
    removed = "";
    added = "";
  };
  const isChange = (change?: Change) =>
    Boolean(change && (change.added || change.removed));
  changes.forEach((change, index) => {
    const between =
      !isChange(change) &&
      !change.value.trim() &&
      isChange(changes[index - 1]) &&
      isChange(changes[index + 1]);
    if (change.removed || between) removed += change.value;
    if (change.added || between) added += change.value;
    if (!isChange(change) && !between) {
      flush();
      merged.push(change);
    }
  });
  flush();
  return merged;
}
