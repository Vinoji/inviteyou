import { Clock, MapPin, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFontPairing } from "@/lib/fontPairings";
import { getThemeClasses } from "./theme";
import SectionDivider from "./SectionDivider";
import type { VenueInfo } from "@/lib/types";
import { directionsUrl } from "@/lib/maps";
import { useWhen } from "./useWhen";

function EventCard({
  title,
  time,
  date,
  venue,
  accentColor,
  fontPairing,
  templateId,
}: {
  title: string;
  time: string;
  /** Its own day, when the two functions are on different days. */
  date?: string;
  venue: VenueInfo;
  accentColor: string;
  fontPairing: string;
  templateId: string;
}) {
  const t = useTranslations("invite.schedule");
  const font = getFontPairing(fontPairing);
  const theme = getThemeClasses(templateId);
  const when = useWhen();
  if (!time && !venue?.name) return null;

  return (
    <div
      className={`flex-1 p-6 sm:p-8 ${theme.card}`}
      style={{ borderColor: `${accentColor}55` }}
    >
      <h3
        className="text-lg font-bold tracking-wide sm:text-xl"
        style={{ fontFamily: font.headingVar, color: accentColor }}
      >
        {title}
      </h3>
      {(time || date) && (
        <p
          className="mt-2 flex items-center gap-1.5 text-base font-medium text-neutral-800"
          style={{ fontFamily: font.bodyVar }}
        >
          <Clock size={15} className="shrink-0 opacity-60" aria-hidden />
          {when(time, date)}
        </p>
      )}
      {venue?.name && (
        <p className="mt-3 flex items-start gap-1.5 text-sm font-semibold text-neutral-900">
          <MapPin size={15} className="mt-0.5 shrink-0 opacity-60" aria-hidden />
          {venue.name}
        </p>
      )}
      {venue?.address && (
        <p className="mt-1 pl-[21px] text-sm text-neutral-600">{venue.address}</p>
      )}
      {directionsUrl(venue) && (
        <a
          href={directionsUrl(venue)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1 pl-[21px] text-sm font-semibold underline underline-offset-4"
          style={{ color: accentColor }}
        >
          {t("directions")} <ExternalLink size={13} aria-hidden />
        </a>
      )}
    </div>
  );
}

export default function Schedule({
  ceremonyTime,
  ceremonyVenue,
  receptionTime,
  receptionVenue,
  ceremonyDate,
  receptionDate,
  accentColor,
  fontPairing,
  templateId,
  eventALabel,
  eventBLabel,
  children,
}: {
  ceremonyTime: string;
  ceremonyVenue: VenueInfo;
  receptionTime: string;
  receptionVenue: VenueInfo;
  /** Each function's own day, when they're on different days (lib/eventDates). */
  ceremonyDate?: string;
  receptionDate?: string;
  accentColor: string;
  fontPairing: string;
  templateId: string;
  eventALabel?: string;
  eventBLabel?: string;
  /** Rendered under the event cards (the add-to-calendar buttons). */
  children?: React.ReactNode;
}) {
  const t = useTranslations("invite.schedule");
  const hasAny =
    ceremonyTime || ceremonyVenue?.name || receptionTime || receptionVenue?.name;
  if (!hasAny) return null;

  return (
    <section className="mx-auto max-w-4xl px-6 py-14 sm:py-20">
      <div className="text-center">
        <h2
          className="text-sm font-semibold tracking-[0.3em] uppercase"
          style={{ color: accentColor }}
        >
          {t("heading")}
        </h2>
        <div className="mt-3">
          <SectionDivider templateId={templateId} accent={accentColor} />
        </div>
      </div>
      <div className="mt-8 flex flex-col gap-6 sm:flex-row">
        <EventCard
          title={eventALabel ?? t("defaultEventA")}
          time={ceremonyTime}
          date={ceremonyDate}
          venue={ceremonyVenue}
          accentColor={accentColor}
          fontPairing={fontPairing}
          templateId={templateId}
        />
        <EventCard
          title={eventBLabel ?? t("defaultEventB")}
          time={receptionTime}
          date={receptionDate}
          venue={receptionVenue}
          accentColor={accentColor}
          fontPairing={fontPairing}
          templateId={templateId}
        />
      </div>
      {children}
    </section>
  );
}
