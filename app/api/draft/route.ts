import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { cleanInvitation } from "@/lib/sanitize";
import { waPhone } from "@/lib/share";
import { tooMany } from "@/lib/rateLimit";
import { couponOffInr, normalizeCode } from "@/lib/coupons";
import { couponUsesLeft } from "@/lib/couponUses";
import { devPriceEnabled } from "@/lib/pricing";

/**
 * Creates or updates a "pending_payment" draft, keyed by a client-generated
 * draftId (also the Storage folder the photos were uploaded into). This is
 * called right before opening Razorpay Checkout — it's the only way a
 * Firestore write happens pre-publish, and it always goes through the
 * Admin SDK here, never directly from the client.
 */
export async function POST(req: NextRequest) {
  const limited = tooMany(req, "draft", 30, 60 * 60 * 1000);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const clean = cleanInvitation(body);
  if (!clean.ok) return NextResponse.json({ error: clean.error }, { status: 400 });
  const { templateId } = clean.data;
  const { draftId, ownerPhone, ownerLocale, coupon, fromFreeCard, devOption } = body;

  if (typeof draftId !== "string" || !/^[a-zA-Z0-9-]{8,64}$/.test(draftId)) {
    return NextResponse.json({ error: "Invalid draftId." }, { status: 400 });
  }
  // The buyer's own number, for sending them their edit link after payment.
  const phoneDigits = waPhone(typeof ownerPhone === "string" ? ownerPhone : "");
  if (!phoneDigits) {
    return NextResponse.json(
      { error: "Please enter a valid mobile number for your edit link." },
      { status: 400 }
    );
  }

  // A code for its first N customers only, all used: say so before payment.
  if (couponOffInr(coupon, templateId) > 0 && (await couponUsesLeft(coupon)) <= 0) {
    return NextResponse.json({ error: "That code has been fully used." }, { status: 409 });
  }

  const db = getAdminDb();
  const ref = db.collection("invitations").doc(draftId);
  const [existing, paid] = await Promise.all([
    ref.get(),
    // Publishing deletes the draft; its payment still has the id. Saving it
    // again would let the buyer pay for the same invitation twice.
    db.collection("payments").where("draftId", "==", draftId).limit(1).get(),
  ]);
  if (existing.data()?.status === "published" || !paid.empty) {
    return NextResponse.json(
      { error: "This invitation is already published." },
      { status: 409 }
    );
  }

  const now = Date.now();
  await ref.set({
    ...clean.data,
    // A discount code, kept only when it applies to this design.
    ...(couponOffInr(coupon, templateId) > 0 ? { coupon: normalizeCode(coupon) } : {}),
    ...(fromFreeCard === true ? { fromFreeCard: true } : {}),
    // The ?dev_option=1 payment test, kept only while it is switched on.
    ...(devOption === true && devPriceEnabled() ? { devPrice: true } : {}),
    status: "pending_payment",
    slug: null,
    viewCount: existing.exists ? (existing.data()?.viewCount ?? 0) : 0,
    createdAt: existing.exists ? (existing.data()?.createdAt ?? now) : now,
    updatedAt: now,
  });
  // Kept in the private subcollection (never client-readable), not on the
  // draft itself — the draft's fields are copied onto the public
  // invitation when it's published.
  await ref
    .collection("private")
    .doc("owner")
    .set({ phone: `+${phoneDigits}`, locale: ownerLocale === "ta" ? "ta" : "en" });

  return NextResponse.json({ ok: true, draftId });
}
