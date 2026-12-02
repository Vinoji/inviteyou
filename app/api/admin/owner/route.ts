import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/admin";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

/**
 * GET ?invite=<invitation link or slug> — for support, admins only: the
 * invitation's edit link and the buyer's number, so a couple who lost
 * their edit link can be sent it on WhatsApp. Read-only.
 */
export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return NextResponse.json({ error: "Not allowed." }, { status: admin.status });

  const raw = req.nextUrl.searchParams.get("invite") ?? "";
  const slug = (raw.match(/\/invite\/([a-z0-9-]+)/i)?.[1] ?? raw).trim().toLowerCase();
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return NextResponse.json({ error: "Not an invitation link." }, { status: 400 });

  const ref = getAdminDb().collection("invitations").doc(slug);
  const [inv, meta] = await Promise.all([ref.get(), ref.collection("private").doc("meta").get()]);
  if (!inv.exists || !meta.exists) return NextResponse.json({ error: "No invitation with that link." }, { status: 404 });
  const d = inv.data()!;
  const m = meta.data()!;
  return NextResponse.json({
    slug,
    title: [d.brideName, d.groomName].filter(Boolean).join(" & "),
    status: d.status ?? "",
    templateId: d.templateId ?? "",
    editUrl: `${SITE.url}/create/${d.templateId}?edit=${slug}&token=${m.editToken}`,
    ownerPhone: typeof m.ownerPhone === "string" ? m.ownerPhone : "",
    paymentId: typeof m.razorpayPaymentId === "string" ? m.razorpayPaymentId : "",
  });
}
