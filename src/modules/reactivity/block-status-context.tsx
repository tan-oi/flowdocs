"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

export type ReactiveStatus = "ready" | "in-flight" | "failed";

export type RefreshResult = { ok: true } | { ok: false; error: unknown };

// A narrow window on the engine: views can watch a block's status and ask for a refresh; the engine does the work.
export type BlockStatus = {
  subscribe: (listener: () => void) => () => void;
  statusOf: (blockId: string) => ReactiveStatus;
  refresh: (blockId: string) => Promise<RefreshResult>;
};

const BlockStatusContext = createContext<BlockStatus | null>(null);

export function BlockStatusProvider({
  subscribe,
  statusOf,
  refresh,
  children,
}: BlockStatus & { children: ReactNode }) {
  const value = useMemo(
    () => ({ subscribe, statusOf, refresh }),
    [subscribe, statusOf, refresh]
  );
  return (
    <BlockStatusContext.Provider value={value}>
      {children}
    </BlockStatusContext.Provider>
  );
}

export function useBlockStatus(): BlockStatus {
  const status = useContext(BlockStatusContext);
  if (!status) throw new Error("useBlockStatus requires BlockStatusProvider");
  return status;
}
