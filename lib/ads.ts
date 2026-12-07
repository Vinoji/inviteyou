/**
 * Google AdSense, home page only.
 *
 * The publisher id is public (it is in every page that shows an ad), so it
 * lives here; NEXT_PUBLIC_ADSENSE_CLIENT overrides it, and setting that to
 * "off" turns ads off. Each ad box also needs its ad unit id
 * (NEXT_PUBLIC_ADSENSE_SLOT_TOP / _BOTTOM, from AdSense → Ads → By ad unit);
 * until then the boxes stay hidden and only the verification tag, the
 * AdSense code (for Auto ads, if turned on in AdSense) and /ads.txt are there.
 */
const fromEnv = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
export const ADSENSE_CLIENT = fromEnv === "off" ? "" : fromEnv || "ca-pub-9206464148606772";
