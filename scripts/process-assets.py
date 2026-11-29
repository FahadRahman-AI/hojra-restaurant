"""
Generates the runtime textures used by the site from the reference images in
public/assets/references/.

  python3 -m venv .venv && .venv/bin/pip install numpy pillow scipy
  .venv/bin/python scripts/process-assets.py

Outputs (public/assets/generated/):
  terrain-albedo.jpg   colour of Pakistan + Afghanistan, placed geographically
  terrain-data.png     R = pseudo elevation, G = growth order, B = country mask
  terrain-shadow.png   soft drop-shadow alpha for the ground plane
  khyber-ink.png       Khyber Pass etching, sepia ink on transparent background
  khyber-time.png      per-pixel draw time (0..1) for the stroke reveal
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "public/assets/references"
OUT = ROOT / "public/assets/generated"
OUT.mkdir(parents=True, exist_ok=True)

rng = np.random.default_rng(7)


def load(name):
    return np.asarray(Image.open(REF / name).convert("RGB")).astype(np.float32) / 255.0


def blur(a, s):
    return ndi.gaussian_filter(a, s)


def norm(a, lo=None, hi=None):
    lo = np.percentile(a, 1) if lo is None else lo
    hi = np.percentile(a, 99) if hi is None else hi
    return np.clip((a - lo) / max(hi - lo, 1e-6), 0, 1)


def largest_component(mask):
    lab, n = ndi.label(mask)
    if n == 0:
        return mask
    sizes = ndi.sum(mask, lab, range(1, n + 1))
    return lab == (np.argmax(sizes) + 1)


# ─────────────────────────────────────────────────────────────────
# 1. Country masks + pseudo elevation
# ─────────────────────────────────────────────────────────────────
def country(name, bg, blackout=(), var_thr=0.0009, sat_thr=0.10, close=4, smooth=1.0, rough_s=9, pale_plains=False):
    img = load(name)
    lum = img @ np.array([0.299, 0.587, 0.114], np.float32)
    sat = img.max(-1) - img.min(-1)
    # local texture (the relief is textured, background + shadow are smooth)
    m = blur(lum, 2)
    var = blur((lum - m) ** 2, 2)
    dist_bg = np.abs(img - np.array(bg, np.float32) / 255).sum(-1)
    mask = ((var > var_thr) | (sat > sat_thr)) & (dist_bg > 0.06)
    for (x0, y0, x1, y1) in blackout:
        mask[y0:y1, x0:x1] = False
    mask = ndi.binary_closing(mask, iterations=close)
    mask = ndi.binary_opening(mask, iterations=2)
    mask = largest_component(mask)
    mask = ndi.binary_fill_holes(mask)
    mask = ndi.binary_erosion(mask, iterations=2)  # trim drop-shadow fringe

    # pseudo elevation: mountain-ness (local hillshade energy) + fine relief
    grad = np.hypot(*np.gradient(blur(lum, smooth)))
    rough = blur(grad, rough_s)
    rough = norm(np.where(mask, rough, 0), 0, np.percentile(rough[mask], 98))
    detail = lum - blur(lum, 4)
    h = rough ** 1.15 * 0.85 + np.clip(detail * 2.2, -0.15, 0.25) * (0.3 + rough)
    if pale_plains:
        # on the geological print the plains are pale cream; relief is darker/colour-shaded
        h = h * np.clip((0.9 - blur(lum, 6)) / 0.22, 0.12, 1.0) ** 1.4
    h = np.where(mask, np.clip(h, 0, 1), 0)
    h = blur(h, 0.8)
    ys, xs = np.where(mask)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    return img, mask, h, box


af_img, af_mask, af_h, af_box = country(
    "afghanistan-topo.jpg",
    bg=(233, 228, 221),
    # title block, legend, scale bar, USSR / IRAN lettering
    blackout=[(0, 0, 250, 110), (585, 255, 794, 596), (330, 470, 590, 596), (0, 0, 794, 55), (0, 120, 60, 596)],
    smooth=2.4, rough_s=11, pale_plains=True,  # suppress the thin printed linework / labels
)
pk_img, pk_mask, pk_h, pk_box = country(
    "pakistan-topo.jpg",
    bg=(252, 247, 242),
    blackout=[(760, 600, 1000, 720)],
)
pk_h = pk_h * 1.15  # Karakoram is the tallest relief in the scene

# ─────────────────────────────────────────────────────────────────
# 2. Place both countries in one geographic canvas
#    x = lon * cos(31°), y = -lat   (simple equirectangular)
# ─────────────────────────────────────────────────────────────────
K = np.cos(np.radians(31))
AF_GEO = (60.5, 29.4, 74.9, 38.5)  # lon0, lat0, lon1, lat1
PK_GEO = (60.9, 23.7, 77.8, 37.1)
LON0, LON1, LAT0, LAT1 = 59.5, 78.8, 22.9, 39.3
W = 1024
H = int(round(W * (LAT1 - LAT0) / ((LON1 - LON0) * K)))


def to_px(lon, lat):
    return (lon - LON0) / (LON1 - LON0) * W, (LAT1 - lat) / (LAT1 - LAT0) * H


def place(img, mask, h, box, geo):
    x0, y0 = to_px(geo[0], geo[3])
    x1, y1 = to_px(geo[2], geo[1])
    tw, th = int(round(x1 - x0)), int(round(y1 - y0))
    crop = lambda a: a[box[1]:box[3], box[0]:box[2]]
    def rs(a, mode=Image.BILINEAR):
        if a.ndim == 3:
            im = Image.fromarray((np.clip(crop(a), 0, 1) * 255).astype(np.uint8))
            return np.asarray(im.resize((tw, th), Image.LANCZOS)).astype(np.float32) / 255
        im = Image.fromarray(crop(a).astype(np.float32), mode="F")
        return np.asarray(im.resize((tw, th), mode))
    out = []
    for a in (img, mask.astype(np.float32), h):
        canvas = np.zeros((H, W, 3) if a.ndim == 3 else (H, W), np.float32)
        r = rs(a)
        xi, yi = int(round(x0)), int(round(y0))
        canvas[yi:yi + th, xi:xi + tw] = r
        out.append(canvas)
    return out


a_img, a_m, a_h = place(af_img, af_mask, af_h, af_box, AF_GEO)
p_img, p_m, p_h = place(pk_img, pk_mask, pk_h, pk_box, PK_GEO)

# Pakistan wins where both overlap at the Durand line (it is the more detailed render)
pm = (p_m > 0.5).astype(np.float32)
am = (a_m > 0.5).astype(np.float32) * (1 - pm)
mask = np.clip(pm + am, 0, 1)
height = p_h * pm + a_h * am
albedo = p_img * pm[..., None] + a_img * am[..., None]
# close the seam where the two source maps don't quite meet, fill from nearest pixel
joined = ndi.binary_fill_holes(ndi.binary_closing(mask > 0.5, iterations=10))
seam = joined & (mask < 0.5)
if seam.any():
    near = ndi.distance_transform_edt(mask < 0.5, return_distances=False, return_indices=True)
    height = np.where(seam, height[near[0], near[1]], height)
    albedo = np.where(seam[..., None], albedo[near[0], near[1]], albedo)
    am = np.where(seam, 1.0, am)
mask = joined.astype(np.float32)

# Soften the Afghan geological palette toward the Pakistan hypsometric palette so the
# two read as one landscape, then lift the whole thing slightly for the light canvas.
lum = albedo @ np.array([0.299, 0.587, 0.114], np.float32)
albedo = albedo * (1 - 0.35 * am[..., None]) + lum[..., None] * np.array([1.02, 0.98, 0.9]) * 0.35 * am[..., None]
# fill outside-mask colour with nearest country colour so texture filtering never bleeds bg
idx = ndi.distance_transform_edt(mask < 0.5, return_distances=False, return_indices=True)
albedo = albedo[idx[0], idx[1]]
height = np.where(mask > 0.5, height, 0)
height = norm(height, 0, np.percentile(height[mask > 0.5], 99.5))
# smooth the displacement field: fine relief comes from the albedo + per-pixel normals, not spikes
height = np.where(mask > 0.5, blur(height, 2.2), 0)
height = norm(height, 0, np.percentile(height[mask > 0.5], 99.7))

# ─────────────────────────────────────────────────────────────────
# 3. Growth order: spreads outward from the river valleys
#    (Indus plain + Kabul/Helmand valleys) toward the borders,
#    with cellular noise so the front looks organic.
# ─────────────────────────────────────────────────────────────────
seeds = np.zeros_like(mask, bool)
for lon, lat in [(70.0, 28.0), (68.4, 25.6), (71.6, 30.6), (69.2, 34.5), (64.4, 31.6), (73.1, 33.6)]:
    x, y = to_px(lon, lat)
    yy, xx = np.ogrid[:H, :W]
    seeds |= (xx - x) ** 2 + (yy - y) ** 2 < 9 ** 2
seeds &= mask > 0.5
d = ndi.distance_transform_edt(~seeds)
# geodesic-ish bias: low terrain grows first, mountains are reached later
noise = sum(blur(rng.standard_normal((H, W)).astype(np.float32), s) * w for s, w in [(18, 1.0), (7, 0.55), (3, 0.3)])
noise = norm(noise)
cells = norm(blur(rng.random((H // 24 + 1, W // 24 + 1)).astype(np.float32).repeat(24, 0).repeat(24, 1)[:H, :W], 6))
growth = norm(d, 0, np.percentile(d[mask > 0.5], 99)) * 0.7 + height * 0.18 + noise * 0.08 + cells * 0.06
growth = np.where(mask > 0.5, norm(growth, 0, np.percentile(growth[mask > 0.5], 99.8)), 1)

soft_mask = blur(mask, 0.6)
data = np.stack([height, growth, soft_mask], -1)
Image.fromarray((np.clip(data, 0, 1) * 255).astype(np.uint8)).save(OUT / "terrain-data.png", optimize=True)
Image.fromarray((np.clip(albedo, 0, 1) * 255).astype(np.uint8)).save(OUT / "terrain-albedo.jpg", quality=90)

shadow = ndi.shift(mask, (14, 10), order=0)
shadow = blur(shadow, 14) * 0.9
Image.fromarray((np.clip(shadow, 0, 1) * 255).astype(np.uint8), "L").save(OUT / "terrain-shadow.png", optimize=True)
print("terrain", W, H)

# ─────────────────────────────────────────────────────────────────
# 4. Khyber Pass etching → sepia ink on transparency + draw-time map
# ─────────────────────────────────────────────────────────────────
k = load("khyber-pass-sketch.jpg")
r, g, b = k[..., 0], k[..., 1], k[..., 2]
chroma = (r + b) / 2 - g            # purple ink; the baked-in checkerboard is neutral grey
dark = 1 - (r + g + b) / 3
alpha = np.clip((chroma - 0.035) / 0.25, 0, 1) * 0.75 + np.clip((dark - 0.18) / 0.55, 0, 1) * 0.45
alpha = np.where(chroma < 0.02, 0, alpha)
alpha = np.clip(alpha, 0, 1) ** 0.9
alpha[alpha < 0.06] = 0

SCALE = 1.4
KW, KH = int(k.shape[1] * SCALE), int(k.shape[0] * SCALE)
# crop empty top of the sheet
rows = np.where(alpha.max(1) > 0.2)[0]
top, bot = max(rows.min() - 6, 0), min(rows.max() + 6, k.shape[0])
alpha = alpha[top:bot]
a_img = Image.fromarray((alpha * 255).astype(np.uint8), "L").resize((KW, int((bot - top) * SCALE)), Image.LANCZOS)
a_img = a_img.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
A = np.asarray(a_img).astype(np.float32) / 255
KH = A.shape[0]
ink = np.zeros((KH, KW, 4), np.uint8)
ink[..., 0], ink[..., 1], ink[..., 2] = 0x3A, 0x2A, 0x1A
ink[..., 3] = (A * 255).astype(np.uint8)
Image.fromarray(ink, "RGBA").save(OUT / "khyber-ink.png", optimize=True)

# draw-time field (in source pixel space, then resized)
sh, sw = alpha.shape
yy, xx = np.mgrid[0:sh, 0:sw].astype(np.float32)
yy_src = yy + top  # coordinates in the original 736px image

# gate silhouette (left tower, right tower, arch span) in original coordinates
def rect(x0, y0, x1, y1):
    return (xx >= x0) & (xx <= x1) & (yy_src >= y0) & (yy_src <= y1)

gate = rect(15, 212, 200, 505) | rect(350, 215, 500, 492) | rect(185, 252, 405, 380)
gate_edge = gate & ~ndi.binary_erosion(gate, iterations=7)
gate_inner = gate & ~gate_edge
fore = ~gate & (yy_src > 430)
mount = ~gate & ~fore

# 1) outlines: traced around each tower / arch perimeter
ang_l = (np.arctan2(yy_src - 360, xx - 107) / np.pi + 1) / 2
ang_r = (np.arctan2(yy_src - 355, xx - 425) / np.pi + 1) / 2
t_edge = np.where(xx < 270, ang_l * 0.16, 0.06 + ang_r * 0.16)
t_edge = np.where(rect(185, 252, 405, 380) & ~rect(15, 212, 200, 505) & ~rect(350, 215, 500, 492),
                  0.10 + (xx - 185) / 220 * 0.12, t_edge)

# hatch banding: strokes are bands perpendicular to the hatching direction
def strokes(angle_deg, width, jitter):
    a = np.radians(angle_deg)
    across = xx * np.cos(a) + yy_src * np.sin(a)
    along = -xx * np.sin(a) + yy_src * np.cos(a)
    band = np.floor(across / width)
    h = np.modf(np.sin(band * 12.9898 + 4.1) * 43758.5453)[0]
    h = np.abs(h)
    return h * jitter + (np.modf(along / 60)[0] % 1) * 0.02

# 2) mountain ridges, sweeping left → right, ridge tops first
t_mount = 0.18 + (xx / sw) * 0.34 + (yy_src / 450) * 0.06 + strokes(-35, 5, 0.05)
# 3) masonry + cross-hatching on the gate
t_gate = 0.5 + ((xx + (yy_src - 200) * 0.6) / (sw + 300)) * 0.28 + strokes(55, 4, 0.06)
# 4) foreground terrain + lone figure, last
t_fore = 0.62 + (xx / sw) * 0.3 + strokes(10, 4, 0.06)
figure = rect(270, 450, 295, 495)
t_fore = np.where(figure, 0.9 + (yy_src - 450) / 45 * 0.06, t_fore)

T = np.where(gate_edge, t_edge, np.where(gate_inner, t_gate, np.where(fore, t_fore, t_mount)))
T = np.clip(T + (rng.random(T.shape).astype(np.float32) - 0.5) * 0.012, 0, 0.985)
t_img = Image.fromarray((T * 255).astype(np.uint8), "L").resize((KW, KH), Image.NEAREST)
t_img.save(OUT / "khyber-time.png", optimize=True)
print("khyber", KW, KH)

# ─────────────────────────────────────────────────────────────────
# 5. Union Jack brush flag → colour ink on transparency + paint-time map
# ─────────────────────────────────────────────────────────────────
f = load("union-jack.jpg")
FW = 900
fh, fw = f.shape[:2]
FH = int(round(fh * FW / fw))
f = np.asarray(Image.fromarray((f * 255).astype(np.uint8)).resize((FW, FH), Image.LANCZOS)).astype(np.float32) / 255
r, g, b = f[..., 0], f[..., 1], f[..., 2]
# paint coverage = distance from the white paper
cover = np.clip((1 - f.min(-1) - 0.08) / 0.45, 0, 1)
cover[cover < 0.05] = 0
red = (r > b + 0.15) & (cover > 0)
blue = (b > r + 0.05) & (cover > 0)
rgba = np.zeros((FH, FW, 4), np.uint8)
# un-premultiply against white so the colour stays saturated at soft edges
safe = np.maximum(cover, 1e-3)[..., None]
col = np.clip((f - (1 - cover[..., None])) / safe, 0, 1)
rgba[..., :3] = (col * 255).astype(np.uint8)
rgba[..., 3] = (cover * 255).astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(OUT / "union-jack-ink.png", optimize=True)

yy, xx = np.mgrid[0:FH, 0:FW].astype(np.float32)
sx, sy = FW / 1200, FH / 798  # reference-space scale

def band_jitter(coord, width, amt, seed):
    band = np.floor(coord / width)
    return np.abs(np.modf(np.sin(band * 12.9898 + seed) * 43758.5453)[0]) * amt

cross_h = (yy > 325 * sy) & (yy < 440 * sy)
cross_v = (xx > 540 * sx) & (xx < 655 * sx)
cross = red & (cross_h | cross_v)
diag = red & ~cross

# 1) blue fields: horizontal brush strokes sweeping left → right
t_blue = 0.0 + (xx / FW) * 0.38 + band_jitter(yy, 7, 0.1, 1.3)
# 2) red diagonals (saltire): brushed along their own direction, from the centre outward
dx, dy = (xx - FW / 2) / FW, (yy - FH / 2) / FH
t_diag = 0.42 + np.hypot(dx, dy) * 0.42 + band_jitter(xx + yy * np.sign(dx * dy + 1e-6), 6, 0.06, 2.1)
# 3) St George's cross: horizontal bar left → right, then the vertical bar top → bottom
t_ch = 0.62 + (xx / FW) * 0.24 + band_jitter(yy, 6, 0.04, 3.7)
t_cv = 0.76 + (yy / FH) * 0.2 + band_jitter(xx, 6, 0.04, 5.9)
T = np.where(blue, t_blue, 0.5)
T = np.where(diag, t_diag, T)
T = np.where(cross & cross_h & ~cross_v, t_ch, T)
T = np.where(cross & cross_v, np.minimum(t_cv, np.where(cross_h, t_ch, 1)), T)
T = np.clip(T + (rng.random(T.shape).astype(np.float32) - 0.5) * 0.01, 0, 0.985)
Image.fromarray((T * 255).astype(np.uint8), "L").save(OUT / "union-jack-time.png", optimize=True)
print("union jack", FW, FH)

# ─────────────────────────────────────────────────────────────────
# 6. Static relief for devices without WebGL (cut-out colour map)
# ─────────────────────────────────────────────────────────────────
alb = np.asarray(Image.open(OUT / "terrain-albedo.jpg").convert("RGB"))
msk = np.asarray(Image.open(OUT / "terrain-data.png").convert("RGB"))[..., 2]
ys, xs = np.where(msk > 127)
crop = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
rgba = np.dstack([alb[crop], msk[crop]])
Image.fromarray(rgba, "RGBA").save(OUT / "terrain-fallback.webp", quality=82, method=6)
print("fallback", rgba.shape[1], rgba.shape[0])
