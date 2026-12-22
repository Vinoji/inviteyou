import { getTranslations } from "next-intl/server";
import { Coffee, GraduationCap, MessageCircle } from "lucide-react";
import { SITE } from "@/lib/site";
import { whatsappUrl } from "@/lib/whatsapp";
import paper from "./landing.module.css";

/** Who's behind the site, and how to reach us (WhatsApp, or email when it's off) or support us. */
export default async function StudentNote() {
  const t = await getTranslations("landing.students");
  const tHelp = await getTranslations("site.help");
  const wa = whatsappUrl(tHelp("hello", { brand: SITE.name }));
  return (
    <section className="mx-auto max-w-5xl px-5 pt-10 sm:px-6">
      <div className={`${paper.festiveCard} flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:text-left`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400">
          <GraduationCap size={24} aria-hidden />
        </span>
        <div className="flex-1">
          <h2 className="font-serif text-lg font-bold text-[#2a0c27] dark:text-[#fff6e6]">{t("title")}</h2>
          <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">{t("body")}</p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-center gap-2 sm:flex-col">
          <a
            href={wa ?? `mailto:${SITE.contact.email}`}
            {...(wa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-[#08331a] hover:brightness-105"
          >
            <MessageCircle size={16} aria-hidden />
            {t("cta")}
          </a>
          {SITE.chaiUrl && (
            <a
              href={SITE.chaiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#c98f3a] px-5 text-sm font-bold text-[#7a3b0c] hover:bg-amber-50 dark:text-[#ffd58a] dark:hover:bg-white/5"
            >
              <Coffee size={16} aria-hidden />
              {t("chai")}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
