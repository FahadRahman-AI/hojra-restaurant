"use client";

import { useState, type FormEvent } from "react";
import { BrandMark } from "@/components/site/Navbar";

export default function StaffLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/staff/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (r.ok) window.location.reload();
    else {
      setError("That password isn't right.");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-canvas)] px-4">
      <form onSubmit={submit} className="card w-full max-w-[380px] p-8">
        <BrandMark />
        <h1 className="t-h3 mb-1 mt-6">Staff sign in</h1>
        <p className="t-body mb-6">Reservations dashboard for the Hojra team.</p>
        <label htmlFor="staff-pw" className="mb-2 block text-[12.5px] font-semibold">Password</label>
        <input
          id="staff-pw"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-xl border border-[var(--color-line-2)] bg-white px-3.5 py-3 text-[15px] outline-none focus:border-[var(--color-ink)]"
        />
        {error && <p role="alert" className="mb-4 text-[13.5px] text-[#8A2B17]">{error}</p>}
        <button type="submit" disabled={busy || !password} className="btn btn-dark w-full disabled:opacity-50">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
