import type { FaqItem } from "./types";

/**
 * "Things to know" rows the invitation shows. A row needs only one filled box:
 * people often type a note in the answer box and leave the question empty, and
 * those notes must still reach guests.
 */
export function visibleFaq(faq: FaqItem[] | undefined): FaqItem[] {
  return (faq ?? []).filter((f) => f.question.trim() || f.answer.trim());
}
