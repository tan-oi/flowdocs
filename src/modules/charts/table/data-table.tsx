"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  createColumnHelper,
  FlexRender,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LABEL_COLUMN,
  type ChartTable,
  type TableColumn,
  type TableRow,
} from "./conversion";

const EDGE_COLUMN = "__edge";
const EDGE_COLUMN_WIDTH = "2.5rem";
const MIN_ROWS = 8;
const MAX_SERIES = 8;

type CellRef = { rowId: string; columnId: string };

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, TableRow>();

const isSameCell = (a: CellRef | null, b: CellRef) =>
  a !== null && a.rowId === b.rowId && a.columnId === b.columnId;

// Random ids, so a new row or column never reuses an id already saved in the chart.
const newId = (prefix: string) => `${prefix}${crypto.randomUUID().slice(0, 8)}`;

const isEmptyRow = (row: TableRow) =>
  Object.values(row.values).every((value) => value.trim() === "");

// Keeps at least MIN_ROWS rows and always one empty row at the bottom to type into.
function withSpareRows(rows: TableRow[]): TableRow[] {
  const next = [...rows];
  while (next.length < MIN_ROWS || !isEmptyRow(next[next.length - 1])) {
    next.push({ id: newId("r"), values: {} });
  }
  return next;
}

// Writes the edit; if the last row now has data, adds an empty row below with the given id.
function editAndMaybeGrow(
  rows: TableRow[],
  ref: CellRef,
  value: string,
  grownRowId: string,
): TableRow[] {
  const next = rows.map((row) =>
    row.id === ref.rowId
      ? { ...row, values: { ...row.values, [ref.columnId]: value } }
      : row,
  );
  const last = next[next.length - 1];
  if (last?.id === ref.rowId && !isEmptyRow(last)) {
    next.push({ id: grownRowId, values: {} });
  }
  return next;
}

function CellInput({
  cellRef,
  initialValue,
  onCommit,
  onCancel,
  onCommitAndMove,
  onDraftChange,
}: {
  cellRef: CellRef;
  initialValue: string;
  onCommit: (ref: CellRef, value: string, fromBlur?: boolean) => void;
  onCancel: (ref: CellRef) => void;
  onCommitAndMove: (ref: CellRef, value: string, direction: 1 | -1) => void;
  onDraftChange: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  // Mount only: re-running on keystrokes would move the caret and swallow characters.
  useEffect(() => {
    const node = inputRef.current;
    if (!node) return;
    node.focus();
    node.setSelectionRange(node.value.length, node.value.length);
  }, []);

  return (
    <input
      ref={inputRef}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        onDraftChange(event.target.value);
      }}
      onBlur={() => onCommit(cellRef, value, true)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          onCommit(cellRef, value);
        } else if (event.key === "Escape") {
          // Esc cancels the cell, not the whole dialog.
          event.preventDefault();
          event.stopPropagation();
          onCancel(cellRef);
        } else if (event.key === "Tab") {
          event.preventDefault();
          onCommitAndMove(cellRef, value, event.shiftKey ? -1 : 1);
        }
      }}
      // Same metrics as the cell text, so opening the editor never resizes the row.
      className="m-0 block w-full bg-transparent p-0 text-sm text-foreground caret-primary outline-none"
      spellCheck={false}
    />
  );
}

export function DataTable({
  initial,
  onSave,
  onCancel,
}: {
  initial: ChartTable;
  /** Returns the reasons it couldn't save; an empty list means it saved. */
  onSave: (table: ChartTable) => string[];
  onCancel: () => void;
}) {
  const [columns, setColumns] = useState<TableColumn[]>(initial.columns);
  const [rows, setRows] = useState<TableRow[]>(() =>
    withSpareRows(initial.rows),
  );
  const [selected, setSelected] = useState<CellRef | null>(null);
  const [editing, setEditing] = useState<CellRef | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  // Set on the blur commit so the click that closed the editor doesn't reopen it; expires so it can't eat a later click.
  const justCommitted = useRef<CellRef | null>(null);
  // Latest text of the open editor, so Save includes an edit still in progress.
  const draftRef = useRef<string | null>(null);

  const valueColumnCount = columns.length - 1;

  const tableColumns = useMemo(
    () =>
      helper.columns([
        ...columns.map((column) =>
          helper.accessor((row: TableRow) => row.values[column.id] ?? "", {
            id: column.id,
            header: column.label,
          }),
        ),
        helper.display({ id: EDGE_COLUMN }),
      ]),
    [columns],
  );

  const table = useTable({ features, columns: tableColumns, data: rows });

  const cancel = (ref: CellRef) => {
    draftRef.current = null;
    setEditing((current) => (isSameCell(current, ref) ? null : current));
  };

  const commit = (
    ref: CellRef,
    value: string,
    fromBlur = false,
    growId = newId("r"),
  ) => {
    if (fromBlur) {
      justCommitted.current = ref;
      setTimeout(() => {
        justCommitted.current = null;
      }, 250);
    }
    draftRef.current = null;
    setRows((current) => editAndMaybeGrow(current, ref, value, growId));
    setEditing((current) => (isSameCell(current, ref) ? null : current));
  };

  const commitAndMove = (ref: CellRef, value: string, direction: 1 | -1) => {
    const growId = newId("r");
    commit(ref, value, false, growId);
    const rowIndex = rows.findIndex((row) => row.id === ref.rowId);
    const columnIndex = columns.findIndex(
      (column) => column.id === ref.columnId,
    );
    if (rowIndex === -1 || columnIndex === -1) return;
    let nextRow = rowIndex;
    let nextColumn = columnIndex + direction;
    if (nextColumn >= columns.length) {
      nextColumn = 0;
      nextRow += 1;
    } else if (nextColumn < 0) {
      nextColumn = columns.length - 1;
      nextRow -= 1;
    }
    if (nextRow < 0) return;
    // Tabbing past the last row lands in the row this commit just grew.
    const next =
      nextRow >= rows.length
        ? { rowId: growId, columnId: columns[0].id }
        : { rowId: rows[nextRow].id, columnId: columns[nextColumn].id };
    setSelected(next);
    setEditing(next);
  };

  const addColumn = () => {
    setColumns((current) => [
      ...current,
      { id: newId("c"), label: `Series ${current.length}` },
    ]);
    setSelected(null);
    setEditing(null);
  };

  const renameColumn = (id: string, label: string) =>
    setColumns((current) =>
      current.map((column) =>
        column.id === id ? { ...column, label } : column,
      ),
    );

  const deleteColumn = (id: string) => {
    setColumns((current) => current.filter((column) => column.id !== id));
    setSelected(null);
    setEditing(null);
  };

  const deleteRow = (id: string) => {
    setRows((current) => withSpareRows(current.filter((row) => row.id !== id)));
    setSelected(null);
    setEditing(null);
  };

  const save = () => {
    let savedRows = rows;
    if (editing && draftRef.current !== null) {
      savedRows = editAndMaybeGrow(rows, editing, draftRef.current, newId("r"));
      setRows(savedRows);
      setEditing(null);
      draftRef.current = null;
    }
    setErrors(onSave({ columns, rows: savedRows }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="max-h-96 overflow-y-auto rounded-lg border border-border">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            {columns.map((column) => (
              <col
                key={column.id}
                style={{
                  width: `calc((100% - ${EDGE_COLUMN_WIDTH}) / ${columns.length})`,
                }}
              />
            ))}
            <col style={{ width: EDGE_COLUMN_WIDTH }} />
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header, index) => {
                  const id = header.column.id;
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        "group/header border-b border-border px-3 py-2 text-left text-xs font-normal text-muted-foreground",
                        index > 0 && "border-l",
                        id === EDGE_COLUMN && "px-0",
                      )}
                    >
                      {header.isPlaceholder ? null : id === EDGE_COLUMN ? (
                        <div className="flex justify-center">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Add column"
                            disabled={valueColumnCount >= MAX_SERIES}
                            onClick={addColumn}
                          >
                            <Plus />
                          </Button>
                        </div>
                      ) : id === LABEL_COLUMN ? (
                        <FlexRender header={header} />
                      ) : (
                        <div className="flex items-center gap-1">
                          <input
                            value={
                              columns.find((column) => column.id === id)
                                ?.label ?? ""
                            }
                            onChange={(event) =>
                              renameColumn(id, event.target.value)
                            }
                            aria-label="Column name"
                            spellCheck={false}
                            className="min-w-0 flex-1 bg-transparent caret-primary outline-none focus:text-foreground"
                          />
                          {valueColumnCount > 1 && (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label="Delete column"
                              className="opacity-0 group-hover/header:opacity-100 focus-visible:opacity-100"
                              onClick={() => deleteColumn(id)}
                            >
                              <X />
                            </Button>
                          )}
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="group/row border-b border-border last:border-b-0"
              >
                {row.getAllCells().map((cell, index) => {
                  if (cell.column.id === EDGE_COLUMN) {
                    return (
                      <td key={cell.id} className="border-l border-border">
                        {!isEmptyRow(row.original) && (
                          <div className="flex justify-center">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label="Delete row"
                              className="opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
                              onClick={() => deleteRow(row.original.id)}
                            >
                              <X />
                            </Button>
                          </div>
                        )}
                      </td>
                    );
                  }
                  const cellRef = {
                    rowId: row.original.id,
                    columnId: cell.column.id,
                  };
                  const isSelected = isSameCell(selected, cellRef);
                  const isEditing = isSameCell(editing, cellRef);
                  const value = cell.getValue() as string;
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        "cursor-text px-3 py-1.5 align-top text-sm text-body",
                        index > 0 && "border-l border-border",
                        (isSelected || isEditing) &&
                          "ring-1 ring-primary ring-inset",
                        isEditing
                          ? "bg-secondary/60"
                          : !isSelected && "hover:bg-accent/40",
                      )}
                      onClick={() => {
                        if (isEditing) return;
                        if (isSameCell(justCommitted.current, cellRef)) {
                          justCommitted.current = null;
                          return;
                        }
                        if (isSelected) {
                          setEditing(cellRef);
                        } else {
                          justCommitted.current = null;
                          setSelected(cellRef);
                          setEditing(null);
                        }
                      }}
                    >
                      {isEditing ? (
                        <CellInput
                          cellRef={cellRef}
                          initialValue={value}
                          onCommit={commit}
                          onCancel={cancel}
                          onCommitAndMove={commitAndMove}
                          onDraftChange={(draft) => {
                            draftRef.current = draft;
                          }}
                        />
                      ) : (
                        // A non-breaking space keeps empty rows as tall as filled ones.
                        value || " "
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {errors.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-error">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save}>Save</Button>
      </div>
    </div>
  );
}
