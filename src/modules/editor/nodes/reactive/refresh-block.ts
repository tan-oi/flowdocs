import { messageOf, toast } from "@/components/flow/toast";
import type { BlockStatus } from "@/src/modules/reactivity/block-status-context";

export async function refreshBlock(
  refresh: BlockStatus["refresh"],
  blockId: string
) {
  const result = await refresh(blockId);
  if (result.ok) return;
  toast.error("Couldn't update", {
    detail: messageOf(result.error),
    action: { label: "Retry", run: () => refreshBlock(refresh, blockId) },
  });
}
