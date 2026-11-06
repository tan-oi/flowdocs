import { DocumentWorkspace } from "@/src/modules/editor/components/document-workspace";
import { DocumentManagerProvider } from "@/src/modules/documents/documents-manager/document-manager-provider";
import { cookies } from "next/headers";

export default async function DocumentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value === "true";

  return (
    <DocumentManagerProvider>
      <DocumentWorkspace sidebarOpen={sidebarOpen}>
        {children}
      </DocumentWorkspace>
    </DocumentManagerProvider>
  );
}
