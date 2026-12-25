import type { GuestPhoto, InvitationData, RsvpEntry } from "@/lib/types";
import type { CategoryMeta } from "@/lib/i18n/categories";

/** What every premium layout receives — the same as the royal layout. */
export interface PremiumProps {
  data: InvitationData;
  slug: string;
  mode: "preview" | "public";
  category: CategoryMeta;
  occasionTitle: string;
  coupleLabel: string;
  rsvpMessages: RsvpEntry[];
  guestPhotos: GuestPhoto[];
  guestGreeting: string;
}
