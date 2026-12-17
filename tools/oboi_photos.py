# -*- coding: utf-8 -*-
# python -I tools/oboi_photos.py <root> <fetched> [--media <portal-media>]
# Фото и данные артикулов обоев для карточки дизайна (владелец 17.12.2026: «фото в хорошем качестве и как в жизни, по артикулам»).
# <fetched> — то, что скачал tools/oboi_fetch.py: ob/ (oboykin.ru: характеристики, другие цвета, раппорт и интерьеры),
#   s106/ (studio106.ru, поставщик Andrea Rossi, Allori, Bartalucci, Borzagi), sz/ (surgaz.ru, поставщик Marburg, Grandeco, Rasch,
#   Artsimple, Hygge) с картинками в obimg/, s106img/, szimg/. Для артикула берётся первый источник, где он есть: oboykin.ru, потом сайт поставщика.
# Пишет для каждой фабрики обоев:
#   web/<dir>/s/<код>.webp   400×400 для сетки (квадрат из середины рисунка)
#   web/<dir>/l/<код>.webp   720×720 для карточки (у маленького исходника меньше, не растягиваем)
#   web/<dir>/n/<код>-<k>.webp интерьеры и рулон, до 720 по длинной стороне
#   web/<dir>/designs.json   код → {a: артикул, s: [[характеристика, значение]], g: рисунок (другие цвета), n: сколько интерьеров}
# Артикул, которого нет ни в одном источнике, оставляет прежнее фото: из пачек s-, l- в --media (портал-медиа, по умолчанию ../portal-media).
import base64, io, json, os, re, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

ROOT, SRC = sys.argv[1], sys.argv[2]
MEDIA = sys.argv[sys.argv.index('--media') + 1] if '--media' in sys.argv else os.path.join(ROOT, '..', 'portal-media')
DIRS = ['andrearossi', 'allori', 'bartalucci', 'borzagi', 'marburg', 'grandeco', 'rasch', 'artsimple', 'hygge']
# страна фабрики, когда источник её не называет
LAND = {'andrearossi': 'Южная Корея', 'allori': 'Южная Корея', 'bartalucci': 'Южная Корея', 'borzagi': 'Южная Корея',
        'marburg': 'Германия', 'grandeco': 'Бельгия', 'rasch': 'Германия', 'artsimple': 'Россия', 'hygge': 'Россия'}
COUNTRY = {'корея': 'Южная Корея', 'южная корея': 'Южная Корея', 'германия': 'Германия', 'бельгия': 'Бельгия', 'россия': 'Россия'}
S, L, N = 400, 720, 720
norm = lambda s: re.sub(r'[^a-z0-9]', '', str(s).lower())


def num(x):
    return x.replace('.', ',')


def size(s):
    # «1.06 x 10.05 м», «1,06 х 10,05м», «10.00 x 1.06» → «1,06 × 10,05 м» (ширина первой)
    m = re.findall(r'\d+(?:[.,]\d+)?', s or '')
    if len(m) != 2:
        return None
    a, b = sorted(float(x.replace(',', '.')) for x in m)
    return '%s × %s м' % (('%.2f' % a).replace('.', ','), ('%.2f' % b).replace('.', ','))


def unit(v, u):
    v = (v or '').strip()
    m = re.match(r'^(\d+(?:[.,]\d+)?)', v)
    if not m or float(m.group(1).replace(',', '.')) <= 0:
        return None
    return num(m.group(1)) + ' ' + u


def cap(s):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    return s[:1].upper() + s[1:]


def specs_ob(d):
    sp = dict(d.get('specs') or [])
    out = [['Производство', COUNTRY.get(sp.get('Производство', '').lower(), sp.get('Производство'))], ['Размеры', size(sp.get('Размеры'))],
           ['Раппорт', unit(sp.get('Раппорт'), 'см')], ['Основа', cap(sp.get('Основа'))], ['Покрытие', cap(sp.get('Покрытие'))],
           ['Вес', unit(sp.get('Вес'), 'кг')]]
    return [r for r in out if r[1]]


def specs_s106(d, dir):
    sp = {k.lower(): v for k, v in d.get('specs') or []}
    land = sp.get('страна происхождения', '')
    out = [['Производство', COUNTRY.get(land.lower(), cap(land)) or LAND[dir]], ['Размеры', size(sp.get('размер') or sp.get('формат'))],
           ['Раппорт', unit(sp.get('раппорт (см)'), 'см')], ['Основа', cap(sp.get('основа'))], ['Покрытие', cap(sp.get('покрытие'))],
           ['Вес', unit(sp.get('вес рулона'), 'кг')]]
    return [r for r in out if r[1]]


def specs_sz(d, dir):
    m = (d.get('mat') or '').lower()
    base = 'Флизелин' if 'флиз' in m else 'Бумага' if 'бумаг' in m else None
    coat = 'Винил' if 'винил' in m else 'Текстиль' if 'текстил' in m else None
    out = [['Производство', LAND[dir]], ['Размеры', size(d.get('size'))], ['Основа', base], ['Покрытие', coat]]
    return [r for r in out if r[1]]


def trim(im):
    # белые поля вокруг рисунка (у фото поставщика рисунок стоит в белом квадрате): срезаем чисто белое по краям
    a = np.asarray(im.convert('L'))
    rows, cols = np.where((a < 250).any(1))[0], np.where((a < 250).any(0))[0]
    if not len(rows) or not len(cols):
        return im
    box = (cols[0], rows[0], cols[-1] + 1, rows[-1] + 1)
    if (box[2] - box[0]) * (box[3] - box[1]) < 0.4 * im.width * im.height:
        return im
    if box == (0, 0, im.width, im.height):
        return im
    i = 3
    return im.crop((box[0] + i, box[1] + i, box[2] - i, box[3] - i))


def square(im, w):
    side = min(im.size)
    x, y = (im.width - side) // 2, (im.height - side) // 2
    im = im.crop((x, y, x + side, y + side))
    return im.resize((min(w, side), min(w, side)), Image.LANCZOS) if side != w else im


def fit(im, w):
    k = w / max(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im


def job(j):
    dir, code, main, extra, trimit = j
    out = os.path.join(ROOT, 'web', dir)
    im = Image.open(main).convert('RGB')
    if trimit:
        im = trim(im)
    square(im, S).save(os.path.join(out, 's', code + '.webp'), 'WEBP', quality=70, method=6)
    square(im, L).save(os.path.join(out, 'l', code + '.webp'), 'WEBP', quality=72, method=6)
    for k, f in enumerate(extra, 1):
        fit(Image.open(f).convert('RGB'), N).save(os.path.join(out, 'n', '%s-%d.webp' % (code, k)), 'WEBP', quality=68, method=6)
    return code


def old(dir, slug, code):
    # прежнее фото артикула из собранных пачек (в источниках его нет): как было, без пересжатия
    got = {}
    for k in ('s', 'l'):
        p = os.path.join(MEDIA, dir, '%s-%s.json' % (k, slug))
        if p not in CACHE:
            CACHE[p] = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
        u = CACHE[p].get(code)
        if u:
            got[k] = base64.b64decode(u.split(',', 1)[1])
    return got


CACHE = {}


def load(kind, code):
    p = os.path.join(SRC, kind, code + '.json')
    if not os.path.exists(p):
        return None
    d = json.load(open(p, encoding='utf-8'))
    return d if d.get('files') else None


def main():
    jobs, stat = [], {}
    for dir in DIRS:
        out = os.path.join(ROOT, 'web', dir)
        for k in ('s', 'l', 'n'):
            os.makedirs(os.path.join(out, k), exist_ok=True)
        data = json.load(open(os.path.join(out, dir + '.json'), encoding='utf-8'))
        designs = {}
        for c in data:
            # другие цвета: артикулы одного рисунка; oboykin.ru называет их сам, иначе — общая часть артикула («54439-5» → 54439)
            parent = {}
            def find(a):
                while parent.setdefault(a, a) != a:
                    a = parent[a]
                return a
            def join(a, b):
                parent[find(a)] = find(b)
            arts = {}
            for m in c['models']:
                a = m['title'].split(',')[0].strip()
                arts[m['code']] = a
                g = re.match(r'^(.*\S)\s*[-/]\s*\w+$', a) or re.match(r'^([A-Za-zА-Яа-я]+\d+)\s+\d{2}$', a)
                find(norm(a))
                if g:
                    join(norm(a), 'g:' + norm(g.group(1)))
            for m in c['models']:
                ob = load('ob', m['code'])
                for o in (ob or {}).get('colors', []):
                    join(norm(o), norm(arts[m['code']]))
            size_of = {}
            for m in c['models']:
                size_of.setdefault(find(norm(arts[m['code']])), 0)
                size_of[find(norm(arts[m['code']]))] += 1
            for m in c['models']:
                code, a = m['code'], arts[m['code']]
                x = {'a': a}
                ob, s1, sz = load('ob', code), load('s106', code), load('sz', code)
                if ob:
                    src, kind, sp, trimit = ob, 'obimg', specs_ob(ob), False
                elif s1:
                    src, kind, sp, trimit = s1, 's106img', specs_s106(s1, dir), True
                elif sz:
                    src, kind, sp, trimit = sz, 'szimg', specs_sz(sz, dir), False
                else:
                    src = None
                    sp = []
                if sp:
                    x['s'] = sp
                root = find(norm(a))
                if size_of[root] > 1:
                    x['g'] = root.replace('g:', '')
                if src:
                    files = [os.path.join(SRC, kind, f[0]) for f in src['files']]
                    x['n'] = len(files) - 1
                    if not x['n']:
                        del x['n']
                    jobs.append((dir, code, files[0], files[1:], trimit))
                    stat[(dir, kind)] = stat.get((dir, kind), 0) + 1
                else:
                    got = old(dir, c['slug'], code)
                    for k in ('s', 'l'):
                        if k in got:
                            open(os.path.join(out, k, code + '.webp'), 'wb').write(got[k])
                    stat[(dir, 'old' if got else 'none')] = stat.get((dir, 'old' if got else 'none'), 0) + 1
                designs[code] = x
        # по строке на дизайн: правка одного артикула — одна строка в git
        with open(os.path.join(out, 'designs.json'), 'w', encoding='utf-8') as f:
            f.write('{\n' + ',\n'.join(json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(designs[k], ensure_ascii=False, sort_keys=True)
                                        for k in sorted(designs)) + '\n}\n')
    for k in sorted(stat):
        print(k, stat[k])
    with Pool(max(1, (os.cpu_count() or 2))) as p:
        for i, _ in enumerate(p.imap_unordered(job, jobs, 8)):
            if i % 500 == 0:
                print('photos', i, len(jobs), flush=True)


if __name__ == '__main__':
    main()
