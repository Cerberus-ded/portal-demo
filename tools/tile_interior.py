# -*- coding: utf-8 -*-
# python -I tile_interior.py <project dir> <downloads folder> [<dir> ...]   (only these factories; a picture already made is kept)
# Interiors of the tile collections (12.12.2026): the photo of a room with the collection's tile laid, for the collection's card
# and the top of its page, as the factories' catalogues show them (artkera.ru, global-tile.ru).
# <downloads>/report.json: {"<dir>/<collection slug>": {"url": the picture's address, "page": where it was found} | {"err": ...}},
# the pictures beside it as <dir>/<slug>.jpg|png|webp (downloaded on the owner's computer: the factories' sites are closed here).
# Writes web/<dir>/i/<slug>.webp (at most 960 px wide, the whole room: the card crops it, not this) and web/<dir>/interiors.json
# {slug: the picture's address}, which build31.mjs reads; a collection not in it keeps its tile on the card.
import glob, json, os, sys
from PIL import Image

ROOT, SRC = sys.argv[1], sys.argv[2]
ONLY = set(sys.argv[3:])
W, MIN = 960, 480
rep = json.load(open(os.path.join(SRC, 'report.json'), encoding='utf-8'))
out, skipped = {}, []
for key, r in sorted(rep.items()):
    d, s = key.split('/', 1)
    if ONLY and d not in ONLY:
        continue
    p = [x for x in glob.glob(os.path.join(SRC, d, s + '.*')) if x.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
    if not r.get('url') or not p:
        continue
    dst = os.path.join(ROOT, 'web', d, 'i', s + '.webp')
    if os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(p[0]):
        out.setdefault(d, {})[s] = r['url']
        continue
    im = Image.open(p[0])
    im = im.convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    im = bg.convert('RGB')
    if im.width < MIN:
        skipped.append((key, im.size))
        continue
    if im.width > W:
        im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    os.makedirs(os.path.join(ROOT, 'web', d, 'i'), exist_ok=True)
    im.save(dst, 'WEBP', quality=72, method=6)
    out.setdefault(d, {})[s] = r['url']
for d, m in out.items():
    with open(os.path.join(ROOT, 'web', d, 'interiors.json'), 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(m.items())), f, ensure_ascii=False, indent=1)
    print(d, 'interiors', len(m))
for k, sz in skipped:
    print('too small, left out:', k, sz)
