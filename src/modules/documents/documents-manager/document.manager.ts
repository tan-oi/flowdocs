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
  private pendingDeletes = new Map<
    string,
    ReturnType<typeof deleteDocumentLocal>
  >();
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
    if (repository.documentId) {
      this.rememberDocument({
        id: repository.documentId,
        title: repository.title,
        updatedAt: repository.updatedAt,
      });
    }
    this.emit();
  }

  openDocument(document: DocMeta) {
    if (this.isDocumentUnavailable(document.id)) return;
    this.rememberDocument(document);
    this.emit();
  }

  private rememberDocument(document: DocMeta) {
    const existing = this._metaData.find((doc) => doc.id === document.id);
    this._metaData = [
      existing ?? document,
      ...this._metaData.filter((doc) => doc.id !== document.id),
    ];
  }

  private touchDocument(documentId: string, updatedAt: Date) {
    const doc = this._metaData.find((d) => d.id === documentId);
    if (!doc || doc.updatedAt.getTime() === updatedAt.getTime()) return;
    this._metaData = this._metaData.map((d) =>
      d.id === documentId ? { ...d, updatedAt } : d,
    );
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

  deleteDocument(documentId: string) {
    if (this.isDocumentUnavailable(documentId)) {
      return Promise.resolve({ ok: true as const, data: { id: documentId } });
    }
    const pending = this.pendingDeletes.get(documentId);
    if (pending) return pending;

    this.getRepositoryByDocumentId(documentId)?.pauseSaving();
    const operation = this.performDelete(documentId).finally(() => {
      this.pendingDeletes.delete(documentId);
      if (!this.isDocumentUnavailable(documentId)) {
        void this.getRepositoryByDocumentId(documentId)
          ?.resumeSaving()
          .catch(console.error);
      }
    });
    this.pendingDeletes.set(documentId, operation);
    return operation;
  }

  private async performDelete(documentId: string) {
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
    if (
      repository.documentId &&
      this.pendingDeletes.has(repository.documentId)
    ) {
      repository.pauseSaving();
    }

    let knownId = repository.documentId;
    const stopListening = repository.subscribe(() => {
      if (repository.documentId && repository.documentId !== knownId) {
        knownId = repository.documentId;
        this.rememberDocument({
          id: knownId,
          title: repository.title,
          updatedAt: repository.updatedAt,
        });
      }
      // An edit or a save moves the document's last-edited time, so the sidebar can re-order it.
      if (knownId) this.touchDocument(knownId, repository.updatedAt);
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

  getRepository(localKey: string) {
    return this._repositories.get(localKey) ?? null;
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
