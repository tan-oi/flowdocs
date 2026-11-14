"use client";

import { useEffect, useMemo } from "react";
import { DocumentRepository } from "@/src/modules/documents/document-repository/document.repository";
import { useEditorApi } from "@/src/modules/editor/api/use-editor-api";
import { EditorApiProvider } from "@/src/modules/editor/api/editor-api-context";
import { BlockStatusProvider } from "@/src/modules/reactivity/block-status-context";
import { ReactivityEngine } from "@/src/modules/reactivity/reactivity.engine";

export default function DocumentEditor({ repo }: { repo: DocumentRepository }) {
  useEffect(() => {
    void repo.saveNow().catch(console.error);
    return () => repo.close();
  }, [repo]);

  const api = useEditorApi(repo);
  const engine = useMemo(() => (api ? new ReactivityEngine(api) : null), [api]);

  // Checks once on open (blocks may have gone stale before a reload), then after every save.
  useEffect(() => {
    if (!api || !engine) return;
    engine.processDocument(api.getSnapshot());
    return repo.onSaved(() => engine.processDocument(api.getSnapshot()));
  }, [repo, api, engine]);

  if (!api || !engine) return null;

  return (
    <EditorApiProvider value={api}>
      <BlockStatusProvider
        subscribe={engine.subscribe}
        statusOf={engine.statusOf}
        refresh={engine.refresh}
      >
        <api.Content />
        <api.Toolbar />
        <api.Suggestions />
      </BlockStatusProvider>
    </EditorApiProvider>
  );
}
