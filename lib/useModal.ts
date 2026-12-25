"use client";

import { useCallback, useEffect, useRef } from "react";

const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex='0']";

/**
 * The keyboard in a pop-up that covers the page: focus moves into it and Tab
 * stays inside, Escape closes it, and focus then goes back to where it was.
 * Give the returned ref to the dialog, which also needs tabIndex={-1}.
 */
export function useModal(onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  return useCallback((dialog: HTMLElement | null) => {
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab") return;
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const at = document.activeElement;
      const leaving = e.shiftKey ? at === items[0] || at === dialog : at === items.at(-1);
      if (!leaving && dialog.contains(at)) return;
      e.preventDefault();
      (e.shiftKey ? items.at(-1) : items[0])?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);
}
