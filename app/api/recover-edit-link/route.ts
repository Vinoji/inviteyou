import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { tooMany } from "@/lib/rateLimit";

/**
 * "Lost your edit link?": the couple gives their invitation's link and the
 * Razorpay payment ID from their payment receipt (pay_…, in the email/SMS
 * Razorpay sends). If that payment was made for that invitation (publish,
 * restore or video), they get the edit link back. Payment IDs aren't
 * public and can't be guessed, and tries are limited per address.
 * Read-only: nothing is changed.
 */
const SLUG_RE = /^[a-z0-9-]{3,80}$/;
const PAYMENT_RE = /^pay_[A-Za-z0-9]{8,24}$/;

/** The slug from a pasted invitation link (or the slug itself). */
function slugFrom(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const text = raw.trim();
  const m = text.match(/\/invite\/([a-z0-9-]+)/i);
  const slug = (m ? m[1] : text).toLowerCase();
  return SLUG_RE.test(slug) ? slug : "";
}

function same(a: unknown, b: string): boolean {
  if (typeof a !== "string") return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function POST(req: NextRequest) {
  const limited = tooMany(req, "recover-edit-link", 10, 60 * 60 * 1000);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const slug = slugFrom(body?.invite);
  const paymentId = typeof body?.paymentId === "string" ? body.paymentId.trim() : "";
  const noMatch = NextResponse.json({ error: "no-match" }, { status: 404 });
  if (!slug || !PAYMENT_RE.test(paymentId)) return noMatch;

  const db = getAdminDb();
  const invRef = db.collection("invitations").doc(slug);
  const [inv, meta] = await Promise.all([invRef.get(), invRef.collection("private").doc("meta").get()]);
  if (!inv.exists || !meta.exists) return noMatch;
  const m = meta.data()!;
  const paid = [
    m.razorpayPaymentId,
    ...((m.restorePayments ?? []) as { paymentId?: string }[]).map((p) => p.paymentId),
    ...((m.videoPayments ?? []) as { paymentId?: string }[]).map((p) => p.paymentId),
  ];
  if (!paid.some((p) => same(p, paymentId)) || typeof m.editToken !== "string") return noMatch;

  return NextResponse.json({
    slug,
    templateId: String(inv.data()?.templateId ?? ""),
    token: m.editToken,
    title: [inv.data()?.brideName, inv.data()?.groomName].filter(Boolean).join(" & "),
    date: String(inv.data()?.weddingDate ?? ""),
  });
}
