import { MapPin } from "lucide-react";
import FamilyLines from "../FamilyLines";
import type { FamilyMember } from "@/lib/types";
import { nameFitScale, scriptLang } from "@/lib/monogram";
import { useTranslations, useFormatter } from "next-intl";
import type { VenueInfo } from "@/lib/types";
import type { RoyalPalette } from "./palettes";
import { Flourish, Mandapam, Toran } from "./Decor";
import RoyalCountdown from "./RoyalCountdown";
import IntroSweep from "../motion/IntroSweep";
import EventRows from "./EventRows";
import { Palms, Sky } from "../motion/scenery";
import { FamilyBlock, TempleMandala, TemplePaisleys, Thali } from "../motion/moments";
import MotionHeading from "../motion/MotionHeading";
import { parseIsoDate } from "@/lib/calendar";
import { directionsUrl } from "@/lib/maps";
import s from "./royal.module.css";

export function RoyalHero({
  palette,
  brideName,
  groomName,
  weddingDate,
  showCountdown,
}: {
  palette: RoyalPalette;
  brideName: string;
  groomName: string;
  weddingDate: string;
  showCountdown: boolean;
}) {
  const t = useTranslations("invite.royal.hero");
  const tHero = useTranslations("invite.hero");
  const tCommon = useTranslations("common");
  const format = useFormatter();
  const date = parseIsoDate(weddingDate);

  return (
    <section className={s.hero}>
      <Sky at="hero" />
      <Palms />
      <div className={s.heroArch}>
        <TempleMandala color={palette.gold} />
        <Toran palette={palette} width={400} height={110} strands={10} className={s.toranHero} />
        <p className={s.lead}>{t("lead")}</p>
        <h1
          className={s.names}
          lang={scriptLang(`${brideName} ${groomName}`)}
          style={{ ["--name-fit" as string]: nameFitScale(brideName, groomName) }}
        >
          <IntroSweep className={s.name}>{brideName || tCommon("brideFallback")}</IntroSweep>
          <span className={s.weds}>{t("weds")}</span>
          <IntroSweep className={s.name}>{groomName || tCommon("groomFallback")}</IntroSweep>
        </h1>
        {weddingDate && showCountdown && <RoyalCountdown targetDate={weddingDate} />}
        <div className={s.when}>
          {date
            ? format.dateTime(date, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : tHero("dateTba")}
        </div>
        <Mandapam palette={palette} className={s.mandapam} />
      </div>
      <div className={s.scrollCue} aria-hidden>
        ⌄
      </div>
    </section>
  );
}

export function RoyalFamilies({
  palette,
  brideName,
  groomName,
  brideFamily,
  groomFamily,
  groomFirst = false,
  hostsTitle,
}: {
  palette: RoyalPalette;
  brideName: string;
  groomName: string;
  brideFamily: FamilyMember[];
  groomFamily: FamilyMember[];
  /** The groom's side first (the couple's name order). */
  groomFirst?: boolean;
  /** A one-person occasion (a baby shower): only the hosting family, under this heading. */
  hostsTitle?: string;
}) {
  const t = useTranslations("invite.royal.family");
  const tCommon = useTranslations("common");
  if (brideFamily.length === 0 && groomFamily.length === 0) return null;
  const bride = { side: "bride" as const, name: brideName || tCommon("brideFallback"), members: brideFamily };
  const groom = { side: "groom" as const, name: groomName || tCommon("groomFallback"), members: groomFamily };
  const [first, second] = groomFirst ? [groom, bride] : [bride, groom];

  return (
    <section
      className={s.families}
      style={{ ["--name-fit" as string]: nameFitScale(brideName, groomName) }}
    >
      <div className={s.archTop}>
        <TemplePaisleys color={palette.goldLight} />
        {!hostsTitle && <div className={s.eyebrow}>{t("eyebrow")}</div>}
        <MotionHeading>{hostsTitle ?? t("heading")}</MotionHeading>
        <Flourish color={palette.goldLight} className={s.flourish} />
        {!hostsTitle && <p className={s.introLine}>{t("intro")}</p>}
        <FamilyBlock side="left">
          <div className={s.person}>
            {!hostsTitle && <div className={s.role}>{t(first.side)}</div>}
            <h3>{first.name}</h3>
            <FamilyLines members={first.members} side={first.side} lineClassName={s.kin} nameClassName={s.parents} />
          </div>
        </FamilyBlock>
        {!hostsTitle && (
          <>
            <Thali color={palette.goldLight} />
            <div className={s.and}>{t("and")}</div>
            <FamilyBlock side="right">
              <div className={s.person} style={{ marginTop: 8 }}>
                <div className={s.role}>{t(second.side)}</div>
                <h3>{second.name}</h3>
                <FamilyLines members={second.members} side={second.side} lineClassName={s.kin} nameClassName={s.parents} />
              </div>
            </FamilyBlock>
          </>
        )}
      </div>
    </section>
  );
}

function VenueCard({ venue, label }: { venue: VenueInfo; label: string }) {
  const t = useTranslations("invite.royal.events");
  return (
    <div className={s.venue}>
      <div className={s.eyebrow}>{label}</div>
      <h3>{venue.name}</h3>
      {venue.address && <p>{venue.address}</p>}
      {directionsUrl(venue) && (
        <a className={s.pill} href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer">
          <MapPin size={13} aria-hidden /> {t("directions")}
        </a>
      )}
    </div>
  );
}

export function RoyalEvents({
  weddingDate,
  city,
  ceremonyTime,
  ceremonyVenue,
  receptionTime,
  receptionVenue,
  ceremonyDate,
  receptionDate,
  eventALabel,
  eventBLabel,
  occasion = "wedding",
  children,
}: {
  weddingDate: string;
  city: string;
  ceremonyTime: string;
  ceremonyVenue: VenueInfo;
  receptionTime: string;
  receptionVenue: VenueInfo;
  /** Each function's own day, when they're on different days (lib/eventDates). */
  ceremonyDate?: string;
  receptionDate?: string;
  eventALabel: string;
  /** "" when the occasion has only one event. */
  eventBLabel: string;
  /** The category id: heading and line under it ("The Party", "Open House"…). */
  occasion?: string;
  /** Rendered after the venue cards (the add-to-calendar buttons). */
  children?: React.ReactNode;
}) {
  const t = useTranslations("invite.royal.events");
  const format = useFormatter();
  const date = parseIsoDate(weddingDate);

  const events = [
    { key: "a", label: eventALabel, time: ceremonyTime, venue: ceremonyVenue, own: ceremonyDate },
    { key: "b", label: eventBLabel, time: receptionTime, venue: receptionVenue, own: receptionDate },
  ].filter((e) => e.label && (e.time || e.venue?.name));
  if (events.length === 0) return null;

  // The reception gets its own venue card only when it's actually somewhere else.
  const venues = events
    .map((e) => ({ key: e.key, label: e.label, venue: e.venue }))
    .filter(
      (v, i, all) => v.venue?.name && all.findIndex((o) => o.venue?.name === v.venue.name) === i
    );

  return (
    <section className={`${s.section} ${s.light}`}>
      <div className={s.head}>
        <MotionHeading>{occasion === "wedding" ? t("heading") : t(`headings.${occasion}`)}</MotionHeading>
        <p>{occasion === "wedding" ? t("sub") : t(`subs.${occasion}`)}</p>
      </div>
      {city && (
        <div className={s.city}>
          <div className={s.eyebrow}>{t("location")}</div>
          <h3>{city}</h3>
        </div>
      )}
      <EventRows
        rows={events.map(({ key, label, time, own }) => {
          const day = (own ? parseIsoDate(own) : null) ?? date;
          return {
            key,
            label,
            time,
            icon: key === "a" ? ("ceremony" as const) : ("reception" as const),
            date: day
              ? {
                  day: format.dateTime(day, { day: "numeric" }),
                  month: format.dateTime(day, { month: "short" }),
                  weekday: format.dateTime(day, { weekday: "long" }),
                }
              : null,
          };
        })}
      />
      {venues.map((v) => (
        <VenueCard
          key={v.key}
          venue={v.venue}
          label={venues.length > 1 ? `${t("venue")} · ${v.label}` : t("venue")}
        />
      ))}
      {children}
    </section>
  );
}
