import { Dexie, type EntityTable } from "dexie";
import { type Document } from "@/src/modules/documents/document.types";

export const localDb = new Dexie("flowdocs") as Dexie & {
  documents: EntityTable<Document, "id">;
};

localDb.version(1).stores({ documents: "id, updatedAt" });
