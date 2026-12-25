import "server-only";
import { cache } from "react";
import { getAdminDb } from "./firebase-admin";
import type { InvitationDoc } from "./types";

/** A published invitation, or null. Read once per request, however often the
 * page and its title ask for it. */
export const getPublishedInvitation = cache(async (slug: string): Promise<InvitationDoc | null> => {
  const data = (await getAdminDb().collection("invitations").doc(slug).get()).data();
  return data?.status === "published" ? (data as InvitationDoc) : null;
});
