# -*- coding: utf-8 -*-
# python -I tile_style.py <web/<dir>> <src folder> [--new] [<code> ...]     (--new: only the positions with no s/l yet)
# Tile photos for the tile list (12.12.2026): each position's face in the proportions of its size (30×60, 20×120, 60×60), not a square.
# Reads <web dir>/<dir>.json (models: code, size «60×120» cm, art?), takes the factory's photo <src>/<code or art>.jpg|png|webp
# and writes <web dir>/s/<code>.webp (long side 480, the list) and l/<code>.webp (long side 1200, the enlarged view).
#   - the photo's whole frame already in the size's proportions (within 8%): taken as it is, so a white marble keeps its edges;
#   - else a plain border round it (the colour of the corners) is cut off, if that leaves the right proportions;
#   - else the face is cut to the size's proportions from the centre (a texture shot, a few faces side by side);
#   - the tile keeps the factory's orientation (a landscape photo stays landscape), a small photo is not blown up for l.
# The rest of the catalogue's style holds: the face fills the frame, no margins. Prints what it did with each photo.
import glob, json, os, re, sys
import numpy as np
from PIL import Image

D, SRC = sys.argv[1].rstrip('/\\'), sys.argv[2]
NEW = '--new' in sys.argv
ONLY = set(a for a in sys.argv[3:] if a != '--new')
NAME = os.path.basename(D)
S, L = 480, 1200
for k in 's', 'l':
    os.makedirs(os.path.join(D, k), exist_ok=True)


def fname(code):
    return re.sub(r'[/\\:*?"<>| ]', '_', code)


def flat(im):
    im = im.convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def trimmed(im):
    a = np.asarray(im).astype(np.int16)
    corners = np.array([a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]])
    ref = np.median(corners, 0)
    if np.abs(corners - ref).max() > 24:
        return None
    diff = np.abs(a - ref).max(2) > 20
    rows, cols = np.where(diff.any(1))[0], np.where(diff.any(0))[0]
    if not len(rows):
        return None
    return im.crop((cols[0], rows[0], cols[-1] + 1, rows[-1] + 1))


def ratio(im):
    return im.width / im.height


def fits(r, want):
    return abs(max(r, 1 / r) / want - 1) < 0.08


def cut(im, want):
    # the size's proportions in the photo's own orientation, from the centre
    r = want if im.width >= im.height else 1 / want
    if ratio(im) > r:
        w = round(im.height * r)
        x = (im.width - w) // 2
        return im.crop((x, 0, x + w, im.height))
    h = round(im.width / r)
    y = (im.height - h) // 2
    return im.crop((0, y, im.width, y + h))


def scaled(im, want, long):
    land = im.width >= im.height
    long = min(long, max(im.width, im.height))
    short = max(2, round(long / want))
    return im.resize((long, short) if land else (short, long), Image.LANCZOS)


cols = json.load(open(os.path.join(D, NAME + '.json'), encoding='utf-8'))
for c in cols:
    for m in c['models']:
        if ONLY and m['code'] not in ONLY:
            continue
        if NEW and all(os.path.exists(os.path.join(D, k, m['code'] + '.webp')) for k in 'sl'):
            continue
        p = [x for k in (m['code'], m.get('art')) if k for x in glob.glob(os.path.join(SRC, fname(k) + '.*'))
             if x.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
        if not p:
            print('no photo', m['code'], m['title'], flush=True)
            continue
        w, h = (float(v.replace(',', '.')) for v in m['size'].split('×'))
        want = max(w, h) / min(w, h)
        im = flat(Image.open(p[0]))
        how = 'whole'
        if not fits(ratio(im), want):
            t = trimmed(im)
            if t is not None and fits(ratio(t), want):
                im, how = t, 'trimmed'
            else:
                im, how = cut(t if t is not None and t.width * t.height > im.width * im.height / 3 else im, want), 'cut'
        s, l = scaled(im, want, S), scaled(im, want, L)
        s.save(os.path.join(D, 's', m['code'] + '.webp'), 'WEBP', quality=80, method=4)
        l.save(os.path.join(D, 'l', m['code'] + '.webp'), 'WEBP', quality=80, method=4)
        print(m['code'], m['size'], how, s.size, l.size, flush=True)
