import { ADSENSE_CLIENT } from "@/lib/ads";

/**
 * The AdSense code, exactly as AdSense gives it (lib/ads.ts). A plain
 * async <script> rather than next/script: React hoists it into the
 * server-rendered <head>, which is where AdSense's site check looks for it.
 */
export default function AdSenseScript() {
  if (!ADSENSE_CLIENT) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
    />
  );
}
