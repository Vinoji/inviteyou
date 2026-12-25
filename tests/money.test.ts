import assert from "node:assert/strict";
import { test } from "node:test";
import { minAcceptedPayablePaise, payableInr } from "@/lib/coupons";
import { FESTIVAL_OFFERS, festivalWindow } from "@/lib/festivals";
import { OFFER_ENDS_AT, PREMIUM_PRICE_INR, TIER_PRICES, currentOffer, templateListPriceInr, templatePriceInr } from "@/lib/pricing";

const LIVE = "traditional-gold";
const PREMIUM = "royal-palace-3d";
const HOUR = 60 * 60 * 1000;
const { offer, usual } = TIER_PRICES.standard;

const offerEnd = currentOffer(OFFER_ENDS_AT)!.endsAt;
/** The first moment after the launch offer with no offer at all. */
let quiet = offerEnd + 1;
while (currentOffer(quiet)) quiet += 24 * HOUR;

test("a live design costs the offer price until the offer ends, then its usual price", () => {
  assert.equal(templatePriceInr(LIVE, offerEnd), offer);
  assert.equal(templateListPriceInr(LIVE, offerEnd), usual);
  assert.equal(templatePriceInr(LIVE, quiet), usual);
  assert.equal(templateListPriceInr(LIVE, quiet), null);
});

test("a 3D design costs the same with or without an offer", () => {
  assert.equal(templatePriceInr(PREMIUM, offerEnd), PREMIUM_PRICE_INR);
  assert.equal(templatePriceInr(PREMIUM, quiet), PREMIUM_PRICE_INR);
  assert.equal(templateListPriceInr(PREMIUM, quiet), null);
});

const overlap = FESTIVAL_OFFERS.find((f) => festivalWindow(f).start <= OFFER_ENDS_AT && festivalWindow(f).end > OFFER_ENDS_AT);
test("of two offers at the same price, the countdown runs to the later end", { skip: !overlap }, () => {
  assert.equal(currentOffer(OFFER_ENDS_AT)?.endsAt, festivalWindow(overlap!).end);
});

test("a payment started before the offer ended is accepted for a day, and no longer", () => {
  assert.equal(minAcceptedPayablePaise(LIVE, "", false, offerEnd + HOUR), offer * 100);
  assert.equal(minAcceptedPayablePaise(LIVE, "", false, offerEnd + 25 * HOUR), usual * 100);
});

test("codes only work where they should, and never go below ₹49", () => {
  assert.equal(payableInr(PREMIUM, "ovy100", false, quiet), 49);
  assert.equal(payableInr(LIVE, "OVY100", false, quiet), usual, "a code for 3D designs");
  assert.equal(payableInr(LIVE, "WEDDING50", false, offerEnd), offer, "already at the floor");
  assert.equal(payableInr(LIVE, "NOSUCHCODE", false, quiet), usual);
});
