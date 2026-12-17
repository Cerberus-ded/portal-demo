#!/usr/bin/env python3
# Обложки каталогов (альбомов) обоев для карточек коллекций: как их ставят в салонах и на сайтах продавцов обоев.
#   python -I tools/oboi_covers.py <корень проекта> <папка _oboi_covers>
# В папке: covers-src.json [{dir, slug, url}] (откуда снимок: studio106.ru/images/detailed/…, surgaz.ru/upload/uf/…
# со страниц брендов поставщиков) и src/<dir>/<slug>.png (скачано на ПК владельца, облако эти сайты не пускает).
# Пишет web/<dir>/i/<slug>.webp (обложка без пустых полей, длинная сторона до SIDE, прозрачный фон сохраняется)
# и web/<dir>/books.json {slug: url}; build31.mjs ставит её на карточку коллекции целиком (ci: 2), не обрезая.
# Коллекции без обложки у поставщика остаются с прежней обложкой — самым контрастным дизайном (cover в данных).
import json
import os
import sys

from PIL import Image, ImageCms, ImageChops

SIDE = 720
root, src = sys.argv[1], sys.argv[2]


def srgb(im):
    # профиль ICC (Adobe RGB, Display P3) → sRGB, иначе цвета обложки поплывут, как было с плиткой
    icc = im.info.get('icc_profile')
    if not icc:
        return im
    try:
        import io
        mode = 'RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB'
        im = im.convert(mode)
        return ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                         ImageCms.createProfile('sRGB'), outputMode=mode)
    except Exception:
        return im


def trim(im):
    # пустые поля вокруг альбома: прозрачные (макеты с тенью) или белые (плоские обложки)
    if im.mode == 'RGBA' and im.getextrema()[3][0] < 250:
        box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    else:
        im = im.convert('RGB')
        diff = ImageChops.difference(im, Image.new('RGB', im.size, (255, 255, 255))).convert('L')
        box = diff.point(lambda v: 255 if v > 12 else 0).getbbox()
    return im.crop(box) if box else im


books, done, miss = {}, 0, []
for c in json.load(open(os.path.join(src, 'covers-src.json'), encoding='utf-8')):
    p = os.path.join(src, 'src', c['dir'], c['slug'] + '.png')
    if not os.path.exists(p):
        miss.append(c['dir'] + '/' + c['slug'])
        continue
    im = trim(srgb(Image.open(p)))
    im.thumbnail((SIDE, SIDE), Image.LANCZOS)
    out = os.path.join(root, 'web', c['dir'], 'i')
    os.makedirs(out, exist_ok=True)
    im.save(os.path.join(out, c['slug'] + '.webp'), 'WEBP', quality=82, method=6)
    books.setdefault(c['dir'], {})[c['slug']] = c['url']
    done += 1
for d, m in books.items():
    # обложки, нарисованные tools/oboi_bookcover.py (у поставщика своей нет), остаются
    bp = os.path.join(root, 'web', d, 'books.json')
    if os.path.exists(bp):
        for k, v in json.load(open(bp, encoding='utf-8')).items():
            if str(v).startswith('tools/') and k not in m:
                m[k] = v
    with open(bp, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(m.items())), f, ensure_ascii=False, indent=1)
        f.write('\n')
print('covers:', done, 'missing:', miss)
