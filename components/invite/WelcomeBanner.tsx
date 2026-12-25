"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Check, Copy, KeyRound, Link2, MessageSquare, PartyPopper, Send, Users, X } from "lucide-react";
import { whatsappUrl, waPhone } from "@/lib/share";
import { useModal } from "@/lib/useModal";
import { inkOn } from "@/lib/color";
import ShareCardButton from "./ShareCardButton";
import VideoOffer from "./VideoOffer";

/** sessionStorage key the editor leaves the buyer's number under, just
 * before redirecting here — so it never travels in the URL. */
export const OWNER_PHONE_KEY = "inviteyou:owner-phone";

export type WelcomeStep = "keep" | "share";

/**
 * Right after purchase (and again from the Host tools bar), one thing at a time:
 *   1. "keep" — save the private edit link: to their own WhatsApp (their
 *      number is filled in when we have it), or copy / SMS. Doing any of
 *      them moves on. First, because people leave once they've shared.
 *   2. "share" — the card image with the ready message, together.
 * The edit link is also remembered on this device (lib/myInvitations), and
 * can be recovered with the payment ID at /my-invitations. It (with its
 * token) is only ever handed to the browser here, via the one-time
 * post-payment redirect, and by message to the buyer.
 */
export default function WelcomeBanner({
  slug,
  templateId,
  editToken,
  accentColor,
  sent,
  guestMessage,
  initialStep,
  onClose,
}: {
  slug: string;
  templateId: string;
  editToken: string;
  accentColor: string;
  /** Channel the server sent the link by, if any. */
  sent: "whatsapp" | "sms" | null;
  /** The ready WhatsApp invitation for guests (lib/guestMessage). */
  guestMessage: string;
  initialStep: WelcomeStep;
  onClose: () => void;
}) {
  const t = useTranslations("invite.welcomeBanner");
  const tCard = useTranslations("invite.card");
  // Links with the page's own language prefix: without it Tamil pages get a
  // redirect, and the editor opens in English.
  const locale = useLocale();
  const prefix = locale === "en" ? "" : `/${locale}`;
  const [step, setStep] = useState<WelcomeStep>(initialStep);
  const [copyFailed, setCopyFailed] = useState(false);
  const [copied, setCopied] = useState<"" | "message" | "link" | "edit">("");
  const [phone, setPhone] = useState("");
  const [editUrl, setEditUrl] = useState(`${prefix}/create/${templateId}?edit=${slug}&token=${editToken}`);
  const [inviteUrl, setInviteUrl] = useState(`/invite/${slug}`);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Absolute links and the buyer's number are only known in the browser.
  useEffect(() => {
    const id = setTimeout(() => {
      setEditUrl(`${window.location.origin}${prefix}/create/${templateId}?edit=${slug}&token=${editToken}`);
      setInviteUrl(`${window.location.origin}/invite/${slug}`);
      try {
        setPhone(sessionStorage.getItem(OWNER_PHONE_KEY) ?? "");
      } catch {
        // No sessionStorage — the send buttons just open without a number.
      }
    }, 0);
    return () => clearTimeout(id);
  }, [slug, templateId, editToken, prefix]);

  const dialog = useModal(onClose);
  // The button just used is gone on the next step: keep focus in the dialog.
  useEffect(() => closeRef.current?.focus(), [step]);

  const selfMessage = t("selfMessage", { editUrl });
  const digits = waPhone(phone);

  async function copy(text: string, what: "message" | "link" | "edit") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => {
        setCopied("");
        if (what === "edit") setStep("share");
      }, 1200);
    } catch {
      // Clipboard unavailable: show the link to copy by hand.
      if (what === "edit") setCopyFailed(true);
    }
  }
  // After the tap has opened WhatsApp / SMS.
  const next = () => setTimeout(() => setStep("share"), 400);

  // The same picture is previewed and shared, so it's fetched once.
  const cardImage = `${prefix}/invite/${slug}/card/image?w=1200`;
  const primary =
    "mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-base font-bold text-[#08331a] shadow-sm";
  const foot = "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-neutral-800 hover:underline dark:text-neutral-200";
  const ghost =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 px-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

  return (
    <div className="ph-no-capture fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl outline-none sm:rounded-3xl dark:bg-neutral-900"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 rounded-md p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
          aria-label={t("dismiss")}
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: accentColor, color: inkOn(accentColor) }}>
            <PartyPopper size={20} aria-hidden />
          </span>
          <div>
            <h2 id="welcome-title" className="font-serif text-xl font-bold text-neutral-900 dark:text-neutral-50">
              {t("title")}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{t("stepOf", { n: step === "keep" ? 1 : 2 })}</p>
          </div>
        </div>

        {step === "keep" ? (
          <section className="mt-4">
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">{t("keepTitle")}</h3>
            <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">{t("keepBody")}</p>
            {sent && (
              <p className="mt-2 flex items-start gap-2 text-sm font-medium text-emerald-800 dark:text-emerald-300" role="status">
                <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
                {sent === "whatsapp" ? t("sentWhatsapp") : t("sentSms")}
              </p>
            )}
            <a
              href={whatsappUrl(selfMessage, phone)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={next}
              className={primary}
            >
              <Send size={18} aria-hidden />
              {digits ? t("sendToMyWhatsapp") : t("sendWhatsapp")}
            </a>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => copy(editUrl, "edit")} className={ghost}>
                {copied === "edit" ? <Check size={15} aria-hidden /> : <KeyRound size={15} aria-hidden />}
                {copied === "edit" ? t("copied") : t("copyEditLink")}
              </button>
              <a
                // "?&body=" works on both iOS and Android SMS apps.
                href={`sms:${digits ? `+${digits}` : ""}?&body=${encodeURIComponent(selfMessage)}`}
                onClick={next}
                className={ghost}
              >
                <MessageSquare size={15} aria-hidden />
                {t("sendSms")}
              </a>
            </div>
            {copyFailed && (
              <input
                readOnly
                aria-label={t("keepTitle")}
                value={editUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="mt-2 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800"
              />
            )}
            <p className="mt-3 text-xs text-neutral-600 dark:text-neutral-400">
              {t.rich("savedHere", {
                link: (chunks) => (
                  <Link href="/my-invitations" className="font-semibold underline underline-offset-2">
                    {chunks}
                  </Link>
                ),
              })}
            </p>
            <button
              type="button"
              onClick={() => setStep("share")}
              className="mt-2 min-h-11 w-full text-sm font-semibold text-neutral-600 hover:underline dark:text-neutral-300"
            >
              {sent ? t("next") : t("later")}
            </button>
          </section>
        ) : (
          <section className="mt-4">
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">{t("shareTitle")}</h3>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{t("shareBody")}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardImage} alt={t("cardAlt")} className="mx-auto mt-3 aspect-[148/210] h-60 rounded-lg bg-neutral-100 object-contain shadow-md dark:bg-neutral-800" />
            <ShareCardButton
              imageUrl={cardImage}
              fileName={`${slug}-invitation-card.png`}
              text={guestMessage}
              label={tCard("shareWa")}
              preparing={t("preparing")}
              hint={tCard("copiedHint")}
              className={primary}
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => copy(guestMessage, "message")} className={ghost}>
                {copied === "message" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                {copied === "message" ? t("copied") : t("copyMessage")}
              </button>
              <button type="button" onClick={() => copy(inviteUrl, "link")} className={ghost}>
                {copied === "link" ? <Check size={15} aria-hidden /> : <Link2 size={15} aria-hidden />}
                {copied === "link" ? t("copied") : t("copyLink")}
              </button>
            </div>

            <div className="mt-4">
              <VideoOffer slug={slug} token={editToken} accentColor={accentColor} />
            </div>
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">{t("expiryNote")}</p>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="flex flex-wrap gap-x-4">
                <button type="button" onClick={() => setStep("keep")} className={foot}>
                  <KeyRound size={15} aria-hidden />
                  {t("editLink")}
                </button>
                <Link href={`/rsvps/${slug}?token=${editToken}`} className={foot}>
                  <Users size={15} aria-hidden />
                  {t("viewRsvps")}
                </Link>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 rounded-xl bg-neutral-900 px-5 text-sm font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900"
              >
                {t("done")}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
