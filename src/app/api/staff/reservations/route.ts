import { NextResponse } from "next/server";
import { BookingError, createReservation, listReservations } from "@/lib/reservations/db";
import { isValidDateString } from "@/lib/reservations/slots";
import { isStaff } from "@/lib/reservations/staffAuth";
import { parseBooking } from "@/lib/reservations/validate";

export const dynamic = "force-dynamic";

const fail = (e: unknown) => {
  const err = e instanceof BookingError ? e : new BookingError("unknown", "Something went wrong.", 500);
  return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
};

// GET /api/staff/reservations?from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(req: Request) {
  if (!(await isStaff())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const p = new URL(req.url).searchParams;
  const from = p.get("from") ?? "";
  const to = p.get("to") ?? from;
  if (!isValidDateString(from) || !isValidDateString(to) || to < from) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }
  try {
    return NextResponse.json(await listReservations(from, to), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return fail(e);
  }
}

// POST /api/staff/reservations — phone / walk-in booking (may exceed online capacity)
export async function POST(req: Request) {
  if (!(await isStaff())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const parsed = parseBooking(await req.json().catch(() => null), { requireEmail: false });
  if (!parsed.ok) return NextResponse.json({ error: parsed.errors[0], errors: parsed.errors }, { status: 400 });
  try {
    return NextResponse.json(await createReservation(parsed.value, "staff"), { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
