import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageAlternates } from "@/lib/seo";
import { Examples, Features, HomeFaq, OccasionsGrid, WhyDigital } from "@/components/landing/HomeSeo";
import StickyCta from "@/components/landing/StickyCta";
import Reviews from "@/components/landing/Reviews";
import Proof from "@/components/landing/Proof";
import CaricaturePromo from "@/components/landing/CaricaturePromo";
import StudentNote from "@/components/landing/StudentNote";
import { getSiteStats } from "@/lib/stats";
import { lowestPriceInr } from "@/lib/pricing";
import StructuredData from "@/components/site/StructuredData";
import PageMessages from "@/components/site/PageMessages";
import { SHOWCASE_EXTRA } from "@/lib/i18n/clientMessages";
import { getAllCategoryMeta } from "@/lib/i18n/categories";
import { getTemplatesByCategory } from "@/lib/i18n/templates";
import { showcaseProps } from "@/lib/i18n/showcase";
import TemplateGallery, { type GalleryTemplate } from "@/components/landing/TemplateGallery";
import Trending from "@/components/landing/Trending";
import { trendingTemplateIds } from "@/lib/templates";
import Pricing from "@/components/landing/Pricing";
import AdSlot from "@/components/landing/AdSlot";
import AdSenseScript from "@/components/landing/AdSenseScript";
import { ADSENSE_CLIENT, ADSENSE_SLOTS } from "@/lib/ads";
import Hero from "@/components/landing/Hero";
import paper from "@/components/landing/landing.module.css";
import { KolamDivider, SideGarlands } from "@/components/site/festive";
import { FinalCta, HowItWorks, SectionHeading } from "@/components/landing/Sections";

/** Openings the hero phone cycles through — the newest designs first. */
const FEATURED = ["photo-story", "temple-photo-story", "pearl-curtain", "temple-journey", "living-temple"];


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  const price = lowestPriceInr();
  const ogDescription = tSeo("homeOgDescription", { price });
  return {
    title: { absolute: `${tSeo("homeTitle")} | InviteForYou` },
    description: tSeo("homeDescription", { price }),
    // AdSense's site check (lib/ads.ts)
    ...(ADSENSE_CLIENT ? { other: { "google-adsense-account": ADSENSE_CLIENT } } : {}),
    alternates: pageAlternates(locale, ""),
    // Social shares get their own line; the home keeps its drawn card
    // (app/[locale]/opengraph-image.tsx).
    openGraph: { title: tSeo("homeOgTitle"), description: ogDescription, type: "website", url: locale === "ta" ? "/ta" : "/" },
    twitter: { card: "summary_large_image", title: tSeo("homeOgTitle"), description: ogDescription },
  };
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("landing");
  const tCategories = await getTranslations("categories");
  const tTemplates = await getTranslations("templates");
  const tDefaults = await getTranslations("defaultContent");
  const tCommon = await getTranslations("common");

  const categories = getAllCategoryMeta(tCategories);
  const templates: GalleryTemplate[] = categories.flatMap((category) =>
    getTemplatesByCategory(category.id, tTemplates).map((tpl) => ({
      id: tpl.id,
      category: category.id,
      name: tpl.name,
      tagline: tpl.tagline,
      showcase: showcaseProps(tpl, category.singlePerson, tDefaults, tCommon),
    }))
  );
  // The hero's phone shows the newest designs, topped up with favourites.
  const heroIds = [...new Set([...trendingTemplateIds(), ...FEATURED])].slice(0, 6);
  const featured = heroIds.flatMap((id) => templates.find((tpl) => tpl.id === id)?.showcase ?? []);

  const stats = await getSiteStats();

  return (
    <PageMessages groups={SHOWCASE_EXTRA}>
    <main className={`flex-1 ${paper.paper}`}>
      <StructuredData locale={locale} />
      <AdSenseScript />
      <Hero featured={featured} />
      <Proof stats={stats} />
      <CaricaturePromo />
      <StudentNote />

      <div className="relative">
        <SideGarlands />
      </div>
      <Trending
        templates={trendingTemplateIds().flatMap((id) => templates.find((tpl) => tpl.id === id) ?? [])}
        ratings={stats.designRatings}
      />

      <section id="templates" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 pt-14 pb-16 sm:px-6">
        <SectionHeading eyebrow={t("gallery.eyebrow")} title={t("gallery.title")} sub={t("gallery.sub")} />
        <div className="mt-6">
          <TemplateGallery
            categories={categories.map((c) => ({ id: c.id, label: c.label }))}
            templates={templates}
            ratings={stats.designRatings}
            preview={{ limit: 8, href: "/templates" }}
          />
        </div>
      </section>

      <AdSlot slot={ADSENSE_SLOTS.top} />
      <KolamDivider />
      <WhyDigital />
      <Features />
      <KolamDivider />
      <HowItWorks />
      <OccasionsGrid />
      <AdSlot slot={ADSENSE_SLOTS.bottom} />
      <KolamDivider />
      <Reviews />
      <Examples />
      <Pricing />
      <HomeFaq />
      <FinalCta />
      <StickyCta price={lowestPriceInr()} />
    </main>
    </PageMessages>
  );
}
