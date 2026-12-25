import { SITE } from "@/lib/site";
import { SITE_URL } from "@/lib/seo";
import { CARICATURE_PRICE_INR, currentOffer, standardPriceInr, tierPriceInr } from "@/lib/pricing";
import { CATEGORIES } from "@/lib/categories";
import en from "@/messages/en.json";
import { POSTS } from "@/lib/blog";

/**
 * /llms.txt — a plain-language summary for AI assistants and answer
 * engines (the llmstxt.org convention): what InviteForYou is, what it
 * costs, and the pages worth reading (the occasion pages at
 * /invitations/<category>).
 */
export const dynamic = "force-static";
// Rebuilt hourly so the price follows the running offer.
export const revalidate = 3600;

export function GET() {
  const pages = en.seoPages as unknown as Record<string, { metaTitle: string; metaDescription: string }>;
  const offer = currentOffer();
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${en.seo.orgDescription}`,
    "",
    `${SITE.name} (${SITE_URL}) is an Indian online invitation maker. People pick an animated or 3D design, add names, dates, venues, family, story, photos and music in English or Tamil, then share one link on WhatsApp. Each invitation includes RSVP with a guest list, a countdown, Google Maps directions, add-to-calendar, a photo gallery, background music and guest photo sharing.`,
    "",
    `Pricing: every design can be downloaded free as an invitation card image (no link). A live invitation website with its own link costs ₹${tierPriceInr("standard")} and the premium 3D designs ₹${tierPriceInr("premium")}${
      offer ? ` (${offer.festival ? `${en.festivals[offer.festival.theme].name} offer` : "launch"} price until ${new Date(offer.endsAt).toISOString().slice(0, 10)}, then ₹${standardPriceInr(offer.endsAt + 1)} for a live invitation; festival offers run around major Indian festivals)` : " (festival offers run around major Indian festivals)"
    } — paid once, no subscription. Designing and previewing is always free. Invitations stay live until 10 days after the event date.`,
    "",
    "## Invitations by occasion",
    "",
    ...CATEGORIES.filter((c) => pages[c.id]).map(
      (c) => `- [${pages[c.id].metaTitle}](${SITE_URL}/invitations/${c.id}): ${pages[c.id].metaDescription}`
    ),
    "",
    "## Guides",
    "",
    ...POSTS.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description}`),
    "",
    "## More",
    "",
    `- [Home](${SITE_URL}/): designs, features and pricing`,
    `- [${en.caricature.metaTitle}](${SITE_URL}/caricature): ${en.caricature.intro.replace("{price}", String(CARICATURE_PRICE_INR))}`,
    `- [Live demos](${SITE_URL}/demo): every design's opening animation`,
    `- [Support and FAQ](${SITE_URL}/support)`,
    `- [Tamil version](${SITE_URL}/ta)`,
    `- Contact: ${SITE.contact.email}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
