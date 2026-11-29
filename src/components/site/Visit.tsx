"use client";

import { businessInfo, openingHours } from "@/lib/content";
import SketchReveal from "./SketchReveal";

const MAPS = "https://www.google.com/maps/place/Hojra+Restaurant/@52.4218291,-1.8371591,17z";

export default function Visit({ onReserve }: { onReserve: () => void }) {
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long" });

  return (
    <section id="contact" className="bg-[var(--color-canvas)] px-4 py-[clamp(88px,10vw,140px)] md:px-8" aria-labelledby="visit-title">
      <div className="mx-auto max-w-[1320px]">
        <div className="mb-12 grid items-end gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <span className="pill mb-6"><span className="dot" />Visit &amp; Contact</span>
            <h2 id="visit-title" className="t-script max-w-[780px]" style={{ fontSize: "clamp(48px, 7.2vw, 112px)" }}>Find us in Hall Green, Birmingham.</h2>
          </div>
          {/* brushed Union Jack, painted in stroke by stroke on scroll */}
          <div className="mx-auto w-full max-w-[420px] md:col-span-5 md:mr-0 md:max-w-[480px]">
            <SketchReveal
              inkSrc="/assets/generated/union-jack-ink.png"
              timeSrc="/assets/generated/union-jack-time.png"
              width={900}
              height={599}
              duration={2.4}
              start="top 85%"
              label="Hand-brushed Union Jack"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-12">
          {/* Address + contact */}
          <div className="card flex flex-col justify-between gap-10 p-7 md:col-span-5">
            <div>
              <p className="t-label mb-3">Address</p>
              <address className="text-[22px] font-semibold leading-[1.25] tracking-[-0.02em]" style={{ fontFamily: "var(--font-display)" }}>
                {businessInfo.addressLine1}<br />
                {businessInfo.addressStreet}<br />
                {businessInfo.addressLine3}
              </address>
              <p className="mt-2 text-[12.5px] text-[var(--color-ink-3)]">Exact street address to be confirmed with the restaurant.</p>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="t-label mb-1">Phone</p>
                <a href={businessInfo.phoneHref} className="text-[15px] font-semibold hover:underline">{businessInfo.phoneDisplay}</a>
              </div>
              <div>
                <p className="t-label mb-1">Email</p>
                <a href={`mailto:${businessInfo.email}`} className="break-all text-[15px] font-semibold hover:underline">{businessInfo.email}</a>
              </div>
              <div>
                <p className="t-label mb-1">Web</p>
                <a href={businessInfo.websiteHref} className="text-[15px] font-semibold hover:underline">{businessInfo.website}</a>
              </div>
              <div>
                <p className="t-label mb-1">Social</p>
                <a href={businessInfo.facebook} target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold hover:underline">Facebook</a>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button id="reserve" onClick={onReserve} className="btn btn-dark">Book a Table</button>
              <a href={MAPS} target="_blank" rel="noopener noreferrer" className="btn btn-light">Get Directions</a>
            </div>
          </div>

          {/* Hours */}
          <div className="card p-7 md:col-span-4">
            <p className="t-label mb-5">Opening Hours</p>
            <ul className="flex flex-col">
              {openingHours.map((h) => {
                const closed = !h.lunch && !h.dinner;
                const isToday = h.day === today;
                return (
                  <li key={h.day} className="flex items-baseline justify-between border-b border-[var(--color-line)] py-2.5 last:border-0">
                    <span className={`text-[14px] ${isToday ? "font-semibold" : "text-[var(--color-ink-2)]"}`}>
                      {h.day}
                      {isToday && <span className="ml-2 inline-block h-[6px] w-[6px] rounded-full bg-[var(--color-accent)] align-middle" />}
                    </span>
                    <span className={`tabular text-[13px] ${closed ? "text-[var(--color-ink-3)]" : ""}`}>
                      {closed ? "Closed" : [h.lunch, h.dinner].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Exterior photo */}
          <div className="photo min-h-[320px] md:col-span-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/hero.jpg" alt="The Hojra restaurant exterior at night with festoon lights" loading="lazy" />
            <span className="tag-glass absolute bottom-3 left-3">{businessInfo.grandOpening}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
