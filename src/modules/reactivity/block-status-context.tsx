"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

export type ReactiveStatus = "ready" | "in-flight" | "failed";

// A read-only window on the engine: views can watch a block's status but not run anything.
export type BlockStatus = {
  subscribe: (listener: () => void) => () => void;
  statusOf: (blockId: string) => ReactiveStatus;
};

const BlockStatusContext = createContext<BlockStatus | null>(null);

export function BlockStatusProvider({
  subscribe,
  statusOf,
  children,
}: BlockStatus & { children: ReactNode }) {
  const value = useMemo(() => ({ subscribe, statusOf }), [subscribe, statusOf]);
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
