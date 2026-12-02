"use client";

import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import {
  HEADING_HAS_SUB,
  HEADING_ONLY_EYEBROW,
  SECTION_HEADINGS,
  type SectionHeading,
  type SectionHeadingKey,
  type SectionHeadings,
} from "@/lib/headings";
import { Field, SectionToggle, inputClass } from "./FormFields";

export type HeadingDefaults = Record<SectionHeadingKey, { eyebrow: string; heading: string; sub: string }>;

/**
 * The 3D designs' section headings: each section opens to its small line,
 * heading (and line below, where it has one), with the design's own words
 * as placeholders, and a switch to hide the heading altogether.
 */
export default function SectionHeadingsEditor({
  value,
  defaults,
  onChange,
}: {
  value: SectionHeadings;
  defaults: HeadingDefaults;
  onChange: (next: SectionHeadings) => void;
}) {
  const t = useTranslations("editor.sectionHeadings");

  function set(key: SectionHeadingKey, patch: Partial<SectionHeading>) {
    onChange({ ...value, [key]: { ...value[key], ...patch } });
  }

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <h3 className="mb-1 font-serif text-lg font-bold text-neutral-900 dark:text-neutral-50">{t("title")}</h3>
      <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">{t("hint")}</p>
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {SECTION_HEADINGS.map((key) => {
          const own = value[key] ?? {};
          const d = defaults[key];
          const hidden = Boolean(own.hidden);
          const changed = hidden || Boolean(own.eyebrow || own.heading || own.sub);
          const summary = HEADING_ONLY_EYEBROW.has(key) ? own.eyebrow || d.eyebrow : own.heading || d.heading;
          return (
            <details key={key} className="group py-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-neutral-800 dark:text-neutral-100">{t(`sections.${key}`)}</span>
                  <span className={`block truncate text-xs ${hidden ? "text-neutral-400 line-through" : "text-neutral-500 dark:text-neutral-400"}`}>
                    {summary}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {changed && (
                    <span className="rounded-full bg-[#c98f3a]/15 px-2 py-0.5 text-[11px] font-semibold text-[#7a4b12] dark:text-[#ffd58a]">
                      {hidden ? t("hidden") : t("changed")}
                    </span>
                  )}
                  <ChevronDown size={16} className="text-neutral-400 transition group-open:rotate-180" aria-hidden />
                </span>
              </summary>
              <div className="space-y-3 pb-2 pt-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">{t("show")}</span>
                  <SectionToggle enabled={!hidden} onChange={(v) => set(key, { hidden: !v })} />
                </div>
                <Field label={HEADING_ONLY_EYEBROW.has(key) ? t("line") : t("small")}>
                  <input
                    className={`${inputClass} disabled:opacity-50`}
                    value={own.eyebrow ?? ""}
                    maxLength={60}
                    disabled={hidden}
                    onChange={(e) => set(key, { eyebrow: e.target.value })}
                    placeholder={d.eyebrow}
                  />
                </Field>
                {!HEADING_ONLY_EYEBROW.has(key) && (
                  <Field label={t("heading")}>
                    <input
                      className={`${inputClass} disabled:opacity-50`}
                      value={own.heading ?? ""}
                      maxLength={60}
                      disabled={hidden}
                      onChange={(e) => set(key, { heading: e.target.value })}
                      placeholder={d.heading}
                    />
                  </Field>
                )}
                {HEADING_HAS_SUB.has(key) && (
                  <Field label={t("sub")}>
                    <input
                      className={`${inputClass} disabled:opacity-50`}
                      value={own.sub ?? ""}
                      maxLength={160}
                      disabled={hidden}
                      onChange={(e) => set(key, { sub: e.target.value })}
                      placeholder={d.sub}
                    />
                  </Field>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
