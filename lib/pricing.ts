import { TEMPLATES, getTemplateConfig } from "./templates";
import { activeFestival, festivalWindow, type FestivalOffer, type FestivalTheme } from "./festivals";

/**
 * Publishing prices, by tier:
 *   free     — card image download only (TemplateConfig.free); never published
 *   standard — every other design
 *   premium  — the 3D designs (TemplateConfig.badge === "premium"): always
 *              PREMIUM_PRICE_INR, offer or not
 * During an offer — the launch offer (until OFFER_ENDS_AT) or a festival
 * offer (lib/festivals.ts) — each paid tier costs that offer's price (the
 * lower one when both run); otherwise its usual price. On the site and on
 * the payment routes alike, so every countdown is real. Every price shown
 * or charged reads from here.
 */

export type Tier = "free" | "standard" | "premium";

/** The ₹49 offer on live (standard) designs ends at the end of
 * 31 December 2026, India time. */
export const OFFER_ENDS_AT = Date.parse("2026-12-31T23:59:59.999+05:30");

/**
 * The 3D designs cost ₹99 — always: during the launch offer, during a
 * festival and after both. It was set back to ₹49 by mistake before, so it
 * lives here once and tierPriceInr returns it for the premium tier whatever
 * any offer says. Change it only on purpose.
 */
export const PREMIUM_PRICE_INR = 99;

/** The caricature postcard (lib/caricature.ts): one price, offer or not. */
export const CARICATURE_PRICE_INR = 99;

export const TIER_PRICES: Record<Exclude<Tier, "free">, { offer: number; usual: number }> = {
  standard: { offer: 49, usual: 299 },
  premium: { offer: PREMIUM_PRICE_INR, usual: 599 },
};

/** The standard tier's prices, for copy that names one price. */
export const OFFER_PRICE_INR = TIER_PRICES.standard.offer;
export const LIST_PRICE_INR = TIER_PRICES.standard.usual;

/** Each paid tier's price outside any offer. */
export const USUAL_PRICES = { standard: TIER_PRICES.standard.usual, premium: TIER_PRICES.premium.usual };

export interface ActiveOffer {
  /** "launch" or the festival's id. */
  id: string;
  /** What it looks like: the festival's theme, or the launch offer's. */
  theme: FestivalTheme | "launch";
  /** The festival running now, even when the launch offer sets the price. */
  festival: FestivalOffer | null;
  /** The prices in force, and when they end. */
  prices: { standard: number; premium: number };
  endsAt: number;
}

/** The offer in force now (the lower-priced one if two overlap), or null. */
export function currentOffer(now = Date.now()): ActiveOffer | null {
  const festival = activeFestival(now);
  const options = [
    ...(now <= OFFER_ENDS_AT
      ? [{ id: "launch", prices: { standard: TIER_PRICES.standard.offer, premium: TIER_PRICES.premium.offer }, endsAt: OFFER_ENDS_AT }]
      : []),
    ...(festival ? [{ id: festival.id, prices: festival.prices, endsAt: festivalWindow(festival).end }] : []),
  ].filter((o) => o.prices.standard < USUAL_PRICES.standard);
  if (!options.length) return null;
  const best = options.reduce((a, b) => (b.prices.standard < a.prices.standard ? b : a));
  return { ...best, festival, theme: festival?.theme ?? "launch" };
}

/** A payment started just before the offer ended may be confirmed just
 * after; the offer price is honoured for this long past the end. */
export const OFFER_GRACE_MS = 24 * 60 * 60 * 1000;

/** Payment test: opening the editor with ?dev_option=1 makes publishing
 * cost this much. Honoured in development, and in production only while
 * NEXT_PUBLIC_DEV_PRICE=1 is set — otherwise anyone could add it. */
export const DEV_PRICE_INR = 1;

export function devPriceEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEV_PRICE === "1";
}

export function offerActive(now = Date.now()): boolean {
  return currentOffer(now) !== null;
}

export function templateTier(templateId: string): Tier {
  const tpl = getTemplateConfig(templateId);
  return tpl.free ? "free" : tpl.badge === "premium" ? "premium" : "standard";
}

export function isFreeTemplate(templateId: string): boolean {
  return templateTier(templateId) === "free";
}

/** A tier's price right now. */
export function tierPriceInr(tier: Tier, now = Date.now()): number {
  if (tier === "free") return 0;
  if (tier === "premium") return PREMIUM_PRICE_INR;
  return currentOffer(now)?.prices[tier] ?? USUAL_PRICES[tier];
}

/** The standard tier's price right now. */
export function standardPriceInr(now = Date.now()): number {
  return tierPriceInr("standard", now);
}

/** Price in ₹ to publish an invitation made from this template (0 = free card). */
export function templatePriceInr(templateId: string, now = Date.now()): number {
  return getTemplateConfig(templateId).price ?? tierPriceInr(templateTier(templateId), now);
}

/** The struck-through usual price during the offer, or null. (The 3D
 * designs' ₹99 is their price for good, so their ₹599 is shown struck only
 * while an offer runs — never as a standing discount.) */
export function templateListPriceInr(templateId: string, now = Date.now()): number | null {
  const tier = templateTier(templateId);
  if (tier === "free") return null;
  if (tier === "premium" && !offerActive(now)) return null;
  const usual = getTemplateConfig(templateId).listPrice ?? USUAL_PRICES[tier];
  return usual > templatePriceInr(templateId, now) ? usual : null;
}

/** Same, in paise — what Razorpay charges. */
export function templatePricePaise(templateId: string, now = Date.now()): number {
  return templatePriceInr(templateId, now) * 100;
}

/** The least a confirmed payment must cover: today's price, or the offer
 * price for payments confirmed within a day of the offer ending. */
export function minAcceptedPaise(templateId: string, now = Date.now()): number {
  return Math.min(templatePricePaise(templateId, now), templatePricePaise(templateId, now - OFFER_GRACE_MS));
}

// Tier prices of the paid designs on offer — not one-off `price` overrides
// (e.g. a payment test), which shouldn't become the advertised price.
const paidPrices = (now: number) =>
  TEMPLATES.filter((tpl) => !tpl.hidden && !tpl.free).map((tpl) => tierPriceInr(templateTier(tpl.id), now));
/** Cheapest paid design, for "from ₹…" (free card designs aside). */
export const lowestPriceInr = (now = Date.now()) => Math.min(...paidPrices(now));
/** Dearest design, for the structured-data price range. */
export const highestPriceInr = (now = Date.now()) => Math.max(...paidPrices(now));
/** Whether paid designs differ in price (so "from" is needed). */
export const pricesVary = (now = Date.now()) => paidPrices(now).some((p) => p !== lowestPriceInr(now));
