import { openingHours } from "@/lib/content";

/*
  Bookable times come straight from the opening hours in content.ts, so changing
  the hours there changes what guests can book. Tables are offered every 30 minutes,
  with the last seating 60 minutes before each service closes.
*/

export const SLOT_MINUTES = 30;
export const LAST_SEATING_BEFORE_CLOSE = 60;
export const TIME_ZONE = "Europe/London";

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** "12:00–14:30" → ["12:00", "12:30", "13:00", "13:30"] */
function serviceSlots(range: string | null): string[] {
  if (!range) return [];
  const [open, close] = range.split(/[–-]/).map((s) => s.trim());
  const out: string[] = [];
  for (let t = toMin(open); t <= toMin(close) - LAST_SEATING_BEFORE_CLOSE; t += SLOT_MINUTES) out.push(toHHMM(t));
  return out;
}

export function isValidDateString(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

export function weekdayOf(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
}

/** All seating times for a date, ignoring whether they're already in the past. */
export function slotsForDate(date: string): string[] {
  const day = openingHours.find((h) => h.day === weekdayOf(date));
  if (!day) return [];
  return [...serviceSlots(day.lunch), ...serviceSlots(day.dinner)];
}

/** Current date (YYYY-MM-DD) and minutes past midnight in London. */
export function londonNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: (Number(get("hour")) % 24) * 60 + Number(get("minute")),
  };
}

/** Seating times guests can still book: today's slots must be at least 30 min away. */
export function bookableSlots(date: string, now = new Date()): string[] {
  const slots = slotsForDate(date);
  const ldn = londonNow(now);
  if (date < ldn.date) return [];
  if (date > ldn.date) return slots;
  return slots.filter((t) => toMin(t) >= ldn.minutes + 30);
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
