"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reviews, reviewSummary, type Review } from "@/lib/reviews";

gsap.registerPlugin(ScrollTrigger);

/*
  Guest reviews — ticket-style cards on a dark band.

  Desktop (lg+): the section pins while Lenis scrolls through it and the cards
  open one after another (001 → 005). Moving the cursor onto a card, or focusing
  it with the keyboard, opens that card straight away. The open card widens
  (flex-grow) to reveal the photo and full review; the others narrow to a strip
  showing the number, reviewer and stars.

  Phones/tablets: a stacked list; tap a card to open it.
*/

const pad = (n: number) => String(n + 1).padStart(3, "0");

function Stars({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex gap-[3px] ${className}`} aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M6 .9l1.5 3.2 3.5.4-2.6 2.4.7 3.5L6 8.7 2.9 10.4l.7-3.5L1 4.5l3.5-.4z" fill={i < n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="0.9" />
        </svg>
      ))}
    </span>
  );
}

/** Crop marks around the photo, like the reference artboard frames. */
function CropFrame({ children }: { children: React.ReactNode }) {
  const c = "absolute h-3 w-3 border-[var(--rv-ink)]";
  return (
    <div className="relative p-3">
      <span className={`${c} left-0 top-0 border-l border-t`} />
      <span className={`${c} right-0 top-0 border-r border-t`} />
      <span className={`${c} bottom-0 left-0 border-b border-l`} />
      <span className={`${c} bottom-0 right-0 border-b border-r`} />
      {children}
    </div>
  );
}

function ReviewBody({ r }: { r: Review }) {
  return (
    <>
      <CropFrame>
        <div className={`grid gap-2 ${r.photos.length > 1 ? "grid-cols-[1.6fr_1fr]" : "grid-cols-1"}`}>
          {r.photos.map((p) => (
            <div key={p.src} className="relative h-[clamp(120px,17vh,230px)] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.alt} loading="lazy" className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
      </CropFrame>
      <blockquote className="mt-4 space-y-2 text-[14.5px] leading-[1.55] text-[var(--rv-ink)]">
        {r.text.split("\n").map((para, i) => <p key={i}>{para}</p>)}
      </blockquote>
    </>
  );
}

export default function Reviews() {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [openMobile, setOpenMobile] = useState<number | null>(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      // pin while scrolling through: progress 0→1 opens card 1→5
      let lastIdx = -1;
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: () => `+=${window.innerHeight * 2.2}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const idx = Math.min(reviews.length - 1, Math.floor(self.progress * reviews.length));
          if (idx !== lastIdx) { lastIdx = idx; setActive(idx); }
        },
      });
      gsap.from(".rv-card", {
        y: 80, opacity: 0, duration: 1, stagger: 0.08, ease: "power3.out",
        scrollTrigger: { trigger: section, start: "top 75%", once: true },
      });
      gsap.from(".rv-rule", {
        scaleX: 0, transformOrigin: "left center", duration: 1.2, ease: "power3.inOut",
        scrollTrigger: { trigger: section, start: "top 75%", once: true },
      });
    });

    mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>(".rv-row").forEach((el) => {
        gsap.from(el, { y: 30, opacity: 0, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
      });
    });

    return () => mm.revert();
  }, []);

  const header = (
    <div className="mb-8 lg:mb-4">
      {/* dotted label rule */}
      <div className="rv-rule mb-8 flex items-center gap-3 border-y border-[#F2E5C6]/20 py-2.5 lg:mb-3">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="2" width="8" height="8" transform="rotate(45 6 6)" fill="none" stroke="currentColor" /></svg>
        <span className="font-mono text-[12px] tracking-[0.04em] text-[#F2E5C6]/80">Reviews</span>
        <span className="h-[6px] flex-1 bg-[radial-gradient(circle,rgba(242,229,198,0.45)_1px,transparent_1.5px)] bg-[length:6px_6px]" aria-hidden="true" />
        <a href={reviewSummary.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[12.5px] text-[#F2E5C6]/80 hover:text-[#F2E5C6]">
          <Stars n={5} className="text-[var(--color-saffron)]" />
          <span className="tabular font-semibold text-[#F2E5C6]">{reviewSummary.rating}</span>
          <span>· {reviewSummary.count} {reviewSummary.source} reviews ↗</span>
        </a>
      </div>
      <h2 id="reviews-title" className="t-script text-[#F2E5C6]" style={{ fontSize: "clamp(52px, 5.4vw, 84px)" }}>
        Loved in Hall Green.
      </h2>
    </div>
  );

  return (
    <section
      id="reviews"
      ref={sectionRef}
      aria-labelledby="reviews-title"
      className="relative overflow-hidden bg-[#2B2118] px-4 py-[clamp(72px,9vw,120px)] text-white md:px-8 lg:flex lg:h-[100svh] lg:min-h-[720px] lg:flex-col lg:justify-start lg:pb-6 lg:pt-[84px]"
      style={{
        // faint blueprint grid, as in the reference
        backgroundImage:
          "linear-gradient(rgba(242,229,198,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(242,229,198,0.05) 1px, transparent 1px)",
        backgroundSize: "100% 72px, 120px 100%",
      }}
    >
      <div className="mx-auto w-full max-w-[1240px]">
        {header}

        {/* ── Desktop: opening cards ─────────────────────────────── */}
        <div className="hidden h-[min(61vh,640px)] min-h-[460px] gap-2 lg:flex">
          {reviews.map((r, i) => {
            const open = i === active;
            return (
              <article
                key={r.name}
                tabIndex={0}
                aria-expanded={open}
                aria-label={`Review ${i + 1} by ${r.name}`}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(i); }}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                className={`rv-card rv-notch group relative cursor-pointer overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-saffron)] ${open ? "rv-open" : ""}`}
                style={{ flexGrow: open ? 5.2 : 1, flexBasis: 0 }}
              >
                {/* collapsed strip */}
                <div className={`absolute inset-0 flex flex-col justify-between p-5 transition-opacity duration-300 ${open ? "pointer-events-none opacity-0" : "opacity-100 delay-200"}`}>
                  <span className="font-mono text-[11px] text-[var(--rv-ink-2)]">{pad(i)}</span>
                  <span
                    className="self-start whitespace-nowrap text-[22px] font-semibold tracking-[-0.02em] text-[var(--rv-ink)]"
                    style={{ fontFamily: "var(--font-display)", writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                  >
                    {r.name}
                  </span>
                  <Stars n={r.rating} className="text-[var(--rv-star)]" />
                </div>

                {/* open content — fixed width so text never reflows mid-animation */}
                <div className={`flex h-full w-[min(640px,52vw)] flex-col transition-opacity duration-500 ${open ? "opacity-100 delay-200" : "opacity-0"}`} aria-hidden={!open}>
                  <div className="flex items-start justify-between border-b border-[var(--rv-line)] px-6 pb-4 pt-5">
                    <div>
                      <h3 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-[var(--rv-ink)]" style={{ fontFamily: "var(--font-display)" }}>{r.name}</h3>
                      <p className="text-[12.5px] text-[var(--rv-ink-2)]">{r.localGuide}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--rv-ink-2)]">{pad(i)}</span>
                  </div>
                  {/* long reviews scroll inside the card on short screens instead of being cut off */}
                  <div className="rv-scroll min-h-0 flex-1 overflow-y-auto px-6 pb-4 pt-4" data-lenis-prevent={open ? true : undefined}>
                    <ReviewBody r={r} />
                  </div>
                  <div className="rv-foot flex items-center justify-between px-6 py-4 text-[12.5px] text-[var(--rv-ink)]">
                    <span className="flex items-center gap-3"><Stars n={r.rating} className="text-[var(--rv-star)]" /> {r.month} · Google</span>
                    <span className="flex flex-col gap-[3px]" aria-hidden="true">
                      {[0, 1, 2, 3].map((d) => <span key={d} className="h-[3px] w-[3px] rounded-full bg-[var(--rv-ink)]" />)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* ── Phones/tablets: tap-to-open list ───────────────────── */}
        <ul className="flex flex-col gap-2 lg:hidden">
          {reviews.map((r, i) => {
            const open = openMobile === i;
            return (
              <li key={r.name} className={`rv-row rv-notch ${open ? "rv-open" : ""}`}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`rv-panel-${i}`}
                  onClick={() => setOpenMobile(open ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span>
                    <span className="block text-[19px] font-semibold tracking-[-0.02em] text-[var(--rv-ink)]" style={{ fontFamily: "var(--font-display)" }}>{r.name}</span>
                    <Stars n={r.rating} className="mt-1 text-[var(--rv-star)]" />
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-[var(--rv-ink-2)]">{pad(i)}</span>
                    <span className={`text-[20px] leading-none text-[var(--rv-ink)] transition-transform duration-300 ${open ? "rotate-45" : ""}`} aria-hidden="true">+</span>
                  </span>
                </button>
                <div id={`rv-panel-${i}`} className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.76,0,.24,1)]" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
                  <div className="overflow-hidden">
                    <div className="border-t border-[var(--rv-line)] px-5 pb-5 pt-4">
                      <ReviewBody r={r} />
                      <p className="mt-4 text-[12.5px] text-[var(--rv-ink-2)]">{r.localGuide} · {r.month} · Google</p>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 text-[12px] text-[#F2E5C6]/50">
          Reviews and photos by Google users, shown as posted on our{" "}
          <a href={reviewSummary.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#F2E5C6]/80">Google listing</a>.
        </p>
      </div>
    </section>
  );
}
