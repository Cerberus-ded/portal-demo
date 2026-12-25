# -*- coding: utf-8 -*-
# python -I tools/oboi_bookcover.py <root> <fonts ttf dir> <dir> <slug>[:<код дизайна>] ...
# Обложка каталога для коллекции обоев, у которой поставщик не показывает своей (Marburg Eclectic и Patent Decor, Bartalucci Cesara, 17.12.2026):
# альбом образцов, как на остальных обложках (tools/oboi_covers.py), с рисунком самой коллекции на крышке и её названием.
# Рисунок — большое фото дизайна web/<dir>/l/<код>.webp (по умолчанию дизайн с самым заметным рельефом). Пишет web/<dir>/i/<slug>.webp
# (554×720, прозрачный фон) и отмечает коллекцию в web/<dir>/books.json, чтобы карточка показала её обложкой (ci 2 в tools/build31.mjs).
# Обложки набраны Cormorant Garamond и Manrope (шрифты сайта до 25.12.2026, теперь только в npm: @fontsource). PIL не читает woff2: <fonts ttf dir> — они же в TTF (fontTools: TTFont(woff2).flavor = None, save).
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT, FONTS, DIR = sys.argv[1], sys.argv[2], sys.argv[3]
W, H = 554, 720


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def pick(models):
    # дизайн с самым заметным рисунком или рельефом: наибольший разброс яркости
    best, code = -1, None
    # рулон, не бордюр и не панно: у бордюра маленький исходник, у панно один большой рисунок
    rolls = [m for m in models if ',' not in m['title'] or 'рулон' in m['title']] or models
    for m in rolls:
        p = os.path.join(ROOT, 'web', DIR, 'l', m['code'] + '.webp')
        if not os.path.exists(p):
            continue
        a = np.asarray(Image.open(p).convert('L').resize((180, 180)), dtype=np.float32)
        if a.std() > best:
            best, code = a.std(), m['code']
    return code


def cover(name, brand, code):
    tex = Image.open(os.path.join(ROOT, 'web', DIR, 'l', code + '.webp')).convert('RGB')
    lum = np.asarray(tex.convert('L'), dtype=np.float32)
    if lum.mean() > 200:
        # белые обои под покраску: рельеф проявляем, как боковым светом, и чуть притемняем
        tex = ImageOps.autocontrast(tex, cutoff=1)
        tex = Image.blend(Image.new('RGB', tex.size, (214, 208, 198)), tex, 0.62)
    dark = np.asarray(tex.convert('L'), dtype=np.float32).mean() < 130
    ink = (250, 248, 244) if dark else (43, 34, 27)
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # тень альбома
    sh = Image.new('L', (W, H), 0)
    ImageDraw.Draw(sh).rounded_rectangle((44, 22, W - 14, H - 8), 10, fill=120)
    img.putalpha(sh.filter(ImageFilter.GaussianBlur(10)))
    img = Image.composite(Image.new('RGBA', (W, H), (60, 45, 35, 255)), Image.new('RGBA', (W, H), (0, 0, 0, 0)), img.getchannel('A').point(lambda v: v // 2))
    x0, y0, x1, y1, sp = 34, 12, W - 22, H - 18, 46
    face = tex.resize((x1 - x0, x1 - x0)).crop((0, 0, x1 - x0, y1 - y0)) if (y1 - y0) <= (x1 - x0) else tex.resize((y1 - y0, y1 - y0)).crop((0, 0, x1 - x0, y1 - y0))
    m = Image.new('L', (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, x1 - x0 - 1, y1 - y0 - 1), 8, fill=255)
    img.paste(face, (x0, y0), m)
    d = ImageDraw.Draw(img)
    # корешок: темнее крышки, отделён тонкой линией
    spine = Image.new('RGBA', (sp, y1 - y0), (0, 0, 0, 70))
    img.alpha_composite(spine, (x0, y0))
    d.line((x0 + sp, y0 + 4, x0 + sp, y1 - 4), fill=(255, 255, 255, 60), width=2)
    # блик по краю крышки
    gl = Image.new('RGBA', (x1 - x0 - sp, y1 - y0), (0, 0, 0, 0))
    ga = np.zeros((y1 - y0, x1 - x0 - sp), dtype=np.uint8)
    ga[:, :] = np.linspace(26, 0, x1 - x0 - sp, dtype=np.float32).astype(np.uint8)
    gl.putalpha(Image.fromarray(ga))
    img.alpha_composite(Image.composite(Image.new('RGBA', gl.size, (255, 255, 255, 255)), gl, gl.getchannel('A')), (x0 + sp, y0))
    # название в рамке посередине крышки
    cx = (x0 + sp + x1) // 2
    size = 64
    f = font('cormorant-garamond-latin-500-normal.ttf', size)
    while d.textlength(name, font=f) > (x1 - x0 - sp) - 110 and size > 30:
        size -= 2
        f = font('cormorant-garamond-latin-500-normal.ttf', size)
    tw = d.textlength(name, font=f)
    bx = (cx - tw / 2 - 30, 300 - size * 0.9, cx + tw / 2 + 30, 300 + size * 0.75)
    plate = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(plate).rectangle(bx, fill=(0, 0, 0, 70) if dark else (255, 255, 255, 110))
    img.alpha_composite(plate)
    d.rectangle(bx, outline=ink + (230,), width=2)
    d.text((cx, 300), name, font=f, fill=ink + (255,), anchor='mm')
    fb = font('manrope-latin-wght-normal.ttf', 20)
    label = ' '.join(brand.upper())
    d.text((cx, y1 - 60), label, font=fb, fill=ink + (235,), anchor='mm')
    # название на корешке
    t = Image.new('RGBA', (y1 - y0 - 40, sp), (0, 0, 0, 0))
    fs = font('cormorant-garamond-latin-500-normal.ttf', 24)
    ImageDraw.Draw(t).text((20, sp // 2), name, font=fs, fill=(250, 248, 244, 230), anchor='lm')
    img.alpha_composite(t.rotate(-90, expand=True), (x0, y0 + 20))
    return img


def main():
    data = {c['slug']: c for c in json.load(open(os.path.join(ROOT, 'web', DIR, DIR + '.json'), encoding='utf-8'))}
    brand = {'marburg': 'Marburg', 'bartalucci': 'Bartalucci', 'andrearossi': 'Andrea Rossi', 'allori': 'Allori', 'borzagi': 'Borzagi'}.get(DIR, DIR.capitalize())
    bp = os.path.join(ROOT, 'web', DIR, 'books.json')
    books = json.load(open(bp, encoding='utf-8')) if os.path.exists(bp) else {}
    os.makedirs(os.path.join(ROOT, 'web', DIR, 'i'), exist_ok=True)
    for arg in sys.argv[4:]:
        slug, _, code = arg.partition(':')
        c = data[slug]
        code = code or pick(c['models'])
        name = c['name'].replace(' ТОП', '')
        cover(name, brand, code).save(os.path.join(ROOT, 'web', DIR, 'i', slug + '.webp'), 'WEBP', quality=82, method=6)
        books[slug] = 'tools/oboi_bookcover.py: ' + code
        print(slug, code)
    with open(bp, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(books.items())), f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
