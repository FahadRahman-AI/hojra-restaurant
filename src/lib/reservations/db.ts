import "server-only";
import type { BookingInput, Reservation } from "./types";

/*
  Thin client for the hojra_* database functions in Supabase.
  Every call carries HOJRA_DB_SECRET; the database rejects calls without it,
  so the publishable key on its own can't read or write reservations.
*/

export class BookingError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
  }
}

const MESSAGES: Record<string, [string, number]> = {
  slot_full: ["Sorry — that time has just filled up. Please choose another time.", 409],
  duplicate_booking: ["You already have a booking at this time.", 409],
  party_too_large: ["For larger parties please call us so we can arrange your table.", 400],
  date_in_past: ["That date has passed. Please choose another.", 400],
  date_too_far: ["We take bookings up to 90 days ahead.", 400],
  not_found: ["Reservation not found.", 404],
  unauthorised: ["Booking service is misconfigured.", 500],
};

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new BookingError("config", `Missing environment variable ${name}`, 500);
  return v;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const url = env("SUPABASE_URL");
  const key = env("SUPABASE_PUBLISHABLE_KEY");
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_secret: env("HOJRA_DB_SECRET"), ...args }),
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const code: string = body?.message ?? "unknown";
    const [msg, status] = MESSAGES[code] ?? ["Something went wrong. Please try again or call us.", 500];
    if (status >= 500) console.error(`[reservations] ${fn} failed`, res.status, body);
    throw new BookingError(code, msg, status);
  }
  return body as T;
}

export function getSlotUsage(date: string, times: string[]) {
  return rpc<{ capacity: number; maxParty: number; slots: { time: string; booked: number }[] }>(
    "hojra_availability",
    { p_date: date, p_times: times },
  );
}

export function createReservation(input: BookingInput, source: "website" | "staff" = "website") {
  // an empty email (staff phone bookings) is stored as NULL rather than ""
  const booking = { ...input, email: input.email || undefined };
  return rpc<Reservation>("hojra_create_reservation", { p_booking: booking, p_source: source });
}

export function listReservations(from: string, to: string) {
  return rpc<Reservation[]>("hojra_list_reservations", { p_from: from, p_to: to });
}

export function updateReservation(id: string, status: string | null, staffNote: string | null) {
  return rpc<Reservation>("hojra_update_reservation", { p_id: id, p_status: status, p_staff_note: staffNote });
}
