"use client";

import { useEffect, useRef } from "react";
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

    const onPointer = (e: PointerEvent) => {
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
        console.warn("Terrain unavailable", err);
        return;
      }
      if (disposed) { scene.dispose(); return; }

      resize();
      ro.observe(stage);
      io.observe(stage);
      window.addEventListener("pointermove", onPointer, { passive: true });

      if (reduced) {
        state.growth = 1; state.rise = 1;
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
    { k: "Location", v: "Heart of England · Hall Green" },
    { k: "Cuisine", v: "Pakistani & Afghani" },
    { k: "Experience", v: "Dine-in & Private Dining" },
  ];

  return (
    <section id="top" ref={sectionRef} className="relative" style={{ height: "210vh" }} aria-label="Introduction">
      <div className="parchment sticky top-0 flex h-[100svh] min-h-[640px] flex-col overflow-hidden">
        {/* 3D stage */}
        <div
          ref={stageRef}
          className="absolute inset-x-0 bottom-[150px] top-[46%] z-[1] md:bottom-[100px] lg:left-[40%] lg:top-[68px]"
          aria-hidden="true"
        >
          <canvas ref={canvasRef} className="block h-full w-full" style={{ opacity: 0 }} />
        </div>

        {/* Copy */}
        <div className="relative z-[1] mx-auto flex w-full max-w-[1320px] flex-1 flex-col px-4 pt-[100px] md:px-8 md:pt-[120px]">
          <div ref={copyRef} className="max-w-[600px]">
            <div className="hero-fade mb-6 flex flex-wrap gap-2">
              <span className="pill"><span className="dot" />Hall Green, Birmingham</span>
              <span className="pill">Pakistan · Afghanistan</span>
            </div>
            <h1 className="t-display" style={{ fontSize: "clamp(40px, 5vw, 78px)" }}>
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

        {/* Segmented quick-action bar */}
        <div className="hero-fade relative z-[1] mx-auto w-full max-w-[1320px] px-4 pb-4 md:px-8 md:pb-6">
          <div className="grid grid-cols-2 overflow-hidden rounded-[20px] border border-[var(--color-line)] bg-white/80 backdrop-blur-md md:grid-cols-[1fr_1fr_1fr_auto]">
            {quick.map((q, i) => (
              <div
                key={q.k}
                className={`px-5 py-3.5 md:py-4 ${i < 2 ? "border-r border-[var(--color-line)]" : ""} ${i === 2 ? "col-span-2 border-t md:col-span-1 md:border-t-0 md:border-r" : ""} border-[var(--color-line)]`}
              >
                <p className="text-[12px] font-semibold text-[var(--color-ink)]">{q.k}</p>
                <p className="text-[12.5px] text-[var(--color-ink-2)]">{q.v}</p>
              </div>
            ))}
            <div className="col-span-2 flex border-t border-[var(--color-line)] md:col-span-1 md:border-t-0">
              <button onClick={onReserve} className="flex-1 bg-[var(--color-ink)] px-8 py-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#2a2a2a] md:min-w-[220px]">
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
