"""Make the pictures the Blue Spot list shows (bluespot.html, js/insights.js).

    python tools/cover-thumbs.py

reads the original covers and cuts out the part with the photo or chart, as a
WebP in a pic/ folder beside them. The originals are never changed.

    files/reports/2026-W44.jpg      -> files/reports/pic/2026-W44.webp
    files/industry/industry-01.jpg  -> files/industry/pic/industry-01.webp

Report covers: the largest block that differs from the plain background. If no
such block is found, the whole cover is saved smaller instead, so a new cover
design still shows.

Industry covers: the band with the line that says what is measured and every bar
with its number, or the whole value chain map, always at full width and cut only
through blank rows. A chart cut
short says something else, so a cover laid out differently is kept whole.

When the item in js/insights-data.js has the name of its chart ("chart"), the
page writes that name above the picture, so it is left out of the picture.

Also names the industry items there that have no notice (investment notice),
and the industry reports that have no chart name.

Run it after adding or replacing a cover. Every picture is made again, so a
replaced original never keeps its old one; unchanged covers come out the same.
Nothing has to be cut by hand. If this step is forgotten, the page falls back
to the original cover.

Needs Pillow:  pip install pillow
"""
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageChops
except ImportError:
    sys.exit("Pillow가 필요합니다:  pip install pillow")

WIDTH = 900  # px, widest picture
QUALITY = 80
FILES = Path(__file__).resolve().parent.parent / "files"


def scene(im: Image.Image) -> Image.Image | None:
    """The photo or drawing on a report cover, or None if it cannot be found."""
    w, h = im.size
    band = im.crop((0, int(h * 0.02), w, int(h * 0.04)))
    background = max(band.getcolors(band.width * band.height))[1]
    r, g, b = ImageChops.difference(im, Image.new("RGB", im.size, background)).split()
    differs = ImageChops.add(ImageChops.add(r, g), b).point(lambda v: 255 if v > 22 else 0)

    # share of differing pixels in each row, on the left half where the picture sits
    rows = list(differs.crop((int(w * 0.09), 0, int(w * 0.55), h)).resize((1, h), Image.BOX).tobytes())
    best = start = None
    for y in range(int(h * 0.3), int(h * 0.9)):
        if rows[y] <= 255 * 0.55:
            start = None
            continue
        start = y if start is None else start
        if best is None or y - start > best[1] - best[0]:
            best = (start, y)
    if best is None or best[1] - best[0] < h * 0.15:
        return None

    top, bottom = best
    columns = list(differs.crop((0, top, w, bottom)).resize((w, 1), Image.BOX).tobytes())
    inside = [x for x, share in enumerate(columns) if share > 255 * 0.5]
    return im.crop((inside[0] + 2, top + 2, inside[-1] - 1, bottom - 1))


def runs(flags, start: int = 0) -> list[tuple[int, int]]:
    """Stretches of true values as (first, last + 1)."""
    out = []
    for i, on in enumerate([*flags, False]):
        if on and (not out or out[-1][1] is not None):
            out.append((i, None))
        elif not on and out and out[-1][1] is None:
            out[-1] = (out[-1][0], i)
    return [(a + start, b + start) for a, b in out]


def chart(im: Image.Image, name: str, named: bool = False) -> Image.Image | None:
    """The chart or map of an industry cover, or None if the layout is new.

    named: the page writes what is measured, so the picture starts at the first number.
    """
    w, h = im.size
    r, g, b = ImageChops.difference(im, Image.new("RGB", im.size, "white")).split()
    far = ImageChops.lighter(ImageChops.lighter(r, g), b)

    def share(level: int, left: float = 0, right: float = 1) -> list[float]:
        """Part of each row, from left to right, that is further from white than level."""
        mask = far.crop((int(w * left), 0, int(w * right), h)).point(lambda v: 255 if v > level else 0).convert("F")
        column = mask.resize((1, h), Image.BOX)
        return [column.getpixel((0, y)) / 255 for y in range(h)]

    ink = [part > 0.002 for part in share(12)]
    if name.startswith("map"):
        # the map is one tall pale box; its left margin has nothing else in it
        boxes = [(a, z) for a, z in runs(part > 0.5 for part in share(3, 0.074, 0.09)) if z - a > h * 0.2]
        if len(boxes) != 1:
            return None
        first, last = boxes[0]
        top, bottom = first - 6, last + 6
    else:
        # From top to bottom: what is measured, then a number and its bar for each
        # value, then small notes. Anything else is a layout this does not know.
        blocks = []
        for a, z in runs(ink):
            if blocks and a - blocks[-1][1] <= h * 0.004:  # dots and strokes of one line of text
                blocks[-1] = (blocks[-1][0], z)
            else:
                blocks.append((a, z))
        blocks = [(a, z) for a, z in blocks if z - a >= h * 0.006]
        dark = far.point(lambda v: 255 if v > 40 else 0).tobytes()

        def is_bar(a: int, z: int) -> bool:
            """An unbroken dark line at least 3% of the width in every middle row."""
            edge = (z - a) // 5
            return all(max(map(len, dark[y * w:(y + 1) * w].split(b"\0"))) >= w * 0.03
                       for y in range(a + edge, z - edge))

        bars = [i for i, (a, z) in enumerate(blocks) if h * 0.27 < a and z < h * 0.85 and h * 0.015 < z - a < h * 0.06 and is_bar(a, z)]
        if len(bars) < 2 or bars[0] < 2 or bars != list(range(bars[0], bars[-1] + 1, 2)):
            return None
        tall = [z - a for a, z in blocks]
        number = min(tall[i - 1] for i in bars)
        # a taller block above, or one as tall as a number below, may be a value
        # whose bar is too short to see
        if tall[bars[0] - 2] > number * 1.1 or (bars[-1] + 1 < len(blocks) and tall[bars[-1] + 1] > number * 0.8):
            return None
        top, bottom = blocks[bars[0] - (1 if named else 2)][0] - 5, blocks[bars[-1]][1] + 8
    if top < h * 0.15 or bottom > h * 0.85 or any(ink[top:top + 2]) or any(ink[bottom - 2:bottom]):
        return None
    return im.crop((0, top, w, bottom))


def industry_items() -> dict[str, str]:
    """The text of each industry item in js/insights-data.js, by week."""
    text = (FILES.parent / "js" / "insights-data.js").read_text(encoding="utf-8")
    block = re.search(r"const INDUSTRY_DATA\s*=\s*\[(.*?)\n\];", text, re.S)
    if not block:
        sys.exit("js/insights-data.js에서 INDUSTRY_DATA를 찾지 못했습니다")
    items = re.split(r'\n\s*"?week"?:\s*"', block[1])[1:]
    return {item.split('"')[0]: item for item in items}


def has(item: str, field: str) -> bool:
    return bool(re.search(rf'\n\s*"?{field}"?:\s*"[^"\s]', item))


def main() -> None:
    items = industry_items()
    # the cover of a report has the name of its PDF
    named = {Path(m[1]).stem for item in items.values() if has(item, "chart") and (m := re.search(r'"?pdf"?:\s*"([^"]+)', item))}
    total = changed = count = 0
    whole = []
    for folder in ("reports", "industry"):
        for src in sorted((FILES / folder).glob("*.jpg")):
            out = src.parent / "pic" / (src.stem + ".webp")
            out.parent.mkdir(exist_ok=True)
            old = out.read_bytes() if out.exists() else b""
            with Image.open(src) as opened:
                im = opened.convert("RGB")
            pic = chart(im, src.stem, src.stem in named) if folder == "industry" else scene(im)
            if pic is None:
                pic = im
                whole.append(src.name)
            pic.thumbnail((WIDTH, WIDTH), Image.LANCZOS)
            pic.save(out, "WEBP", quality=QUALITY, method=6)
            count += 1
            total += out.stat().st_size
            changed += out.read_bytes() != old
    print(f"목록 그림 {count}장 {total / 1e6:.2f}MB, 새로 만들거나 바뀐 것 {changed}장")
    if whole:
        print("사진이나 차트 자리를 찾지 못해 표지 전체를 쓴 것:", ", ".join(whole))
    missing = [week for week, item in items.items() if not has(item, "notice")]
    if missing:
        print("투자 유의 문구(notice)가 없는 산업 분석:", ", ".join(missing))
    missing = [week for week, item in items.items() if has(item, "pdf") and not has(item, "chart")]
    if missing:
        print("차트 이름(chart)이 없는 산업 리포트:", ", ".join(missing))


if __name__ == "__main__":
    main()
