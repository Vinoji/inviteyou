/**
 * /ads.txt — tells ad buyers which ad accounts may sell space on this site
 * (the IAB convention; AdSense asks for it). Built from
 * lib/ads.ts, so it follows the account the ads use.
 * Without one there are no ads, and the file is empty.
 */
import { ADSENSE_CLIENT } from "@/lib/ads";

export const dynamic = "force-static";

export function GET() {
  // "ca-pub-123…" in the ad code is "pub-123…" here
  const pub = ADSENSE_CLIENT.replace(/^ca-/, "");
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : "";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
