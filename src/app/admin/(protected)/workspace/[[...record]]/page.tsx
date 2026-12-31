import { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/auth";
import { ErpWorkspace } from "@/components/erp/workspace";

export const metadata = { title: "Dealership workspace | ARS Motors" };

export default async function WorkspacePage() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return <Suspense fallback={<p role="status">Loading workspace…</p>}><ErpWorkspace name={admin.name}/></Suspense>;
}
