/**
 * The invitations this device's owner has bought or edited, remembered in
 * localStorage so the Host tools come back whenever they reopen their
 * invitation here, and "My invitations" (/my-invitations) can list them —
 * without having to keep the edit link safe themselves. The edit token
 * lives only on the owner's own device; "Remove" forgets it.
 */
export interface MyInvitation {
  slug: string;
  templateId: string;
  token: string;
  /** "Ananya & Kabir", for the list. */
  title: string;
  /** ISO date, "" when unset. */
  date: string;
  savedAt: number;
}

const KEY = "inviteyou:my-invitations";

export function listMyInvitations(): MyInvitation[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((i): i is MyInvitation => i && typeof i.slug === "string" && typeof i.token === "string")
      : [];
  } catch {
    return [];
  }
}

export function findMyInvitation(slug: string): MyInvitation | null {
  return listMyInvitations().find((i) => i.slug === slug) ?? null;
}

/** Adds or refreshes one (the newest first). */
export function rememberInvitation(entry: Omit<MyInvitation, "savedAt">) {
  try {
    const rest = listMyInvitations().filter((i) => i.slug !== entry.slug);
    localStorage.setItem(KEY, JSON.stringify([{ ...entry, savedAt: Date.now() }, ...rest].slice(0, 20)));
  } catch {
    // Private mode or storage full: the edit link message is the fallback.
  }
}

export function forgetInvitation(slug: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(listMyInvitations().filter((i) => i.slug !== slug)));
  } catch {
    // Nothing to do.
  }
}
