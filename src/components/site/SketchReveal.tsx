"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/*
  Fast-forwarded drawing reveal.

  inkSrc  — RGBA artwork on a transparent background
  timeSrc — greyscale map: each pixel's draw time 0..1 (scripts/process-assets.py)
  When scrolled into view a GSAP tween runs progress 0 → 1 and every pixel fades in
  as progress passes its draw time, so the image appears stroke by stroke.
*/

interface SketchRevealProps {
  inkSrc: string;
  timeSrc: string;
  width: number;
  height: number;
  label: string;
  duration?: number;
  start?: string;
  className?: string;
}

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });

export default function SketchReveal({
  inkSrc,
  timeSrc,
  width: W,
  height: H,
  label,
  duration = 2.6,
  start = "top 82%",
  className = "",
}: SketchRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let killed = false;
    let tween: gsap.core.Tween | null = null;
    let st: ScrollTrigger | null = null;

    (async () => {
      const [ink, time] = await Promise.all([loadImg(inkSrc), loadImg(timeSrc)]);
      if (killed) return;

      const read = (img: HTMLImageElement) => {
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const x = c.getContext("2d")!;
        x.drawImage(img, 0, 0, W, H);
        return x.getImageData(0, 0, W, H).data;
      };
      const inkData = read(ink);
      const timeData = read(time);

      // pack only the inked pixels: byte offset, alpha, draw time
      let count = 0;
      for (let p = 3; p < inkData.length; p += 4) if (inkData[p] > 0) count++;
      const idx = new Uint32Array(count);
      const alpha = new Uint8Array(count);
      const t = new Float32Array(count);
      const out = ctx.createImageData(W, H);
      const px = out.data;
      for (let p = 0, k = 0; p < W * H; p++) {
        const o = p * 4;
        if (inkData[o + 3] === 0) continue;
        idx[k] = o;
        alpha[k] = inkData[o + 3];
        t[k] = timeData[o] / 255;
        px[o] = inkData[o]; px[o + 1] = inkData[o + 1]; px[o + 2] = inkData[o + 2];
        k++;
      }

      const SOFT = 0.018; // fade length of a single stroke, in progress units
      const draw = (progress: number) => {
        const pr = progress * (1 + SOFT);
        for (let k = 0; k < count; k++) {
          const r = (pr - t[k]) / SOFT;
          px[idx[k] + 3] = r <= 0 ? 0 : r >= 1 ? alpha[k] : alpha[k] * r;
        }
        ctx.putImageData(out, 0, 0);
      };

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        draw(1);
        return;
      }

      draw(0);
      const state = { p: 0 };
      tween = gsap.to(state, {
        p: 1,
        duration,
        ease: "power2.inOut",
        paused: true,
        onUpdate: () => draw(state.p),
      });
      st = ScrollTrigger.create({ trigger: canvas, start, once: true, onEnter: () => tween?.play() });
    })().catch((e) => console.warn(`Sketch unavailable: ${label}`, e));

    return () => {
      killed = true;
      st?.kill();
      tween?.kill();
    };
  }, [inkSrc, timeSrc, W, H, label, duration, start]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className={`block h-auto w-full ${className}`}
      style={{ mixBlendMode: "multiply" }}
      role="img"
      aria-label={label}
    />
  );
}
