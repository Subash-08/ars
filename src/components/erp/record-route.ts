"use client";

import { usePathname } from "next/navigation";

export function useRecordRoute(page: string) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const index = segments.indexOf(page);
  const base = index >= 0 ? "/" + segments.slice(0, index + 1).join("/") : pathname + "/" + page;
  const record = index >= 0 && segments[index + 1] ? decodeURIComponent(segments[index + 1]) : "";
  const navigate = (id = "") => window.history.pushState(null, "", base + (id ? "/" + encodeURIComponent(id) : ""));
  const related = (section: string, id = "") => base.slice(0, base.lastIndexOf("/")) + "/" + section + (id ? "/" + encodeURIComponent(id) : "");
  return { record, navigate, related };
}
