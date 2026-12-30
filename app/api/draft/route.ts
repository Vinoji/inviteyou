import { sanitizeCardWording } from "@/lib/cardWording";
import { sanitizeWording } from "@/lib/wording";
import { sanitizeEventDate } from "@/lib/eventDates";
import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { TEMPLATE_IDS, getTemplateConfig } from "@/lib/templates";
import { getCategoryConfig } from "@/lib/categories";
import { waPhone } from "@/lib/share";
import { earliestAllowedOnServer, isDateAllowed } from "@/lib/dates";
import {
  sanitizeAccentColor,
  sanitizeBackgroundMusic,
  sanitizeFaq,
  sanitizeMonogram,
  sanitizeNameSize,
  sanitizeNameOrder,
  sanitizeLabel,
  sanitizeExtraEvents,
  sanitizeLine,
  sanitizeHeadings,
  sanitizeVideoUrl,
  sanitizeFamily,
  sanitizeContentLocale,
  sanitizeParentsLine,
  sanitizePlaces,
  sanitizePhotos,
  sanitizeSections,
  sanitizeTravel,
  sanitizeVenue,
  sanitizeFontPairing,
} from "@/lib/sanitize";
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
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const {
    draftId,
    templateId,
    groomName,
    brideName,
    weddingDate,
    ceremonyTime,
    ceremonyVenue,
    receptionTime,
    receptionVenue,
    story,
    groomParents,
    brideParents,
    accentColor,
    fontPairing,
    photos,
    backgroundMusic,
    sections,
    faq,
    travel,
    places,
    monogram,
    nameSize,
    nameOrder,
    eventALabel,
    eventBLabel,
    receptionDate,
    extraEvents,
    eventsKicker,
    eventsTitle,
    eventsTitleHidden,
    inviteLine,
    headings,
    wording,
    cardWording,
    videoUrl,
    brideFamily,
    groomFamily,
    contentLocale,
    ownerPhone,
    ownerLocale,
    coupon,
    fromFreeCard,
    devOption,
  } = body;

  if (typeof draftId !== "string" || !/^[a-zA-Z0-9-]{8,64}$/.test(draftId)) {
    return NextResponse.json({ error: "Invalid draftId." }, { status: 400 });
  }
  if (typeof templateId !== "string" || !TEMPLATE_IDS.includes(templateId)) {
    return NextResponse.json({ error: "Invalid template." }, { status: 400 });
  }
  // The buyer's own number, for sending them their edit link after payment.
  const phoneDigits = waPhone(typeof ownerPhone === "string" ? ownerPhone : "");
  if (!phoneDigits) {
    return NextResponse.json(
      { error: "Please enter a valid mobile number for your edit link." },
      { status: 400 }
    );
  }
  const category = getCategoryConfig(getTemplateConfig(templateId).category);
  if (
    !String(brideName ?? "").trim() ||
    (!category.singlePerson && !String(groomName ?? "").trim())
  ) {
    return NextResponse.json(
      { error: "Please fill in the name field(s)." },
      { status: 400 }
    );
  }

  if (
    !isDateAllowed(String(weddingDate ?? ""), {
      allowPast: category.allowPastDate,
      earliest: earliestAllowedOnServer(),
    })
  ) {
    return NextResponse.json({ error: "Please choose today or a future date." }, { status: 400 });
  }

  // A code for its first N customers only, all used: say so before payment.
  if (couponOffInr(coupon, templateId) > 0 && (await couponUsesLeft(coupon)) <= 0) {
    return NextResponse.json({ error: "That code has been fully used." }, { status: 409 });
  }

  const db = getAdminDb();
  const ref = db.collection("invitations").doc(draftId);
  const existing = await ref.get();
  if (existing.exists && existing.data()?.status === "published") {
    return NextResponse.json(
      { error: "This invitation is already published." },
      { status: 409 }
    );
  }

  const now = Date.now();
  await ref.set({
    templateId,
    groomName: String(groomName).slice(0, 100),
    brideName: String(brideName).slice(0, 100),
    weddingDate: weddingDate ? String(weddingDate) : "",
    ceremonyTime: ceremonyTime ? String(ceremonyTime).slice(0, 60) : "",
    ceremonyVenue: sanitizeVenue(ceremonyVenue),
    receptionTime: receptionTime ? String(receptionTime).slice(0, 60) : "",
    receptionVenue: sanitizeVenue(receptionVenue),
    story: story ? String(story).slice(0, 4000) : "",
    groomParents: sanitizeParentsLine(groomParents),
    brideParents: sanitizeParentsLine(brideParents),
    accentColor: sanitizeAccentColor(accentColor),
    fontPairing: sanitizeFontPairing(fontPairing),
    photos: sanitizePhotos(photos, templateId),
    backgroundMusic: sanitizeBackgroundMusic(backgroundMusic),
    sections: sanitizeSections(sections),
    faq: sanitizeFaq(faq),
    travel: sanitizeTravel(travel),
    places: sanitizePlaces(places),
    monogram: sanitizeMonogram(monogram),
    ...(sanitizeNameSize(nameSize) !== undefined ? { nameSize: sanitizeNameSize(nameSize) } : {}),
      ...(sanitizeNameOrder(nameOrder) ? { nameOrder: sanitizeNameOrder(nameOrder) } : {}),
    ...(sanitizeEventDate(receptionDate) !== undefined ? { receptionDate: sanitizeEventDate(receptionDate) } : {}),
    ...(extraEvents !== undefined ? { extraEvents: sanitizeExtraEvents(extraEvents) } : {}),
    ...(sanitizeLabel(eventALabel) !== undefined ? { eventALabel: sanitizeLabel(eventALabel) } : {}),
    ...(sanitizeLabel(eventBLabel) !== undefined ? { eventBLabel: sanitizeLabel(eventBLabel) } : {}),
    ...(sanitizeLabel(eventsKicker) !== undefined ? { eventsKicker: sanitizeLabel(eventsKicker) } : {}),
    ...(sanitizeLabel(eventsTitle) !== undefined ? { eventsTitle: sanitizeLabel(eventsTitle) } : {}),
    ...(typeof eventsTitleHidden === "boolean" ? { eventsTitleHidden } : {}),
    ...(sanitizeLine(inviteLine) !== undefined ? { inviteLine: sanitizeLine(inviteLine) } : {}),
    ...(sanitizeHeadings(headings) ? { headings: sanitizeHeadings(headings) } : {}),
    ...(sanitizeWording(wording) ? { wording: sanitizeWording(wording) } : {}),
    ...(sanitizeCardWording(cardWording) ? { cardWording: sanitizeCardWording(cardWording) } : {}),
    ...(sanitizeVideoUrl(videoUrl) !== undefined ? { videoUrl: sanitizeVideoUrl(videoUrl) } : {}),
    ...(Array.isArray(brideFamily) ? { brideFamily: sanitizeFamily(brideFamily) } : {}),
    ...(Array.isArray(groomFamily) ? { groomFamily: sanitizeFamily(groomFamily) } : {}),
    ...(sanitizeContentLocale(contentLocale) ? { contentLocale: sanitizeContentLocale(contentLocale) } : {}),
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
