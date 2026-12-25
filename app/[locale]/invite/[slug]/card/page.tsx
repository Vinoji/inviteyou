import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { guestInviteMessage } from "@/lib/guestMessage";
import { getPublishedInvitation } from "@/lib/invitations";
import { SITE } from "@/lib/site";
import type { ContentLocale } from "@/lib/types";
import ShareCardButton from "@/components/invite/ShareCardButton";
import PrintButton from "./PrintButton";
import s from "./card.module.css";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * The printable invitation card. The card itself is the image from
 * /invite/<slug>/card/image (lib/cardImage.tsx) — themed to the template,
 * in the invitation's fonts and language — so what's printed, downloaded
 * and shared on WhatsApp is always the same card. Print → "Save as PDF"
 * gives an A5 PDF at print resolution.
 */
export default async function InvitationCardPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: routeLocale, slug } = await params;
  setRequestLocale(routeLocale);
  const data = await getPublishedInvitation(slug);
  if (!data) notFound();
  const locale: ContentLocale = data.contentLocale ?? (routeLocale === "ta" ? "ta" : "en");

  const t = await getTranslations({ locale, namespace: "invite.card" });

  const { title, message } = await guestInviteMessage(data, `${SITE.url}/invite/${slug}`, locale);

  const image = `/invite/${slug}/card/image`;
  const fileName = `${slug}-invitation-card.png`;

  return (
    <main className={s.page} lang={locale}>
      <div className={s.toolbar}>
        <a href={`/invite/${slug}`} className={s.back}>
          ← {t("back")}
        </a>
        <div className={s.actions}>
          <ShareCardButton
            imageUrl={`${image}?w=1200`}
            fileName={fileName}
            text={message}
            label={t("shareWa")}
            hint={t("copiedHint")}
            className={s.wa}
          />
          <a href={`${image}?w=1748&download=1`} className={s.ghost}>
            <Download size={15} aria-hidden />
            {t("download")}
          </a>
          <PrintButton label={t("print")} />
        </div>
      </div>
      <p className={s.hint}>{t("hint")}</p>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${image}?w=1748`} alt={t("metaTitle", { title })} className={s.cardImg} />
    </main>
  );
}
