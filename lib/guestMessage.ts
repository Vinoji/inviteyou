import "server-only";
import { getTranslations, getFormatter } from "next-intl/server";
import { eventDates } from "./eventDates";
import { orderedNames } from "./couple";
import { getTemplateConfig } from "./templates";
import { getCategoryMeta, formatOccasionTitle, withEventLabels } from "./i18n/categories";
import { parseIsoDate } from "./calendar";
import { buildWhatsAppMessage } from "./inviteMessage";
import { NAME_TOKEN, URL_TOKEN } from "./share";
import type { ContentLocale, InvitationData } from "./types";

/** What every message to guests is built from — title, date, each function's
 * time and venue, the link and the hosts' sign-off — in one language. */
async function messageParts(data: InvitationData, url: string, locale: ContentLocale) {
  const [tCategories, tCommon, t, format] = await Promise.all([
    getTranslations({ locale, namespace: "categories" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "invite.whatsapp" }),
    getFormatter({ locale }),
  ]);
  const template = getTemplateConfig(data.templateId);
  const category = withEventLabels(getCategoryMeta(template.category, tCategories, template.id), data);
  const day = parseIsoDate(data.weddingDate);
  // Each function's own day in front of its time, when they're on different days.
  const own = eventDates(data);
  const when = (time: string, iso?: string) => {
    const d = iso ? parseIsoDate(iso) : null;
    return [d ? format.dateTime(d, { weekday: "short", day: "numeric", month: "short" }) : "", time].filter(Boolean).join(" · ");
  };
  const parts = {
    title: formatOccasionTitle(category, ...orderedNames(data), tCommon),
    date: day ? format.dateTime(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "",
    events: [
      { label: category.eventALabel, time: when(data.ceremonyTime, own.a), venue: data.ceremonyVenue?.name ?? "" },
      ...(category.eventBLabel
        ? [{ label: category.eventBLabel, time: when(data.receptionTime, own.b), venue: data.receptionVenue?.name ?? "" }]
        : []),
    ],
    url,
    hosts: category.singlePerson ? data.brideName : orderedNames(data).filter(Boolean).join(" & "),
  };
  return { t, parts };
}

/**
 * The ready-to-send WhatsApp invitation for guests, in the invitation's
 * language. Used by the printable card page and the couple's "Share with
 * guests" right after purchase, so both send the same message.
 */
export async function guestInviteMessage(data: InvitationData, inviteUrl: string, locale: ContentLocale) {
  const { t, parts } = await messageParts(data, inviteUrl, locale);
  return { title: parts.title, message: buildWhatsAppMessage(t, { ...parts, kind: "invite" }) };
}

/**
 * The guest-list page's share, personal-invite and reminder texts, with the
 * link and the guest's name left as tokens for HostTools to fill in the
 * browser.
 */
export async function hostMessages(data: InvitationData) {
  const locale = data.contentLocale ?? "en";
  const [{ t, parts }, tReminder] = await Promise.all([
    messageParts(data, URL_TOKEN, locale),
    getTranslations({ locale, namespace: "invite.reminder" }),
  ]);
  return {
    share: buildWhatsAppMessage(t, { ...parts, kind: "invite" }),
    personal: buildWhatsAppMessage(t, { ...parts, kind: "invite", guest: NAME_TOKEN }),
    reminder: buildWhatsAppMessage(t, { ...parts, kind: "reminder", guest: NAME_TOKEN }),
    guestFallback: tReminder("guestFallback"),
  };
}
