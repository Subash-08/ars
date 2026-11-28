import { manageContent } from "@/lib/content-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const GET = (req: Request) => manageContent("categories", req);
export const POST = (req: Request) => manageContent("categories", req);
export const PUT = (req: Request) => manageContent("categories", req);
export const DELETE = (req: Request) => manageContent("categories", req);
