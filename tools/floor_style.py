# -*- coding: utf-8 -*-
# python -I floor_style.py <factory dir>        (web/<factory>: reads src/<code>.*, writes s/<code>.webp and l/<code>.webp)
# Floor decor photos (laminate, SPC, vinyl tile) in the catalogue's common style: the decor fills the whole frame, no margins,
# a square: s 400x400 for the grid, l 1000x1000 for the enlarged view (format agreed with frontend-dev 06.12.2026).
#   - a plain border round the picture (white, grey or see-through, the colour of the corners) is cut off first;
#   - a picture of the floor surface (about square) is cropped to the frame from its centre;
#   - a single long plank or tile (more than 2:1) is laid as a floor: rows of the same plank, each row shifted by a third;
#   - a picture too small for l is not blown up: then l is the same as s.
# Take the factory's view of the decor from above (the texture), not a room interior. Made 06.12.2026 for the floors section.
import glob, os, sys
import numpy as np
from PIL import Image

D = sys.argv[1]
for k in 's', 'l':
    os.makedirs(os.path.join(D, k), exist_ok=True)


def flat(im):
    im = im.convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def trim(im):
    a = np.asarray(im).astype(np.int16)
    corners = np.array([a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]])
    ref = np.median(corners, 0)
    if np.abs(corners - ref).max() > 24:  # the corners differ: no plain border
        return im
    diff = np.abs(a - ref).max(2) > 20
    rows, cols = np.where(diff.any(1))[0], np.where(diff.any(0))[0]
    if not len(rows):
        return im
    return im.crop((cols[0], rows[0], cols[-1] + 1, rows[-1] + 1))


def long(im):
    return max(im.width, im.height) / min(im.width, im.height) > 2


def lay(plank, W, H):
    if plank.height > plank.width:
        plank = plank.rotate(90, expand=True)
    L = round(W * 1.5)
    ph = max(1, round(plank.height * L / plank.width))
    p = plank.resize((L, ph), Image.LANCZOS)
    c = Image.new('RGB', (W, H))
    for i, y in enumerate(range(0, H, ph)):
        x = -((i * L // 3) % L)
        while x < W:
            c.paste(p, (x, y))
            x += L
    return c


def cover(im, W, H):
    s = max(W / im.width, H / im.height)
    r = im.resize((max(W, round(im.width * s)), max(H, round(im.height * s))), Image.LANCZOS)
    x, y = (r.width - W) // 2, (r.height - H) // 2
    return r.crop((x, y, x + W, y + H))


def frame(im, W, H):
    return lay(im, W, H) if long(im) else cover(im, W, H)


for p in sorted(glob.glob(os.path.join(D, 'src', '*'))):
    code, ext = os.path.splitext(os.path.basename(p))
    if ext.lower() not in ('.jpg', '.jpeg', '.png', '.webp'):
        continue
    im = trim(flat(Image.open(p)))
    big = max(im.width, im.height) >= 1500 if long(im) else min(im.width, im.height) >= 900
    s = frame(im, 400, 400)
    l = frame(im, 1000, 1000) if big else s
    s.save(os.path.join(D, 's', code + '.webp'), 'WEBP', quality=80, method=6)
    l.save(os.path.join(D, 'l', code + '.webp'), 'WEBP', quality=80, method=6)
    print(code, im.size, 'plank' if long(im) else 'surface', 'l', l.size)
