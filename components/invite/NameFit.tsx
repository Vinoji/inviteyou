"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const HEADINGS = "h1, h2, h3, h4, [data-fit]";

/**
 * Names that always fit. Every design sizes the couple's names as
 * `calc(… * var(--name-fit) * var(--name-size) * var(--name-auto))`:
 *   --name-fit   rough shrink for long names (lib/monogram nameFitScale)
 *   --name-size  the couple's own choice in the editor (data.nameSize)
 *   --name-auto  set here: after layout, each name's longest word is
 *                measured at its real font and, if it wouldn't fit its
 *                line, the name is scaled down until it does — so
 *                "ELAIYABHARATHY" shrinks instead of breaking mid-word.
 * Headings, and lines marked data-fit, are kept whole the same way: one whose
 * longest word (often a Tamil one, or a venue) wouldn't fit gets a smaller size.
 * Wraps the whole invitation (intros included) with display: contents.
 */
export default function NameFit({
  names,
  size = 1,
  style,
  children,
}: {
  names: string[];
  /** The couple's size choice, 1 = the design's own size. */
  size?: number;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const key = names.map((n) => n.trim()).join("\u0001");

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const wanted = key.split("\u0001").filter((n) => n.length > 1);
    const canvas = document.createElement("canvas").getContext("2d");
    const touched = new Set<HTMLElement>();
    const reset = () => {
      for (const el of touched) {
        el.style.removeProperty("--name-auto");
        el.style.removeProperty("font-size");
      }
      touched.clear();
    };
    let frame = 0;

    const fit = () => {
      frame = 0;
      if (!canvas) return;
      reset();
      // Per element that sets the names' font size: the smallest ratio of
      // room to longest word among the names inside it.
      const ratios = new Map<HTMLElement, number>();
      // Per heading that's too wide: the font size that fits.
      const headings = new Map<HTMLElement, number>();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent?.trim() ?? "";
        const host = node.parentElement;
        const heading = host?.closest<HTMLElement>(HEADINGS);
        const isName = wanted.includes(text);
        if (!text || !host || !(isName || heading) || !host.getClientRects().length) continue;
        const cs = getComputedStyle(host);
        // The line it has to fit: the nearest block box's content width.
        let box: HTMLElement | null = host;
        while (box && getComputedStyle(box).display.startsWith("inline")) box = box.parentElement;
        if (!box) continue;
        const bs = getComputedStyle(box);
        const room = box.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
        if (room <= 0) continue;
        canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const spacing = parseFloat(cs.letterSpacing) || 0;
        const shown = cs.textTransform === "uppercase" ? text.toUpperCase() : text;
        const widest = Math.max(
          ...shown.split(/\s+/).map((w) => canvas.measureText(w).width + spacing * [...w].length)
        );
        const fitAt = room / widest;
        if (heading && fitAt < 1) {
          const px = parseFloat(cs.fontSize) * Math.max(0.3, fitAt * 0.98);
          // The whole heading, so one shown word by word stays one size.
          const el = getComputedStyle(heading).fontSize === cs.fontSize ? heading : host;
          headings.set(el, Math.min(headings.get(el) ?? px, px));
        }
        if (!isName) continue;
        // Where the size is declared: climb while the parent has the same size.
        let decl: HTMLElement = host;
        while (decl.parentElement && decl.parentElement !== root && getComputedStyle(decl.parentElement).fontSize === cs.fontSize) {
          decl = decl.parentElement;
        }
        // The fitted size, then the couple's choice: smaller stays smaller,
        // bigger stops where the line is full.
        const ratio = Math.min(1, fitAt * 0.97, fitAt * size);
        if (ratio < 1) ratios.set(decl, Math.min(ratios.get(decl) ?? 1, ratio));
      }
      for (const [el, ratio] of ratios) {
        el.style.setProperty("--name-auto", String(Math.max(0.3, Math.floor(ratio * 100) / 100)));
        touched.add(el);
      }
      // A name that follows --name-auto is small enough by now.
      const tooBig = [...headings].filter(([el, px]) => parseFloat(getComputedStyle(el).fontSize) > px);
      for (const [el, px] of tooBig) {
        el.style.fontSize = `${px}px`;
        touched.add(el);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };

    schedule();
    void document.fonts?.ready.then(schedule);
    window.addEventListener("resize", schedule);
    // Intros open, sections mount, the preview frame changes size…
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    const ro = new ResizeObserver(schedule);
    for (const child of Array.from(root.children)) ro.observe(child);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      mo.disconnect();
      ro.disconnect();
      reset();
    };
  }, [key, size]);

  return (
    <div ref={ref} className="name-fit" style={{ display: "contents", ["--name-size" as string]: size, ...style }}>
      {children}
    </div>
  );
}
