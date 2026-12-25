import { NextRequest, NextResponse } from "next/server";
import { requireEditToken } from "@/lib/ownerAuth";
import { expiresAt, isExpired } from "@/lib/expiry";
import { cleanInvitation } from "@/lib/sanitize";
import { withDefaultSections, EMPTY_TRAVEL, EMPTY_MONOGRAM } from "@/lib/types";

/** Fetches a published invitation's data for the edit form, gated by token. */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const token = req.nextUrl.searchParams.get("token");
  const check = await requireEditToken(slug, token);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }

  const snap = await check.db.collection("invitations").doc(slug).get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  }
  const data = snap.data()!;
  // Docs published before section toggles existed won't have this field —
  // fill it in so the edit form always gets a fully-shaped object.
  return NextResponse.json({
    invitation: {
      ...data,
      sections: withDefaultSections(data.sections),
      faq: data.faq ?? [],
      travel: data.travel ?? EMPTY_TRAVEL,
      places: data.places ?? [],
      monogram: data.monogram ?? EMPTY_MONOGRAM,
    },
    // For the editor's "expired — restore for ₹50" banner.
    expiry: { expiresAt: expiresAt(data), expired: isExpired(data) },
  });
}

/** Updates a published invitation. Editing is always free — no re-charge. */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = await req.json().catch(() => null);
  const check = await requireEditToken(slug, body?.token);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }

  // A date can't be moved into the past, but an invitation whose (past)
  // date is left unchanged can still be edited after the event.
  const ref = check.db.collection("invitations").doc(slug);
  const clean = cleanInvitation(body, { savedDate: (await ref.get()).data()?.weddingDate });
  if (!clean.ok) return NextResponse.json({ error: clean.error }, { status: 400 });
  await ref.update({ ...clean.data, updatedAt: Date.now() });

  return NextResponse.json({ ok: true });
}
