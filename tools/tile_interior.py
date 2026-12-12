# -*- coding: utf-8 -*-
# python -I tile_interior.py <project dir> <downloads folder> [--redo] [<dir> ...]   (only these factories; a picture already made
# is kept unless --redo)
# Interiors of the tile collections (12.12.2026): the photo of a room with the collection's tile laid, for the collection's card
# and the top of its page, as the factories' catalogues show them (artkera.ru, global-tile.ru).
# <downloads>/report.json: {"<dir>/<collection slug>": {"url": the picture's address, "page": where it was found} | {"err": ...}},
# the pictures beside it as <dir>/<slug>.jpg|png|webp (downloaded on the owner's computer: the factories' sites are closed here).
# Writes web/<dir>/i/<slug>.webp (at most 1600 px wide, quality 80: the top of the collection's page is a laptop screen wide,
# 960 px looked blurred there, owner 12.12.2026; the whole room: the card crops it, not this) and web/<dir>/interiors.json
# {slug: the picture's address}, which build31.mjs reads; a collection not in it keeps its tile on the card.
import glob, io, json, os, sys
from PIL import Image, ImageCms

ROOT, SRC = sys.argv[1], sys.argv[2]
REDO = '--redo' in sys.argv
ONLY = set(a for a in sys.argv[3:] if a != '--redo')
W, MIN, Q = 1600, 480, 80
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
    if not REDO and os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(p[0]):
        out.setdefault(d, {})[s] = r['url']
        continue
    im = Image.open(p[0])
    icc = im.info.get('icc_profile')
    if icc and im.mode == 'RGB':  # Adobe RGB and the like: into sRGB, or it shows washed out
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            if 'srgb' not in ImageCms.getProfileDescription(src).lower():
                im = ImageCms.profileToProfile(im, src, ImageCms.createProfile('sRGB'))
        except Exception:
            pass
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
    im.save(dst, 'WEBP', quality=Q, method=4)
    out.setdefault(d, {})[s] = r['url']
for d, m in out.items():
    with open(os.path.join(ROOT, 'web', d, 'interiors.json'), 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(m.items())), f, ensure_ascii=False, indent=1)
    print(d, 'interiors', len(m))
for k, sz in skipped:
    print('too small, left out:', k, sz)
