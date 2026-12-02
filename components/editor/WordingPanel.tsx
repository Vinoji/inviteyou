"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, Eye, EyeOff, RotateCcw, Search } from "lucide-react";
import { messageAt, type Wording, type WordingRecorder } from "@/lib/wording";
import { inputClass } from "./FormFields";

const norm = (v: string) => v.replace(/\s+/g, " ").trim();

/** Texts that aren't seen on the page (image descriptions, screen-reader labels). */
const UNSEEN = /(alt|aria|srOnly|label)$/i;

/** Placeholders shown to the couple as they'll read them: {name} → [name],
 * and back again for the ones the design's line has. */
const shown = (s: string) => s.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, "[$1]");
const stored = (s: string, original: string) =>
  s.replace(/\[([A-Za-z_][A-Za-z0-9_]*)\]/g, (m, name: string) => (original.includes(`{${name}}`) ? `{${name}}` : m));

/**
 * Every text the design shows, in page order, each with the design's own
 * words as its placeholder: type to change it, the eye to hide it, the arrow
 * to put the design's words back. Tapping a text in the preview jumps here
 * (`focusKey`).
 */
export default function WordingPanel({
  recorder,
  defaults,
  value,
  onChange,
  onClose,
  focusKey,
  previewText,
}: {
  recorder: WordingRecorder;
  /** The design's own messages, for the placeholders. */
  defaults: object;
  value: Wording;
  onChange: (next: Wording) => void;
  onClose: () => void;
  focusKey: string | null;
  /** The preview's text right now: a line is listed once it has been seen
   * there (some texts are read without being shown). */
  previewText: () => string;
}) {
  const t = useTranslations("editor.wording");
  const [query, setQuery] = useState("");
  const version = useSyncExternalStore(
    (cb) => {
      recorder.listeners.add(cb);
      return () => recorder.listeners.delete(cb);
    },
    () => recorder.version,
    () => 0
  );

  // Which recorded lines have shown up in the preview, and where (for page
  // order). It changes as the preview plays (the intro gives way to the
  // page), so look again every so often while the panel is open; a line once
  // seen stays listed, at the last place it was seen.
  const [seen, setSeen] = useState<ReadonlyMap<string, number>>(() => new Map());
  useEffect(() => {
    const look = () => {
      const page = norm(previewText());
      setSeen((prev) => {
        const next = new Map(prev);
        let changed = false;
        for (const path of recorder.paths) {
          // Their own words if they changed the line, else the design's.
          const original = value[path] || messageAt(defaults, path);
          // Lines with placeholders: their longest fixed part is enough.
          const fixed = original.split(/\{[A-Za-z_][A-Za-z0-9_]*\}/).sort((a, b) => b.length - a.length)[0] ?? "";
          const probe = norm(fixed);
          if (probe.length < 4) continue;
          const at = page.indexOf(probe);
          if (at < 0 || next.get(path) === at) continue;
          next.set(path, at);
          changed = true;
        }
        return changed ? next : prev;
      });
    };
    const first = window.setTimeout(look, 0);
    const id = window.setInterval(look, 1500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [recorder, defaults, previewText, version, value]);

  const items = useMemo(
    () =>
      [...recorder.paths]
        .filter((path) => !UNSEEN.test(path.split(".").pop() ?? "") && (seen.has(path) || path in value))
        .map((path) => ({ path, original: messageAt(defaults, path), at: seen.get(path) ?? Infinity }))
        .filter((i) => i.original)
        .sort((a, b) => a.at - b.at),
    // recorder.paths only grows; `seen` changes when it does.
    [recorder, defaults, seen, value]
  );

  const q = query.trim().toLowerCase();
  const visible = q
    ? items.filter(
        (i) => i.path === focusKey || i.original.toLowerCase().includes(q) || (value[i.path] ?? "").toLowerCase().includes(q)
      )
    : items;
  const changed = items.filter((i) => i.path in value).length;

  const rows = useRef(new Map<string, HTMLDivElement>());
  useEffect(() => {
    if (!focusKey) return;
    const el = rows.current.get(focusKey);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.querySelector<HTMLElement>("textarea,input")?.focus({ preventScroll: true });
  }, [focusKey]);

  function set(path: string, text: string | undefined) {
    const next = { ...value };
    if (text === undefined) delete next[path];
    else next[path] = text;
    onChange(next);
  }

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[#fffaf2] dark:bg-[#1c1220]" role="dialog" aria-label={t("title")}>
      <div className="border-b border-neutral-200 px-4 pt-3 pb-3 dark:border-neutral-800">
        <button
          type="button"
          onClick={onClose}
          className="-ml-1 inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          <ArrowLeft size={16} aria-hidden />
          {t("back")}
        </button>
        <h2 className="mt-1 font-serif text-lg font-bold text-neutral-900 dark:text-neutral-50">{t("title")}</h2>
        <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">{t("hint")}</p>
        <label className="relative mt-3 block">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400" aria-hidden />
          <input
            type="search"
            className={`${inputClass} pl-9`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            aria-label={t("search")}
          />
        </label>
        <p className="mt-2 text-[11px] text-neutral-500 dark:text-neutral-400">
          {t("count", { total: items.length, changed })}
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 pt-3 pb-40 lg:pb-4">
        {visible.length === 0 && <p className="py-8 text-center text-sm text-neutral-500">{items.length ? t("none") : t("loading")}</p>}
        {visible.map(({ path, original }) => {
          const own = value[path];
          const hidden = own === "";
          const long = original.length > 48;
          const field = {
            className: `${inputClass} ${hidden ? "opacity-50" : ""} ${long ? "min-h-[3.5rem] resize-y" : ""}`,
            value: hidden ? "" : shown(own ?? ""),
            maxLength: 400,
            disabled: hidden,
            placeholder: shown(original),
            "aria-label": original,
            onChange: (e: { target: { value: string } }) =>
              set(path, e.target.value === "" ? undefined : stored(e.target.value, original)),
          };
          return (
            <div
              key={path}
              ref={(el) => {
                if (el) rows.current.set(path, el);
                else rows.current.delete(path);
              }}
              className={`rounded-xl border p-2.5 transition ${
                focusKey === path
                  ? "border-[#c98f3a] bg-[#c98f3a]/10"
                  : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
              }`}
            >
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">{long ? <textarea rows={2} {...field} /> : <input {...field} />}</div>
                <button
                  type="button"
                  onClick={() => set(path, hidden ? undefined : "")}
                  aria-pressed={hidden}
                  aria-label={hidden ? t("show") : t("hide")}
                  title={hidden ? t("show") : t("hide")}
                  className={`grid size-10 shrink-0 place-items-center rounded-lg ${
                    hidden ? "bg-[#c98f3a]/15 text-[#7a4b12] dark:text-[#ffd58a]" : "text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  }`}
                >
                  {hidden ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                </button>
              </div>
              {(hidden || own !== undefined) && (
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className={`truncate ${hidden ? "line-through" : ""}`}>{shown(original)}</span>
                  <button
                    type="button"
                    onClick={() => set(path, undefined)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <RotateCcw size={12} aria-hidden />
                    {t("reset")}
                  </button>
                </div>
              )}
              {/\{[A-Za-z_]/.test(original) && !hidden && <p className="mt-1 text-[11px] text-neutral-500">{t("placeholderHint")}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
