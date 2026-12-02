/**
 * The second function's own day (InvitationData.receptionDate): a wedding
 * on the 27th and the reception on the 30th. Only when the two days differ
 * does each function carry its date (the page then shows it beside each
 * function's time, and the calendar files each on its own day); otherwise
 * the invitation's one date covers both, as before.
 */
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function eventDates(data: { weddingDate: string; receptionDate?: string }): { a?: string; b?: string } {
  const b = data.receptionDate;
  if (!b || !ISO.test(b) || b === data.weddingDate) return {};
  return { a: ISO.test(data.weddingDate) ? data.weddingDate : undefined, b };
}

/** A saved reception date: a real day, or "" (the same day as the occasion). */
export function sanitizeEventDate(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  return ISO.test(v) ? v : "";
}
