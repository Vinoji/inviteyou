import { NextRequest, NextResponse } from "next/server";
import { renderCardImage } from "@/lib/cardImage";
import { templateTier } from "@/lib/pricing";
import { tooMany } from "@/lib/rateLimit";
import { recordFreeCardMaker } from "@/lib/stats";
import { cleanInvitation } from "@/lib/sanitize";
import { getTemplateConfig } from "@/lib/templates";

export const runtime = "nodejs";

/**
 * POST /api/card — the free designs' download: the invitation card as a
 * PNG, drawn from the editor's current details (nothing is saved), with a
 * small "Made with InviteForYou" line where a published card has its QR
 * code. Free for every design — card-only designs and live designs alike
 * (a live design's link, RSVP and site are what's paid). A paid design's
 * free card carries a visible InviteForYou mark; going live removes it.
 */
export async function POST(req: NextRequest) {
  const limited = tooMany(req, "card", 30, 60 * 60 * 1000);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const clean = cleanInvitation(body, { anyDate: true });
  if (!clean.ok) return NextResponse.json({ error: clean.error }, { status: 400 });
  const { data } = clean;
  // Every design's card image is free (live designs are also published,
  // paid); retired designs aren't offered.
  if (getTemplateConfig(data.templateId).hidden) {
    return NextResponse.json({ error: "This design is no longer available." }, { status: 403 });
  }

  const watermark = templateTier(data.templateId) !== "free";
  const image = await renderCardImage({ data, locale: data.contentLocale ?? "en", width: 1500, watermark });
  // Funnel: one count per device's first free card (the editor says so).
  if (body?.firstCard === true) await recordFreeCardMaker();
  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("Content-Disposition", 'attachment; filename="invitation-card.png"');
  return new Response(image.body, { status: 200, headers });
}
