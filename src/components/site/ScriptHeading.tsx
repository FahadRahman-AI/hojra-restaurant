"use client";

import { useEffect, useId, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import data from "./script-heading.json";

gsap.registerPlugin(ScrollTrigger);

/*
  Hand-written heading in Herr Von Muellerhoff.
  Glyph outlines come from scripts/generate-script-heading.mjs. When the heading
  scrolls into view each letter is traced by a fine pen line (stroke-dashoffset),
  left to right, and its ink floods in just behind the pen. A light displacement
  filter roughens the edges so it reads as ink on paper rather than vector type.
*/

export default function ScriptHeading({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const filterId = `ink-${useId().replace(/:/g, "")}`;
  const glyphs = data.lines.flatMap((l) => l.glyphs);
  const text = data.lines.map((l) => l.text).join(" ");

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const strokes = svg.querySelectorAll<SVGPathElement>(".pen");
    const fills = svg.querySelectorAll<SVGPathElement>(".ink");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(strokes, { opacity: 0 });
      gsap.set(fills, { opacity: 1 });
      return;
    }

    // tween the attribute, not the CSS property: CSS px values get rounded,
    // which would snap each 0–1 dash from hidden to fully drawn in one frame
    gsap.set(strokes, { attr: { "stroke-dasharray": 1, "stroke-dashoffset": 1 }, opacity: 1 });
    gsap.set(fills, { opacity: 0 });

    const PER_GLYPH = 0.42; // how long the pen spends on each letter
    const STAGGER = 0.085;  // overlap between letters → one continuous hand
    const tl = gsap.timeline({ paused: true });
    tl.to(strokes, { attr: { "stroke-dashoffset": 0 }, duration: PER_GLYPH, ease: "power1.inOut", stagger: STAGGER }, 0)
      .to(fills, { opacity: 1, duration: 0.35, ease: "power2.out", stagger: STAGGER }, PER_GLYPH * 0.7)
      .to(strokes, { opacity: 0.0, duration: 0.6, ease: "power1.out" }, ">-0.2");

    const st = ScrollTrigger.create({ trigger: svg, start: "top 82%", once: true, onEnter: () => tl.play() });
    return () => { st.kill(); tl.kill(); };
  }, []);

  return (
    <h3 className={className}>
      <span className="sr-only">{text}</span>
      <svg
        ref={svgRef}
        viewBox={data.viewBox}
        className="block h-auto w-full overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id={filterId} x="-2%" y="-2%" width="104%" height="104%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <g filter={`url(#${filterId})`}>
          {glyphs.map((g, i) => (
            <g key={i}>
              <path className="ink" d={g.d} fill="var(--color-ink)" />
              <path
                className="pen"
                d={g.d}
                pathLength={1}
                fill="none"
                stroke="var(--color-ink)"
                strokeWidth={1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
        </g>
      </svg>
    </h3>
  );
}
