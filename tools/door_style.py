# -*- coding: utf-8 -*-
# python -I door_style.py <dir with the original photos> <out dir> [code ...]
# Interior door photos on a white background (ADEMA from dveri-mira.com, 694x1500 JPG) to the catalogue's common style,
# as the Lord and Andora doors:
#   - the white margins are cut off, the leaf fills the frame edge to edge (a row or a column is the door's when more than
#     2 % of it is not white);
#   - what is left of the white background at the frame's edge (round corners, a soft shadow line) becomes see-through:
#     near-white pixels joined to the edge, at most 2 % of the width deep, so a white leaf keeps its own white panels;
#   - s/<code>.webp 800 tall for the grid, l/<code>.webp 1600 tall for the enlarged view (a source at least 1200 tall is
#     brought to 1600, a smaller one keeps its own height).
# The original's file name without the extension is the model's code. Writes s/ and l/ in <out dir>.
import glob, os, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
ONLY = set(sys.argv[3:])
for k in 's', 'l':
    os.makedirs(os.path.join(OUT, k), exist_ok=True)


def white(a):
    mn, mx = a.min(2), a.max(2)
    # the background is pure white; a white leaf's casing (about 237) is the door's and stays
    return (mn >= 247) & ((mx - mn) <= 10)


def style(im):
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    w = white(a)
    rows, cols = np.where((~w).mean(1) > 0.02)[0], np.where((~w).mean(0) > 0.02)[0]
    y0, y1, x0, x1 = rows[0], rows[-1] + 1, cols[0], cols[-1] + 1
    a, w = a[y0:y1, x0:x1], w[y0:y1, x0:x1]
    depth = max(2, round(a.shape[1] * 0.02))
    m = np.zeros_like(w)
    m[0], m[-1], m[:, 0], m[:, -1] = w[0], w[-1], w[:, 0], w[:, -1]
    for _ in range(depth):  # grow from the edge through white pixels only, a few pixels deep
        n = m.copy()
        n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
        n &= w
        if (n == m).all():
            break
        m = n
    rgba = np.dstack([a.astype(np.uint8), np.where(m, 0, 255).astype(np.uint8)])
    return Image.fromarray(rgba, 'RGBA'), (x0, y0, x1, y1)


for p in sorted(glob.glob(os.path.join(SRC, '*'))):
    code = os.path.splitext(os.path.basename(p))[0]
    if ONLY and code not in ONLY:
        continue
    d, box = style(Image.open(p))
    for k, h in ('s', 800), ('l', 1600 if d.height >= 1200 else min(1600, d.height)):
        r = d.resize((max(1, round(d.width * h / d.height)), h), Image.LANCZOS)
        r.save(os.path.join(OUT, k, code + '.webp'), 'WEBP', quality=86, method=6)
    print(code, 'cut', box, 'of', Image.open(p).size, '→', d.size)
