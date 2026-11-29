"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/site/Navbar";
import { formatDate } from "@/lib/utils";
import { addDays, londonNow, slotsForDate } from "@/lib/reservations/slots";
import { STATUS_LABEL, type Reservation, type ReservationStatus } from "@/lib/reservations/types";

/*
  Staff reservations dashboard
  ─ pick a day (or the next 7 days)
  ─ see totals at a glance, then bookings grouped by service and seating time
  ─ move each booking along: Confirmed → Seated → Completed (or No-show / Cancelled)
  ─ add phone and walk-in bookings
  Refreshes every 60 seconds so new website bookings appear on their own.
*/

type View = "day" | "week";

const STATUS_STYLE: Record<ReservationStatus, string> = {
  confirmed: "bg-[#E8F0FD] text-[#1F4FA8]",
  seated: "bg-[#FFF2DB] text-[#8A5A0B]",
  completed: "bg-[#E6F4EA] text-[#1E6B37]",
  no_show: "bg-[#F3E8FD] text-[#6B2FA8]",
  cancelled: "bg-[var(--color-sunk)] text-[var(--color-ink-3)]",
};

// the next sensible actions for each status
const NEXT_ACTIONS: Record<ReservationStatus, ReservationStatus[]> = {
  confirmed: ["seated", "no_show", "cancelled"],
  seated: ["completed"],
  completed: [],
  no_show: ["confirmed"],
  cancelled: ["confirmed"],
};
const ACTION_LABEL: Record<ReservationStatus, string> = {
  confirmed: "Restore",
  seated: "Seat",
  completed: "Complete",
  no_show: "No-show",
  cancelled: "Cancel",
};

const isActive = (r: Reservation) => r.status !== "cancelled" && r.status !== "no_show";
const service = (time: string) => (time < "16:00" ? "Lunch" : "Dinner");

export default function StaffDashboard() {
  const today = londonNow().date;
  const [date, setDate] = useState(today);
  const [view, setView] = useState<View>("day");
  const [rows, setRows] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [adding, setAdding] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const to = view === "day" ? date : addDays(date, 6);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/staff/reservations?from=${date}&to=${to}`, { cache: "no-store" });
      if (r.status === 401) { window.location.reload(); return; }
      const body = await r.json();
      if (!r.ok) throw new Error(body?.error ?? "Couldn't load reservations");
      setRows(body);
      setError(null);
      setUpdatedAt(new Date());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [date, to]);

  useEffect(() => {
    setLoading(true);
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  const update = async (id: string, patch: { status?: ReservationStatus; staffNote?: string }) => {
    const r = await fetch(`/api/staff/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const body = await r.json();
    if (!r.ok) { setError(body?.error ?? "Update failed"); return; }
    setRows((prev) => prev.map((x) => (x.id === id ? body : x)));
  };

  const signOut = async () => {
    await fetch("/api/staff/logout", { method: "POST" });
    window.location.reload();
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (!showCancelled && !isActive(r)) return false;
      if (!q) return true;
      return [r.reference, r.firstName, r.lastName, r.phone, r.email ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [rows, query, showCancelled]);

  const active = rows.filter(isActive);
  const stats = [
    { label: "Bookings", value: active.length },
    { label: "Guests", value: active.reduce((n, r) => n + r.covers, 0) },
    { label: "Lunch guests", value: active.filter((r) => service(r.time) === "Lunch").reduce((n, r) => n + r.covers, 0) },
    { label: "Dinner guests", value: active.filter((r) => service(r.time) === "Dinner").reduce((n, r) => n + r.covers, 0) },
    { label: "Cancelled / no-show", value: rows.length - active.length },
  ];

  // group: date → service → time
  const groups = useMemo(() => {
    const byDate = new Map<string, Map<string, Map<string, Reservation[]>>>();
    for (const r of filtered) {
      const d = byDate.get(r.date) ?? new Map();
      const s = d.get(service(r.time)) ?? new Map();
      s.set(r.time, [...(s.get(r.time) ?? []), r]);
      d.set(service(r.time), s);
      byDate.set(r.date, d);
    }
    return byDate;
  }, [filtered]);

  return (
    <div className="min-h-screen bg-[var(--color-canvas)]">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--color-line)] bg-[var(--color-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[64px] max-w-[1200px] items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="hidden text-[13px] text-[var(--color-ink-2)] sm:inline">Staff · Reservations</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setAdding(true)} className="btn btn-dark h-10 text-[13.5px]">+ New booking</button>
            <button onClick={signOut} className="btn btn-light h-10 text-[13.5px]">Sign out</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-8 md:px-8">
        {/* Date controls */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button onClick={() => setDate(addDays(date, view === "day" ? -1 : -7))} className="btn btn-light h-10 px-3" aria-label="Previous">←</button>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-10 rounded-full border border-[var(--color-line-2)] bg-white px-4 text-[16px] font-medium md:text-[14px]"
            style={{ colorScheme: "light" }}
            aria-label="Date"
          />
          <button onClick={() => setDate(addDays(date, view === "day" ? 1 : 7))} className="btn btn-light h-10 px-3" aria-label="Next">→</button>
          <button onClick={() => setDate(today)} className="btn btn-light h-10 text-[13.5px]" disabled={date === today}>Today</button>
          <div className="ml-auto inline-flex rounded-full border border-[var(--color-line)] bg-white p-1">
            {(["day", "week"] as View[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold ${view === v ? "bg-[var(--color-ink)] text-white" : "text-[var(--color-ink-2)]"}`}
              >
                {v === "day" ? "Day" : "Next 7 days"}
              </button>
            ))}
          </div>
        </div>

        <h1 className="t-h3 mb-1">
          {view === "day" ? formatDate(date) : `${formatDate(date)} – ${formatDate(to)}`}
        </h1>
        <p className="mb-6 text-[13px] text-[var(--color-ink-3)]">
          {view === "day" && slotsForDate(date).length === 0 ? "Restaurant closed this day · " : ""}
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} · refreshes every minute` : "Loading…"}
        </p>

        {/* Summary */}
        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="card px-5 py-4">
              <p className="text-[12.5px] text-[var(--color-ink-2)]">{s.label}</p>
              <p className="tabular text-[28px] font-bold tracking-[-0.02em]" style={{ fontFamily: "var(--font-display)" }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, email or reference"
            className="h-10 min-w-0 flex-1 basis-[260px] rounded-full border border-[var(--color-line-2)] bg-white px-4 text-[16px] outline-none md:text-[14px] focus:border-[var(--color-ink)]"
          />
          <label className="flex items-center gap-2 text-[13.5px] text-[var(--color-ink-2)]">
            <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />
            Show cancelled &amp; no-shows
          </label>
        </div>

        {error && <div role="alert" className="mb-6 rounded-xl border border-[#E7B3A8] bg-[#FBEDEA] px-4 py-3 text-[13.5px] text-[#8A2B17]">{error}</div>}

        {/* Bookings */}
        {loading && rows.length === 0 ? (
          <p className="text-[14px] text-[var(--color-ink-3)]">Loading reservations…</p>
        ) : groups.size === 0 ? (
          <div className="card px-6 py-12 text-center">
            <p className="text-[15px] font-semibold">No reservations {query ? "match your search" : "yet"}</p>
            <p className="mt-1 text-[13.5px] text-[var(--color-ink-2)]">New website bookings appear here automatically.</p>
          </div>
        ) : (
          [...groups.entries()].map(([d, services]) => (
            <section key={d} className="mb-10">
              {view === "week" && <h2 className="mb-4 text-[17px] font-bold tracking-[-0.02em]" style={{ fontFamily: "var(--font-display)" }}>{formatDate(d)}</h2>}
              {[...services.entries()].map(([svc, times]) => (
                <div key={svc} className="mb-6">
                  <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--color-ink-2)]">{svc}</h3>
                  <div className="card divide-y divide-[var(--color-line)] overflow-hidden">
                    {[...times.entries()].map(([time, list]) => (
                      <div key={time}>
                        <div className="flex items-center justify-between bg-[var(--color-canvas)] px-5 py-2">
                          <span className="tabular text-[14px] font-bold">{time}</span>
                          <span className="text-[12.5px] text-[var(--color-ink-2)]">
                            {list.filter(isActive).reduce((n, r) => n + r.covers, 0)} guests · {list.length} {list.length === 1 ? "booking" : "bookings"}
                          </span>
                        </div>
                        {list.map((r) => <BookingRow key={r.id} r={r} onUpdate={update} />)}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))
        )}
      </main>

      {adding && (
        <NewBooking
          defaultDate={date}
          onClose={() => setAdding(false)}
          onCreated={(r) => { setAdding(false); setDate(r.date); setView("day"); load(); }}
        />
      )}
    </div>
  );
}

function BookingRow({ r, onUpdate }: { r: Reservation; onUpdate: (id: string, p: { status?: ReservationStatus; staffNote?: string }) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [note, setNote] = useState(r.staffNote ?? "");

  const act = async (status: ReservationStatus) => {
    if (status === "cancelled" && !confirm(`Cancel ${r.firstName} ${r.lastName}'s booking (${r.reference})?`)) return;
    setBusy(true);
    await onUpdate(r.id, { status });
    setBusy(false);
  };

  const extras = [
    r.occasion && { k: "Occasion", v: r.occasion },
    r.dietary && { k: "Dietary", v: r.dietary },
    r.notes && { k: "Requests", v: r.notes },
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <div className={`grid gap-3 px-5 py-4 md:grid-cols-[1fr_auto] ${isActive(r) ? "" : "opacity-55"}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold">{r.firstName} {r.lastName}</span>
          <span className="rounded-full bg-[var(--color-ink)] px-2.5 py-0.5 text-[12px] font-semibold text-white tabular">{r.covers} {r.covers === 1 ? "guest" : "guests"}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
          {r.source === "staff" && <span className="rounded-full border border-[var(--color-line-2)] px-2 py-0.5 text-[11.5px] text-[var(--color-ink-2)]">Phone / walk-in</span>}
        </div>
        <p className="mt-1 text-[13px] text-[var(--color-ink-2)]">
          <a href={`tel:${r.phone}`} className="hover:underline">{r.phone}</a>
          {r.email && <> · <a href={`mailto:${r.email}`} className="hover:underline">{r.email}</a></>}
          {" "}· <span className="tabular">{r.reference}</span>
        </p>
        {extras.length > 0 && (
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
            {extras.map((e) => (
              <div key={e.k} className="flex gap-1.5">
                <dt className="font-semibold">{e.k}:</dt>
                <dd className="text-[var(--color-ink-2)]">{e.v}</dd>
              </div>
            ))}
          </dl>
        )}
        {editingNote ? (
          <form
            className="mt-2 flex gap-2"
            onSubmit={async (e: FormEvent) => { e.preventDefault(); await onUpdate(r.id, { staffNote: note }); setEditingNote(false); }}
          >
            <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Table 4, window seat" className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--color-line-2)] px-3 text-[16px] md:text-[13px]" />
            <button className="btn btn-dark h-9 px-3 text-[12.5px]">Save</button>
            <button type="button" onClick={() => { setNote(r.staffNote ?? ""); setEditingNote(false); }} className="btn btn-light h-9 px-3 text-[12.5px]">Cancel</button>
          </form>
        ) : (
          <button onClick={() => setEditingNote(true)} className="mt-2 text-left text-[13px] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]">
            {r.staffNote ? <><span className="font-semibold text-[var(--color-ink)]">Staff note:</span> {r.staffNote}</> : "+ Add staff note"}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-start gap-2 md:justify-end">
        {NEXT_ACTIONS[r.status].map((s) => (
          <button
            key={s}
            disabled={busy}
            onClick={() => act(s)}
            className={`btn h-9 px-3.5 text-[12.5px] disabled:opacity-50 ${s === "seated" || s === "completed" ? "btn-dark" : "btn-light"}`}
          >
            {ACTION_LABEL[s]}
          </button>
        ))}
      </div>
    </div>
  );
}

function NewBooking({ defaultDate, onClose, onCreated }: { defaultDate: string; onClose: () => void; onCreated: (r: Reservation) => void }) {
  const [f, setF] = useState({ date: defaultDate, time: "", covers: 2, firstName: "", lastName: "", phone: "", email: "", notes: "", staffNote: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const slots = slotsForDate(f.date);
  const set = (k: keyof typeof f, v: string | number) => setF((p) => ({ ...p, [k]: v }));
  const input = "w-full rounded-xl border border-[var(--color-line-2)] bg-white px-3 py-2.5 text-[16px] outline-none md:text-[14px] focus:border-[var(--color-ink)]";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/staff/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const body = await r.json();
    setBusy(false);
    if (!r.ok) { setError(body?.error ?? "Couldn't save booking"); return; }
    onCreated(body);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-t-[20px] bg-white p-6 sm:rounded-[20px]"
        role="dialog"
        aria-label="New booking"
      >
        <h2 className="t-h3 mb-1">New booking</h2>
        <p className="mb-5 text-[13px] text-[var(--color-ink-2)]">For phone calls and walk-ins. Staff bookings can go over the online capacity.</p>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-[12.5px] font-semibold">Date
            <input type="date" required value={f.date} onChange={(e) => set("date", e.target.value)} className={`${input} mt-1`} style={{ colorScheme: "light" }} />
          </label>
          <label className="text-[12.5px] font-semibold">Time
            <select required value={f.time} onChange={(e) => set("time", e.target.value)} className={`${input} mt-1`}>
              <option value="">{slots.length ? "Choose…" : "Closed this day"}</option>
              {slots.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="text-[12.5px] font-semibold">Guests
            <input type="number" min={1} max={60} required value={f.covers} onChange={(e) => set("covers", Number(e.target.value))} className={`${input} mt-1`} />
          </label>
          <label className="text-[12.5px] font-semibold">Phone
            <input type="tel" required value={f.phone} onChange={(e) => set("phone", e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="text-[12.5px] font-semibold">First name
            <input required value={f.firstName} onChange={(e) => set("firstName", e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="text-[12.5px] font-semibold">Last name
            <input required value={f.lastName} onChange={(e) => set("lastName", e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="col-span-2 text-[12.5px] font-semibold">Email (optional)
            <input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="col-span-2 text-[12.5px] font-semibold">Guest requests (optional)
            <input value={f.notes} onChange={(e) => set("notes", e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="col-span-2 text-[12.5px] font-semibold">Staff note (optional)
            <input value={f.staffNote} placeholder="e.g. Table 4" onChange={(e) => set("staffNote", e.target.value)} className={`${input} mt-1`} />
          </label>
        </div>

        {error && <p role="alert" className="mt-4 text-[13.5px] text-[#8A2B17]">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-light">Cancel</button>
          <button type="submit" disabled={busy} className="btn btn-dark disabled:opacity-50">{busy ? "Saving…" : "Save booking"}</button>
        </div>
      </form>
    </div>
  );
}
