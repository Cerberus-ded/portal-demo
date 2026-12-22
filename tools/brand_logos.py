"""Логотипы брендов сантехники: python -I tools/brand_logos.py <папка с исходниками>  -> photos/brands/<id>.webp

Исходник называется id бренда из r31/santehnika.json (расширение любое или без него). Все логотипы приводятся к одному виду:
белое поле 276×120, лишние поля срезаны, размер подобран по площади, чтобы длинные и квадратные знаки смотрелись одинаково крупно.
Белый знак на прозрачном фоне (для тёмной шапки сайта) перекрашивается в цвет текста: плитка у нас белая.
"""
import io, json, math, os, sys
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = sys.argv[1], os.path.join(ROOT, 'photos', 'brands')
W, H, AREA = 276, 120, 276 * 60
INK = (20, 64, 59)
# в файле кроме логотипа есть лишнее: какую часть взять (доли ширины и высоты: слева, сверху, справа, снизу)
CROP = {'alavann': (0, 0, 0.46, 1), 'hansgrohe': (0, 0.42, 1, 0.575)}

ids = [b['id'] for b in json.load(io.open(os.path.join(ROOT, 'r31', 'santehnika.json'), encoding='utf-8'))['brands']]
files = {os.path.splitext(f)[0]: os.path.join(SRC, f) for f in os.listdir(SRC)}
os.makedirs(OUT, exist_ok=True)
for i in ids:
    if i not in files:
        continue
    im = Image.open(files[i]).convert('RGBA')
    if i in CROP:
        a, b, c, d = CROP[i]
        im = im.crop((round(a * im.width), round(b * im.height), round(c * im.width), round(d * im.height)))
    alpha = im.getchannel('A')
    if alpha.getextrema()[0] == 0:
        lum = im.convert('RGB').convert('L')
        if ImageChops.multiply(ImageChops.invert(lum), alpha.point(lambda v: 255 if v > 200 else 0)).getextrema()[1] < 30:
            im = Image.merge('RGBA', [Image.new('L', im.size, v) for v in INK] + [alpha])
    flat = Image.new('RGB', im.size, 'white')
    flat.paste(im, (0, 0), im)
    box = ImageChops.invert(flat.convert('L')).point(lambda v: 255 if v > 24 else 0).getbbox()
    flat = flat.crop(box)
    k = min((W - 10) / flat.width, (H - 12) / flat.height, math.sqrt(AREA / (flat.width * flat.height)))
    flat = flat.resize((max(1, round(flat.width * k)), max(1, round(flat.height * k))), Image.LANCZOS)
    page = Image.new('RGB', (W, H), 'white')
    page.paste(flat, ((W - flat.width) // 2, (H - flat.height) // 2))
    page.save(os.path.join(OUT, i + '.webp'), quality=88, method=6)
have = [i for i in ids if os.path.exists(os.path.join(OUT, i + '.webp'))]
print('логотипов', len(have), 'из', len(ids), '; без логотипа:', ', '.join(i for i in ids if i not in have))
