/*
  Turns a phrase set in Herr Von Muellerhoff (an inky, signature-style script)
  into SVG glyph outlines so the heading can be "written" on screen.

    node scripts/generate-script-heading.mjs

  Writes src/components/site/script-heading.json:
    { viewBox, lines: [{ glyphs: [{ d, x }] }] }
*/
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import opentype from "opentype.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fontPath = join(root, "node_modules/@fontsource/herr-von-muellerhoff/files/herr-von-muellerhoff-latin-400-normal.woff");
const buf = readFileSync(fontPath);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

const LINES = ["Not your everyday", "curry house"];
const SIZE = 120;
const LEADING = 104;
const INDENT = [0, 70]; // second line steps in, like handwriting

const lines = LINES.map((text, li) => {
  const paths = font.getPaths(text, INDENT[li], SIZE + li * LEADING, SIZE);
  const glyphs = paths
    .map((p) => {
      const d = p.toPathData(1);
      if (!d) return null;
      const bb = p.getBoundingBox();
      return { d, x: Math.round(bb.x1) };
    })
    .filter(Boolean);
  return { text, glyphs };
});

// overall bounds
let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
LINES.forEach((text, li) => {
  const bb = font.getPath(text, INDENT[li], SIZE + li * LEADING, SIZE).getBoundingBox();
  x1 = Math.min(x1, bb.x1); y1 = Math.min(y1, bb.y1);
  x2 = Math.max(x2, bb.x2); y2 = Math.max(y2, bb.y2);
});
const pad = 6;
const viewBox = [x1 - pad, y1 - pad, x2 - x1 + pad * 2, y2 - y1 + pad * 2].map((n) => Math.round(n)).join(" ");

const out = join(root, "src/components/site/script-heading.json");
writeFileSync(out, JSON.stringify({ font: "Herr Von Muellerhoff", viewBox, lines }));
console.log("wrote", out, "viewBox", viewBox, "glyphs", lines.map((l) => l.glyphs.length));
