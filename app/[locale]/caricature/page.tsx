import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import FestiveBanner from "@/components/site/FestiveBanner";
import paper from "@/components/landing/landing.module.css";
import { CARICATURE_STYLES } from "@/lib/caricatureStyles";
import { CLIENT_BASE, pickMessages } from "@/lib/i18n/clientMessages";
import { CARICATURE_PRICE_INR } from "@/lib/pricing";
import { pageAlternates, pageSocial } from "@/lib/seo";
import CaricatureForm from "./CaricatureForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "caricature" });
  const title = t("metaTitle");
  const description = t("intro", { price: CARICATURE_PRICE_INR });
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/caricature"),
    ...pageSocial({ title, description, url: locale === "ta" ? "/ta/caricature" : "/caricature" }),
  };
}

/**
 * The caricature postcard: pick a design (or describe one), upload a photo,
 * pay; we draw the card and send it within a day (lib/caricature.ts).
 */
export default async function CaricaturePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("caricature");
  const messages = await getMessages();
  // Built once per deploy: a design shows as soon as its sample picture is added.
  const samples = path.join(process.cwd(), "public", "caricature");
  const styles = CARICATURE_STYLES.filter((id) => fs.existsSync(path.join(samples, `${id}.webp`)));
  return (
    <main className={`flex-1 ${paper.paper}`}>
      <FestiveBanner eyebrow={t("eyebrow")} title={t("title")} intro={t("intro", { price: CARICATURE_PRICE_INR })} />
      <NextIntlClientProvider messages={pickMessages(messages, [...CLIENT_BASE, "caricature"])}>
        <CaricatureForm styles={styles} />
      </NextIntlClientProvider>
    </main>
  );
}
