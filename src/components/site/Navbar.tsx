"use client";

import { useEffect, useState } from "react";
import { scrollToId } from "@/lib/scroll";

const links = [
  { label: "Menu", id: "menu" },
  { label: "Heritage", id: "heritage" },
  { label: "Gallery", id: "gallery" },
  { label: "Reservations", id: "reserve" },
  { label: "Contact", id: "contact" },
];

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="13" cy="13" r="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M7 19V11.5a6 6 0 0 1 12 0V19" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10.5 19v-5.5a2.5 2.5 0 0 1 5 0V19" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, letterSpacing: "-0.03em" }}>
        Hojra
      </span>
    </span>
  );
}

export default function Navbar({ onReserve }: { onReserve: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id: string) => {
    setOpen(false);
    if (id === "reserve") onReserve();
    else scrollToId(id);
  };

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 transition-colors duration-300"
      style={{
        background: scrolled || open ? "rgba(246,246,244,0.86)" : "transparent",
        backdropFilter: scrolled || open ? "blur(14px) saturate(160%)" : "none",
        WebkitBackdropFilter: scrolled || open ? "blur(14px) saturate(160%)" : "none",
        borderBottom: `1px solid ${scrolled ? "var(--color-line)" : "transparent"}`,
      }}
    >
      <nav className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between px-4 md:px-8" aria-label="Primary">
        <a href="#top" onClick={(e) => { e.preventDefault(); scrollToId("top"); }} aria-label="Hojra — back to top">
          <BrandMark />
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <li key={l.id}>
              <button
                onClick={() => go(l.id)}
                className="rounded-full px-3.5 py-2 text-[14px] font-medium text-[var(--color-ink-2)] transition-colors hover:bg-white hover:text-[var(--color-ink)]"
              >
                {l.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button onClick={onReserve} className="btn btn-dark h-[40px] px-[18px] text-[13.5px]">
            Book a Table
          </button>
          <button
            className="btn btn-light h-[40px] w-[40px] p-0 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              {open ? (
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              ) : (
                <path d="M2 5h12M2 11h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {open && (
        <ul className="flex flex-col gap-1 px-4 pb-5 lg:hidden">
          {links.map((l) => (
            <li key={l.id}>
              <button
                onClick={() => go(l.id)}
                className="w-full rounded-2xl px-4 py-3 text-left text-[17px] font-semibold tracking-[-0.02em] hover:bg-white"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {l.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
