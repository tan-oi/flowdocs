import type { SaveResult } from "@/src/modules/documents/server/actions";
import { localDb } from "./local-db";

type LocalSaveResult =
  SaveResult | { ok: false; error: { code: "not_found"; message: string } };

export async function createDocumentLocal() {
  const now = new Date();
  const data = {
    id: crypto.randomUUID(),
    createdAt: now,
    title: "Untitled",
    content: { type: "doc", content: [] },
    updatedAt: now,
    revision: 0,
  };

  await localDb.documents.add(data);
  return data;
}

export async function saveDocumentLocal(
  id: string,
  content: unknown,
  versionId: number,
): Promise<LocalSaveResult> {
  try {
    const saved = await localDb.transaction(
      "rw",
      localDb.documents,
      async () => {
        const document = await localDb.documents.get(id);
        if (!document) return "missing";
        if (document.revision !== versionId) return null;

        const saved = { revision: versionId + 1, updatedAt: new Date() };
        await localDb.documents.update(id, { content, ...saved });
        return saved;
      },
    );
    if (saved === "missing") {
      return {
        ok: false,
        error: { code: "not_found", message: "Document was deleted" },
      };
    }
    if (!saved) {
      return {
        ok: false,
        error: {
          code: "conflict",
          message: "Document changed since it was opened",
        },
      };
    }
    return { ok: true, data: saved };
  } catch (err) {
    console.error(err);
    return {
      ok: false,
      error: {
        code: "internal",
        message: "Could not save document. Try again.",
      },
    };
  }
}

export async function getDocumentLocal(id: string) {
  const document = await localDb.documents.get(id);
  if (!document) return null;

  return document;
}

export async function renameDocumentLocal(title: string, id: string) {
  const update = {
    updatedAt: new Date(),
    title,
  };

  try {
    const hasUpdated = await localDb.documents.update(id, update);
    if (!hasUpdated) {
      return {
        ok: false as const,
        error: { code: "not_found" as const, message: "Document not found" },
      };
    }
    return { ok: true as const, data: { ...update, id } };
  } catch (err) {
    console.error(err);
    return {
      ok: false as const,
      error: {
        code: "internal" as const,
        message: "Could not rename document. Try again.",
      },
    };
  }
}

export async function deleteDocumentLocal(id: string) {
  try {
    // A repeated delete also succeeds if the record is already gone.
    await localDb.documents.delete(id);
    return { ok: true as const, data: { id } };
  } catch (err) {
    console.error(err);
    return {
      ok: false as const,
      error: {
        code: "internal",
        message: "Could not delete document. Try again.",
      },
    };
  }
}

export async function listDocumentsLocal() {
  const documents = await localDb.documents
    .orderBy("updatedAt")
    .reverse()
    .toArray();

  return documents;
}
