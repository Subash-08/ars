import "server-only";
import { currentAdmin } from "@/auth";
import { NextResponse } from "next/server";

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return !!origin && origin === new URL(req.url).origin;
}

export async function adminAccess(req: Request) {
  const user = await currentAdmin();
  if (!user) return { denied: NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 }) } as const;
  if (!["GET", "HEAD"].includes(req.method) && !sameOrigin(req)) {
    return { denied: NextResponse.json({ success: false, error: "Invalid request origin" }, { status: 403 }) } as const;
  }
  return { user } as const;
}
