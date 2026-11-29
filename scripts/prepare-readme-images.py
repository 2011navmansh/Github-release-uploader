"""Create the README logo banner and cropped activity-table screenshots."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "images")
os.makedirs(OUT, exist_ok=True)

# --- Logo banner -----------------------------------------------------------
W, H = 1200, 280
img = Image.new("RGB", (W, H), (247, 248, 250))
d = ImageDraw.Draw(img)
d.rounded_rectangle((0, 0, W - 1, H - 1), radius=24, outline=(229, 231, 235), width=2)

mark = Image.open(os.path.join(ROOT, "src-tauri", "icons", "icon.png")).convert("RGBA").resize((150, 150), Image.Resampling.LANCZOS)
img.paste(mark, (56, (H - 150) // 2), mark)

try:
    f_title = ImageFont.truetype(r"C:\Windows\Fonts\seguisb.ttf", 66)
    f_sub = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", 28)
    f_credit = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", 22)
except OSError:
    f_title = ImageFont.load_default(size=66)
    f_sub = ImageFont.load_default(size=28)
    f_credit = ImageFont.load_default(size=22)

d.text((246, 62), "Release Uploader", font=f_title, fill=(24, 24, 27))
d.text((248, 148), "Publish GitHub Releases from the desktop", font=f_sub, fill=(113, 113, 122))
d.text((248, 198), "Developer / Credit: Navmansh sen", font=f_credit, fill=(37, 99, 235))
img.save(os.path.join(OUT, "logo.png"))

# --- Activity-table crops --------------------------------------------------
for theme in ("dark", "light"):
    source = os.path.join(OUT, f"dashboard-{theme}.png")
    if not os.path.exists(source):
        continue
    dash = Image.open(source)
    left, top, right, bottom = 255, 660, dash.width - 8, dash.height
    dash.crop((left, top, right, bottom)).save(os.path.join(OUT, f"uploads-table-{theme}.png"))

print("Prepared logo.png and activity-table crops")
