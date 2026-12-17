#!/usr/bin/env python3
"""Draw the original sample images used by the demo closet.

Every image is drawn here from simple shapes (no photos, no third-party art):
closet garments, "should I buy this?" products, two flat-lay inspiration boards
(no people) and a mannequin used only by mock try-ons.

Run: python3 scripts/draw_samples.py  (needs Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "samples"
BG = (246, 243, 238)
W, H = 480, 560


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


def canvas(w=W, h=H):
    img = Image.new("RGB", (w, h), BG)
    return img, ImageDraw.Draw(img)


# ---------- garment shapes (drawn into a box) ----------

def tee(d, c, ox=0, oy=0, s=1.0, sleeve="short", stripes=None, neck="crew"):
    p = lambda x, y: (ox + x * s, oy + y * s)
    sl = 150 if sleeve == "short" else 330
    body = [p(150, 90), p(330, 90), p(420, 140), p(450, sl), p(380, sl + 20), p(360, 190), p(360, 470), p(120, 470), p(120, 190), p(100, sl + 20), p(30, sl), p(60, 140)]
    d.polygon(body, fill=c, outline=shade(c, 0.75))
    if stripes:
        for y in range(120, 470, 28):
            d.rectangle([p(122, y), p(358, y + 10)], fill=stripes)
    if neck == "crew":
        d.chord([p(195, 60), p(285, 125)], 0, 180, fill=BG)
    else:
        d.polygon([p(195, 90), p(240, 160), p(285, 90)], fill=BG)


def knit(d, c, ox=0, oy=0, s=1.0, cardigan=False):
    tee(d, c, ox, oy, s, sleeve="long")
    p = lambda x, y: (ox + x * s, oy + y * s)
    for y in range(445, 470, 8):
        d.line([p(122, y), p(358, y)], fill=shade(c, 0.85), width=2)
    for x in range(140, 350, 24):
        d.line([p(x, 140), p(x, 440)], fill=shade(c, 0.92), width=2)
    if cardigan:
        d.line([p(240, 100), p(240, 470)], fill=shade(c, 0.6), width=int(4 * s))
        for y in range(170, 460, 60):
            d.ellipse([p(247, y), p(259, y + 12)], fill=shade(c, 0.5))


def trousers(d, c, ox=0, oy=0, s=1.0, wide=False, seams=False):
    p = lambda x, y: (ox + x * s, oy + y * s)
    flare = 40 if wide else 0
    d.polygon([p(140, 60), p(340, 60), p(360 + flare, 500), p(255, 500), p(240, 180), p(225, 500), p(120 - flare, 500)], fill=c, outline=shade(c, 0.75))
    d.rectangle([p(140, 60), p(340, 85)], fill=shade(c, 0.85))
    if seams:
        d.line([p(170, 90), p(150, 500)], fill=shade(c, 1.25), width=2)
        d.line([p(310, 90), p(330, 500)], fill=shade(c, 1.25), width=2)
        d.arc([p(150, 85), p(210, 140)], 0, 180, fill=shade(c, 1.3), width=2)


def skirt(d, c, ox=0, oy=0, s=1.0, spots=None):
    p = lambda x, y: (ox + x * s, oy + y * s)
    d.polygon([p(160, 70), p(320, 70), p(390, 470), p(90, 470)], fill=c, outline=shade(c, 0.75))
    d.rectangle([p(160, 70), p(320, 95)], fill=shade(c, 0.8))
    if spots:
        for i, (x, y) in enumerate([(150, 200), (250, 160), (300, 300), (190, 380), (330, 420), (130, 430), (240, 270)]):
            d.ellipse([p(x, y), p(x + 26 - (i % 3) * 5, y + 20)], fill=spots)


def dress(d, c, ox=0, oy=0, s=1.0, flowers=None):
    p = lambda x, y: (ox + x * s, oy + y * s)
    d.polygon([p(185, 40), p(295, 40), p(310, 200), p(400, 510), p(80, 510), p(170, 200)], fill=c, outline=shade(c, 0.75))
    d.line([p(195, 40), p(185, 10)], fill=shade(c, 0.6), width=3)
    d.line([p(285, 40), p(295, 10)], fill=shade(c, 0.6), width=3)
    if flowers:
        for (x, y) in [(150, 300), (240, 250), (300, 380), (200, 430), (330, 470), (250, 120), (130, 470)]:
            for dx, dy in [(-9, 0), (9, 0), (0, -9), (0, 9)]:
                d.ellipse([p(x + dx - 7, y + dy - 7), p(x + dx + 7, y + dy + 7)], fill=flowers)
            d.ellipse([p(x - 5, y - 5), p(x + 5, y + 5)], fill=(240, 210, 90))


def coat(d, c, ox=0, oy=0, s=1.0, blazer=False, denim=False):
    p = lambda x, y: (ox + x * s, oy + y * s)
    bottom = 380 if (blazer or denim) else 520
    d.polygon([p(150, 50), p(330, 50), p(420, 110), p(450, 420), p(390, 430), p(370, 180), p(370, bottom), p(110, bottom), p(110, 180), p(90, 430), p(30, 420), p(60, 110)], fill=c, outline=shade(c, 0.7))
    d.polygon([p(190, 50), p(240, 200), p(290, 50)], fill=shade(c, 0.8))
    d.line([p(240, 200), p(240, bottom)], fill=shade(c, 0.6), width=3)
    for y in range(230, bottom - 20, 70):
        d.ellipse([p(250, y), p(264, y + 14)], fill=shade(c, 0.45))
    if denim:
        d.line([p(110, 220), p(370, 220)], fill=shade(c, 1.3), width=2)
        d.rectangle([p(140, 240), p(200, 290)], outline=shade(c, 1.3), width=2)
        d.rectangle([p(280, 240), p(340, 290)], outline=shade(c, 1.3), width=2)


def shoes(d, c, ox=0, oy=0, s=1.0, kind="trainer"):
    p = lambda x, y: (ox + x * s, oy + y * s)
    for dx in (0, 200):
        if kind == "boot":
            d.polygon([p(60 + dx, 120), p(150 + dx, 120), p(150 + dx, 330), p(220 + dx, 360), p(220 + dx, 400), p(60 + dx, 400)], fill=c, outline=shade(c, 0.7))
        elif kind == "heel":
            d.polygon([p(40 + dx, 300), p(200 + dx, 250), p(220 + dx, 300), p(190 + dx, 310), p(80 + dx, 340)], fill=c, outline=shade(c, 0.7))
            d.rectangle([p(185 + dx, 300), p(197 + dx, 400)], fill=shade(c, 0.7))
        else:
            d.rounded_rectangle([p(40 + dx, 250), p(220 + dx, 360)], radius=int(40 * s), fill=c, outline=shade(c, 0.7))
            sole = (250, 250, 250) if kind == "trainer" else shade(c, 0.6)
            d.rectangle([p(40 + dx, 340), p(220 + dx, 370)], fill=sole)
            if kind == "trainer":
                for x in range(80, 180, 25):
                    d.line([p(x + dx, 265), p(x + 15 + dx, 300)], fill=shade(c, 0.7), width=3)
            if kind == "loafer":
                d.rectangle([p(90 + dx, 270), p(170 + dx, 290)], fill=shade(c, 0.7))


def bag(d, c, ox=0, oy=0, s=1.0):
    p = lambda x, y: (ox + x * s, oy + y * s)
    d.arc([p(150, 80), p(330, 300)], 180, 360, fill=shade(c, 0.7), width=int(12 * s))
    d.rounded_rectangle([p(90, 190), p(390, 470)], radius=int(20 * s), fill=c, outline=shade(c, 0.7))


DRAW = {
    "tee": tee, "knit": knit, "cardigan": lambda d, c, **k: knit(d, c, cardigan=True, **k), "trousers": trousers, "skirt": skirt,
    "dress": dress, "coat": coat, "shoes": shoes, "bag": bag,
}

CLOSET = [
    ("white-tee", "tee", "#f8f8f6", {}),
    ("breton-top", "tee", "#f4f1e8", {"sleeve": "long", "stripes": hexrgb("#1f2a44")}),
    ("cream-knit", "knit", "#efe3c8", {}),
    ("black-top", "tee", "#1b1b1b", {"neck": "v"}),
    ("sage-blouse", "tee", "#9caf88", {"sleeve": "long", "neck": "v"}),
    ("pink-party-top", "tee", "#e88ab0", {"neck": "v"}),
    ("blue-jeans", "trousers", "#4a6b8f", {"seams": True}),
    ("black-trousers", "trousers", "#1f1f1f", {}),
    ("beige-chinos", "trousers", "#d8c3a0", {}),
    ("black-midi-skirt", "skirt", "#1b1b1b", {}),
    ("black-slip-dress", "dress", "#151515", {}),
    ("floral-midi-dress", "dress", "#1f2a44", {"flowers": hexrgb("#f2c4c8")}),
    ("camel-coat", "coat", "#c19a6b", {}),
    ("denim-jacket", "coat", "#5a7ca3", {"denim": True}),
    ("black-blazer", "coat", "#222222", {"blazer": True}),
    ("white-trainers", "shoes", "#f5f5f5", {"kind": "trainer"}),
    ("black-boots", "shoes", "#1b1b1b", {"kind": "boot"}),
    ("brown-loafers", "shoes", "#6f4a2f", {"kind": "loafer"}),
    ("black-heels", "shoes", "#141414", {"kind": "heel"}),
    ("tan-tote", "bag", "#b5895a", {}),
]

SHOP = [
    ("shop-rust-cardigan", "cardigan", "#b5532a", {}),
    ("shop-leopard-skirt", "skirt", "#c79a5b", {"spots": hexrgb("#3f2a1d")}),
    ("shop-white-trainers", "shoes", "#f7f7f7", {"kind": "trainer"}),
    ("shop-burgundy-coat", "coat", "#6d1a2a", {}),
]


def draw_item(name, kind, colour, kw):
    img, d = canvas()
    DRAW[kind](d, hexrgb(colour), **kw)
    img.save(OUT / f"{name}.png", optimize=True)


def board(name, items, bg=(236, 230, 220)):
    """A flat-lay inspiration board: garments arranged on a surface, no people."""
    img = Image.new("RGB", (900, 1100), bg)
    d = ImageDraw.Draw(img)
    for kind, colour, ox, oy, s, kw in items:
        DRAW[kind](d, hexrgb(colour), ox=ox, oy=oy, s=s, **kw)
    img.save(OUT / f"{name}.png", optimize=True)


def mannequin():
    """Mock-mode stand-in only. Real try-ons need your own photo."""
    img = Image.new("RGB", (480, 720), (232, 228, 222))
    d = ImageDraw.Draw(img)
    skin = (205, 190, 175)
    d.ellipse([195, 40, 285, 140], fill=skin)
    d.rectangle([225, 135, 255, 170], fill=skin)
    d.polygon([(150, 170), (330, 170), (350, 420), (130, 420)], fill=(215, 205, 195))
    d.rectangle([150, 420, 225, 690], fill=(215, 205, 195))
    d.rectangle([255, 420, 330, 690], fill=(215, 205, 195))
    d.polygon([(150, 175), (110, 420), (130, 425), (165, 230)], fill=skin)
    d.polygon([(330, 175), (370, 420), (350, 425), (315, 230)], fill=skin)
    d.rectangle([160, 690, 330, 705], fill=(120, 110, 100))
    img.save(OUT / "sample-model.png", optimize=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for item in CLOSET + SHOP:
        draw_item(*item)
    board("inspo-autumn-layers", [
        ("coat", "#c19a6b", 30, 40, 0.9, {}),
        ("knit", "#efe3c8", 470, 30, 0.8, {}),
        ("trousers", "#4a6b8f", 480, 480, 0.85, {"seams": True}),
        ("shoes", "#3f2a1d", 40, 640, 0.9, {"kind": "boot"}),
        ("bag", "#6d1a2a", 60, 560, 0.5, {}),
    ])
    board("inspo-street-tailoring", [
        ("coat", "#222222", 20, 30, 0.95, {"blazer": True}),
        ("tee", "#f8f8f6", 480, 40, 0.8, {}),
        ("trousers", "#36454f", 470, 470, 0.9, {"wide": True}),
        ("shoes", "#f5f5f5", 30, 640, 0.9, {"kind": "trainer"}),
    ], bg=(225, 225, 228))
    mannequin()
    print(f"Wrote samples to {OUT}")


if __name__ == "__main__":
    main()
