import type { DocumentRepository } from "@/src/modules/documents/document-repository/document.repository";
import {
  deleteDocumentLocal,
  listDocumentsLocal,
  renameDocumentLocal,
} from "../local/local-store";

export interface DocMeta {
  id: string;
  title: string;
  updatedAt: Date;
}

export interface DocumentManagerSnapshot {
  recentDocuments: readonly Readonly<DocMeta>[];
  activeDocumentId: string | null;
  activeRepository: DocumentRepository | null;
  repositories: readonly DocumentRepository[];
  // False until the stored list has been read from IndexedDB.
  loaded: boolean;
}

const CACHE_TTL_MS = 3 * 60_000;

export class DocumentManager {
  private _metaData: DocMeta[];
  private _activeRepository: DocumentRepository | null = null;
  private snapshot: DocumentManagerSnapshot;
  private listeners = new Set<() => void>();
  private deletedDocuments = new Set<string>();
  private _repositories = new Map<
    string,
    { repository: DocumentRepository; stopListening: () => void }
  >();
  private listRequested = false;
  private listLoaded = false;
  constructor() {
    this._metaData = [];
    this.snapshot = {
      recentDocuments: [],
      activeDocumentId: null,
      activeRepository: null,
      repositories: [],
      loaded: false,
    };
  }

  getSnapshot = (): DocumentManagerSnapshot => this.snapshot;

  // The first subscriber is always in the browser, so it's the earliest point IndexedDB can be read.
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (!this.listRequested) {
      this.listRequested = true;
      void this.loadList();
    }
    return () => this.listeners.delete(listener);
  };

  private async loadList() {
    try {
      const stored = await listDocumentsLocal();
      // Documents opened or created while the list was loading stay on top.
      const known = new Set(this._metaData.map((doc) => doc.id));
      const rest = stored
        .filter(
          (doc) => !known.has(doc.id) && !this.isDocumentUnavailable(doc.id),
        )
        .map(({ id, title, updatedAt }) => ({ id, title, updatedAt }));
      this._metaData = [...this._metaData, ...rest];
    } catch (error) {
      console.error(error);
    }
    this.listLoaded = true;
    this.emit();
  }

  get activeDocumentId(): string | null {
    return this._activeRepository?.documentId ?? null;
  }

  get activeRepository(): DocumentRepository | null {
    return this._activeRepository;
  }

  activateRepository(repository: DocumentRepository) {
    if (
      repository.documentId &&
      this.isDocumentUnavailable(repository.documentId)
    )
      return;
    if (this._activeRepository === repository) return;
    const previous = this._activeRepository;
    if (previous) previous.lastUsedAt = Date.now();
    this._activeRepository = repository;
    if (previous && !previous.documentId && previous.isClean())
      this.unregisterRepository(previous.localKey);
    this.upsertDocument(repository);
    this.emit();
  }

  // Adds the document to the top of the list, or moves it there. The newer time wins, and the listed title stays because rename only updates the list.
  private upsertDocument(repository: DocumentRepository) {
    const id = repository.documentId;
    if (!id) return;
    const existing = this._metaData.find((doc) => doc.id === id);
    const entry =
      existing && existing.updatedAt >= repository.updatedAt
        ? existing
        : {
            id,
            title: existing?.title ?? repository.title,
            updatedAt: repository.updatedAt,
          };
    this._metaData = [entry, ...this._metaData.filter((doc) => doc.id !== id)];
  }

  async renameDocument(title: string, documentId: string) {
    try {
      const result = await renameDocumentLocal(title, documentId);
      if (!result.ok) return result;
      this._metaData = this._metaData.map((doc) =>
        doc.id === documentId ? { ...doc, ...result.data } : doc,
      );
      this.emit();
      return result;
    } catch {
      return {
        ok: false as const,
        error: {
          code: "internal",
          message: "Could not rename document. Try again.",
        },
      };
    }
  }

  // IndexedDB runs actions on one table one after another, and a save to a deleted document fails with not_found, so saving needs no pause here.
  async deleteDocument(documentId: string) {
    if (this.isDocumentUnavailable(documentId)) {
      return { ok: true as const, data: { id: documentId } };
    }
    try {
      const result = await deleteDocumentLocal(documentId);
      if (!result.ok) return result;
      const repository = this.getRepositoryByDocumentId(documentId);
      repository?.markDeleted();
      this.deletedDocuments.add(documentId);
      this._metaData = this._metaData.filter((doc) => doc.id !== documentId);
      if (repository) this.unregisterRepository(repository.localKey);
      else this.emit();
      return result;
    } catch {
      return {
        ok: false as const,
        error: {
          code: "internal",
          message: "Could not delete document. Try again.",
        },
      };
    }
  }

  isDocumentUnavailable(documentId: string) {
    return this.deletedDocuments.has(documentId);
  }

  registerRepository(repository: DocumentRepository) {
    if (this._repositories.has(repository.localKey)) return;

    if (
      repository.documentId &&
      this.isDocumentUnavailable(repository.documentId)
    ) {
      repository.markDeleted();
      return;
    }

    // A new document's first save gives it an id, and every edit or save moves its last-edited time.
    const stopListening = repository.subscribe(() => {
      this.upsertDocument(repository);
      this.emit();
    });

    this._repositories.set(repository.localKey, {
      repository,
      stopListening,
    });

    this.emit();
  }

  unregisterRepository(localKey: string) {
    const { stopListening } = this._repositories.get(localKey) ?? {};
    if (stopListening) {
      stopListening();
    }
    this._repositories.delete(localKey);
    if (this._activeRepository?.localKey === localKey) {
      this._activeRepository = null;
    }
    this.emit();
  }

  getRepositoryByDocumentId(documentId: string) {
    if (this.isDocumentUnavailable(documentId)) return null;
    for (const { repository } of this._repositories.values()) {
      if (repository.documentId === documentId) return repository;
    }
    return null;
  }

  getCachedRepository(documentId: string) {
    const repository = this.getRepositoryByDocumentId(documentId);
    if (!repository || repository === this._activeRepository) return repository;
    const expired = Date.now() - repository.lastUsedAt > CACHE_TTL_MS;
    if (expired && repository.isClean()) {
      this.unregisterRepository(repository.localKey);
      return null;
    }
    return repository;
  }

  private emit() {
    this.snapshot = {
      recentDocuments: this._metaData,
      activeDocumentId: this.activeDocumentId,
      activeRepository: this._activeRepository,
      repositories: Array.from(this._repositories.values()).map(
        (repo) => repo.repository,
      ),
      loaded: this.listLoaded,
    };
    this.listeners.forEach((listener) => listener());
  }
}
