"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Check, Copy, KeyRound, Link2, MessageCircle, MessageSquare, PartyPopper, Send, Users, X } from "lucide-react";
import { whatsappUrl, waPhone } from "@/lib/share";
import VideoOffer from "./VideoOffer";

/** sessionStorage key the editor leaves the buyer's number under, just
 * before redirecting here — so it never travels in the URL. */
export const OWNER_PHONE_KEY = "inviteyou:owner-phone";

/**
 * Right after purchase (and again from the Host tools bar): what to do now,
 * in order.
 *   1. Share with guests — WhatsApp opens with the ready invitation message
 *      (names, date, times, venues, link); or copy the message / the link.
 *   2. Keep the edit link — send it to their own WhatsApp (their number is
 *      filled in when we have it) or copy it. It's also remembered on this
 *      device (lib/myInvitations), and can be recovered with the payment ID
 *      at /my-invitations.
 * The edit link (with its token) is only ever handed to the browser here,
 * via the one-time post-payment redirect, and by message to the buyer.
 */
export default function WelcomeBanner({
  slug,
  templateId,
  editToken,
  accentColor,
  sent,
  guestMessage,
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
  onClose: () => void;
}) {
  const t = useTranslations("invite.welcomeBanner");
  const [copied, setCopied] = useState<"" | "message" | "link" | "edit">("");
  const [phone, setPhone] = useState("");
  const [editUrl, setEditUrl] = useState(`/create/${templateId}?edit=${slug}&token=${editToken}`);
  const [inviteUrl, setInviteUrl] = useState(`/invite/${slug}`);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Absolute links and the buyer's number are only known in the browser.
  useEffect(() => {
    const id = setTimeout(() => {
      setEditUrl(`${window.location.origin}/create/${templateId}?edit=${slug}&token=${editToken}`);
      setInviteUrl(`${window.location.origin}/invite/${slug}`);
      try {
        setPhone(sessionStorage.getItem(OWNER_PHONE_KEY) ?? "");
      } catch {
        // No sessionStorage — the send buttons just open without a number.
      }
      closeRef.current?.focus();
    }, 0);
    return () => clearTimeout(id);
  }, [slug, templateId, editToken]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const selfMessage = t("selfMessage", { editUrl });
  const digits = waPhone(phone);

  async function copy(text: string, what: "message" | "link" | "edit") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      // Clipboard unavailable — the edit link is still visible below.
    }
  }

  const step = "rounded-2xl border p-4";
  const num = "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white";
  const ghost =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 px-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl dark:bg-neutral-900"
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
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white" style={{ backgroundColor: accentColor }}>
            <PartyPopper size={20} aria-hidden />
          </span>
          <div>
            <h2 id="welcome-title" className="font-serif text-xl font-bold text-neutral-900 dark:text-neutral-50">
              {t("title")}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{t("lead")}</p>
          </div>
        </div>

        {/* 1 · Share with guests */}
        <section className={`${step} mt-4 border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30`}>
          <h3 className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-50">
            <span className={`${num} bg-emerald-600`}>1</span>
            {t("shareTitle")}
          </h3>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{t("shareBody")}</p>
          <a
            href={whatsappUrl(guestMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-base font-bold text-white shadow-sm"
          >
            <MessageCircle size={18} aria-hidden />
            {t("shareWhatsapp")}
          </a>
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
          <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">{t("previewTip")}</p>
        </section>

        {/* 2 · Keep the edit link */}
        <section className={`${step} mt-3 border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30`}>
          <h3 className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-50">
            <span className={`${num} bg-amber-600`}>2</span>
            {t("keepTitle")}
          </h3>
          <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">{t("keepBody")}</p>
          {sent && (
            <p className="mt-2 flex items-start gap-2 text-sm font-medium text-emerald-800 dark:text-emerald-300" role="status">
              <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
              {sent === "whatsapp" ? t("sentWhatsapp") : t("sentSms")}
            </p>
          )}
          <a
            href={whatsappUrl(selfMessage, digits || undefined)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#25D366] bg-white px-4 text-sm font-bold text-[#128C4A] dark:bg-neutral-900"
          >
            <Send size={16} aria-hidden />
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
              className={ghost}
            >
              <MessageSquare size={15} aria-hidden />
              {t("sendSms")}
            </a>
          </div>
          <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
            {t.rich("savedHere", {
              link: (chunks) => (
                <Link href="/my-invitations" className="font-semibold underline underline-offset-2">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </section>

        <div className="mt-3">
          <VideoOffer slug={slug} token={editToken} accentColor={accentColor} />
        </div>

        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">{t("expiryNote")}</p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <Link
            href={`/rsvps/${slug}?token=${editToken}`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold hover:underline"
            style={{ color: accentColor }}
          >
            <Users size={15} aria-hidden />
            {t("viewRsvps")}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl bg-neutral-900 px-5 text-sm font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900"
          >
            {t("done")}
          </button>
        </div>
      </div>
    </div>
  );
}
