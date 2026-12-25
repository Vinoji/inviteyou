"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import posthog, { type CaptureResult } from "posthog-js";
import { POSTHOG_HOST, POSTHOG_KEY } from "@/lib/analytics";
import { hideTokens } from "@/lib/hideTokens";

/** Pages never tracked (the admin and dev tools). */
const UNTRACKED = /^\/(ta\/)?(admin|dev)(\/|$)/;
/** Guests' invitations and the owner's private pages: counted and tapped, never recorded. */
const NO_RECORDING = /^\/(ta\/)?(invite|rsvps|my-invitations|admin|dev)(\/|$)/;

/** Nor is any page opened with the owner's secret token (editing a published invitation). */
function mayRecord() {
  const { pathname, search } = window.location;
  return !NO_RECORDING.test(pathname) && !/[?&](edit)?token=/i.test(search);
}

function clean(event: CaptureResult | null): CaptureResult | null {
  if (!event || UNTRACKED.test(window.location.pathname)) return null;
  // Recordings are large, and never made where there is a token.
  if (event.event === "$snapshot") return event;
  return { ...event, properties: hideTokens(event.properties), $set: hideTokens(event.$set), $set_once: hideTokens(event.$set_once) };
}

/**
 * Starts PostHog once per visit: page views (including in-app navigation),
 * taps on buttons and links (autocapture), and session recordings with
 * every typed field masked. Where typed names, numbers or photos show as
 * plain text or pictures, the element has the `ph-no-capture` class, which
 * keeps it out of both. So none of it leaves the browser (the privacy page
 * promises this). Visitors who ask browsers not to track aren't.
 */
export default function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!POSTHOG_KEY || UNTRACKED.test(window.location.pathname) || posthog.__loaded) return;
    // Our own testing stays out of the numbers: on localhost only with ?posthog=on
    if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
      try {
        if (new URLSearchParams(window.location.search).get("posthog") === "on") sessionStorage.setItem("posthog-dev", "1");
        if (!sessionStorage.getItem("posthog-dev")) return;
      } catch {
        return;
      }
    }
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      capture_pageview: "history_change",
      capture_pageleave: true,
      autocapture: true,
      person_profiles: "identified_only",
      respect_dnt: true,
      // The secret token in owners' page addresses, and in links they tap.
      mask_personal_data_properties: true,
      custom_personal_data_properties: ["token", "editToken"],
      before_send: clean,
      disable_session_recording: !mayRecord(),
      session_recording: { maskAllInputs: true },
    });
  }, []);

  // Before the new page is painted, so nothing private on it is recorded.
  useLayoutEffect(() => {
    if (!posthog.__loaded) return;
    if (mayRecord()) posthog.startSessionRecording();
    else posthog.stopSessionRecording();
  }, [pathname]);

  return null;
}
