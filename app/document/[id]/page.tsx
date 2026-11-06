import { notFound } from "next/navigation";
import { DocumentRouteSync } from "@/src/modules/editor/components/document-workspace";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!UUID_PATTERN.test(id)) notFound();

  // The document lives in the visitor's browser, so DocumentRouteSync loads it there.
  return <DocumentRouteSync />;
}
