"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { businessInfo, occasions } from "@/lib/content";
import { formatDate } from "@/lib/utils";
import type { Availability } from "@/lib/reservations/types";

/*
  Guest booking flow — three steps, then a confirmation with a booking reference.
    1. When     party size, date, and a live list of seating times (/api/availability)
    2. Who      contact details and requests
    3. Confirm  review → POST /api/reservations
*/

interface ReservationDrawerProps {
  open: boolean;
  onClose: () => void;
}

type Step = "when" | "who" | "confirm" | "success";
const STEPS: { id: Exclude<Step, "success">; label: string }[] = [
  { id: "when", label: "Date & time" },
  { id: "who", label: "Your details" },
  { id: "confirm", label: "Confirm" },
];

interface FormState {
  covers: number | "large";
  date: string;
  time: string;
  occasion: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dietary: string;
  notes: string;
  website: string; // honeypot
}

const emptyForm: FormState = {
  covers: 2, date: "", time: "", occasion: occasions[0],
  firstName: "", lastName: "", email: "", phone: "", dietary: "", notes: "", website: "",
};

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[12.5px] font-semibold text-[var(--color-ink)]">
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-[var(--color-line-2)] bg-white px-3.5 py-3 text-[16px] text-[var(--color-ink)] outline-none transition-colors placeholder:text-[var(--color-ink-3)] focus:border-[var(--color-ink)]";

const chip = (active: boolean, disabled = false) =>
  `rounded-xl border text-[14px] font-medium transition-colors ${
    disabled
      ? "cursor-not-allowed border-[var(--color-line)] bg-[var(--color-sunk)] text-[var(--color-ink-3)] line-through"
      : active
        ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-white"
        : "border-[var(--color-line-2)] bg-white text-[var(--color-ink)] hover:border-[var(--color-ink)]"
  }`;

export default function ReservationDrawer({ open, onClose }: ReservationDrawerProps) {
  const [step, setStep] = useState<Step>("when");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [avail, setAvail] = useState<Availability | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0); // bump to re-fetch times

  const set = <K extends keyof FormState>(key: K, val: FormState[K]) => setForm((p) => ({ ...p, [key]: val }));

  // fetch seating times whenever the date changes
  useEffect(() => {
    if (!form.date) { setAvail(null); return; }
    let cancelled = false;
    setLoadingSlots(true);
    // note: errors are not cleared here, so a "that time just filled up" message
    // stays visible while the refreshed times load
    fetch(`/api/availability?date=${form.date}`)
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body?.error ?? "Couldn't load times");
        return body as Availability;
      })
      .then((a) => {
        if (cancelled) return;
        setAvail(a);
        // drop a previously chosen time that no longer fits
        setForm((p) => (a.slots.some((s) => s.time === p.time && s.available) ? p : { ...p, time: "" }));
      })
      .catch((e: Error) => { if (!cancelled) { setAvail(null); setError(e.message); } })
      .finally(() => { if (!cancelled) setLoadingSlots(false); });
    return () => { cancelled = true; };
  }, [form.date, slotsVersion]);

  const coversNum = typeof form.covers === "number" ? form.covers : 0;
  const slots = useMemo(
    () => (avail?.slots ?? []).map((s) => ({ ...s, fits: s.available && s.remaining >= coversNum })),
    [avail, coversNum],
  );

  const canNextWhen = form.covers !== "large" && !!form.date && !!form.time && !!avail?.open;
  const canNextWho =
    !!form.firstName.trim() && !!form.lastName.trim() &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim()) &&
    form.phone.replace(/\D/g, "").length >= 7;

  const reset = () => { setForm(emptyForm); setStep("when"); setAvail(null); setError(null); setReference(null); };
  const handleClose = () => { onClose(); setTimeout(reset, 600); };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const r = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, covers: coversNum, occasion: form.occasion === occasions[0] ? "" : form.occasion }),
      });
      const body = await r.json();
      if (!r.ok) {
        setError(body?.error ?? "Something went wrong. Please try again.");
        // the slot filled while the guest was typing — send them back to pick another
        if (body?.code === "slot_full" || body?.code === "duplicate_booking") {
          setStep("when");
          setForm((p) => ({ ...p, time: "" }));
          setSlotsVersion((v) => v + 1);
        }
        return;
      }
      setReference(body.reference);
      setStep("success");
    } catch {
      setError("We couldn't reach the booking system. Please try again or call us.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepIdx = STEPS.findIndex((s) => s.id === step);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[110] bg-black/45"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={handleClose}
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Reserve a table"
            className="fixed bottom-0 right-0 top-0 z-[120] flex w-full max-w-[500px] flex-col bg-[var(--color-canvas)] shadow-[-24px_0_60px_rgba(0,0,0,0.12)]"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
            data-lenis-prevent
          >
            {/* Header */}
            <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[var(--color-line)] px-6">
              <h2 className="text-[18px] font-bold tracking-[-0.02em]" style={{ fontFamily: "var(--font-display)" }}>
                {step === "success" ? "You're booked" : "Reserve a table"}
              </h2>
              <button onClick={handleClose} className="btn btn-light h-9 px-3.5 text-[13px]" aria-label="Close">Close</button>
            </div>

            {/* Progress */}
            {step !== "success" && (
              <ol className="flex shrink-0 gap-2 px-6 pt-5" aria-label="Booking steps">
                {STEPS.map((s, i) => (
                  <li key={s.id} className="flex-1">
                    <div className={`h-[3px] rounded-full ${i <= stepIdx ? "bg-[var(--color-ink)]" : "bg-[var(--color-line-2)]"}`} />
                    <p className={`mt-2 text-[12px] ${i === stepIdx ? "font-semibold text-[var(--color-ink)]" : "text-[var(--color-ink-3)]"}`}>
                      {i + 1}. {s.label}
                    </p>
                  </li>
                ))}
              </ol>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 pb-8 pt-6">
              {error && (
                <div role="alert" className="mb-5 rounded-xl border border-[#E7B3A8] bg-[#FBEDEA] px-4 py-3 text-[13.5px] text-[#8A2B17]">
                  {error}
                </div>
              )}

              {step === "when" && (
                <div className="flex flex-col gap-7">
                  <div>
                    <Label>Number of guests</Label>
                    <div className="grid grid-cols-6 gap-2">
                      {Array.from({ length: avail?.maxParty ?? 10 }, (_, i) => i + 1).map((n) => (
                        <button key={n} type="button" onClick={() => set("covers", n)} className={`${chip(form.covers === n)} h-11`}>
                          {n}
                        </button>
                      ))}
                      <button type="button" onClick={() => set("covers", "large")} className={`${chip(form.covers === "large")} col-span-2 h-11`}>
                        {(avail?.maxParty ?? 10) + 1}+
                      </button>
                    </div>
                    {form.covers === "large" && (
                      <p className="mt-3 rounded-xl bg-white px-4 py-3 text-[13.5px] text-[var(--color-ink-2)]">
                        For larger groups please call us on{" "}
                        <a href={businessInfo.phoneHref} className="font-semibold text-[var(--color-ink)] underline">{businessInfo.phoneDisplay}</a>{" "}
                        so we can arrange your table.
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="res-date">Date</Label>
                    <input
                      id="res-date"
                      type="date"
                      value={form.date}
                      min={todayLocal()}
                      onChange={(e) => { setError(null); set("date", e.target.value); }}
                      className={inputCls}
                      style={{ colorScheme: "light" }}
                    />
                    {form.date && <p className="mt-2 text-[12.5px] text-[var(--color-ink-2)]">{formatDate(form.date)}</p>}
                  </div>

                  <div>
                    <Label>Time</Label>
                    {!form.date && <p className="text-[13.5px] text-[var(--color-ink-3)]">Choose a date to see available times.</p>}
                    {form.date && loadingSlots && <p className="text-[13.5px] text-[var(--color-ink-3)]">Checking availability…</p>}
                    {form.date && !loadingSlots && avail && !avail.open && (
                      <p className="rounded-xl bg-white px-4 py-3 text-[13.5px] text-[var(--color-ink-2)]">{avail.reason}</p>
                    )}
                    {form.date && !loadingSlots && avail?.open && (
                      <>
                        <div className="grid grid-cols-4 gap-2">
                          {slots.map((s) => (
                            <button
                              key={s.time}
                              type="button"
                              disabled={!s.fits}
                              onClick={() => set("time", s.time)}
                              className={`${chip(form.time === s.time, !s.fits)} h-11 tabular`}
                              aria-label={s.fits ? `${s.time}` : `${s.time}, fully booked`}
                            >
                              {s.time}
                            </button>
                          ))}
                        </div>
                        {slots.every((s) => !s.fits) && (
                          <p className="mt-3 text-[13.5px] text-[var(--color-ink-2)]">
                            We&apos;re fully booked for {coversNum} on this date. Try another day or call {businessInfo.phoneDisplay}.
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="res-occasion">Occasion (optional)</Label>
                    <select id="res-occasion" value={form.occasion} onChange={(e) => set("occasion", e.target.value)} className={inputCls}>
                      {occasions.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {step === "who" && (
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="res-first">First name</Label>
                      <input id="res-first" autoComplete="given-name" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <Label htmlFor="res-last">Last name</Label>
                      <input id="res-last" autoComplete="family-name" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="res-email">Email</Label>
                    <input id="res-email" type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <Label htmlFor="res-phone">Phone</Label>
                    <input id="res-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <Label htmlFor="res-diet">Dietary requirements (optional)</Label>
                    <input id="res-diet" placeholder="e.g. nut allergy, vegetarian" value={form.dietary} onChange={(e) => set("dietary", e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <Label htmlFor="res-notes">Special requests (optional)</Label>
                    <textarea id="res-notes" rows={3} placeholder="High chair, floor seating, a birthday…" value={form.notes} onChange={(e) => set("notes", e.target.value)} className={`${inputCls} resize-none`} />
                  </div>
                  {/* honeypot — hidden from people, tempting to bots */}
                  <input
                    type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
                    value={form.website} onChange={(e) => set("website", e.target.value)}
                    className="absolute left-[-9999px] h-0 w-0 opacity-0"
                  />
                </div>
              )}

              {step === "confirm" && (
                <div>
                  <dl className="card divide-y divide-[var(--color-line)] px-5">
                    {[
                      ["Date", formatDate(form.date)],
                      ["Time", form.time],
                      ["Guests", `${coversNum} ${coversNum === 1 ? "guest" : "guests"}`],
                      ...(form.occasion !== occasions[0] ? [["Occasion", form.occasion]] : []),
                      ["Name", `${form.firstName} ${form.lastName}`],
                      ["Email", form.email],
                      ["Phone", form.phone],
                      ...(form.dietary ? [["Dietary", form.dietary]] : []),
                      ...(form.notes ? [["Requests", form.notes]] : []),
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-6 py-3.5">
                        <dt className="text-[13px] text-[var(--color-ink-2)]">{k}</dt>
                        <dd className="text-right text-[14px] font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 text-[12.5px] leading-[1.6] text-[var(--color-ink-2)]">
                    Need to change or cancel? Call us on {businessInfo.phoneDisplay} — we kindly ask for 24 hours&apos; notice.
                    {" "}{businessInfo.serviceCharge}
                  </p>
                </div>
              )}

              {step === "success" && (
                <div className="flex flex-col items-center pt-8 text-center">
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-ink)]">
                    <svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M4 10.5l4 4 8-9" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h3 className="t-h3 mb-2">Table reserved</h3>
                  <p className="t-body mb-8 max-w-[320px]">
                    Thank you, {form.firstName}. We look forward to welcoming you to Hojra.
                  </p>
                  <div className="card mb-6 w-full p-6 text-left">
                    <p className="t-label mb-1">Booking reference</p>
                    <p className="tabular mb-5 text-[28px] font-bold tracking-[0.02em]" style={{ fontFamily: "var(--font-display)" }}>{reference}</p>
                    <p className="text-[15px] font-semibold">{formatDate(form.date)}</p>
                    <p className="text-[14px] text-[var(--color-ink-2)]">{form.time} · {coversNum} {coversNum === 1 ? "guest" : "guests"}</p>
                  </div>
                  <p className="mb-8 text-[13px] text-[var(--color-ink-2)]">
                    Please keep your reference. To change or cancel, call {businessInfo.phoneDisplay}.
                  </p>
                  <button type="button" onClick={handleClose} className="btn btn-dark">Done</button>
                </div>
              )}
            </div>

            {/* Footer */}
            {step !== "success" && (
              <div className="flex shrink-0 items-center justify-between border-t border-[var(--color-line)] bg-white px-6 py-4">
                <button
                  type="button"
                  onClick={() => { setError(null); setStep(step === "confirm" ? "who" : "when"); }}
                  className={`btn btn-light ${step === "when" ? "invisible" : ""}`}
                >
                  Back
                </button>
                {step === "confirm" ? (
                  <button type="button" onClick={submit} disabled={submitting} className="btn btn-dark disabled:opacity-60">
                    {submitting ? "Booking…" : "Confirm booking"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={step === "when" ? !canNextWhen : !canNextWho}
                    onClick={() => { setError(null); setStep(step === "when" ? "who" : "confirm"); }}
                    className="btn btn-dark disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    Continue
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
