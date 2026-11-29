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
  {
    title: "The Garden Terrace",
    place: "Outdoor Dining",
    status: "Seasonal",
    img: "/images/garden.png",
    alt: "Garden terrace at night with festoon-lit pergolas",
    meta: ["Outdoor", "Festoon-lit"],
    rows: [["Seating", "Outdoor"], ["Lighting", "Festoon"], ["Best for", "Summer nights"]],
  },
  {
    title: "The Dining Room",
    place: "Hall Green",
    status: "Open Tue–Sun",
    img: "/images/story.jpg",
    alt: "Dining room with hand-painted tiles and a turquoise bar",
    meta: ["Tiled interior", "Families welcome"],
    rows: [["Style", "Kabul tiles"], ["Bar", "Turquoise"], ["Book", "Online"]],
  },
];

type Card = (typeof cards)[number];

function SigCard({ c, hidden = false }: { c: Card; hidden?: boolean }) {
  return (
    <article aria-hidden={hidden || undefined} className="sig-card card flex w-[300px] shrink-0 flex-col p-3 sm:w-[360px]">
      <div className="flex items-start justify-between gap-3 px-2 pb-3 pt-1.5">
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
        <img src={c.img} alt={hidden ? "" : c.alt} loading="lazy" draggable={false} />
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
  );
}

export default function Signatures({ onReserve }: { onReserve: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  /*
    Tape motion
    ─ drifts left on its own at a steady pace
    ─ scrolling adds speed in the scroll direction (scroll up → tape runs backwards), then eases off
    ─ rolls in from the right the first time the section comes into view
    ─ loops seamlessly by wrapping one set width; only ticks while on screen
  */
  useEffect(() => {
    const track = trackRef.current;
    const viewport = viewportRef.current;
    const section = ref.current;
    if (!track || !viewport || !section) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      viewport.style.overflowX = "auto"; // let people scroll it by hand instead
      return;
    }

    const BASE_SPEED = 42; // px per second
    let setWidth = 0;
    let x = 0;
    let boost = 0;
    let visible = false;
    const hover = { v: 1 }; // drift multiplier, eased down on hover
    const state = { enter: window.innerWidth * 0.9 };

    const measure = () => {
      const cards = track.children;
      const perSet = cards.length / 3;
      const first = cards[0] as HTMLElement;
      const nextSet = cards[perSet] as HTMLElement;
      setWidth = nextSet.offsetLeft - first.offsetLeft;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);

    const wrap = (v: number) => (setWidth ? gsap.utils.wrap(-setWidth, 0, v) : v);

    const tick = (_t: number, dt: number) => {
      if (!visible) return;
      const s = Math.min(dt, 64) / 1000;
      boost *= 0.92; // scroll boost decays smoothly
      x = wrap(x - (BASE_SPEED * hover.v + boost) * s);
      track.style.transform = `translate3d(${x + state.enter}px,0,0)`;
    };
    gsap.ticker.add(tick);

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: "100px" });
    io.observe(viewport);

    const st = ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (self) => {
        // px/s of page scroll → extra tape speed (clamped so a flick doesn't fling it)
        boost = gsap.utils.clamp(-900, 900, boost + self.getVelocity() * 0.06);
      },
    });

    const enter = gsap.to(state, {
      enter: 0,
      duration: 1.6,
      ease: "power3.out",
      paused: true,
    });
    const enterTrigger = ScrollTrigger.create({
      trigger: viewport,
      start: "top 85%",
      once: true,
      onEnter: () => enter.play(),
    });

    // ease the drift down while someone is looking at a card
    // touch "hover" has no matching leave, so only a real mouse slows the tape
    const slow = (e: PointerEvent) => { if (e.pointerType === "mouse") gsap.to(hover, { v: 0.25, duration: 0.6, overwrite: true }); };
    const resume = () => gsap.to(hover, { v: 1, duration: 0.6, overwrite: true });
    viewport.addEventListener("pointerenter", slow);
    viewport.addEventListener("pointerleave", resume);

    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      io.disconnect();
      st.kill();
      enterTrigger.kill();
      enter.kill();
      gsap.killTweensOf(hover);
      viewport.removeEventListener("pointerenter", slow);
      viewport.removeEventListener("pointerleave", resume);
    };
  }, []);

  return (
    <section ref={ref} className="bg-[var(--color-canvas)] px-4 py-[clamp(88px,10vw,140px)] md:px-8" aria-labelledby="sig-title">
      <div className="mx-auto max-w-[1320px]">
        <span className="pill mb-6"><span className="dot" />Signature Dishes &amp; Experience</span>
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <h2 id="sig-title" className="t-script" style={{ fontSize: "clamp(58px, 9vw, 136px)" }}>Pick the Plate</h2>
          <p className="t-body max-w-[300px]">
            Three ways to know Hojra: a platter from the grill, a pot from the Kabul kitchen, and a room of your own.
          </p>
        </div>
      </div>

      {/* Tape: one real set of cards + copies so the loop never shows a gap */}
      <div
        ref={viewportRef}
        className="sig-tape relative -mx-4 overflow-hidden py-2 md:-mx-8"
        style={{ maskImage: "linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)", WebkitMaskImage: "linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)" }}
      >
        <div ref={trackRef} className="flex w-max gap-4 will-change-transform">
          {[0, 1, 2].map((copy) =>
            cards.map((c) => <SigCard key={`${copy}-${c.title}`} c={c} hidden={copy > 0} />),
          )}
        </div>
      </div>

      <div className="mx-auto max-w-[1320px]">
        <div className="mt-8 flex justify-center">
          <button onClick={onReserve} className="btn btn-dark">Reserve a Table</button>
        </div>
      </div>
    </section>
  );
}
