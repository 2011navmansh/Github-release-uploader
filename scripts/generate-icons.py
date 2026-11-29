"""Compose the Windows icon set from the rendered GitHub mark."""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src-tauri", "icons")
MARK = os.path.join(ROOT, "scripts", "github-mark.png")
os.makedirs(OUT, exist_ok=True)

S = 512
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# Same blue tile construction as Kaggle Uploader.
d.rounded_rectangle((16, 16, S - 16, S - 16), radius=108, fill=(37, 99, 235, 255))
d.rounded_rectangle((16, 16, S - 16, S - 16), radius=108, outline=(255, 255, 255, 48), width=3)
d.rounded_rectangle((34, 30, S - 34, S // 2), radius=108, fill=(255, 255, 255, 16))

mark = Image.open(MARK).convert("RGBA").resize((276, 276), Image.Resampling.LANCZOS)
img.alpha_composite(mark, ((S - 276) // 2, (S - 276) // 2 - 6))

# Small upload badge in the corner, matching the sibling app.
d = ImageDraw.Draw(img)
c = (S - 118, S - 118)
d.ellipse((c[0] - 42, c[1] - 42, c[0] + 42, c[1] + 42), fill=(255, 255, 255, 255))
d.line([(c[0], c[1] + 16), (c[0], c[1] - 14)], fill=(37, 99, 235, 255), width=11)
d.line([(c[0] - 15, c[1] + 1), (c[0], c[1] - 14), (c[0] + 15, c[1] + 1)], fill=(37, 99, 235, 255), width=11)

for size, name in [(32, "32x32.png"), (128, "128x128.png"), (256, "128x128@2x.png"), (512, "icon.png")]:
    img.resize((size, size), Image.Resampling.LANCZOS).save(os.path.join(OUT, name))

img.resize((256, 256), Image.Resampling.LANCZOS).save(
    os.path.join(OUT, "icon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
)
print("Generated:", ", ".join(sorted(os.listdir(OUT))))
