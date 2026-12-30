import type { SectionHeadings } from "./headings";
import type { Wording } from "./wording";
import type { CardWording } from "./cardWording";
export type InvitationStatus = "pending_payment" | "published";

export interface VenueInfo {
  name: string;
  address: string;
  mapsLink?: string;
  /** Map pin, set when the venue was found on the map in the editor —
   * used for "Directions" from the guest's location and for suggesting
   * travel and places nearby. */
  lat?: number;
  lng?: number;
}

/**
 * Explicit per-section visibility, independent of whether a section has
 * data — a story can be filled in and still switched off. Sections still
 * also self-hide when genuinely empty (see each component), so both checks
 * apply; this is the user's own override on top of that.
 */
export interface SectionToggles {
  story: boolean;
  family: boolean;
  schedule: boolean;
  gallery: boolean;
  rsvp: boolean;
  faq: boolean;
  guestPhotos: boolean;
  travel: boolean;
  places: boolean;
  // The photo-album designs' own pieces (ALBUM_PARTS).
  swipe: boolean;
  doors: boolean;
  tiles: boolean;
  scratch: boolean;
  lamps: boolean;
  garland: boolean;
  compare: boolean;
  wall: boolean;
  strip: boolean;
}

/** The album designs' interactive pieces, in page order; each heading is the
 * design's `<key>Title` message. `gallery` ones also need the gallery on. */
export const ALBUM_PARTS: { key: keyof SectionToggles; gallery?: boolean; templeOnly?: boolean }[] = [
  { key: "swipe", gallery: true },
  { key: "doors", templeOnly: true },
  { key: "tiles", gallery: true },
  { key: "scratch" },
  { key: "lamps", gallery: true, templeOnly: true },
  { key: "garland", gallery: true, templeOnly: true },
  { key: "compare", gallery: true },
  { key: "wall", gallery: true },
  { key: "strip", gallery: true },
];

export const DEFAULT_SECTIONS: SectionToggles = {
  story: true,
  family: true,
  schedule: true,
  gallery: true,
  rsvp: true,
  faq: true,
  guestPhotos: true,
  travel: true,
  places: true,
  swipe: true,
  doors: true,
  tiles: true,
  scratch: true,
  lamps: true,
  garland: true,
  compare: true,
  wall: true,
  strip: true,
};

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Airport {
  code: string; // e.g. "MAA"
  name: string;
  distance: string; // free text, e.g. "18 km"
}

export interface Train {
  number: string;
  name: string;
  fromStation: string;
  departs: string; // free text, e.g. "6:00 AM"
  toStation: string;
  arrives: string;
  frequency: string; // e.g. "Daily"
}

/** One tab in the Travel Guide's train list, e.g. "From Chennai". */
export interface TrainRoute {
  from: string;
  trains: Train[]; // up to 3
}

export interface Station {
  name: string;
  code: string; // Indian Railways station code, e.g. "MAS"
  distance: string; // free text, e.g. "6 km"
}

/** Travel Guide section: destination city, nearby airports and railway
 * stations, suggested trains. */
export interface TravelInfo {
  city: string;
  cityCode: string; // short label under the city, e.g. "MAA"
  airports: Airport[]; // up to 3
  /** Missing on invitations made before stations were added. */
  stations?: Station[]; // up to 2
  routes: TrainRoute[]; // up to 2
}

export const EMPTY_TRAVEL: TravelInfo = { city: "", cityCode: "", airports: [], stations: [], routes: [] };

/** Drawn illustration used as a Places to Explore card's header. */
export const PLACE_SCENES = ["temple", "palace", "nature", "heritage", "beach"] as const;
export type PlaceScene = (typeof PLACE_SCENES)[number];

export interface Place {
  title: string;
  description: string;
  distance: string; // e.g. "2 km from venue"
  scene: PlaceScene;
}

/** How a family member relates to the bride/groom — picks the kin wording
 * ("Daughter of", "Granddaughter of", "In the loving care of", …). */
export const FAMILY_RELATIONS = [
  "parents",
  "father",
  "mother",
  "grandparents",
  "guardian",
  "siblings",
  "uncleAunt",
  "children",
  "blessings",
  "other",
] as const;
export type FamilyRelation = (typeof FAMILY_RELATIONS)[number];

export interface FamilyMember {
  relation: FamilyRelation;
  name: string;
  /** Free-text relation, used only when relation is "other". */
  label: string;
}

export type FamilySide = "bride" | "groom";

export const MAX_FAMILY_MEMBERS = 6;

/** Invitation content language — independent of the editor's UI language. */
export type ContentLocale = "en" | "ta";

/** Custom initials for the couple's monogram; "" means "derive from the name". */
export interface MonogramInitials {
  a: string;
  b: string;
}

export const EMPTY_MONOGRAM: MonogramInitials = { a: "", b: "" };

/** Name size choices in the editor; names still shrink to fit on top. */
export const NAME_SIZE_MIN = 0.7;
export const NAME_SIZE_MAX = 1.3;

/** Merges possibly-partial/missing toggles over the all-on default — safe
 * for documents published before this field existed (they just show
 * everything, same as their original behavior). */
export function withDefaultSections(
  sections: Partial<SectionToggles> | null | undefined
): SectionToggles {
  return { ...DEFAULT_SECTIONS, ...(sections ?? {}) };
}

/** Fields the user controls in the editor. */
export type NameOrder = "bride-first" | "groom-first";

/** Functions on one invitation, the usual two included. */
export const MAX_EVENTS = 5;

export interface ExtraEvent {
  label: string;
  /** ISO date; "" = the occasion's own day. */
  date: string;
  time: string;
  venue: VenueInfo;
}

export interface InvitationData {
  templateId: string;
  groomName: string;
  brideName: string;
  weddingDate: string; // ISO date, e.g. "2026-12-04"
  ceremonyTime: string; // free text, e.g. "10:00 AM"
  ceremonyVenue: VenueInfo;
  receptionTime: string;
  receptionVenue: VenueInfo;
  story: string;
  groomParents: string; // e.g. "Mr. & Mrs. Rajendran Kumar" — blank hides the Family section
  brideParents: string;
  accentColor: string; // hex
  fontPairing: string; // id from FONT_PAIRINGS
  photos: string[]; // Storage download URLs
  backgroundMusic: string; // Storage download URL for an optional audio track, "" = none
  sections: SectionToggles;
  faq: FaqItem[]; // up to 4 — "Things to Know" (dress code, parking, etc.)
  travel: TravelInfo; // Travel Guide — shown by the wedding (royal palace) layout
  places: Place[]; // up to 6 — Places to Explore, same layout
  /** Missing on documents saved before this existed — treat as empty. */
  monogram?: MonogramInitials;
  /** The couple's size for their names, 1 = the design's own (NAME_SIZES). */
  nameSize?: number;
  /** Whose name is shown first (lib/couple.ts); missing = the design's own
   * order (bride first, except designs that put the groom first). */
  nameOrder?: NameOrder;
  /** The second function's own day when it isn't the occasion's (a
   * reception three days after the wedding); "" = the same day
   * (lib/eventDates.ts). */
  receptionDate?: string;
  /** Their own names for the two functions ("Muhurtham", "Reception"…);
   * empty = the occasion's own (see withEventLabels). */
  eventALabel?: string;
  eventBLabel?: string;
  /** More functions than the usual two (an engagement, a sangeet…). */
  extraEvents?: ExtraEvent[];
  /** Their own heading over the functions, where the design has one
   * (EVENTS_HEADING in lib/templates); empty = the design's own. */
  eventsKicker?: string;
  eventsTitle?: string;
  /** Hide the functions heading (designs with EVENTS_HEADING `canHide`). */
  eventsTitleHidden?: boolean;
  /** Their own invite line under the names, where the design has one
   * (INVITE_LINE in lib/templates); empty = the design's own. */
  inviteLine?: string;
  /** The 3D designs' section headings, reworded or hidden (lib/headings.ts). */
  headings?: SectionHeadings;
  /** Their own words for any text the design shows, by message key;
   * "" hides that text (lib/wording.ts). */
  wording?: Wording;
  /** The printed cards: their own words for the card's lines
   * (lib/cardWording.ts); a missing line = the design's own. */
  cardWording?: CardWording;
  /** A YouTube link shown on the invitation (lib/youtube.ts); "" = none. */
  videoUrl?: string;
  /** Structured family lines per side. Missing on older docs, which only
   * have brideParents/groomParents — read through getFamily() in lib/family.ts. */
  brideFamily?: FamilyMember[];
  groomFamily?: FamilyMember[];
  /** Language the invitation itself renders in; missing on older docs. */
  contentLocale?: ContentLocale;
}

/** Full document shape at invitations/{slug|draftId}. */
export interface InvitationDoc extends InvitationData {
  slug: string | null;
  status: InvitationStatus;
  viewCount: number;
  createdAt: number;
  updatedAt: number;
  /** Set by a paid ₹50 restore: live until at least this (epoch ms). See lib/expiry.ts. */
  restoredUntil?: number;
}

/** Never exposed to public reads — invitations/{slug}/private/meta */
export interface InvitationPrivateMeta {
  editToken: string;
  /** The buyer's number (E.164) and UI language, for sending their links. */
  ownerPhone?: string;
  ownerLocale?: "en" | "ta";
  /** Paid restores, so the same payment can't be applied twice. */
  restorePayments?: { paymentId: string; orderId: string; at: number }[];
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
}

export type AttendingSide = "groom" | "bride" | "friend";

export interface RsvpEntry {
  guestName: string;
  guestCount: number;
  attending: boolean;
  side?: AttendingSide;
  message?: string;
  createdAt: number;
}

/** invitations/{slug}/rsvpContacts/{rsvpId} — the optional WhatsApp number
 * a guest left for reminders. Kept out of the rsvps doc because clients
 * may read rsvps; no client rule matches this collection, so only the
 * Admin SDK (the owner's token-gated guest list) ever reads it. */
export interface RsvpContact {
  phone: string;
  createdAt: number;
}

/** invitations/{slug}/guestPhotos/{autoId} — photos guests upload themselves. */
export interface GuestPhoto {
  uploaderName: string;
  url: string;
  createdAt: number;
}

