import type { BookingInput } from "./types";
import { isValidDateString } from "./slots";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Returns a clean booking or a list of field errors. */
export function parseBooking(body: unknown, opts: { requireEmail?: boolean } = {}): { ok: true; value: BookingInput } | { ok: false; errors: string[] } {
  const b = (body ?? {}) as Record<string, unknown>;
  const value: BookingInput = {
    date: str(b.date, 10),
    time: str(b.time, 5),
    covers: Number(b.covers),
    firstName: str(b.firstName, 80),
    lastName: str(b.lastName, 80),
    email: str(b.email, 200).toLowerCase(),
    phone: str(b.phone, 40),
    occasion: str(b.occasion, 80) || undefined,
    dietary: str(b.dietary, 500) || undefined,
    notes: str(b.notes, 1000) || undefined,
    staffNote: str(b.staffNote, 1000) || undefined,
  };

  const errors: string[] = [];
  if (!isValidDateString(value.date)) errors.push("Choose a valid date.");
  if (!/^\d{2}:\d{2}$/.test(value.time)) errors.push("Choose a time.");
  if (!Number.isInteger(value.covers) || value.covers < 1 || value.covers > 60) errors.push("Choose the number of guests.");
  if (!value.firstName) errors.push("Enter a first name.");
  if (!value.lastName) errors.push("Enter a last name.");
  const requireEmail = opts.requireEmail ?? true;
  if ((requireEmail || value.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.email)) errors.push("Enter a valid email address.");
  if (value.phone.replace(/[^\d]/g, "").length < 7) errors.push("Enter a valid phone number.");

  return errors.length ? { ok: false, errors } : { ok: true, value };
}
