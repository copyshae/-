#!/usr/bin/env python3
"""產生天圓文化歌曲 PWA 圖示。"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "tianyuan-songs"

BG_TOP = (255, 248, 236)
BG_BOT = (232, 196, 140)
ACCENT = (140, 62, 18)
ACCENT2 = (196, 110, 32)
WHITE = (255, 255, 255)


def lerp(a: int, b: int, t: float) -> int:
    return int(a + (b - a) * t)


def draw_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(size - 1, 1)
        col = (
            lerp(BG_TOP[0], BG_BOT[0], t),
            lerp(BG_TOP[1], BG_BOT[1], t),
            lerp(BG_TOP[2], BG_BOT[2], t),
            255,
        )
        draw.line([(0, y), (size, y)], fill=col)

    pad = size * 0.06
    draw.rounded_rectangle(
        [pad, pad, size - pad, size - pad],
        radius=size * 0.18,
        fill=(255, 250, 242, 255),
        outline=ACCENT,
        width=max(2, size // 96),
    )

    cx = cy = size / 2
    r = size * 0.28
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=ACCENT, width=max(3, size // 42))
    r2 = size * 0.18
    draw.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=ACCENT2, width=max(2, size // 64))

    # 音符
    note_x = cx + size * 0.02
    note_y = cy + size * 0.08
    head_r = size * 0.055
    draw.ellipse(
        [note_x - head_r, note_y - head_r * 0.7, note_x + head_r, note_y + head_r * 0.7],
        fill=ACCENT,
    )
    stem_x = note_x + head_r * 0.85
    draw.rectangle(
        [stem_x, note_y - size * 0.20, stem_x + max(3, size // 48), note_y],
        fill=ACCENT,
    )
    draw.polygon(
        [
            (stem_x, note_y - size * 0.20),
            (stem_x + size * 0.12, note_y - size * 0.14),
            (stem_x + size * 0.12, note_y - size * 0.08),
            (stem_x, note_y - size * 0.14),
        ],
        fill=ACCENT2,
    )
    return img


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    for size, name in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "icon-180.png")):
        path = OUT / name
        draw_icon(size).convert("RGB").save(path, optimize=True)
        print(f"Wrote {path}")
    apple = OUT / "apple-touch-icon.png"
    apple.write_bytes((OUT / "icon-180.png").read_bytes())
    print(f"Wrote {apple}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
