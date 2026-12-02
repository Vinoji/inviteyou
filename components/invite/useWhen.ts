import { useFormatter } from "next-intl";
import { parseIsoDate } from "@/lib/calendar";

/**
 * A function's "when" as one line: its own day (when it has one, see
 * lib/eventDates) and its time — "Sat, 30 Jan · 7:00 PM" — so a design shows
 * a different day without needing a new line of its own.
 */
export function useWhen() {
  const format = useFormatter();
  return (time: string, iso?: string) => {
    const day = iso ? parseIsoDate(iso) : null;
    const date = day ? format.dateTime(day, { weekday: "short", day: "numeric", month: "short" }) : "";
    return [date, time].filter(Boolean).join(" · ");
  };
}
