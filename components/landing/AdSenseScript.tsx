import Script from "next/script";
import { ADSENSE_CLIENT } from "@/lib/ads";

/** The AdSense code, once per page, after the page is ready (lib/ads.ts). */
export default function AdSenseScript() {
  if (!ADSENSE_CLIENT) return null;
  return (
    <Script
      id="adsbygoogle-js"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      strategy="lazyOnload"
      crossOrigin="anonymous"
    />
  );
}
