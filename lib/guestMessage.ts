import "server-only";
import { getTranslations, getFormatter } from "next-intl/server";
import { eventDates } from "./eventDates";
import { orderedNames } from "./couple";
import { getTemplateConfig } from "./templates";
import { getCategoryMeta, formatOccasionTitle, withEventLabels } from "./i18n/categories";
import { parseIsoDate } from "./calendar";
import { buildWhatsAppMessage } from "./inviteMessage";
import type { ContentLocale, InvitationData } from "./types";

/**
 * The ready-to-send WhatsApp invitation for guests — title, date, each
 * function's time and venue, the link and the hosts' sign-off — in the
 * invitation's language. Used by the printable card page and the couple's
 * "Share with guests" right after purchase, so both send the same message.
 */
export async function guestInviteMessage(data: InvitationData, inviteUrl: string, locale: ContentLocale) {
  const [tCategories, tCommon, tWhatsApp, format] = await Promise.all([
    getTranslations({ locale, namespace: "categories" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "invite.whatsapp" }),
    getFormatter({ locale }),
  ]);
  const template = getTemplateConfig(data.templateId);
  const category = withEventLabels(getCategoryMeta(template.category, tCategories, template.id), data);
  const title = formatOccasionTitle(category, ...orderedNames(data), tCommon);
  const day = parseIsoDate(data.weddingDate);
  // Each function's own day in front of its time, when they're on different days.
  const own = eventDates(data);
  const when = (time: string, iso?: string) => {
    const d = iso ? parseIsoDate(iso) : null;
    return [d ? format.dateTime(d, { weekday: "short", day: "numeric", month: "short" }) : "", time].filter(Boolean).join(" · ");
  };
  const message = buildWhatsAppMessage(tWhatsApp, {
    kind: "invite",
    title,
    date: day ? format.dateTime(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "",
    events: [
      { label: category.eventALabel, time: when(data.ceremonyTime, own.a), venue: data.ceremonyVenue?.name ?? "" },
      ...(category.eventBLabel
        ? [{ label: category.eventBLabel, time: when(data.receptionTime, own.b), venue: data.receptionVenue?.name ?? "" }]
        : []),
    ],
    url: inviteUrl,
    hosts: category.singlePerson ? data.brideName : orderedNames(data).filter(Boolean).join(" & "),
  });
  return { title, message };
}
