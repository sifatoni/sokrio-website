"""Make the default social-share picture (1200x630) and a square logo (512x512) for search engines.
   python tools/make_share_images.py      -> site/images/og/sokrio-share.png, site/images/og/sokrio-logo.png
The Sokrio mark is drawn from the same shapes as the site's favicon (two rounded parallelograms)."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "site", "images", "og")
os.makedirs(OUT, exist_ok=True)
FONTS = "C:/Windows/Fonts/"


def font(names, size):
    for n in names:
        for p in (FONTS + n, "/usr/share/fonts/truetype/dejavu/" + n):
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default()


BOLD = ["segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"]
SEMI = ["seguisb.ttf", "segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"]

# favicon shapes (viewBox 12 -2 24 32), corners approximated
import math


def arc(cx, cy, r, a0, a1, n=10):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


SHAPE1 = [(30.3, 7.5), (18.6, 19.2), (14.9, 15.5), (14.5, 14.0), (17.2, 3.9), (18.3, 2.8), (28.4, 0.1), (29.9, 0.5)] + arc(26.95, 4.2, 4.7, -44.6, 44.6)
SHAPE2 = [(17.7, 21.3), (29.4, 9.6), (33.1, 13.3), (33.5, 14.8), (30.8, 24.9), (29.7, 26.0), (19.5, 28.7), (18.0, 28.3)] + arc(21.05, 24.6, 4.7, 135.4, 224.6)


def draw_mark(img, x, y, h):
    """mark of height h (px) with its top-left at x,y; drawn 4x and scaled down for smooth edges"""
    s = 4
    k = h * s / 30.0
    w = int(26 * k) + 4
    layer = Image.new("RGBA", (w, int(h * s) + 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for pts, col in ((SHAPE1, (0, 177, 201, 255)), (SHAPE2, (0, 109, 167, 255))):
        d.polygon([((px - 12) * k, (py + 0.5) * k) for px, py in pts], fill=col)
    layer = layer.resize((w // s, layer.height // s), Image.LANCZOS)
    img.alpha_composite(layer, (int(x), int(y)))
    return layer.width


# ---------- share picture 1200x630
W, H = 1200, 630
img = Image.new("RGBA", (W, H))
px = img.load()
for yy in range(H):
    for xx in range(W):
        t = (xx / W) * 0.6 + (yy / H) * 0.4
        px[xx, yy] = (int(10 + 6 * t), int(16 + 26 * t), int(24 + 22 * t), 255)
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse((760, -220, 1420, 440), fill=(0, 177, 201, 70))
gd.ellipse((-260, 380, 420, 900), fill=(0, 109, 167, 60))
img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(120)))
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
for i in range(0, W, 48):          # faint grid (drawn on its own layer so it blends)
    od.line([(i, 0), (i, H)], fill=(255, 255, 255, 9))
for j in range(0, H, 48):
    od.line([(0, j), (W, j)], fill=(255, 255, 255, 9))
od.rounded_rectangle((80, 518, 300, 566), radius=24, fill=(255, 255, 255, 22), outline=(255, 255, 255, 70))
img.alpha_composite(ov)
d = ImageDraw.Draw(img)

mw = draw_mark(img, 80, 78, 64)
d.text((80 + mw + 18, 84), "Sokrio", font=font(BOLD, 46), fill=(255, 255, 255, 255))
d.text((80, 196), "DISTRIBUTION INTELLIGENCE", font=font(SEMI, 24), fill=(54, 214, 200, 255))
big = font(BOLD, 66)
d.text((80, 240), "Distribution is where the", font=big, fill=(255, 255, 255, 255))
d.text((80, 318), "sale actually happens.", font=big, fill=(94, 234, 212, 255))
d.text((80, 432), "Sales force automation  \u00b7  Distribution management  \u00b7  Executive intelligence",
       font=font(SEMI, 26), fill=(203, 213, 225, 255))
d.text((104, 527), "sokrio.com", font=font(SEMI, 25), fill=(255, 255, 255, 255))
img.convert("RGB").save(os.path.join(OUT, "sokrio-share.png"), optimize=True)

# ---------- square logo 512x512 (white background, as search engines prefer)
logo = Image.new("RGBA", (512, 512), (255, 255, 255, 255))
draw_mark(logo, 512 / 2 - 26 * 300 / 30 / 2, 106, 300)
logo.convert("RGB").save(os.path.join(OUT, "sokrio-logo.png"), optimize=True)
print("saved", OUT)
