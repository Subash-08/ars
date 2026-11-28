import { currentAdmin } from "@/auth";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export default async function ProtectedAdmin({ children }: { children: ReactNode }) {
  if (!await currentAdmin()) redirect("/admin/login?expired=1");
  return children;
}
