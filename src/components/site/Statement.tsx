"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { businessInfo } from "@/lib/content";

gsap.registerPlugin(ScrollTrigger);

export default function Statement() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".st-line", {
        yPercent: 100, duration: 1.1, stagger: 0.1, ease: "power4.out",
        scrollTrigger: { trigger: ref.current, start: "top 75%", once: true },
      });
      gsap.from(".st-rule", {
        scaleX: 0, transformOrigin: "left center", duration: 1.2, ease: "power3.inOut",
        scrollTrigger: { trigger: ref.current, start: "top 70%", once: true },
      });
      gsap.from(".st-target", {
        scale: 0, duration: 0.6, ease: "back.out(2)", delay: 0.9,
        scrollTrigger: { trigger: ref.current, start: "top 70%", once: true },
      });
      gsap.fromTo(".st-bg", { yPercent: -4 }, {
        yPercent: 4, ease: "none",
        scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section id="heritage" ref={ref} className="relative isolate overflow-hidden px-4 py-[clamp(104px,14vw,190px)] text-white md:px-8">
      {/* Nanga Parbat from Fairy Meadows, darkened so the white type reads */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/fairy-meadows.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="st-bg absolute inset-0 -z-20 h-full w-full scale-[1.08] object-cover object-[center_35%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(180deg, rgba(10,14,20,0.62) 0%, rgba(10,14,20,0.42) 45%, rgba(10,14,20,0.70) 100%), radial-gradient(70% 60% at 50% 50%, rgba(10,14,20,0.25) 0%, rgba(10,14,20,0) 100%)",
        }}
      />

      <div className="mx-auto max-w-[1320px]">
        <div className="mb-10 flex flex-wrap justify-center gap-2">
          <span className="pill border-white/30 bg-white/12 text-white backdrop-blur-md"><span className="dot bg-white" />Authentic Heritage</span>
          <span className="pill border-white/30 bg-white/12 text-white backdrop-blur-md">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.8l1.5 3.3 3.6.4-2.7 2.4.8 3.6L6 8.7 2.8 10.5l.8-3.6L.9 4.5l3.6-.4z" fill="var(--color-saffron)" /></svg>
            {businessInfo.grandOpening}
          </span>
        </div>

        <h2 className="t-h2 text-center text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.35)]" style={{ fontSize: "clamp(36px, 6.4vw, 92px)" }}>
          <span className="block overflow-hidden"><span className="st-line block">Recipes carried through</span></span>
          <span className="block overflow-hidden md:pl-[18%]"><span className="st-line block">the Khyber Pass.</span></span>
        </h2>

        {/* geometric accent divider */}
        <div className="mx-auto mt-10 flex w-[220px] items-center" aria-hidden="true">
          <span className="h-[9px] w-[9px] rotate-45 border-[1.5px] border-white bg-transparent" />
          <span className="st-rule mx-1 h-0 flex-1 border-t-[1.5px] border-dashed border-white/80" />
          <span className="st-target relative flex h-[30px] w-[30px] items-center justify-center rounded-full border-[1.5px] border-white">
            <span className="h-[12px] w-[12px] rounded-full bg-white" />
          </span>
        </div>

        <p className="mx-auto mt-10 max-w-[560px] text-center text-[16px] leading-[1.65] text-white/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.4)]">
          A <span className="font-semibold text-white">hojra</span> is the guest room of a Pashtun home —
          the chamber kept ready for travellers and friends. We built a restaurant in its image, with recipes from
          Peshawar, Lahore and Kabul, cooked with the generosity they were born into.
        </p>
      </div>
    </section>
  );
}
