import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CARICATURE_PRICE_INR } from "@/lib/pricing";
import paper from "./landing.module.css";

/** The newest thing on the home page: the caricature postcard (/caricature). */
export default async function CaricaturePromo() {
  const t = await getTranslations("landing.caricature");
  return (
    <section className="mx-auto max-w-5xl px-5 pt-10 sm:px-6">
      <div className={`${paper.festiveCard} flex flex-col items-center gap-6 p-5 text-center sm:flex-row sm:p-7 sm:text-left`}>
        <Image src="/caricature/matchbox.webp" alt={t("alt")} width={540} height={720} sizes="220px" className="w-48 shrink-0 rounded-xl shadow-lg sm:w-52" />
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff8a3d] to-[#e8b04a] px-3 py-1 text-[11px] font-bold tracking-wider text-[#2a0c27] uppercase">
            <Sparkles size={13} aria-hidden />
            {t("eyebrow")}
          </p>
          <h2 className="mt-2 font-serif text-2xl font-bold text-[#2a0c27] sm:text-3xl dark:text-[#fff6e6]">{t("title")}</h2>
          <p className="mt-2 text-neutral-700 dark:text-neutral-300">{t("body")}</p>
          <Link href="/caricature" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#7a1f3d] px-6 text-sm font-bold text-white hover:bg-[#5f1730]">
            {t("cta", { price: CARICATURE_PRICE_INR })}
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
