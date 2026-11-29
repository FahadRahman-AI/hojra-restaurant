import { NextResponse } from "next/server";
import { BookingError, createReservation } from "@/lib/reservations/db";
import { bookableSlots } from "@/lib/reservations/slots";
import { parseBooking } from "@/lib/reservations/validate";

export const dynamic = "force-dynamic";

// POST /api/reservations — a guest booking from the website
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);

  // honeypot: real guests never see or fill this field
  if (body && typeof body.website === "string" && body.website.length > 0) {
    return NextResponse.json({ error: "Rejected" }, { status: 400 });
  }

  const parsed = parseBooking(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.errors[0], errors: parsed.errors }, { status: 400 });

  const booking = parsed.value;
  if (!bookableSlots(booking.date).includes(booking.time)) {
    return NextResponse.json({ error: "That time isn't available. Please choose another." }, { status: 400 });
  }

  try {
    const r = await createReservation({ ...booking, staffNote: undefined }, "website");
    // return only what the guest needs to see
    return NextResponse.json(
      { reference: r.reference, date: r.date, time: r.time, covers: r.covers, firstName: r.firstName },
      { status: 201 },
    );
  } catch (e) {
    const err = e instanceof BookingError ? e : new BookingError("unknown", "Something went wrong.", 500);
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
}
