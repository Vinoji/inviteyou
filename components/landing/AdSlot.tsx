"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { ADSENSE_CLIENT } from "@/lib/ads";

/**
 * A Google AdSense display ad for the home page.
 *
 * Needs the publisher id (lib/ads.ts) and this box's ad unit id (from
 * NEXT_PUBLIC_ADSENSE_SLOT_* in page.tsx); without the unit id nothing is
 * drawn. The AdSense code itself is loaded once by <AdSenseScript />.
 *
 * The box keeps its height before the ad arrives (no jump as it loads),
 * folds away when Google has no ad for it, and is labelled "Advertisement"
 * so guests can tell it from the site's own designs. Ads appear only on the home page, never on invitations.
 */

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export default function AdSlot({ slot, className = "" }: { slot?: string; className?: string }) {
  const t = useTranslations("landing.ads");
  const ins = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!ADSENSE_CLIENT || !slot || !ins.current) return;
    // Ask for an ad once per box (React's dev double-run would ask twice)
    if (ins.current.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // blocked by an ad blocker, or not ready: leave the box empty
    }
  }, [slot]);

  if (!ADSENSE_CLIENT || !slot) return null;
  return (
    <aside className={`mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 has-[ins[data-ad-status=unfilled]]:hidden ${className}`} aria-label={t("label")}>
      <p className="mb-1 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-stone-400">{t("label")}</p>
      <div className="min-h-[120px] overflow-hidden rounded-xl sm:min-h-[100px]">
        <ins
          ref={ins}
          className="adsbygoogle"
          style={{ display: "block" }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
