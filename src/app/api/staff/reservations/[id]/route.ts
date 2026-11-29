import { NextResponse } from "next/server";
import { BookingError, updateReservation } from "@/lib/reservations/db";
import { isStaff } from "@/lib/reservations/staffAuth";
import { STATUSES, type ReservationStatus } from "@/lib/reservations/types";

export const dynamic = "force-dynamic";

// PATCH /api/staff/reservations/:id  { status?, staffNote? }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isStaff())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const status = body?.status ?? null;
  if (status !== null && !STATUSES.includes(status as ReservationStatus)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const staffNote = typeof body?.staffNote === "string" ? body.staffNote.slice(0, 1000) : null;

  try {
    return NextResponse.json(await updateReservation(id, status, staffNote));
  } catch (e) {
    const err = e instanceof BookingError ? e : new BookingError("unknown", "Something went wrong.", 500);
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}
