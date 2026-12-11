# -*- coding: utf-8 -*-
# python -I tools/oboi_surgaz.py <root> <_oboi2> [--no-photos]
# Обои поставщика Сургаз (письмо Натальи 10.12.2026): Marburg, Grandeco, Rasch, Artsimple, Hygge.
# <_oboi2> — папка portal-site\_oboi2 с компьютера владельца, собранная там с открытого сайта surgaz.ru (без входа):
#   surgaz.json  [{brand, name «Земля | Terra», slug, url, about, specs [[«МАТЕРИАЛ ОСНОВЫ», …], [«РАЗМЕР РУЛОНА», «10.05 X 0.53»]],
#                  items: [{art, material, size, img, file}]}]; цен и остатков на сайте нет
#   src/<БРЕНД>/<slug>/<артикул>.jpg  фото артикула (текстура из галереи сайта)
# Пишет web/<dir>/<dir>.json как tools/oboi_data.py (формат плитки: kind — основа, surf — покрытие, size — рулоны «0,53 × 10,05 м»
# для калькулятора рулонов) и фото дизайна квадратом из середины: s 400, l 640 (у маленьких исходников l = s), cover — дизайн
# с самым контрастным рисунком. Пакеты этих фабрик лежат в репозитории portal-media (tools/build31.mjs, at).
import json, os, re, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

ROOT, SRC = sys.argv[1], sys.argv[2]
PHOTOS = '--no-photos' not in sys.argv
BRANDS = {'MARBURG': ('marburg', 'MRB'), 'GRANDECO': ('grandeco', 'GRD'), 'RASCH': ('rasch', 'RSH'),
          'ARTSIMPLE': ('artsimple', 'ASM'), 'HYGGE ROLL': ('hygge', 'HYG')}


def cap(s):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    return s[:1].upper() + s[1:]


def roll(s):
    # «10.05 X 0.53», «2.20 х 6.00»: ширина — меньшее число, длина — большее; и что это: рулон, панно (фотообои) или бордюр
    m = re.findall(r'\d+(?:[.,]\d+)?', s or '')
    if len(m) != 2:
        return None, None
    a, b = sorted(float(x.replace(',', '.')) for x in m)
    f = lambda x: ('%.2f' % x).replace('.', ',')
    kind = 'бордюр' if a < 0.3 else 'рулон' if b >= 5 and a <= 1.1 else 'панно'
    return '%s × %s м' % (f(a), f(b)), kind


def base(m):
    m = (m or '').lower()
    return 'Флизелин' if 'флиз' in m else 'Бумага' if 'бумаг' in m else cap(m) if m else None


def coat(m):
    m = (m or '').lower()
    return 'Винил' if 'винил' in m else 'Текстиль' if 'текстил' in m else None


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


def contrast(p):
    if not os.path.exists(p):
        return -1
    return float(np.asarray(Image.open(p).convert('L'), dtype=np.float32).std())


out, jobs = {}, []
for c in json.load(open(os.path.join(SRC, 'surgaz.json'), encoding='utf-8')):
    if c['brand'] not in BRANDS:
        continue
    dir_, pre = BRANDS[c['brand']]
    name = cap(c['name'].split('|')[-1])
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-') or re.sub(r'[^a-z0-9]+', '-', c['slug'].lower()).strip('-')
    models, seen, mats, sizes = [], set(), [], {'рулон': [], 'панно': [], 'бордюр': []}
    rolls = [roll(it.get('size')) for it in c['items']]
    main = max(set(r for r in rolls if r[1] == 'рулон'), key=rolls.count, default=None)
    for it in c['items']:
        a = cap(it['art'])
        src = os.path.join(SRC, 'src', c['brand'], c['slug'], os.path.basename(str(it.get('file') or '').replace('\\', '/'))) if it.get('file') else None
        if not a or a in seen or not (src and os.path.exists(src)):
            continue
        seen.add(a)
        code = '%s-%s-%s' % (pre, slug.upper(), re.sub(r'[^A-Za-z0-9]+', '-', a).strip('-').upper())
        r = roll(it.get('size'))
        # у дизайна не основного рулона коллекции вид рядом с артикулом: «46301, панно»; размеры — в характеристиках
        models.append({'code': code, 'title': a if r == main or not r[0] else '%s, %s' % (a, r[1])})
        jobs.append((src, os.path.join(ROOT, 'web', dir_), code))
        if cap(it.get('material')) and cap(it.get('material')) not in mats:
            mats.append(cap(it.get('material')))
        if r[0] and r[0] not in sizes[r[1]]:
            sizes[r[1]].append(r[0])
    head = {k.upper(): v for k, v in c.get('specs', [])}
    mat = cap(head.get('МАТЕРИАЛ ОСНОВЫ')) or (mats[0] if len(mats) == 1 else '')
    if not any(sizes.values()) and roll(head.get('РАЗМЕР РУЛОНА'))[0]:
        x, k = roll(head.get('РАЗМЕР РУЛОНА'))
        sizes[k].append(x)
    if main and main[0] in sizes['рулон']:  # основной рулон коллекции первым: его калькулятор берёт сам
        sizes['рулон'].remove(main[0])
        sizes['рулон'].insert(0, main[0])
    col = {'slug': slug, 'name': name, 'url': '', 'about': cap(c.get('about')), 'kind': [], 'surf': [], 'specs': [], 'models': models}
    allm = mats or ([mat] if mat else [])
    col['kind'] = sorted({base(m) for m in allm if base(m)})
    col['surf'] = sorted({coat(m) for m in allm if coat(m)})
    if allm:
        col['specs'].append(['Основа', ', '.join(allm)])
    # калькулятор рулонов: только рулоны шириной от 0,5 м; панно и бордюры считает менеджер
    calc = [x for x in sizes['рулон'] if float(x.split()[0].replace(',', '.')) >= 0.5]
    if calc:
        col['size'] = calc if len(calc) > 1 else calc[0]
    for k, label in (('рулон', 'Размер рулона'), ('панно', 'Панно'), ('бордюр', 'Бордюры')):
        if sizes[k]:
            col['specs'].append([label, ', '.join(sizes[k])])
    print('%-10s %-30s %4d  %s  %s' % (c['brand'], name, len(models), '; '.join(allm), ' | '.join(', '.join(v) for v in sizes.values() if v)))
    out.setdefault(dir_, []).append(col)

if PHOTOS:
    for dir_ in out:
        for k in 's', 'l':
            os.makedirs(os.path.join(ROOT, 'web', dir_, k), exist_ok=True)
    with Pool() as p:
        print('фото:', sum(1 for _ in p.imap_unordered(photo, jobs, chunksize=8)))

for dir_, cols in out.items():
    d = os.path.join(ROOT, 'web', dir_)
    os.makedirs(d, exist_ok=True)
    cols = [c for c in cols if c['models']]
    names = {}
    for c in cols:  # одинаковые названия у фабрики: к slug номер
        names[c['slug']] = names.get(c['slug'], 0) + 1
        if names[c['slug']] > 1:
            c['slug'] += '-%d' % names[c['slug']]
    cols.sort(key=lambda c: c['name'])
    for c in cols:
        c['cover'] = max(c['models'], key=lambda m: contrast(os.path.join(d, 's', m['code'] + '.webp')))['code']
    with open(os.path.join(d, dir_ + '.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(cols, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(dir_, len(cols), 'коллекций', sum(len(c['models']) for c in cols), 'дизайнов')
