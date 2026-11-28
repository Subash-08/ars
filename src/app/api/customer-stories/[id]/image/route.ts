import { NextResponse } from "next/server";
import { currentAdmin } from "@/auth";
import { recordId } from "@/lib/admin-schemas";
import { records } from "@/lib/mongo";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = recordId.safeParse((await params).id);
  if (!id.success) return new NextResponse(null, { status: 404 });
  try {
    const story = await (await records("customerStories")).findOne({ _id: id.data });
    const url = story?.media?.url || story?.imagePath;
    if (!url || !story || (!story.isActive && !await currentAdmin())) return new NextResponse(null, { status: 404 });
    if (!url.startsWith("https://res.cloudinary.com/") && !/^\/assets\/(?!.*\.\.)[a-zA-Z0-9/_ .-]+$/.test(url)) {
      return new NextResponse(null, { status: 404 });
    }
    return NextResponse.redirect(new URL(url, req.url), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
