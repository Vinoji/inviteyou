import { notFound } from "next/navigation";
import { orderedNames } from "@/lib/couple";
import type { Metadata } from "next";
import { Users, Check, X as XIcon, MessageSquare } from "lucide-react";
import { getTranslations, getFormatter, setRequestLocale } from "next-intl/server";
import PageMessages from "@/components/site/PageMessages";
import { HOST_EXTRA } from "@/lib/i18n/clientMessages";
import { Link } from "@/i18n/navigation";
import { hostMessages } from "@/lib/guestMessage";
import { requireEditToken } from "@/lib/ownerAuth";
import { getTemplateConfig } from "@/lib/templates";
import { getCategoryMeta, formatOccasionTitle } from "@/lib/i18n/categories";
import type { InvitationData, RsvpContact, RsvpEntry } from "@/lib/types";
import HostTools, { RemindButton } from "@/components/host/HostTools";
import ReviewCard from "@/components/host/ReviewCard";
import { eventHasPassed, getReview } from "@/lib/reviews";
import { COUPONS } from "@/lib/coupons";
import { Gift } from "lucide-react";
import festive from "@/components/landing/landing.module.css";
import { Thoranam } from "@/components/site/festive";

// Token-gated, not linked from anywhere public — keep it out of search
// results as defense in depth on top of the token check itself.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Checks the edit token, then loads every RSVP — not just the curated
 * "accepted + has a message" subset the public Blessings Wall shows. This is
 * the only place the owner can see the full guest list, including declines
 * and messageless RSVPs.
 */
async function getGuestList(slug: string, token: string | undefined) {
  const check = await requireEditToken(slug, token);
  if (!check.ok) return null;
  const invRef = check.db.collection("invitations").doc(slug);
  const [invSnap, rsvpsSnap, contactsSnap] = await Promise.all([
    invRef.get(),
    invRef.collection("rsvps").orderBy("createdAt", "desc").get(),
    invRef.collection("rsvpContacts").get(),
  ]);
  if (!invSnap.exists) return null;
  const phones = new Map(
    contactsSnap.docs.map((d) => [d.id, (d.data() as RsvpContact).phone] as const)
  );

  return {
    data: invSnap.data() as InvitationData,
    rsvps: rsvpsSnap.docs.map((d) => ({ ...(d.data() as RsvpEntry), phone: phones.get(d.id) ?? "" })),
  };
}

function StatCard({
  label,
  value,
  accentColor,
  icon,
  sub,
}: {
  label: string;
  value: string | number;
  accentColor: string;
  icon: React.ReactNode;
  /** A smaller second line, e.g. the head count under "Attending". */
  sub?: string;
}) {
  return (
    <div className={`min-w-0 p-3 sm:p-4 ${festive.festiveCard}`}>
      <div className="flex items-center gap-1.5" style={{ color: accentColor }}>
        <span className="shrink-0 max-[400px]:hidden">{icon}</span>
        {/* Phones: room for two lines, so the three numbers stay level. */}
        <span className="flex min-h-[2lh] min-w-0 items-center text-[10px] leading-tight font-semibold tracking-wider uppercase sm:min-h-0 sm:text-xs sm:tracking-widest">
          {label}
        </span>
      </div>
      <p className="mt-1.5 text-2xl font-bold text-neutral-900 sm:mt-2 dark:text-neutral-50">{value}</p>
      {sub && <p className="text-xs text-neutral-500 dark:text-neutral-400">{sub}</p>}
    </div>
  );
}

export default async function RsvpsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const { token } = await searchParams;
  const result = await getGuestList(slug, token);
  if (!result) notFound();
  const { data, rsvps } = result;

  const t = await getTranslations("rsvpsPage");
  const tCategories = await getTranslations("categories");
  const tCommon = await getTranslations("common");
  const format = await getFormatter({ locale });
  const template = getTemplateConfig(data.templateId);
  const category = getCategoryMeta(template.category, tCategories, template.id);
  const occasionTitle = formatOccasionTitle(category, ...orderedNames(data), tCommon);
  const [messagesToSend, review] = await Promise.all([hostMessages(data), getReview(slug)]);
  const eventPassed = eventHasPassed(data.weddingDate);
  const returning = COUPONS.find((c) => c.kind === "returning");

  const attending = rsvps.filter((r) => r.attending);
  const declined = rsvps.filter((r) => !r.attending);
  const totalGuests = attending.reduce((sum, r) => sum + (r.guestCount || 1), 0);

  const SIDE_LABEL: Record<string, string> = {
    bride: t("sideOf", { name: data.brideName || tCommon("friendFallback") }),
    groom: t("sideOf", { name: data.groomName || tCommon("friendFallback") }),
    friend: t("friendOfBoth"),
  };

  return (
    <PageMessages groups={HOST_EXTRA}>
    <main className={`ph-no-capture min-h-screen ${festive.paper}`}>
      <Thoranam compact />
      <div className="mx-auto max-w-3xl px-4 pt-4 pb-12 sm:px-6">
      <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase dark:text-neutral-400">
        {t("private")}
      </p>
      <h1 className="mt-1 font-serif text-2xl font-bold text-neutral-900 sm:text-3xl dark:text-neutral-50">
        {occasionTitle}
      </h1>
      <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{t("onlyVisible")}</p>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-4">
        <StatCard
          label={t("responses")}
          value={rsvps.length}
          accentColor={data.accentColor}
          icon={<Users size={16} aria-hidden />}
        />
        <StatCard
          label={t("attending")}
          value={attending.length}
          sub={`${totalGuests} ${totalGuests === 1 ? t("guest") : t("guests")}`}
          accentColor={data.accentColor}
          icon={<Check size={16} aria-hidden />}
        />
        <StatCard
          label={t("cantMakeIt")}
          value={declined.length}
          accentColor={data.accentColor}
          icon={<XIcon size={16} aria-hidden />}
        />
      </div>

      <HostTools slug={slug} messages={messagesToSend} />

      <ReviewCard
        slug={slug}
        token={token!}
        eventPassed={eventPassed}
        existing={review ? { rating: review.rating, comment: review.comment, showNames: Boolean(review.names) } : null}
      />

      {/* A thank-you for returning couples — engagement → wedding, and so on. */}
      {returning && (
        <section className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-600/25 bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
          <Gift size={20} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">
              {template.category === "engagement" ? t("nextWedding") : t("nextEvent")}
            </p>
            <p className="mt-1">{t("returningCode", { code: returning.code, off: returning.offInr })}</p>
            <Link href={template.category === "engagement" ? "/invitations/wedding" : "/templates"} className="mt-2 inline-block font-semibold underline">
              {t("returningCta")}
            </Link>
          </div>
        </section>
      )}

      <div className="mt-10 space-y-3">
        {rsvps.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-200 p-10 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            {t("noRsvpsYet")}
          </p>
        ) : (
          rsvps.map((r, i) => (
            <div key={i} className={`p-4 ${festive.festiveCard}`}>
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 font-semibold break-words text-neutral-900 dark:text-neutral-50">{r.guestName}</p>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    r.attending
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                      : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400"
                  }`}
                >
                  {r.attending ? t("attending") : t("cantMakeIt")}
                </span>
              </div>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                {r.guestCount} {r.guestCount === 1 ? t("guest") : t("guests")}
                {r.side && ` · ${SIDE_LABEL[r.side] ?? r.side}`}
                {" · "}
                {format.dateTime(new Date(r.createdAt), {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
              {r.attending && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  {r.phone ? (
                    <>
                      <a
                        href={`tel:${r.phone.replace(/\s/g, "")}`}
                        className="inline-flex h-9 items-center text-neutral-600 hover:underline dark:text-neutral-300"
                      >
                        {r.phone}
                      </a>
                      <RemindButton
                        slug={slug}
                        name={r.guestName}
                        phone={r.phone}
                        template={messagesToSend.reminder}
                      />
                    </>
                  ) : (
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">{t("noPhone")}</span>
                  )}
                </div>
              )}
              {r.message && (
                <p className="mt-2 flex items-start gap-1.5 text-sm text-neutral-700 dark:text-neutral-300">
                  <MessageSquare size={14} className="mt-0.5 shrink-0 opacity-40" aria-hidden />
                  {r.message}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      <Link
        href={`/create/${data.templateId}?edit=${slug}&token=${token}`}
        className="mt-10 inline-block text-sm font-semibold underline underline-offset-4"
        style={{ color: data.accentColor }}
      >
        {t("backToEdit")}
      </Link>
      </div>
    </main>
    </PageMessages>
  );
}
