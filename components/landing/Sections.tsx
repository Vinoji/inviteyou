import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Petals } from "../site/festive";
import s from "./landing.module.css";

export function SectionHeading({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className={`${s.eyebrow} text-amber-700 dark:text-amber-500`}>{eyebrow}</p>
      <h2 className={`${s.h2} text-neutral-900 dark:text-neutral-50`}>{title}</h2>
      {sub && <p className="mt-3 text-neutral-600 dark:text-neutral-400">{sub}</p>}
    </div>
  );
}

/** Three steps, each with its own little looping scene. */
export async function HowItWorks() {
  const t = await getTranslations("landing.how");
  const steps = [
    {
      key: "s1",
      bg: "bg-gradient-to-br from-amber-100 to-rose-100 dark:from-amber-500/15 dark:to-rose-500/10",
      art: (
        <>
          <span className={`${s.fanCard} bg-gradient-to-br from-emerald-700 to-emerald-900`} />
          <span className={`${s.fanCard} bg-gradient-to-br from-rose-300 to-amber-200`} />
          <span className={`${s.fanCard} bg-gradient-to-br from-indigo-900 to-fuchsia-800`} />
        </>
      ),
    },
    {
      key: "s2",
      bg: "bg-gradient-to-br from-violet-100 to-sky-100 dark:from-violet-500/15 dark:to-sky-500/10",
      art: (
        <div className={s.typeCard}>
          <span className={s.typed}>{t("typed")}</span>
          <div className={s.swatches}>
            <span style={{ background: "#b8860b" }} />
            <span style={{ background: "#d9738a" }} />
            <span style={{ background: "#15803d" }} />
          </div>
        </div>
      ),
    },
    {
      key: "s3",
      bg: "bg-gradient-to-br from-emerald-100 to-lime-100 dark:from-emerald-500/15 dark:to-lime-500/10",
      art: (
        <div className={s.chat}>
          <span className={s.bubble}>{t("bubble1")}</span>
          <span className={s.bubble}>{t("bubble2")}</span>
          <span className={s.bubble}>{t("bubble3")}</span>
        </div>
      ),
    },
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
      <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />
      <ol className="mt-10 grid gap-5 md:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step.key} className={`${s.festiveCard} p-4`}>
            <div className={`${s.stepArt} ${step.bg}`} aria-hidden>
              {step.art}
            </div>
            <div className="mt-4 flex items-start gap-3 px-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 font-bold text-neutral-950">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-50">{t(`${step.key}Title`)}</h3>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{t(`${step.key}Body`)}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Closing call to action on a dusk band with falling petals. */
export async function FinalCta() {
  const t = await getTranslations("landing.finale");
  return (
    <section className="mx-auto max-w-6xl px-5 pb-20">
      <div className={s.finale}>
        <Petals />
        <h2 className={`${s.h2} mx-auto max-w-2xl`}>{t("title")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#fff6e6]/80">{t("body")}</p>
        <Link href="/templates" className={`${s.ctaPrimary} mt-7`}>
          {t("button")}
          <ArrowRight size={17} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
