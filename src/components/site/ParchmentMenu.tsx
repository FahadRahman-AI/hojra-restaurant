"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fullMenu, menuNotices } from "@/lib/content";
import KhyberSketch from "./KhyberSketch";

gsap.registerPlugin(ScrollTrigger);

export default function ParchmentMenu() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".menu-cat").forEach((el) => {
        gsap.from(el, {
          opacity: 0, y: 18, duration: 0.55, ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top bottom", once: true },
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="menu" ref={ref} className="parchment overflow-hidden" aria-labelledby="menu-title">
      <div className="relative z-[1] mx-auto max-w-[1180px] px-5 pb-10 pt-[clamp(80px,10vw,128px)] md:px-12">
        <header className="mb-[clamp(48px,6vw,80px)] text-center">
          <p className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-sepia-2)]">
            Kabul · Peshawar · Lahore
          </p>
          <h2 id="menu-title" style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "clamp(52px, 8vw, 104px)", lineHeight: 0.95, color: "#2F4B66" }}>
            The Menu
          </h2>
          <div className="mx-auto mt-6 h-px w-[120px] bg-[var(--color-sepia)]/40" />
        </header>

        <div className="menu-columns">
          {fullMenu.map((section) => (
            <div key={section.title} className="menu-cat mb-14">
              <h3 className="flex items-baseline gap-3" style={{ fontFamily: "var(--font-serif)", color: "#2F4B66" }}>
                <span style={{ fontSize: "clamp(32px, 3.4vw, 44px)", fontWeight: 600, lineHeight: 1.05 }}>
                  {section.title.replace(" (Afghan Style)", "")}
                </span>
                <span aria-hidden="true" className="relative top-[-2px] h-[28px] w-px bg-[#2F4B66]/60" />
                <span style={{ fontSize: "clamp(22px, 2.2vw, 30px)", fontWeight: 500, opacity: 0.85 }}>{section.subtitle}</span>
              </h3>
              <div className="mb-6 mt-3 h-px bg-[#2F4B66]/55" />

              <ul className="flex flex-col gap-[18px]">
                {section.items.map((it) => (
                  <li key={it.name}>
                    <div className="flex items-baseline justify-between gap-6">
                      <span className="text-[14px] font-semibold uppercase leading-snug tracking-[0.02em] text-[var(--color-sepia)]">
                        {it.name}
                        {it.dietary?.map((d) => (
                          <span key={d} className="ml-2 align-middle text-[10.5px] font-semibold text-[#4E6B3A]">({d})</span>
                        ))}
                        {it.tag && (
                          <span className="ml-2 inline-block translate-y-[-1px] rounded-full border border-[var(--color-sepia)]/35 px-2 py-[1px] align-middle text-[10px] tracking-[0.06em]">
                            {it.tag}
                          </span>
                        )}
                      </span>
                      <span className="tabular shrink-0 text-right text-[14px] font-semibold text-[var(--color-sepia)]">{it.price}</span>
                    </div>
                    {it.description && (
                      <p className="mt-0.5 max-w-[46ch] text-[13.5px] leading-[1.5] text-[var(--color-sepia-2)]">{it.description}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-4 max-w-[720px] text-center text-[12.5px] leading-[1.6] text-[var(--color-sepia-2)]">
          <p className="mb-2">{menuNotices.key} · {menuNotices.serviceCharge}</p>
          <p className="opacity-85">{menuNotices.allergy}</p>
          <p className="mt-3 font-semibold text-[var(--color-sepia)]">All prices are in pounds sterling (£).</p>
        </div>
      </div>

      <div className="relative z-[1] px-4 pb-6 pt-4">
        <KhyberSketch />
      </div>
    </section>
  );
}
