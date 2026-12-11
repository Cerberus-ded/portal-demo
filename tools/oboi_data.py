# -*- coding: utf-8 -*-
# python -I tools/oboi_data.py <root> <_oboi> [--no-photos]
# Обои поставщика «Студия 106» (ar106.ru, письмо Натальи 10.12.2026): Andrea Rossi, Alessandro Allori, Bernardo Bartalucci,
# Roberto Borzagi. <_oboi> — папка portal-site\_oboi с компьютера владельца (скачана там с публичного Яндекс.Диска поставщика):
#   manifest.json   коллекции папок Диска: {brand, collection, foto: [файлы дизайнов в src/<brand>/<collection>/foto/]}
#   studio106.json  коллекции сайта studio106.ru: {brand, name, disk_collection, about, specs по первому товару,
#                   differ: что разнится у товаров коллекции, items: [{art}]}. Цен и остатков там нет и сюда они не идут.
# Пишет web/<dir>/<dir>.json как у плитки (tools/build31.mjs, loadTile): kind — основа, surf — покрытие, size — рулон
# «1,06 × 10,05 м» для калькулятора рулонов (src31/calc.js), и фото дизайна: квадрат из середины во весь кадр,
# s 400×400 для сетки, l 640×640 для крупного (у маленьких исходников l = s). Крупнее нельзя: дизайнов 4,3 тыс., и с l 1000
# сайт перерос бы 1 ГБ GitHub Pages. Дизайн — артикул «54280-1» из имени файла, у коллекции каждый артикул один раз.
# cover: дизайн для карточки коллекции, с самым контрастным рисунком (по готовым s/).
import json, os, re, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

ROOT, SRC = sys.argv[1], sys.argv[2]
PHOTOS = '--no-photos' not in sys.argv
BRANDS = {  # бренд: папка в web/ и приставка кода дизайна
    'Andrea Rossi': ('andrearossi', 'ARS'), 'Alessandro Allori': ('allori', 'AAL'),
    'Bernardo Bartalucci': ('bartalucci', 'BBA'), 'Roberto Borzagi': ('borzagi', 'RBO')}
# названия папок Диска, которые пишутся иначе, чем у фабрики
NAMES = {'Roshe': 'Roche', 'BERTI': 'Berti', 'Bruni NEW': 'Bruni', 'GIORGIO': 'Giorgio', 'Kinds Land': 'Kids Land',
         'Galinara': 'Gallinara', 'Spectrum Just NEW': 'Spectrum Just', 'GAGA': 'Gaga', 'PETER I': 'Peter I',
         'RICHARD RED': 'Richard Red'}
# из таблицы товара: что общее для коллекции, по порядку; остальное (штрихкод, компаньон, цвет, вес, коробка) не пишем
KEEP = [('Основа', 'Основа', ''), ('Покрытие', 'Покрытие', ''), ('Технология производства', 'Технология', ''),
        ('Плотность, г/м²', 'Плотность', ' г/м²'), ('Раппорт (см)', 'Раппорт', ' см'), ('Стыковка', 'Стыковка', ''),
        ('Влагостойкость', 'Влагостойкость', ''), ('Светостойкость', 'Светостойкость', ''),
        ('Нанесение клея', 'Нанесение клея', ''), ('Страна происхождения', 'Страна', '')]
ART = re.compile(r'(\d{3,6})\s*-\s*(\d{1,3})')


def art_of(name, site):
    b = os.path.splitext(name)[0]
    m = ART.findall(b)
    if m:
        return '%s-%s' % m[-1]
    d = re.sub(r'\D', '', b)  # «8428412» без дефиса: такой же артикул сайта
    for a in site:
        if a.replace('-', '') == d:
            return a
    return None


def key(a):
    x, y = a.split('-')
    return int(x), int(y)


def cap(s):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    return s[:1].upper() + s[1:]


def roll(fmt):
    m = re.search(r'(\d+[.,]\d+)\s*[хxX×]\s*(\d+[.,]\d+)', fmt or '')
    return '%s × %s м' % (m.group(1).replace('.', ','), m.group(2).replace('.', ',')) if m else None


def square(im, W):
    s = max(W / im.width, W / im.height)
    r = im.resize((max(W, round(im.width * s)), max(W, round(im.height * s))), Image.LANCZOS)
    x, y = (r.width - W) // 2, (r.height - W) // 2
    return r.crop((x, y, x + W, y + W))


def photo(job):
    src, d, code = job
    im = Image.open(src).convert('RGB')
    s = square(im, 400)
    l = square(im, 640) if min(im.size) >= 600 else s
    s.save(os.path.join(d, 's', code + '.webp'), 'WEBP', quality=72, method=6)
    l.save(os.path.join(d, 'l', code + '.webp'), 'WEBP', quality=66, method=6)
    return code


manifest = json.load(open(os.path.join(SRC, 'manifest.json'), encoding='utf-8'))
site = {(c['brand'], c.get('disk_collection')): c for c in json.load(open(os.path.join(SRC, 'studio106.json'), encoding='utf-8'))
        if c.get('disk_collection')}
out, jobs = {}, []
for c in manifest:
    if c['brand'] not in BRANDS:
        continue
    dir_, pre = BRANDS[c['brand']]
    name = NAMES.get(c['collection'], c['collection'])
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    sc = site.get((c['brand'], c['collection']))
    arts = [i['art'] for i in sc['items']] if sc else []
    models, seen, odd = [], set(), []
    for f in c['foto']:
        a = art_of(f, arts)
        if not a:
            odd.append(f)
            continue
        if a in seen:
            continue
        seen.add(a)
        code = '%s-%s-%s' % (pre, slug.upper(), a)
        models.append({'code': code, 'title': a})
        jobs.append((os.path.join(SRC, 'src', c['brand'], c['collection'], 'foto', f), os.path.join(ROOT, 'web', dir_), code))
    models.sort(key=lambda m: key(m['title']))
    col = {'slug': slug, 'name': name, 'url': '', 'about': '', 'kind': [], 'surf': [], 'specs': [], 'models': models}
    if sc:
        spec = {k: v for k, v in sc.get('specs', [])}
        skip = set(sc.get('differ') or [])
        size = roll(spec.get('Формат') or spec.get('Размер'))
        if size:
            col['size'] = size
            col['specs'].append(['Размер рулона', size])
        if 'Технология производства' not in spec and spec.get('Тип производства'):
            spec['Технология производства'] = spec['Тип производства']
        for k, label, unit in KEEP:
            if spec.get(k) and k not in skip:
                col['specs'].append([label, cap(spec[k]) + unit])
        col['kind'] = [cap(spec['Основа'])] if spec.get('Основа') else []
        col['surf'] = [cap(spec['Покрытие'])] if spec.get('Покрытие') else []
        about = cap(sc.get('about'))
        if about and 'ЖДЁМ' not in about.upper():
            col['about'] = about
        miss = len([m for m in models if m['title'] not in set(arts)])
    print('%-20s %-16s %4d дизайнов%s%s' % (c['brand'], name, len(models),
          ', на сайте поставщика нет: %d' % miss if sc else ', коллекции нет на сайте поставщика: без характеристик',
          (', не разобраны: ' + ', '.join(odd)) if odd else ''))
    out.setdefault(dir_, []).append(col)

if PHOTOS:
    for dir_ in out:
        for k in 's', 'l':
            os.makedirs(os.path.join(ROOT, 'web', dir_, k), exist_ok=True)
    with Pool() as p:
        n = sum(1 for _ in p.imap_unordered(photo, jobs, chunksize=8))
    print('фото:', n)


def contrast(p):
    if not os.path.exists(p):
        return -1
    return float(np.asarray(Image.open(p).convert('L'), dtype=np.float32).std())


# на карточке коллекции дизайн с самым заметным рисунком: у многих коллекций первые дизайны — гладкий белый фон
for dir_, cols in out.items():
    d = os.path.join(ROOT, 'web', dir_)
    os.makedirs(d, exist_ok=True)
    cols.sort(key=lambda c: c['name'])
    for c in cols:
        if c['models']:
            c['cover'] = max(c['models'], key=lambda m: contrast(os.path.join(d, 's', m['code'] + '.webp')))['code']
    with open(os.path.join(d, dir_ + '.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(cols, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(dir_, len(cols), 'коллекций', sum(len(c['models']) for c in cols), 'дизайнов')
