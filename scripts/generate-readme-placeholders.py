"""Create placeholder screenshots referenced by README.md.

Replace any PNG in docs/images/ with a real screenshot of the matching screen.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "images")
os.makedirs(OUT, exist_ok=True)

SCREENS = [
    ("login", "Login / First run"),
    ("drag-overlay", "Drag & drop overlay"),
    ("setup-modal", "Release setup modal"),
    ("dashboard", "Dashboard"),
    ("uploads-table", "Uploads activity table"),
    ("releases", "Releases manager"),
    ("repos-auth", "Repositories & auth"),
    ("logs", "Transfer logs"),
    ("bandwidth", "Bandwidth settings"),
    ("settings", "Account & settings"),
]

WIDTH, HEIGHT = 1280, 720
try:
    font_title = ImageFont.truetype(r"C:\Windows\Fonts\seguisb.ttf", 46)
    font_note = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", 22)
except OSError:
    font_title = ImageFont.load_default(size=46)
    font_note = ImageFont.load_default(size=22)

for name, label in SCREENS:
    img = Image.new("RGB", (WIDTH, HEIGHT), (16, 16, 19))
    draw = ImageDraw.Draw(img)
    draw.rectangle((0, 0, WIDTH - 1, HEIGHT - 1), outline=(39, 39, 42), width=2)
    draw.rounded_rectangle((WIDTH // 2 - 280, HEIGHT // 2 - 90, WIDTH // 2 + 280, HEIGHT // 2 + 90), radius=18, fill=(24, 24, 28), outline=(59, 130, 246), width=2)
    title = f"Screenshot: {label}"
    box = draw.textbbox((0, 0), title, font=font_title)
    draw.text(((WIDTH - (box[2] - box[0])) / 2, HEIGHT / 2 - 62), title, font=font_title, fill=(250, 250, 250))
    note = "Replace this file with a real screenshot"
    box = draw.textbbox((0, 0), note, font=font_note)
    draw.text(((WIDTH - (box[2] - box[0])) / 2, HEIGHT / 2 + 20), note, font=font_note, fill=(161, 161, 170))
    img.save(os.path.join(OUT, f"{name}.png"))

print("Placeholders:", ", ".join(name for name, _ in SCREENS))
