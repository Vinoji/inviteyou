/**
 * Google AdSense, home page only.
 *
 * The publisher id is public (it is in every page that shows an ad), so it
 * lives here; NEXT_PUBLIC_ADSENSE_CLIENT overrides it, and setting that to
 * "off" turns ads off. The two home-page boxes use the display ad units
 * "Home top" and "Home bottom" (AdSense → Ads → By ad unit);
 * NEXT_PUBLIC_ADSENSE_SLOT_TOP / _BOTTOM override them.
 */
const fromEnv = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
export const ADSENSE_CLIENT = fromEnv === "off" ? "" : fromEnv || "ca-pub-9206464148606772";

/** Ad unit ids: below the design gallery, and after the occasions grid. */
export const ADSENSE_SLOTS = {
  top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP || "2125403091",
  bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM || "3978695763",
};
