"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, ImagePlus, Lightbulb, Loader2, MessageCircle, X } from "lucide-react";
import paper from "@/components/landing/landing.module.css";
import { Link } from "@/i18n/navigation";
import { track } from "@/lib/analytics";
import { CUSTOM_STYLE, type CaricatureStyle } from "@/lib/caricatureStyles";
import { loadCheckout } from "@/lib/checkout";
import { todayIso } from "@/lib/dates";
import { compressPhoto } from "@/lib/media/compressImage";
import { CARICATURE_PRICE_INR } from "@/lib/pricing";
import { waPhone } from "@/lib/share";
import { SITE } from "@/lib/site";
import { whatsappUrl } from "@/lib/whatsapp";

const input =
  "w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";
const labelText = "mb-1 block text-sm font-medium text-neutral-800 dark:text-neutral-200";
const hint = "mt-1 block text-xs text-neutral-600 dark:text-neutral-400";
const card = `${paper.festiveCard} p-5 sm:p-7`;

/** Three pictures at this size fit in one request (4.5 MB on Vercel). */
const MAX_SIDE = 1600;
const MAX_BYTES = 1.4 * 1024 * 1024;
const SEND_BY = ["whatsapp", "email", "sms"] as const;

interface Picture {
  blob: Blob;
  url: string;
}
interface Order {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className={card}>
      <legend className="sr-only">{title}</legend>
      <h2 className="mb-4 flex items-center gap-3 font-serif text-xl font-bold text-[#2a0c27] dark:text-[#fff6e6]" aria-hidden>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-[#2a0c27]">{n}</span>
        {title}
      </h2>
      {children}
    </fieldset>
  );
}

/** Choose, describe, upload and pay for a caricature postcard. */
export default function CaricatureForm({ styles }: { styles: CaricatureStyle[] }) {
  const t = useTranslations("caricature");
  const locale = useLocale();
  const [style, setStyle] = useState<string>(styles[0] ?? CUSTOM_STYLE);
  const [photos, setPhotos] = useState<Picture[]>([]);
  const [reference, setReference] = useState<Picture | null>(null);
  const [sendBy, setSendBy] = useState<(typeof SEND_BY)[number]>("whatsapp");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState("");
  // Closing the payment window and paying again reuses the same order,
  // until something in the form changes.
  const order = useRef<Order | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (paid) doneRef.current?.focus();
  }, [paid]);

  function fail(message: string) {
    setError(message);
    setBusy(false);
    requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: "center" }));
  }

  /** Shrinks chosen files to JPEG; null (with a message) when one can't be used. */
  async function read(files: FileList | null): Promise<Picture[]> {
    setError("");
    const out: Picture[] = [];
    for (const file of Array.from(files ?? []).slice(0, 2)) {
      const blob = await compressPhoto(file, MAX_SIDE);
      if (!/^image\/(jpeg|png|webp)$/.test(blob.type) || blob.size > MAX_BYTES) setError(t("photoError"));
      else out.push({ blob, url: URL.createObjectURL(blob) });
    }
    order.current = null;
    return out;
  }

  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? "").trim();
    if (style === CUSTOM_STYLE && !text("notes") && !reference) return fail(t("needIdea"));
    if (!photos.length) return fail(t("needPhoto"));
    if (!text("names") || !text("date") || !text("venue")) return fail(t("needDetails"));
    if (text("date") < todayIso()) return fail(t("needDate"));
    if (!waPhone(text("phone"))) return fail(t("needPhone"));
    if (sendBy === "email" && !text("email")) return fail(t("needEmail"));
    if (!data.get("consent")) return fail(t("needConsent"));

    setBusy(true);
    const devPrice = new URLSearchParams(window.location.search).get("dev_option") === "1";
    try {
      await loadCheckout();
      if (!order.current) {
        data.set("style", style);
        data.set("sendBy", sendBy);
        data.set("consent", "yes");
        data.set("locale", locale);
        if (devPrice) data.set("devPrice", "1");
        for (const p of photos) data.append("photos", p.blob, "photo.jpg");
        if (reference) data.set("reference", reference.blob, "reference.jpg");
        const res = await fetch("/api/caricature/order", { method: "POST", body: data });
        if (!res.ok) return fail(res.status === 429 ? t("tooMany") : t("error"));
        order.current = (await res.json()) as Order;
      }
      const o = order.current;
      const rz = new window.Razorpay({
        key: o.keyId,
        amount: o.amount,
        currency: o.currency,
        order_id: o.orderId,
        name: SITE.name,
        description: t("title"),
        theme: { color: "#7a1f3d" },
        prefill: { contact: `+${waPhone(text("phone"))}`, ...(text("email") ? { email: text("email") } : {}) },
        handler: async (response) => {
          const res = await fetch("/api/caricature/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: o.id, ...response }),
          }).catch(() => null);
          // The money is taken either way; the webhook confirms it if this didn't.
          if (!res?.ok) return fail(t("verifyError", { id: response.razorpay_payment_id }));
          track("caricature_paid", { test: devPrice, style });
          setBusy(false);
          setPaid(o.id.slice(0, 6).toUpperCase());
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on("payment.failed", () => setError(t("paymentFailed")));
      track("caricature_payment_started", { test: devPrice, style });
      rz.open();
    } catch {
      fail(t("error"));
    }
  }

  if (paid) {
    const wa = whatsappUrl(t("doneMessage", { ref: paid }));
    return (
      <section className="mx-auto max-w-xl px-5 pt-6 pb-20">
        <div className={`${card} text-center`}>
          <CheckCircle2 size={44} className="mx-auto text-emerald-600" aria-hidden />
          <h2 ref={doneRef} tabIndex={-1} className="mt-3 font-serif text-2xl font-bold text-[#2a0c27] outline-none dark:text-[#fff6e6]">
            {t("doneTitle")}
          </h2>
          <p className="mt-2 text-neutral-700 dark:text-neutral-300">{t(`doneBody.${sendBy}`)}</p>
          <p className="mt-3 font-semibold text-neutral-900 dark:text-neutral-100">{t("doneRef", { ref: paid })}</p>
          <a
            href={wa ?? `mailto:${SITE.contact.email}`}
            {...(wa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-[#08331a] hover:brightness-105"
          >
            <MessageCircle size={16} aria-hidden /> {t("doneCta")}
          </a>
        </div>
      </section>
    );
  }

  const tile = (on: boolean) =>
    `relative block h-full cursor-pointer overflow-hidden rounded-2xl border-2 bg-white transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-amber-500/50 dark:bg-neutral-900 ${
      on ? "border-amber-600 shadow-lg" : "border-neutral-200 hover:border-amber-400 dark:border-neutral-700"
    }`;
  const thumb = (p: Picture, remove: () => void, alt: string) => (
    <span key={p.url} className="relative block h-28 w-28">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.url} alt={alt} className="ph-no-capture h-full w-full rounded-xl object-cover" />
      <button
        type="button"
        aria-label={t("remove")}
        onClick={() => {
          URL.revokeObjectURL(p.url);
          order.current = null;
          remove();
        }}
        className="absolute -top-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-white shadow"
      >
        <X size={16} aria-hidden />
      </button>
    </span>
  );
  const picker = (label: string, multiple: boolean, onFiles: (p: Picture[]) => void) => (
    <label className="relative flex h-28 w-36 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-amber-500 px-2 text-center text-sm font-semibold text-amber-900 hover:bg-amber-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-amber-500/50 dark:text-amber-300 dark:hover:bg-white/5">
      <ImagePlus size={22} aria-hidden />
      {label}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={async (e) => {
          const el = e.currentTarget;
          onFiles(await read(el.files));
          el.value = ""; // so the same picture can be chosen again
        }}
      />
    </label>
  );

  return (
    <form onSubmit={pay} onChange={() => (order.current = null)} noValidate className="mx-auto max-w-4xl space-y-5 px-4 pt-4 pb-20 sm:px-6">
      <Step n={1} title={t("styleTitle")}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {styles.map((id) => (
            <li key={id}>
              <label className={tile(style === id)}>
                <input type="radio" name="styleChoice" value={id} checked={style === id} onChange={() => setStyle(id)} className="sr-only" />
                <Image
                  src={`/caricature/${id}.webp`}
                  alt=""
                  width={540}
                  height={720}
                  sizes="(min-width: 1024px) 210px, (min-width: 640px) 30vw, 45vw"
                  className="aspect-[3/4] w-full object-cover"
                />
                <span className="flex min-h-11 items-center justify-center px-2 py-2 text-center text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {t(`styles.${id}`)}
                </span>
                {style === id && <CheckCircle2 size={26} className="absolute top-2 right-2 rounded-full bg-white text-amber-600" aria-hidden />}
              </label>
            </li>
          ))}
          <li>
            <label className={tile(style === CUSTOM_STYLE)}>
              <input type="radio" name="styleChoice" value={CUSTOM_STYLE} checked={style === CUSTOM_STYLE} onChange={() => setStyle(CUSTOM_STYLE)} className="sr-only" />
              <span className="flex h-full min-h-44 flex-col items-center justify-center gap-2 bg-amber-50 p-4 text-center dark:bg-white/5">
                <Lightbulb size={30} className="text-amber-700 dark:text-amber-400" aria-hidden />
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">{t("customTitle")}</span>
                <span className="text-xs text-neutral-700 dark:text-neutral-300">{t("customBody")}</span>
              </span>
              {style === CUSTOM_STYLE && <CheckCircle2 size={26} className="absolute top-2 right-2 rounded-full bg-white text-amber-600" aria-hidden />}
            </label>
          </li>
        </ul>
        <p className={hint}>{t("sampleNote")}</p>
      </Step>

      <Step n={2} title={t("photoTitle")}>
        <p className="mb-3 text-sm text-neutral-700 dark:text-neutral-300">{t("photoHint")}</p>
        <div className="flex flex-wrap gap-4">
          {photos.map((p) => thumb(p, () => setPhotos((all) => all.filter((x) => x !== p)), t("photoAlt")))}
          {photos.length < 2 && picker(t("photoAdd"), true, (p) => setPhotos((all) => [...all, ...p].slice(0, 2)))}
        </div>
      </Step>

      <Step n={3} title={t("detailsTitle")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className={labelText}>{t("names")} *</span>
            <input name="names" maxLength={100} placeholder={t("namesPlaceholder")} className={input} />
          </label>
          <label>
            <span className={labelText}>{t("date")} *</span>
            <input name="date" type="date" min={todayIso()} suppressHydrationWarning className={input} />
          </label>
          <label className="sm:col-span-2">
            <span className={labelText}>{t("venue")} *</span>
            <textarea name="venue" rows={2} maxLength={300} placeholder={t("venuePlaceholder")} className={input} />
          </label>
          <label className="sm:col-span-2">
            <span className={labelText}>{t("notes")}</span>
            <textarea name="notes" rows={3} maxLength={800} placeholder={t("notesPlaceholder")} className={input} />
          </label>
          <div className="sm:col-span-2">
            <span className={labelText}>{t("reference")}</span>
            <span className={`${hint} mb-3`}>{t("referenceHint")}</span>
            {reference ? thumb(reference, () => setReference(null), t("reference")) : picker(t("referenceAdd"), false, ([p]) => p && setReference(p))}
          </div>
        </div>
      </Step>

      <Step n={4} title={t("sendTitle")}>
        <div className="flex flex-wrap gap-2">
          {SEND_BY.map((id) => (
            <label
              key={id}
              className={`relative flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-semibold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-amber-500/50 ${
                sendBy === id ? "border-amber-700 bg-amber-700 text-white" : "border-neutral-300 text-neutral-800 dark:border-neutral-600 dark:text-neutral-200"
              }`}
            >
              <input type="radio" name="sendByChoice" value={id} checked={sendBy === id} onChange={() => setSendBy(id)} className="sr-only" />
              {t(`sendBy.${id}`)}
            </label>
          ))}
        </div>
        {sendBy === "sms" && <p className={hint}>{t("smsHint")}</p>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label>
            <span className={labelText}>{t("phone")} *</span>
            <input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="98765 43210" className={input} />
          </label>
          <label>
            <span className={labelText}>
              {t("email")} {sendBy === "email" ? "*" : t("optional")}
            </span>
            <input name="email" type="email" autoComplete="email" maxLength={200} className={input} />
          </label>
        </div>
        <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-neutral-800 dark:text-neutral-200">
          <input name="consent" type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-amber-700" />
          <span>
            {t.rich("consent", {
              link: (chunks) => (
                <Link href="/privacy" target="_blank" className="font-semibold underline underline-offset-2">
                  {chunks}
                </Link>
              ),
            })}
          </span>
        </label>
        {error && (
          <p ref={errorRef} role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#7a1f3d] px-6 font-bold text-white hover:bg-[#5f1730] disabled:opacity-60"
        >
          {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
          {busy ? t("paying") : t("pay", { price: CARICATURE_PRICE_INR })}
        </button>
        <p className={`${hint} text-center`}>
          {t.rich("payNote", {
            link: (chunks) => (
              <Link href="/terms#refunds" target="_blank" className="font-semibold underline underline-offset-2">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </Step>
    </form>
  );
}
