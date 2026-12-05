#!/usr/bin/env python3
"""Generate the 1200x630 social preview card (no external image services)."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "assets" / "img" / "og-card.png"
DARK = (13, 22, 34)
PANEL = (23, 38, 56)
STEEL = (154, 200, 239)
WHITE = (245, 249, 252)
MUTED = (188, 206, 223)
RULE = (61, 86, 110)
FONT_PATHS = {
    "mono": (
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/Library/Fonts/Courier New.ttf",
        "C:/Windows/Fonts/cour.ttf",
    ),
    "sans": (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/Library/Fonts/Arial.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ),
    "bold": (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/Library/Fonts/Arial Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ),
}


def load_font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    for path in FONT_PATHS[kind]:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


img = Image.new("RGB", (1200, 630), DARK)
draw = ImageDraw.Draw(img)

# Subtle grid dots, matching the site's pipeline diagram.
for x in range(28, 1200, 28):
    for y in range(28, 630, 28):
        draw.ellipse((x, y, x + 2, y + 2), fill=(36, 58, 78))

draw.rectangle((32, 32, 1168, 598), outline=RULE, width=2)

font_eyebrow = load_font("mono", 25)
font_name = load_font("bold", 62)
font_role = load_font("sans", 29)
font_small = load_font("mono", 20)

draw.text((78, 96), "DEVELOPER / DATA ENGINEER", font=font_eyebrow, fill=STEEL)
draw.text((76, 148), "Al Francis Gabriel", font=font_name, fill=WHITE)
draw.text((76, 222), "Bolima", font=font_name, fill=WHITE)
draw.text((80, 318), "Data platforms  ·  ETL  ·  quality gates", font=font_role, fill=MUTED)
draw.text((80, 364), "Public demos and decision log.", font=font_role, fill=MUTED)
draw.text((80, 520), "stubborndeveloper.top", font=font_small, fill=STEEL)

# Pipeline motif: three sources -> validate -> curated table.
panel = (760, 150, 1110, 470)
draw.rounded_rectangle(panel, radius=14, fill=PANEL, outline=RULE, width=2)
font_tiny = load_font("mono", 17)
draw.text((786, 178), "INGEST  >  VALIDATE  >  PUBLISH", font=font_tiny, fill=STEEL)

for y in (240, 300, 360):
    draw.rounded_rectangle((790, y, 848, y + 38), radius=6, fill=PANEL, outline=STEEL, width=2)
    draw.line((800, y + 12, 838, y + 12), fill=MUTED, width=2)
    draw.line((800, y + 25, 828, y + 25), fill=MUTED, width=2)
    draw.line((848, y + 19, 900, 299), fill=STEEL, width=2)

draw.polygon([(900, 270), (934, 299), (900, 328), (866, 299)], fill=STEEL)
draw.line((934, 299, 980, 299), fill=STEEL, width=2)
draw.rounded_rectangle((980, 248, 1080, 350), radius=6, fill=PANEL, outline=STEEL, width=2)
for y in (274, 299, 324):
    draw.line((996, y, 1064, y), fill=STEEL, width=2)
font_caption = load_font("sans", 19)
draw.text((790, 420), "synthetic data · in-browser", font=font_caption, fill=MUTED)

OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT, "PNG", optimize=True)
print(f"wrote {OUT} ({img.width}x{img.height})")
