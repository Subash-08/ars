import { manageContent } from "@/lib/content-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const GET = (req: Request) => manageContent("products", req);
export const POST = (req: Request) => manageContent("products", req);
export const PUT = (req: Request) => manageContent("products", req);
export const DELETE = (req: Request) => manageContent("products", req);
