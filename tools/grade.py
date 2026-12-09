"""Grade and crop the homepage photos so mixed sources read as one shoot.

Usage: python3 -I tools/grade.py <originals-dir> <out-dir>
Pillow only (no numpy). Originals come from tools/fetch-photos.sh.

Grade: slightly warm, saturation about -12%, blues calmed further, greens nudged
toward olive, blacks lifted to about #1A1F1C, highlights rolled off.
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageChops

# source file -> (output name, crop box as fractions (left, top, right, bottom))
PHOTOS = {
    "pexels-7601179.jpg": ("home-lawn", (0.00, 0.00, 1.00, 1.00)),
    "pexels-31096876.jpg": ("live-oaks", (0.00, 0.08, 1.00, 0.92)),
    "pexels-12164798.jpg": ("process", (0.36, 0.00, 0.89, 1.00)),
    "pexels-8109514.jpg": ("porch", (0.20, 0.02, 0.76, 1.00)),
    # Service cards, all 4:3
    "flickr-install-07.jpg": ("svc-repair", (0.13, 0.00, 0.88, 1.00)),
    "commons-install-clay.jpg": ("svc-new", (0.00, 0.00, 1.00, 1.00)),
    "pexels-37627673.jpg": ("svc-field", (0.05, 0.00, 0.80, 1.00)),
    "commons-risers.jpg": ("svc-aerobic", (0.00, 0.00, 1.00, 1.00)),
    "commons-pump-riser.jpg": ("svc-pump", (0.00, 0.00, 1.00, 1.00)),
    "commons-lids.jpg": ("svc-lids", (0.03, 0.00, 0.72, 1.00)),
}


def lut(fn):
    return [max(0, min(255, round(fn(v)))) for v in range(256)]


def grade(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")

    # Hue-selective work in HSV: olive greens, calmer blues.
    h, s, v = im.convert("HSV").split()
    # Pillow hue is 0-255. Green ~ 60-110, blue ~ 130-175.
    h = h.point(lut(lambda x: x - 5 if 60 <= x <= 110 else x))
    blue_mask = h.point(lut(lambda x: 255 if 125 <= x <= 180 else 0))
    s_calm = s.point(lut(lambda x: x * 0.62))
    s = Image.composite(s_calm, s, blue_mask)
    im = Image.merge("HSV", (h, s, v)).convert("RGB")

    # Global saturation and a touch less contrast.
    im = ImageEnhance.Color(im).enhance(0.88)
    im = ImageEnhance.Contrast(im).enhance(0.95)

    # Warmth, lifted blacks (toward #1A1F1C), rolled-off highlights.
    r, g, b = im.split()
    def tone(lo, warm):
        return lut(lambda x: lo + (x * warm) * (243 - lo) / 255)
    r = r.point(tone(26, 1.025))
    g = g.point(tone(31, 1.0))
    b = b.point(tone(28, 0.965))
    return Image.merge("RGB", (r, g, b))


def main(src: str, out: str) -> None:
    src_dir, out_dir = Path(src), Path(out)
    out_dir.mkdir(parents=True, exist_ok=True)
    for src_name, (name, (l, t, r, b)) in PHOTOS.items():
        im = Image.open(src_dir / src_name)
        w, h = im.size
        im = im.crop((round(l * w), round(t * h), round(r * w), round(b * h)))
        im = grade(im)
        target = out_dir / f"{name}.jpg"
        im.save(target, quality=92, optimize=True, progressive=True)
        print(f"{target.name}: {im.size[0]}x{im.size[1]}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
