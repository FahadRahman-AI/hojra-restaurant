import SketchReveal from "./SketchReveal";

/*
  Bab-e-Khyber etching. Draw-time order (scripts/process-assets.py):
    0.00–0.25  outlines of the twin towers and the arch
    0.18–0.58  mountain ridges, left → right
    0.50–0.84  masonry + cross-hatching on the gate
    0.62–1.00  foreground terrain, then the lone figure
*/
export default function KhyberSketch() {
  return (
    <div className="relative mx-auto w-full max-w-[920px]">
      <SketchReveal
        inkSrc="/assets/generated/khyber-ink.png"
        timeSrc="/assets/generated/khyber-time.png"
        width={1030}
        height={616}
        label="Ink etching of Bab-e-Khyber, the gate of the Khyber Pass, with mountains behind"
      />
    </div>
  );
}
