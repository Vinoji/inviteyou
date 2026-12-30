import "server-only";
import { normaliseYouTube } from "./youtube";
import { SECTION_HEADINGS, type SectionHeading, type SectionHeadings } from "./headings";
import type {
  VenueInfo,
  ExtraEvent,
  SectionToggles,
  FaqItem,
  TravelInfo,
  Place,
  PlaceScene,
  MonogramInitials,
  FamilyMember,
  FamilyRelation,
  ContentLocale,
} from "./types";
import { MAX_EVENTS, withDefaultSections, DEFAULT_SECTIONS, PLACE_SCENES, FAMILY_RELATIONS, MAX_FAMILY_MEMBERS, NAME_SIZE_MAX, NAME_SIZE_MIN } from "./types";
import { FONT_PAIRINGS } from "./fontPairings";
import { sanitizeEventDate } from "./eventDates";
import { isLibraryPhoto, isLibraryTrack } from "./mediaLibrary";
import { maxPhotosFor } from "./photoPlan";

/** A download URL from this app's Firebase Storage — the only place photos
 * and music are uploaded to (lib/mediaLibrary paths are allowed separately).
 * Anything else is dropped: photo URLs are
 * fetched server-side (share preview images), so an arbitrary address
 * would let anyone make the server request it. */
function isStorageUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && u.hostname === "firebasestorage.googleapis.com";
  } catch {
    return false;
  }
}

/** Only real web links for guests to click — no `javascript:` and the like. */
function webLink(v: unknown, max: number): string {
  if (typeof v !== "string" || !v.trim()) return "";
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? v.trim().slice(0, max) : "";
  } catch {
    return "";
  }
}

export function sanitizeFontPairing(v: unknown): string {
  return FONT_PAIRINGS.some((f) => f.id === v) ? (v as string) : "classic-serif";
}

export function sanitizeVenue(v: unknown): VenueInfo {
  if (!v || typeof v !== "object") return { name: "", address: "", mapsLink: "" };
  const obj = v as Record<string, unknown>;
  return {
    name: typeof obj.name === "string" ? obj.name.slice(0, 150) : "",
    address: typeof obj.address === "string" ? obj.address.slice(0, 300) : "",
    mapsLink: webLink(obj.mapsLink, 500),
    ...coords(obj.lat, obj.lng),
  };
}

/** A map pin only when both halves are real coordinates. */
function coords(lat: unknown, lng: unknown): { lat?: number; lng?: number } {
  return typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
    ? { lat, lng }
    : {};
}

export function sanitizeAccentColor(c: unknown): string {
  return typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c) ? c : "#b8860b";
}

export function sanitizePhotos(p: unknown, templateId: string): string[] {
  if (!Array.isArray(p)) return [];
  return p
    .filter((x): x is string => typeof x === "string" && x.length <= 1000 && (isStorageUrl(x) || isLibraryPhoto(x)))
    .slice(0, maxPhotosFor(templateId));
}

export function sanitizeParentsLine(v: unknown): string {
  return typeof v === "string" ? v.slice(0, 150) : "";
}

/** A Storage download URL or a library track, or "" for no background track. */
export function sanitizeBackgroundMusic(v: unknown): string {
  return typeof v === "string" && v.length <= 1000 && (isStorageUrl(v) || isLibraryTrack(v)) ? v : "";
}

export function sanitizeAttendingSide(v: unknown): "groom" | "bride" | "friend" | undefined {
  return v === "groom" || v === "bride" || v === "friend" ? v : undefined;
}

export function sanitizeSections(v: unknown): SectionToggles {
  const obj = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  // Only include keys that are genuinely booleans — an explicit `undefined`
  // in the spread would otherwise overwrite the default with `undefined`
  // rather than being skipped.
  const partial: Partial<SectionToggles> = {};
  for (const key of Object.keys(DEFAULT_SECTIONS) as (keyof SectionToggles)[]) {
    if (typeof obj[key] === "boolean") partial[key] = obj[key] as boolean;
  }
  return withDefaultSections(partial);
}

export function sanitizeUploaderName(v: unknown): string {
  return typeof v === "string" ? v.trim().slice(0, 100) : "";
}

/** A Firebase Storage download URL a guest just uploaded to. Restricted to
 * that host specifically (not just "any string") so this route can't be
 * used to register arbitrary external image URLs into the gallery. */
export function sanitizeGuestPhotoUrl(v: unknown): string {
  if (typeof v !== "string" || v.length > 1000) return "";
  try {
    const parsed = new URL(v);
    if (parsed.protocol !== "https:" || parsed.hostname !== "firebasestorage.googleapis.com") return "";
    return v;
  } catch {
    return "";
  }
}

export function sanitizeFaq(v: unknown): FaqItem[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object")
    .map((x) => ({
      question: typeof x.question === "string" ? x.question.slice(0, 150) : "",
      answer: typeof x.answer === "string" ? x.answer.slice(0, 500) : "",
    }))
    .filter((x) => x.question.trim() || x.answer.trim())
    .slice(0, 4);
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function objects(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v)
    ? v.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object")
    : [];
}

export function sanitizeTravel(v: unknown): TravelInfo {
  const obj = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return {
    city: str(obj.city, 80),
    cityCode: str(obj.cityCode, 12),
    airports: objects(obj.airports)
      .map((a) => ({ code: str(a.code, 8), name: str(a.name, 80), distance: str(a.distance, 40) }))
      .filter((a) => a.code.trim() || a.name.trim())
      .slice(0, 3),
    stations: objects(obj.stations)
      .map((st) => ({ name: str(st.name, 80), code: str(st.code, 8), distance: str(st.distance, 40) }))
      .filter((st) => st.name.trim() || st.code.trim())
      .slice(0, 2),
    routes: objects(obj.routes)
      .map((r) => ({
        from: str(r.from, 60),
        trains: objects(r.trains)
          .map((t) => ({
            number: str(t.number, 12),
            name: str(t.name, 80),
            fromStation: str(t.fromStation, 80),
            departs: str(t.departs, 30),
            toStation: str(t.toStation, 80),
            arrives: str(t.arrives, 30),
            frequency: str(t.frequency, 30),
          }))
          .filter((t) => t.name.trim() || t.number.trim())
          .slice(0, 3),
      }))
      .filter((r) => r.from.trim() || r.trains.length > 0)
      .slice(0, 2),
  };
}

/** A few characters each — room for a Tamil letter plus vowel sign, or
 * something like "Sr" — not a free-text field. */
/** The names' size multiplier (1 = the design's own), or undefined if not
 * a number — 1 is kept, so going back to the default saves on an edit. */
export function sanitizeNameSize(v: unknown): number | undefined {
  if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
  return Math.round(Math.min(NAME_SIZE_MAX, Math.max(NAME_SIZE_MIN, v)) * 100) / 100;
}

/** "bride-first" | "groom-first", or undefined for anything else. */
export function sanitizeNameOrder(v: unknown): "bride-first" | "groom-first" | undefined {
  return v === "bride-first" || v === "groom-first" ? v : undefined;
}

/** A YouTube link, normalised; "" when it isn't one (lib/youtube.ts). */
export function sanitizeVideoUrl(v: unknown): string | undefined {
  return typeof v === "string" ? normaliseYouTube(v) : undefined;
}

/** A short custom label (function names, headings); undefined if not text. */
export function sanitizeLabel(v: unknown): string | undefined {
  return typeof v === "string" ? str(v, 60).trim() : undefined;
}

/** Functions beyond the usual two. */
export function sanitizeExtraEvents(v: unknown): ExtraEvent[] {
  return objects(v)
    .slice(0, MAX_EVENTS - 1)
    .map((e) => ({
      label: sanitizeLabel(e.label) ?? "",
      date: sanitizeEventDate(e.date) ?? "",
      time: str(e.time, 60),
      venue: sanitizeVenue(e.venue),
    }));
}

/** The 3D designs' headings: known sections only, each line trimmed to 60
 * (the line below to 160); empty sections dropped. */
export function sanitizeHeadings(v: unknown): SectionHeadings | undefined {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: SectionHeadings = {};
  for (const key of SECTION_HEADINGS) {
    const raw = (v as Record<string, unknown>)[key];
    if (!raw || typeof raw !== "object") continue;
    const h = raw as Record<string, unknown>;
    const one: SectionHeading = {};
    const eyebrow = sanitizeLabel(h.eyebrow);
    const heading = sanitizeLabel(h.heading);
    const sub = sanitizeLine(h.sub);
    if (eyebrow) one.eyebrow = eyebrow;
    if (heading) one.heading = heading;
    if (sub) one.sub = sub;
    if (h.hidden === true) one.hidden = true;
    if (Object.keys(one).length) out[key] = one;
  }
  return out;
}

/** A longer line of the couple's own (the invite line under the names). */
export function sanitizeLine(v: unknown): string | undefined {
  return typeof v === "string" ? str(v, 160).trim() : undefined;
}

export function sanitizeMonogram(v: unknown): MonogramInitials {
  const obj = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return { a: str(obj.a, 8).trim(), b: str(obj.b, 8).trim() };
}

export function sanitizePlaces(v: unknown): Place[] {
  return objects(v)
    .map((p) => ({
      title: str(p.title, 80),
      description: str(p.description, 300),
      distance: str(p.distance, 40),
      scene: (PLACE_SCENES as readonly string[]).includes(p.scene as string)
        ? (p.scene as PlaceScene)
        : "heritage",
    }))
    .filter((p) => p.title.trim())
    .slice(0, 6);
}

export function sanitizeFamily(v: unknown): FamilyMember[] {
  return objects(v)
    .map((m) => ({
      relation: (FAMILY_RELATIONS as readonly string[]).includes(m.relation as string)
        ? (m.relation as FamilyRelation)
        : "other",
      name: str(m.name, 150).trim(),
      label: str(m.label, 40).trim(),
    }))
    .filter((m) => m.name)
    .slice(0, MAX_FAMILY_MEMBERS);
}

export function sanitizeContentLocale(v: unknown): ContentLocale | undefined {
  return v === "en" || v === "ta" ? v : undefined;
}
