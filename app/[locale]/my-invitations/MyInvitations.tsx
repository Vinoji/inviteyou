"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ExternalLink, KeyRound, Loader2, MessageCircle, Pencil, Search, Trash2, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { parseIsoDate } from "@/lib/calendar";
import { forgetInvitation, listMyInvitations, rememberInvitation, type MyInvitation } from "@/lib/myInvitations";
import { whatsappUrl } from "@/lib/whatsapp";

export default function MyInvitations() {
  const t = useTranslations("myInvitations");
  const format = useFormatter();
  const [items, setItems] = useState<MyInvitation[] | null>(null);
  const [invite, setInvite] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "found" | "noMatch" | "tooMany" | "error">("idle");

  // localStorage is only readable in the browser.
  useEffect(() => {
    const id = setTimeout(() => setItems(listMyInvitations()), 0);
    return () => clearTimeout(id);
  }, []);

  async function recover(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      const res = await fetch("/api/recover-edit-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite, paymentId }),
      });
      if (res.status === 429) return setState("tooMany");
      if (!res.ok) return setState(res.status === 404 ? "noMatch" : "error");
      const found = (await res.json()) as Omit<MyInvitation, "savedAt">;
      rememberInvitation(found);
      setItems(listMyInvitations());
      setInvite("");
      setPaymentId("");
      setState("found");
    } catch {
      setState("error");
    }
  }

  function remove(slug: string) {
    if (!window.confirm(t("removeConfirm"))) return;
    forgetInvitation(slug);
    setItems(listMyInvitations());
  }

  const help = whatsappUrl(t("supportMessage"));
  const btn =
    "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 px-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

  return (
    <main className="ph-no-capture mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <h1 className="font-serif text-3xl font-bold text-neutral-900 dark:text-neutral-50">{t("title")}</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-300">{t("lead")}</p>

      <section className="mt-6 space-y-3" aria-label={t("listLabel")}>
        {items === null ? (
          <p className="flex items-center gap-2 text-sm text-neutral-500">
            <Loader2 size={15} className="animate-spin" aria-hidden />
            {t("loading")}
          </p>
        ) : items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 p-5 text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
            {t("empty")}
          </p>
        ) : (
          items.map((i) => {
            const day = parseIsoDate(i.date);
            return (
              <article
                key={i.slug}
                className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-serif text-lg font-bold text-neutral-900 dark:text-neutral-50">{i.title || i.slug}</h2>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                      {day ? format.dateTime(day, { weekday: "short", day: "numeric", month: "long", year: "numeric" }) : t("noDate")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(i.slug)}
                    className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800"
                    aria-label={t("remove")}
                    title={t("remove")}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Link
                    href={`/invite/${i.slug}`}
                    className="col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-sm font-bold text-white sm:col-span-1"
                  >
                    <MessageCircle size={15} aria-hidden />
                    {t("openShare")}
                  </Link>
                  <Link href={`/create/${i.templateId}?edit=${i.slug}&token=${i.token}`} className={btn}>
                    <Pencil size={15} aria-hidden />
                    {t("edit")}
                  </Link>
                  <Link href={`/rsvps/${i.slug}?token=${i.token}`} className={btn}>
                    <Users size={15} aria-hidden />
                    {t("rsvps")}
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </section>

      <section className="mt-10 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900 dark:bg-amber-950/30">
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-neutral-900 dark:text-neutral-50">
          <KeyRound size={18} aria-hidden />
          {t("lostTitle")}
        </h2>
        <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">{t("lostBody")}</p>
        <form onSubmit={recover} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-neutral-800 dark:text-neutral-200">{t("inviteLabel")}</span>
            <input
              required
              value={invite}
              onChange={(e) => setInvite(e.target.value)}
              placeholder="https://inviteforyou.in/invite/…"
              inputMode="url"
              autoComplete="off"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-neutral-800 dark:text-neutral-200">{t("paymentLabel")}</span>
            <input
              required
              value={paymentId}
              onChange={(e) => setPaymentId(e.target.value.trim())}
              placeholder="pay_XXXXXXXXXXXXXX"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 font-mono text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
            <span className="mt-1 block text-xs text-neutral-600 dark:text-neutral-400">{t("paymentHint")}</span>
          </label>
          <button
            type="submit"
            disabled={state === "busy"}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-sm font-semibold text-white disabled:opacity-60 dark:bg-neutral-100 dark:text-neutral-900"
          >
            {state === "busy" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Search size={16} aria-hidden />}
            {t("find")}
          </button>
          {state !== "idle" && state !== "busy" && (
            <p
              role="status"
              className={`text-sm font-medium ${state === "found" ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}
            >
              {t(`result.${state}`)}
            </p>
          )}
        </form>
        {help && (
          <a
            href={help}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#128C4A] underline underline-offset-2"
          >
            {t("askUs")} <ExternalLink size={13} aria-hidden />
          </a>
        )}
      </section>
    </main>
  );
}
