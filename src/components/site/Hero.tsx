"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollToId } from "@/lib/scroll";
import type { TerrainState } from "./terrain/TerrainScene";

gsap.registerPlugin(ScrollTrigger);

const HEADLINE = "Finest Pakistani and Afghani cuisine situated in the heart of England";

export default function Hero({ onReserve }: { onReserve: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  // ── Three.js terrain + GSAP germination ───────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const section = sectionRef.current;
    if (!canvas || !stage || !section) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state: TerrainState = { growth: 0, rise: 0, scroll: 0 };
    let raf = 0;
    let visible = true;
    let disposed = false;
    let scene: import("./terrain/TerrainScene").TerrainScene | null = null;
    const tweens: gsap.core.Animation[] = [];

    const loop = () => {
      raf = 0;
      if (disposed || !scene) return;
      scene.render(state);
      if (visible) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };

    const resize = () => {
      if (!scene) return;
      const r = stage.getBoundingClientRect();
      scene.resize(Math.max(1, r.width), Math.max(1, r.height));
      kick();
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { threshold: 0 });
    const ro = new ResizeObserver(resize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      canvas.style.opacity = "0";
      setFallback(true);
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // parallax tilt is for mouse users only
      if (!scene) return;
      scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };

    (async () => {
      let TerrainScene;
      try {
        ({ TerrainScene } = await import("./terrain/TerrainScene"));
        const mobile = window.innerWidth < 768;
        scene = new TerrainScene(canvas, mobile ? 260 : 420);
        await scene.load();
      } catch (err) {
        console.warn("Terrain unavailable, showing static relief", err);
        if (!disposed) setFallback(true);
        return;
      }
      if (disposed) { scene.dispose(); return; }

      resize();
      ro.observe(stage);
      io.observe(stage);
      window.addEventListener("pointermove", onPointer, { passive: true });

      // phones can drop the GPU context (memory pressure, backgrounding) — swap in the static relief
      canvas.addEventListener("webglcontextlost", onContextLost);

      if (reduced) {
        // no animation, but the map must still be visible
        state.growth = 1; state.rise = 1;
        canvas.style.opacity = "1";
      } else {
        // entrance: seeds → land spreading out from the valleys → first elevation wave
        const tl = gsap.timeline({ delay: 0.2 });
        tl.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power1.out" }, 0)
          .to(state, { growth: 0.92, duration: 3.0, ease: "power2.inOut" }, 0.25)
          .to(state, { rise: 0.62, duration: 3.2, ease: "power3.inOut" }, 1.1);
        tweens.push(tl);

        // scroll: complete the growth — ridges, then the snow-capped peaks
        tweens.push(
          gsap.to(state, {
            scroll: 1,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.8 },
          }),
        );
        if (copyRef.current) {
          tweens.push(
            gsap.to(copyRef.current, {
              yPercent: -12,
              opacity: 0.0,
              ease: "none",
              scrollTrigger: { trigger: section, start: "35% top", end: "bottom bottom", scrub: true },
            }),
          );
        }
      }
      kick();
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      tweens.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); });
      scene?.dispose();
    };
  }, []);

  // ── Headline entrance ──────────────────────────────────────────────
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-word", { yPercent: 110, duration: 1.1, stagger: 0.045, ease: "power4.out", delay: 0.15 });
      gsap.from(".hero-fade", { opacity: 0, y: 14, duration: 0.9, stagger: 0.08, ease: "power3.out", delay: 0.7 });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const quick = [
    { k: "Location", v: "Heart of England · Hall Green", short: "Hall Green" },
    { k: "Cuisine", v: "Pakistani & Afghani", short: "Pakistani & Afghani" },
    { k: "Experience", v: "Dine-in & Private Dining", short: "Dine-in & Private" },
  ];

  return (
    <section id="top" ref={sectionRef} className="relative" style={{ height: "210vh" }} aria-label="Introduction">
      <div className="parchment sticky top-0 flex h-[100svh] min-h-[640px] flex-col overflow-hidden">
        {/* Copy */}
        {/* Below lg the hero is a plain stack — copy, map, booking bar — so the map always
            gets its own space; on desktop the map floats to the right behind the copy. */}
        <div className="relative z-[2] mx-auto flex w-full max-w-[1320px] flex-col px-4 pt-[88px] md:px-8 md:pt-[120px] lg:flex-1">
          <div ref={copyRef} className="max-w-[600px]">
            <div className="hero-fade mb-4 flex flex-wrap gap-2 md:mb-6">
              <span className="pill"><span className="dot" />Hall Green, Birmingham</span>
              <span className="pill">Pakistan · Afghanistan</span>
            </div>
            <h1 className="t-display text-[clamp(32px,8.8vw,48px)] lg:text-[clamp(40px,5vw,78px)]">
              {HEADLINE.split(" ").map((w, i) => (
                <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-top">
                  <span className="hero-word inline-block">{w}&nbsp;</span>
                </span>
              ))}
            </h1>
            <p className="hero-fade t-body mt-6 hidden max-w-[420px] text-[16px] sm:block">
              Charcoal kebabs, Kabuli pilau and Peshawari karahi — recipes carried from the mountains of
              the Hindu Kush and the plains of the Indus to a family table in Birmingham.
            </p>
          </div>
        </div>

        {/* 3D stage */}
        <div
          ref={stageRef}
          className="relative z-[1] min-h-[230px] flex-1 lg:absolute lg:bottom-[100px] lg:left-[40%] lg:right-0 lg:top-[68px] lg:min-h-0"
          aria-hidden="true"
        >
          <canvas ref={canvasRef} className="block h-full w-full" style={{ opacity: 0 }} />
          {/* static relief, shown only if WebGL isn't available or the GPU drops the context */}
          {fallback && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/assets/generated/terrain-fallback.webp"
              alt=""
              className="absolute inset-0 h-full w-full object-contain p-2 drop-shadow-[10px_14px_18px_rgba(60,40,20,0.25)]"
            />
          )}
        </div>

        {/* Segmented quick-action bar */}
        <div className="hero-fade relative z-[1] mx-auto w-full max-w-[1320px] px-4 pb-4 md:px-8 md:pb-6">
          <div className="grid grid-cols-3 overflow-hidden rounded-[20px] border border-[var(--color-line)] bg-white/80 backdrop-blur-md md:grid-cols-[1fr_1fr_1fr_auto]">
            {quick.map((q) => (
              <div key={q.k} className="border-r border-[var(--color-line)] px-3 py-3 last-of-type:border-r-0 md:px-5 md:py-4 md:last-of-type:border-r">
                <p className="text-[11px] font-semibold text-[var(--color-ink)] md:text-[12px]">{q.k}</p>
                <p className="text-[11.5px] leading-snug text-[var(--color-ink-2)] md:text-[12.5px]">
                  <span className="md:hidden">{q.short}</span>
                  <span className="hidden md:inline">{q.v}</span>
                </p>
              </div>
            ))}
            <div className="col-span-3 flex border-t border-[var(--color-line)] md:col-span-1 md:border-t-0">
              <button onClick={onReserve} className="flex-1 bg-[var(--color-ink)] px-8 py-3.5 text-[14px] md:py-4 font-semibold text-white transition-colors hover:bg-[#2a2a2a] md:min-w-[220px]">
                Reserve a Table
              </button>
              <button
                onClick={() => scrollToId("menu")}
                className="hidden border-l border-white/15 bg-[var(--color-ink)] px-5 text-[14px] font-semibold text-white/80 hover:text-white md:block"
                aria-label="View the menu"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
