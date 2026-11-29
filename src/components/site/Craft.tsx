"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollToId } from "@/lib/scroll";
import ScriptHeading from "./ScriptHeading";

gsap.registerPlugin(ScrollTrigger);

const slides = [
  { src: "/images/story.jpg", tag: "The Dining Room", title: "The Dining Room", sub: "Hand-painted tiles, a turquoise bar and a mihrab-arch mural" },
  { src: "/images/hero.jpg", tag: "Hall Green", title: "Hall Green, Birmingham", sub: "Our house on the corner, lit up every evening" },
  { src: "/images/garden.png", tag: "Garden Terrace", title: "The Garden Terrace", sub: "Festoon-lit pergolas for long summer evenings" },
  { src: "/images/private-dining.jpg", tag: "Floor Seating", title: "Floor Seating", sub: "Kilim cushions and a red carpet in the traditional style" },
  { src: "/images/gallery-1.jpg", tag: "From the Grill", title: "From the Charcoal Grill", sub: "Kebabs and tikka over saffron pilau" },
];

// three staggered card heights (desktop), echoing the reference collage
const shapes = [
  "md:h-[440px] md:mt-0",
  "md:h-[360px] md:mt-[90px]",
  "md:h-[380px] md:mt-[54px]",
];

export default function Craft() {
  const ref = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const n = slides.length;
  const visible = [0, 1, 2].map((k) => slides[(i + k) % n]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".craft-card", {
        y: 60, opacity: 0, duration: 1, stagger: 0.12, ease: "power3.out",
        scrollTrigger: { trigger: ref.current, start: "top 72%", once: true },
      });
      gsap.from(".craft-copy > *:not(h3)", {
        y: 20, opacity: 0, duration: 0.8, stagger: 0.08, ease: "power3.out",
        scrollTrigger: { trigger: ref.current, start: "top 72%", once: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  const step = (dir: 1 | -1) => setI((v) => (v + dir + n) % n);

  return (
    <section id="gallery" ref={ref} className="bg-white px-4 py-[clamp(88px,10vw,140px)] md:px-8">
      <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-12 md:gap-6">
        <div className="craft-copy flex min-w-0 flex-col items-start md:col-span-4 md:pt-[110px] md:pr-8">
          <span className="pill mb-8"><span className="dot" />01 Our Craft</span>
          <ScriptHeading className="mb-6 w-full max-w-[420px]" />
          <p className="t-body mb-10 max-w-[340px]">
            Lamb slow-cooked in clay, pilau finished with almonds and raisins, kebabs turned by hand over
            charcoal. Served in rooms dressed like a home in Kabul.
          </p>
          <button onClick={() => scrollToId("menu")} className="btn btn-dark">Explore Menu</button>
        </div>

        <div className="min-w-0 md:col-span-8">
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-[1.25fr_1fr_1fr] md:items-start md:gap-3 md:overflow-visible md:px-0">
            {visible.map((s, k) => (
              <figure key={`${s.src}-${k}`} className="craft-card w-[78%] shrink-0 snap-start md:w-auto">
                <div className={`photo h-[380px] ${shapes[k]}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.src} alt={s.sub} loading="lazy" />
                  <span className="tag-glass absolute bottom-3 right-3">{s.tag}</span>
                </div>
                {k === 0 && (
                  <figcaption className="mt-3">
                    <p className="text-[16px] font-semibold tracking-[-0.02em]" style={{ fontFamily: "var(--font-display)" }}>{s.title}</p>
                    <p className="text-[13px] text-[var(--color-ink-2)]">{s.sub}</p>
                  </figcaption>
                )}
              </figure>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <div className="inline-flex rounded-full border border-[var(--color-line)] bg-[var(--color-canvas)] p-1">
              <button onClick={() => step(-1)} className="rounded-full px-3 py-1.5 text-[12.5px] font-medium hover:bg-white" aria-label="Previous photos">
                ← Prev
              </button>
              <button onClick={() => step(1)} className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)]" aria-label="Next photos">
                → Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
