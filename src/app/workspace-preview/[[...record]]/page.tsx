import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ErpWorkspace } from "@/components/erp/workspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "Workspace preview | ARS Motors", robots: { index: false, follow: false } };

export default function WorkspacePreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Suspense fallback={<p role="status">Loading workspace…</p>}><ErpWorkspace name="Demo Admin" base="/workspace-preview" isLocalPreview/></Suspense>;
}
