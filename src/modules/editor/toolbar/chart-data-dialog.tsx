"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChartSpecSchema } from "@/src/modules/charts/spec";
import {
  specToTable,
  tableToSpec,
} from "@/src/modules/charts/table/conversion";
import { DataTable } from "@/src/modules/charts/table/data-table";
import type { ItemContext } from "./toolbar-items";

export function ChartDataDialog({
  context: { api, target },
  onClose,
}: {
  context: ItemContext<"chart">;
  onClose: () => void;
}) {
  const [spec] = useState(() => {
    const parsed = ChartSpecSchema.safeParse(
      api.getBlockAttrs(target.id)?.spec
    );
    return parsed.success ? parsed.data : null;
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit data</DialogTitle>
        </DialogHeader>
        {spec ? (
          <DataTable
            initial={specToTable(spec)}
            onCancel={onClose}
            onSave={(table) => {
              const result = tableToSpec(spec, table);
              if (!result.success) return result.errors;
              api.setBlockAttrs(target.id, { spec: result.data });
              onClose();
              return [];
            }}
          />
        ) : (
          <p className="text-muted-foreground">
            This chart&apos;s data can&apos;t be read.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
