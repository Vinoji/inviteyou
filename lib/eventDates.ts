import type { ExtraEvent, VenueInfo } from "./types";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

interface EventFields {
  weddingDate: string;
  ceremonyTime: string;
  ceremonyVenue: VenueInfo;
  receptionTime: string;
  receptionVenue: VenueInfo;
  receptionDate?: string;
  extraEvents?: ExtraEvent[];
}

export interface EventRow {
  key: string;
  label: string;
  time: string;
  venue: VenueInfo;
  /** Its own day, when the functions are on different days. */
  date?: string;
}

/**
 * Every function of the invitation, for all the designs, messages and cards.
 * Only when the functions fall on different days does each carry its date (the
 * page then shows it beside each time, and the calendar files each on its own
 * day); otherwise the invitation's one date covers them all.
 *
 * `all`: the main function first. `shown`: those with a time or venue, in day
 * order when the couple added more than the usual two. `main`: the first
 * filled in of `all`, for a design's headline (not an engagement the day before).
 */
export function invitationEvents(data: EventFields, labelA: string, labelB: string) {
  const main = ISO.test(data.weddingDate) ? data.weddingDate : undefined;
  const day = (own?: string) => (own && ISO.test(own) ? own : main);
  const extras = data.extraEvents ?? [];
  const rows: EventRow[] = [
    { key: "a", label: labelA, time: data.ceremonyTime, venue: data.ceremonyVenue, date: main },
    ...(labelB ? [{ key: "b", label: labelB, time: data.receptionTime, venue: data.receptionVenue, date: day(data.receptionDate) }] : []),
    ...extras.map((e, i) => ({ key: `extra${i}`, label: e.label, time: e.time, venue: e.venue, date: day(e.date) })),
  ];
  const oneDay = rows.every((e) => e.date === main);
  const all = oneDay ? rows.map((e) => ({ ...e, date: undefined })) : rows;
  const filled = all.filter((e) => e.time || e.venue?.name);
  const shown = extras.length ? [...filled].sort((x, y) => (x.date ?? "").localeCompare(y.date ?? "")) : filled;
  return { all, shown, main: filled.at(0) };
}

/** A saved function date: a real day, or "" (the same day as the occasion). */
export function sanitizeEventDate(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  return ISO.test(v) ? v : "";
}
