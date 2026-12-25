import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { MapPin } from "lucide-react";
import { parseIsoDate } from "@/lib/calendar";
import { inOrder } from "@/lib/couple";
import { getFamily } from "@/lib/family";
import { directionsUrl } from "@/lib/maps";
import { scriptLang } from "@/lib/monogram";
import { EMPTY_TRAVEL, withDefaultSections, type VenueInfo } from "@/lib/types";
import RsvpForm from "../../RsvpForm";
import AddToCalendar from "../../AddToCalendar";
import FamilyLines from "../../FamilyLines";
import GuestGallery from "../../GuestGallery";
import ThingsToKnow from "../../ThingsToKnow";
import BlessingsWall from "../../BlessingsWall";
import ArtImage from "../ArtImage";
import type { PremiumProps } from "../types";
import { eventDates } from "@/lib/eventDates";
import { useWhen } from "@/components/invite/useWhen";
import Reveal from "./Reveal";
import c from "./cinema.module.css";

/**
 * Building blocks of the cinematic photo templates. Each theme composes
 * them in its own order, around its own photographs and effects, and styles
 * them through its CSS module — passed in as `s`, which defines the class
 * names used here (section, heading, card…). Labels come from
 * `premium.cinema`; each theme's own words from its namespace.
 */
export type Styles = Record<string, string>;

export interface EventRow {
  label: string;
  time: string;
  venue: VenueInfo;
  /** Its own day, when the two functions are on different days (lib/eventDates). */
  date?: string;
}

/** The two events of an occasion, as the page shows them. */
export function useEvents({ data, category }: Pick<PremiumProps, "data" | "category">) {
  const tView = useTranslations("invite.view");
  const eventBLabel = category.eventBLabel || (category.id === "wedding" ? tView("defaultReception") : "");
  const own = eventDates(data);
  const all: EventRow[] = [
    { label: category.eventALabel, time: data.ceremonyTime, venue: data.ceremonyVenue, date: own.a },
    ...(eventBLabel ? [{ label: eventBLabel, time: data.receptionTime, venue: data.receptionVenue, date: own.b }] : []),
  ];
  return { all, shown: all.filter((e) => e.time || e.venue?.name) };
}

export function useLongDate(iso: string) {
  const format = useFormatter();
  const t = useTranslations("premium.cinema");
  const date = parseIsoDate(iso);
  return {
    date,
    long: date ? format.dateTime(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : t("dateTba"),
    day: date ? format.dateTime(date, { day: "numeric" }) : "",
    month: date ? format.dateTime(date, { month: "short" }) : "",
    weekday: date ? format.dateTime(date, { weekday: "long" }) : "",
  };
}

/** A photograph filling its section, with the theme's motion and overlays. */
export function PhotoLayer({
  templateId,
  slot,
  s,
  zoom = "in",
  children,
  priority,
}: {
  templateId: string;
  slot: string;
  s: Styles;
  zoom?: "in" | "out" | "none";
  children?: ReactNode;
  priority?: boolean;
}) {
  return (
    <div className={s.photoLayer} aria-hidden>
      <ArtImage
        templateId={templateId}
        slot={slot}
        priority={priority}
        className={`${c.photo} ${zoom === "in" ? c.kenburns : zoom === "out" ? c.kenburnsOut : ""}`}
      />
      <span className={s.photoShade} />
      {children}
    </div>
  );
}

export function Heading({ s, kicker, title }: { s: Styles; kicker?: string; title: string }) {
  return (
    <header className={s.heading}>
      {kicker && (
        <Reveal as="p" className={s.kicker}>
          {kicker}
        </Reveal>
      )}
      <Reveal as="h2" delay={0.12} className={s.title}>
        <span lang={scriptLang(title)}>{title}</span>
      </Reveal>
    </header>
  );
}

export function EventCards({
  s,
  slug,
  title,
  date,
  events,
}: {
  s: Styles;
  slug: string;
  title: string;
  date: string;
  events: { all: EventRow[]; shown: EventRow[] };
}) {
  const t = useTranslations("premium.cinema");
  const when = useWhen();
  return (
    <>
      <div className={s.cards}>
        {events.shown.map((e, i) => {
          const href = directionsUrl(e.venue);
          return (
            <Reveal key={i} delay={i * 0.15} className={s.card}>
              <p data-fit className={s.cardLabel} lang={scriptLang(e.label)}>
                {e.label}
              </p>
              {(e.time || e.date) && <p className={s.cardTime}>{when(e.time, e.date)}</p>}
              {e.venue?.name && <p className={s.cardVenue}>{e.venue.name}</p>}
              {e.venue?.address && <p className={s.cardAddress}>{e.venue.address}</p>}
              {href && e.venue?.name && (
                <a className={s.button} href={href} target="_blank" rel="noopener noreferrer">
                  <MapPin size={14} aria-hidden /> {t("directions")}
                </a>
              )}
            </Reveal>
          );
        })}
      </div>
      <AddToCalendar
        slug={slug}
        title={title}
        date={date}
        events={events.all}
        classes={{ wrap: s.calendar, row: s.calendarRow, button: s.button, hint: s.calendarHint }}
      />
    </>
  );
}

/** The story as prose, first photo alongside. */
export function Story({ s, text, photo, signoff }: { s: Styles; text: string; photo?: string; signoff?: string }) {
  const paras = text.split(/\n{2,}/).filter(Boolean);
  return (
    <div className={s.story}>
      {photo && (
        <Reveal className={s.storyPhoto}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" loading="lazy" />
        </Reveal>
      )}
      {paras.map((p, i) => (
        <Reveal as="p" key={i} delay={0.1 * i} className={i === 0 ? s.lead : undefined}>
          <span lang={scriptLang(p)}>{p}</span>
        </Reveal>
      ))}
      {signoff && (
        <Reveal as="p" className={s.signoff}>
          {signoff}
        </Reveal>
      )}
    </div>
  );
}

/** Both families in the couple's order, or the one hosting a one-person occasion. */
export function Families({ s, props }: { s: Styles; props: Pick<PremiumProps, "data" | "category"> }) {
  const { data, category } = props;
  const t = useTranslations("common");
  const sides = inOrder(
    data.nameOrder,
    data.templateId,
    { side: "bride" as const, name: data.brideName || t("brideFallback"), members: getFamily(data, "bride") },
    { side: "groom" as const, name: data.groomName || t("groomFallback"), members: category.singlePerson ? [] : getFamily(data, "groom") }
  ).filter((x) => x.members.length > 0);
  if (!withDefaultSections(data.sections).family || !sides.length) return null;
  return (
    <section className={s.section}>
      <div className={s.inner}>
        <Heading s={s} title={category.familyTitle} />
        <div className={s.cards}>
          {sides.map((x, i) => (
            <Reveal key={x.side} delay={i * 0.15} className={s.card}>
              <p data-fit className={s.cardLabel} lang={scriptLang(x.name)}>
                {x.name}
              </p>
              <FamilyLines members={x.members} side={x.side} lineClassName={s.cardAddress} nameClassName={s.cardVenue} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Their photos, as the theme lays them out (grid, prints, film strip…). */
export function Photos({ s, photos }: { s: Styles; photos: string[] }) {
  return (
    <div className={s.photos}>
      {photos.map((src, i) => (
        <Reveal key={src} delay={(i % 3) * 0.1} className={s.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" loading="lazy" />
        </Reveal>
      ))}
    </div>
  );
}

/** One line of a guide: a place and how far it is. The distance stays on one
 * line while the name can still wrap; long ones (in Tamil) wrap as well. */
export function GuideItem({ s, name, meta, text }: { s: Styles; name: string; meta?: string; text?: string }) {
  return (
    <div className={s.guideItem}>
      <p className="grid grid-cols-[1fr_auto]">
        <b lang={scriptLang(name)}>{name}</b>
        {meta && <span className="text-right">{meta}</span>}
      </p>
      {text && <p className={s.guideText}>{text}</p>}
    </div>
  );
}

/** Travel and places, as a short typeset guide. */
export function Guide({ s, data }: { s: Styles; data: PremiumProps["data"] }) {
  const t = useTranslations("premium.cinema");
  const sections = withDefaultSections(data.sections);
  const travel = data.travel ?? EMPTY_TRAVEL;
  const places = data.places ?? [];
  const rows: { head: string; items: { name: string; meta: string; text?: string }[] }[] = [];
  if (sections.travel && travel.airports.length)
    rows.push({ head: t("byAir"), items: travel.airports.map((a) => ({ name: `${a.code} · ${a.name}`, meta: a.distance })) });
  if (sections.travel && (travel.stations ?? []).length)
    rows.push({
      head: t("byTrain"),
      items: (travel.stations ?? []).map((x) => ({ name: `${x.code} · ${x.name}`, meta: x.distance })),
    });
  if (sections.places && places.length)
    rows.push({ head: t("nearby"), items: places.map((p) => ({ name: p.title, meta: p.distance, text: p.description })) });
  if (!rows.length) return null;
  return (
    <div className={s.guide}>
      {rows.map((r) => (
        <Reveal key={r.head} className={s.guideCol}>
          <p className={s.guideHead}>{r.head}</p>
          {r.items.map((it, i) => (
            <GuideItem key={i} s={s} {...it} />
          ))}
        </Reveal>
      ))}
    </div>
  );
}

export function hasGuide(data: PremiumProps["data"]): boolean {
  const sections = withDefaultSections(data.sections);
  const travel = data.travel ?? EMPTY_TRAVEL;
  return (
    (sections.travel && (travel.airports.length > 0 || (travel.stations ?? []).length > 0)) ||
    (sections.places && (data.places ?? []).length > 0)
  );
}

/** FAQ, guest photos, RSVP and blessings — the working parts. */
export function Working({
  s,
  props,
  replyHead,
  dark = false,
}: {
  s: Styles;
  props: PremiumProps;
  replyHead: ReactNode;
  /** The design's cards are dark, with light text. */
  dark?: boolean;
}) {
  const { data, slug, mode, rsvpMessages, guestPhotos, guestGreeting } = props;
  const sections = withDefaultSections(data.sections);
  const id = data.templateId;
  const shared = `${s.shared} ${dark ? "on-dark" : ""}`;
  return (
    <>
      {sections.faq && (data.faq ?? []).length > 0 && (
        <div className={shared}>
          <ThingsToKnow faq={data.faq ?? []} accentColor={data.accentColor} fontPairing={data.fontPairing} templateId={id} />
        </div>
      )}
      {sections.guestPhotos && (
        <div className={shared}>
          <GuestGallery
            slug={slug}
            photos={guestPhotos}
            accentColor={data.accentColor}
            fontPairing={data.fontPairing}
            templateId={id}
            mode={mode}
          />
        </div>
      )}
      {sections.rsvp && (
        <section className={s.reply}>
          <RsvpForm
            slug={slug}
            accentColor={data.accentColor}
            templateId={id}
            brideName={data.brideName}
            groomName={data.groomName}
            mode={mode}
            initialName={guestGreeting}
            header={replyHead}
            classes={{
              section: s.replyForm,
              label: s.formLabel,
              input: s.formInput,
              button: s.formButton,
              thanksCard: s.thanksCard,
              thanksTitle: s.thanksTitle,
              thanksBody: s.thanksBody,
              note: s.formNote,
            }}
          />
        </section>
      )}
      {sections.rsvp && mode === "public" && rsvpMessages.length > 0 && (
        <div className={shared}>
          <BlessingsWall messages={rsvpMessages} accentColor={data.accentColor} fontPairing={data.fontPairing} templateId={id} />
        </div>
      )}
    </>
  );
}
