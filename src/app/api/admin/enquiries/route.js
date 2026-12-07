import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { getAdminEnquiries, getAdminNewEnquiryCount } from "@/lib/cms/queries";

export async function GET(request) {
  let session;
  try {
    session = await requireAdmin();
  } catch {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("count") === "1") {
    const newCount = await getAdminNewEnquiryCount();
    return NextResponse.json({ ok: true, newCount, mode: session.mode });
  }

  const enquiries = await getAdminEnquiries();
  const newCount = enquiries.filter((e) => e.status === "new").length;
  return NextResponse.json({ ok: true, enquiries, newCount, mode: session.mode });
}
