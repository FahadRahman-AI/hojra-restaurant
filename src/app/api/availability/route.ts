import { NextResponse } from "next/server";
import { BookingError, getSlotUsage } from "@/lib/reservations/db";
import { addDays, bookableSlots, isValidDateString, londonNow, slotsForDate } from "@/lib/reservations/slots";
import type { Availability } from "@/lib/reservations/types";

export const dynamic = "force-dynamic";

const BOOKING_WINDOW_DAYS = 90;

// GET /api/availability?date=YYYY-MM-DD → seating times and whether each can take a booking
export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date") ?? "";
  if (!isValidDateString(date)) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

  const today = londonNow().date;
  const closed = (reason: string): Availability => ({ date, open: false, reason, maxParty: 10, slots: [] });

  if (date < today) return NextResponse.json(closed("That date has passed."));
  if (date > addDays(today, BOOKING_WINDOW_DAYS)) return NextResponse.json(closed("We take bookings up to 90 days ahead."));
  if (slotsForDate(date).length === 0) return NextResponse.json(closed("We're closed on this day."));

  const times = bookableSlots(date);
  if (times.length === 0) return NextResponse.json(closed("There are no more seatings today."));

  try {
    const usage = await getSlotUsage(date, times);
    const body: Availability = {
      date,
      open: true,
      maxParty: usage.maxParty,
      slots: usage.slots.map((s) => {
        const remaining = Math.max(0, usage.capacity - s.booked);
        return { time: s.time, remaining, available: remaining > 0 };
      }),
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const err = e instanceof BookingError ? e : new BookingError("unknown", "Availability unavailable", 500);
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}
