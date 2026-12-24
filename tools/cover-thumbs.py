"""Make the small covers the Blue Spot list shows (bluespot.html, js/insights.js).

    python tools/cover-thumbs.py

reads the originals and writes a 360px wide WebP into a thumb/ folder beside
each one. The originals are never changed.

    files/reports/2026-W44.jpg       -> files/reports/thumb/2026-W44.webp
    files/industry/industry-01.jpg   -> files/industry/thumb/industry-01.webp
    files/cardnews/2026-W44/01.jpg   -> files/cardnews/2026-W44/thumb/01.webp  (first slide only)

Run it after adding or replacing a cover. Every small cover is made again, so a
replaced original never keeps its old one; unchanged covers come out the same.
A cover without a small one still shows: the page falls back to the original.

Needs Pillow:  pip install pillow
"""
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow가 필요합니다:  pip install pillow")

WIDTH = 360  # px; list covers are at most 190px wide, so this stays sharp on phones
QUALITY = 78
FILES = Path(__file__).resolve().parent.parent / "files"


def originals() -> list[Path]:
    covers = [*(FILES / "reports").glob("*.jpg"), *(FILES / "industry").glob("*.jpg")]
    first_slides = [p for p in (FILES / "cardnews").glob("*/01.*") if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]
    return sorted(covers + first_slides)


def main() -> None:
    before = after = changed = 0
    paths = originals()
    for src in paths:
        out = src.parent / "thumb" / (src.stem + ".webp")
        out.parent.mkdir(exist_ok=True)
        old = out.read_bytes() if out.exists() else b""
        with Image.open(src) as im:
            im = im.convert("RGB")
            im.thumbnail((WIDTH, WIDTH * 4), Image.LANCZOS)
            im.save(out, "WEBP", quality=QUALITY, method=6)
        changed += out.read_bytes() != old
        before += src.stat().st_size
        after += out.stat().st_size
    print(f"표지 {len(paths)}장: 원본 {before / 1e6:.1f}MB, 줄인 표지 {after / 1e6:.2f}MB, 새로 만들거나 바뀐 것 {changed}장")


if __name__ == "__main__":
    main()
