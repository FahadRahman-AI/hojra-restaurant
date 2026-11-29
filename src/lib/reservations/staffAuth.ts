import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/*
  Staff sign in with one shared password (STAFF_PASSWORD). A successful sign-in
  sets an httpOnly cookie holding an expiry time signed with STAFF_SESSION_SECRET.
*/

export const STAFF_COOKIE = "hojra_staff";
const SESSION_HOURS = 12;

const secret = () => {
  const s = process.env.STAFF_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("STAFF_SESSION_SECRET must be set (32+ characters)");
  return s;
};

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("hex");

const safeEqual = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

export function checkPassword(input: string) {
  const expected = process.env.STAFF_PASSWORD;
  if (!expected) return false;
  // compare digests so the comparison is constant-time regardless of length
  const h = (v: string) => createHmac("sha256", "hojra-pw").update(v).digest("hex");
  return safeEqual(h(input), h(expected));
}

export function createSessionValue() {
  const expires = Date.now() + SESSION_HOURS * 3600_000;
  return { value: `${expires}.${sign(String(expires))}`, maxAge: SESSION_HOURS * 3600 };
}

export function isValidSession(value: string | undefined) {
  if (!value) return false;
  const [expires, sig] = value.split(".");
  if (!expires || !sig || Number(expires) < Date.now()) return false;
  try {
    return safeEqual(sig, sign(expires));
  } catch {
    return false;
  }
}

export async function isStaff() {
  const jar = await cookies();
  return isValidSession(jar.get(STAFF_COOKIE)?.value);
}
