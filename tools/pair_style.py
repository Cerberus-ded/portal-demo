# -*- coding: utf-8 -*-
# python -I pair_style.py <dir with l/*.webp> <out dir>
# Entrance door photos "outside + inside side by side" (or one wide door) to the catalogue's common style, as the Torex pairs:
#   - background transparent: near-white pixels joined to the photo's edge become see-through (white panels inside the
#     door stay, the casing closes them off);
#   - every leaf is cut to its own outline and stretched to the full height, outside on the left, inside on the right,
#     8 px between them (16 px in l), the pair centred in the frame;
#   - s/<code>.webp 780x800 and l/<code>.webp 1560x1600. A leaf at least 1200 tall is brought to l (a short «mini» door of
#     TRX is about 1250), a smaller source is not blown up: then l = s (780x800).
# Reads l/ (the biggest copy) of the factory's photos as they were made from the site, writes s/ and l/ in <out dir>.
# The pictures in l/ may also be PNG: a photo already see-through around the doors keeps its own soft edge.
# Made for Mastino (03.12.2026); use the same for every new factory whose photos come on a white background.
import glob, os, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
for k in 's', 'l':
    os.makedirs(os.path.join(OUT, k), exist_ok=True)


def background(a):
    mn, mx = a.min(2), a.max(2)
    white = (mn >= 236) & ((mx - mn) <= 12)
    m = np.zeros_like(white)
    m[0], m[-1], m[:, 0], m[:, -1] = white[0], white[-1], white[:, 0], white[:, -1]
    while True:  # grow from the edge through white pixels only (4 neighbours)
        n = m.copy()
        n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
        n &= white
        if (n == m).all():
            return m
        m = n


def leaves(im):
    # a photo that is already see-through around the door (Kova, TRX from dveri-mira.com) keeps its own edge
    al = np.asarray(im.convert('RGBA'))[:, :, 3] if 'A' in im.getbands() or 'transparency' in im.info else None
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    own = al is not None and (al < 16).mean() > 0.01
    bg = al < 16 if own else background(a)
    cols = (~bg).mean(0) > 0.02
    runs, x = [], 0
    while x < len(cols):
        if cols[x]:
            x0 = x
            while x < len(cols) and cols[x]:
                x += 1
            if x - x0 > 20:
                runs.append((x0, x))
        else:
            x += 1
    out = []
    for x0, x1 in runs:
        rows = np.where((~bg[:, x0:x1]).mean(1) > 0.02)[0]
        y0, y1 = rows[0], rows[-1] + 1
        mask = np.where(bg[y0:y1, x0:x1], 0, al[y0:y1, x0:x1] if own else 255).astype(np.uint8)
        rgba = np.dstack([a[y0:y1, x0:x1].astype(np.uint8), mask])
        out.append(Image.fromarray(rgba, 'RGBA'))
    return out


def frame(ds, W, H, gap):
    k = min(1.0, (W - gap * (len(ds) - 1)) / sum(d.width * H / d.height for d in ds))
    rs = [d.resize((max(1, round(d.width * H / d.height * k)), max(1, round(H * k))), Image.LANCZOS) for d in ds]
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    x = (W - sum(r.width for r in rs) - gap * (len(rs) - 1)) // 2
    for r in rs:
        c.alpha_composite(r, (x, H - r.height))
        x += r.width + gap
    return c


for p in sorted(glob.glob(os.path.join(SRC, 'l', '*.webp')) + glob.glob(os.path.join(SRC, 'l', '*.png'))):
    name = os.path.splitext(os.path.basename(p))[0] + '.webp'
    im = Image.open(p)
    ds = leaves(im)
    s = frame(ds, 780, 800, 8)
    l = frame(ds, 1560, 1600, 16) if min(d.height for d in ds) >= 1200 else s
    s.save(os.path.join(OUT, 's', name), 'WEBP', quality=86, method=6)
    l.save(os.path.join(OUT, 'l', name), 'WEBP', quality=86, method=6)
    print(name, len(ds), 'leaves', [d.size for d in ds], 'l', l.size)
