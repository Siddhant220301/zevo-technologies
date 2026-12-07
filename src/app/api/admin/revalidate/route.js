import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { invalidateCmsRouteHandler } from "@/lib/cms/revalidation";

export async function POST(request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  invalidateCmsRouteHandler({
    slug: body.slug,
    allPages: body.allPages !== false,
    site: body.site !== false,
    theme: body.theme !== false,
    redirects: body.redirects !== false,
  });

  return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}
