import type { DocMeta } from "@/src/modules/documents/documents-manager/document.manager";

export function groupDocuments(
  docs: readonly Readonly<DocMeta>[],
  visible: number,
  now: number
) {
  const shown = [...docs]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, visible);
  const today = new Date(now).toDateString();
  const isRecent = (doc: Readonly<DocMeta>) =>
    new Date(doc.updatedAt).toDateString() === today;
  return {
    recent: shown.filter(isRecent),
    older: shown.filter((doc) => !isRecent(doc)),
  };
}
