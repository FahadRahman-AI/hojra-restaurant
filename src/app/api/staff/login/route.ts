import { NextResponse } from "next/server";
import { STAFF_COOKIE, checkPassword, createSessionValue } from "@/lib/reservations/staffAuth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const password = typeof body?.password === "string" ? body.password : "";

  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const session = createSessionValue();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(STAFF_COOKIE, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: session.maxAge,
  });
  return res;
}
