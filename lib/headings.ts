/**
 * The 3D designs' section headings the couple can reword or hide
 * (InvitationData.headings). Each key is a section's message namespace
 * under `invite.palace` (and `invite.palace.worlds.<world>`); the events
 * heading has its own fields (eventsKicker / eventsTitle).
 */
export const SECTION_HEADINGS = [
  "hero",
  "story",
  "family",
  "countdown",
  "gallery",
  "travel",
  "places",
  "faq",
  "rsvp",
  "blessings",
  "guests",
] as const;

export type SectionHeadingKey = (typeof SECTION_HEADINGS)[number];

/** Sections with a line below the heading; the opening has only the small line. */
export const HEADING_HAS_SUB: ReadonlySet<SectionHeadingKey> = new Set(["family", "rsvp"]);
export const HEADING_ONLY_EYEBROW: ReadonlySet<SectionHeadingKey> = new Set(["hero"]);

/** The couple's own wording for one heading; a blank line = the design's own. */
export type SectionHeading = { eyebrow?: string; heading?: string; sub?: string; hidden?: boolean };
export type SectionHeadings = Partial<Record<SectionHeadingKey, SectionHeading>>;
