"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { diningRooms, fullMenu } from "@/lib/content";

gsap.registerPlugin(ScrollTrigger);

const item = (name: string) => {
  for (const s of fullMenu) {
    const it = s.items.find((x) => x.name === name);
    if (it) return { ...it, section: s.title };
  }
  throw new Error(`Menu item not found: ${name}`);
};

const grill = item("Hojra Special Mixed Grill (Up to 2 Person)");
const chinmak = item("Chinmak Afghan Style");
const room = diningRooms.find((r) => r.id === "hojra")!;

const cards = [
  {
    title: "Hojra Mixed Grill",
    place: "Family Platters",
    status: "Chef's Special",
    img: "/images/gallery-1.jpg",
    alt: "Mixed grill of lamb and chicken kebabs over saffron pilau",
    meta: [grill.price, "Charcoal", "Serves 2"],
    rows: [["Course", "To share"], ["Grill", "Charcoal"], ["With", "Naan & salad"]],
  },
  {
    title: chinmak.name,
    place: "Afghan Main Course",
    status: "Traditional",
    img: "/images/dish-1.jpg",
    alt: "Lamb stew slow-cooked in individual ceramic teapots",
    meta: [chinmak.price, "Slow-cooked", "Clay pot"],
    rows: [["Course", "Main"], ["Cooked", "Clay or copper"], ["Style", "Kabul"]],
  },
  {
    title: room.name,
    place: "Private Dining",
    status: "By request",
    img: "/images/private-dining.jpg",
    alt: "Floor seating with red kilim cushions beneath tall windows",
    meta: [room.capacity, "Floor seating"],
    rows: [["Guests", room.capacity.replace(" guests", "")], ["Seating", "Floor cushions"], ["Ideal for", "Celebrations"]],
  },
];

export default function Signatures({ onReserve }: { onReserve: () => void }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".sig-card", {
        y: 50, opacity: 0, duration: 0.9, stagger: 0.1, ease: "power3.out",
        scrollTrigger: { trigger: ".sig-grid", start: "top 80%", once: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="bg-[var(--color-canvas)] px-4 py-[clamp(88px,10vw,140px)] md:px-8" aria-labelledby="sig-title">
      <div className="mx-auto max-w-[1320px]">
        <span className="pill mb-6"><span className="dot" />Signature Dishes &amp; Experience</span>
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <h2 id="sig-title" className="t-h2" style={{ fontSize: "clamp(40px, 6.4vw, 96px)" }}>Pick the Plate</h2>
          <p className="t-body max-w-[300px]">
            Three ways to know Hojra: a platter from the grill, a pot from the Kabul kitchen, and a room of your own.
          </p>
        </div>

        <div className="sig-grid grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <article key={c.title} className="sig-card card flex flex-col p-3">
              <div className="flex items-start justify-between px-2 pb-3 pt-1.5">
                <div>
                  <h3 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ fontFamily: "var(--font-display)" }}>{c.title}</h3>
                  <p className="text-[13px] text-[var(--color-ink-2)]">{c.place}</p>
                </div>
                <span className="pill h-[26px] text-[11.5px]">
                  <span className="dot" style={{ background: "var(--color-saffron)" }} />
                  {c.status}
                </span>
              </div>
              <div className="photo aspect-[4/3.1]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.img} alt={c.alt} loading="lazy" />
                <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-1.5">
                  {c.meta.map((m) => <span key={m} className="tag-glass tabular">{m}</span>)}
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-2 px-2 pb-1.5 pt-4">
                {c.rows.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[11.5px] text-[var(--color-ink-3)]">{k}</dt>
                    <dd className="text-[13px] font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <button onClick={onReserve} className="btn btn-dark">Reserve a Table</button>
        </div>
      </div>
    </section>
  );
}
