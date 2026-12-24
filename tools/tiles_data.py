# -*- coding: utf-8 -*-
# python -I tiles_data.py <project dir> [--gt <xlsx>] [--artkera <dir with the two xlsx>] [--pages <interiors report.json>] [--lb <zone1 csv>] [--itaca <itaca.json>] [--winer <winer.json>] [--map <out json>]
# Tile collections for the catalogue's «Плитка» section from what the factories give their dealers (07.12.2026, via the salon):
#   Global Tile: the dealer's xlsx (status Out = no longer made: left out); Artkera Group's six brands: the two xlsx of
#   artkera.ru → Партнерам → Контент для загрузки; LB Ceramics: lb-ceramics.ru/bitrix/catalog_export/zone1_d4j.csv;
#   ITACA: azzoceramics.com, gathered into itaca.json. Ennface, Eternal: ennface.ru, eternaltiles.ru, gathered into winer.json. The price columns are never read: the site shows no prices.
# Writes web/<dir>/<dir>.json the way the floors are: [{slug, name, url, kind [], surf [], about, specs [[k, v]], size?, models [{code, title, kind, size, art?}]}].
# --map: code → the name of the photo file the downloads saved (src/<dir>/<file>.jpg), for tiles_photos.py.
import csv, glob, json, os, re, sys
from collections import OrderedDict

ROOT = sys.argv[1]
ARGS = {sys.argv[i]: sys.argv[i + 1] for i in range(2, len(sys.argv) - 1) if sys.argv[i].startswith('--')}
PHOTO = {}  # dir → {model code: [source folder, file stem]}

TR = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя', ['a', 'b', 'v', 'g', 'd', 'e', 'e', 'zh', 'z', 'i', 'y', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'u', 'f',
                                                    'h', 'ts', 'ch', 'sh', 'sch', '', 'y', '', 'e', 'yu', 'ya']))


def slugify(s):
    s = ''.join(TR.get(ch, ch) for ch in s.lower())
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-') or 'x'


def rus(name):
    # «Анима / Anima» → «Анима»; a name with no Russian part stays whole
    name = re.sub(r'\s+', ' ', str(name or '')).strip()
    name = name.split('/')[0].strip() if '/' in name else name
    return re.sub(r'\s+BL$', '', name)


def num(x):
    x = float(str(x).replace(',', '.'))
    return ('%g' % x).replace('.', ',')


def cm(fmt, unit='mm'):
    # «600x1200» (мм) → «60×120»; «20x60» (см) stays
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)\s*[xх×*]\s*(\d+(?:[.,]\d+)?)', str(fmt or ''))
    if not m:
        return ''
    a, b = (float(v.replace(',', '.')) for v in m.groups())
    if unit == 'mm':
        a, b = a / 10, b / 10
    return num(a) + '×' + num(b)


def mm(c):
    # «60×120» → «600×1200» (мм) for the calculator
    a, b = (float(v.replace(',', '.')) * 10 for v in c.split('×'))
    return '%g×%g' % (a, b)


def uniq(xs):
    out = []
    for x in xs:
        x = re.sub(r'\s+', ' ', str(x or '')).strip()
        if x and x not in out:
            out.append(x)
    return out


SURF = {'суперполированная': 'Полированная', 'полированная': 'Полированная', 'матовая': 'Матовая', 'глянцевая': 'Глянцевая',
        'лаппатированная': 'Лаппатированная', 'сатинированная': 'Сатинированная', 'сахарный эффект': 'Сахарный эффект',
        'рельефная': 'Рельефная', 'структурированная': 'Рельефная', 'карвинг': 'Рельефная'}


def surfaces(vals):
    out = []
    for v in vals:
        for p in re.split(r'\s*[,/;+]\s*', str(v or '')):
            s = SURF.get(p.strip().lower())
            if s and s not in out:
                out.append(s)
    return out


ORDER = ['Керамогранит', 'Настенная плитка', 'Напольная плитка', 'Мозаика', 'Декор и бордюр']
COLOR = {'бел.': 'белый', 'беж.': 'бежевый', 'сер.': 'серый', 'черн.': 'черный', 'кор.': 'коричневый', 'зелен.': 'зеленый', 'син.': 'синий',
         'светло-беж.': 'светло-бежевый', 'св.беж.': 'светло-бежевый', 'светло-сер.': 'светло-серый', 'светл. сер.': 'светло-серый',
         'темно-сер.': 'темно-серый', 'серо-беж.': 'серо-бежевый', 'светло-кор.': 'светло-коричневый', 'темно-беж.': 'темно-бежевый',
         'серо-кор.': 'серо-коричневый', '_': ''}


def color(c):
    c = re.sub(r'\s+', ' ', str(c or '')).strip()
    return COLOR.get(c.lower(), c.lower())


def collection(models, **kw):
    # models: [{code, title, kind, size}], base tiles first, then décor; one size for the whole collection goes to the calculator
    models.sort(key=lambda m: (ORDER.index(m['kind']) if m['kind'] in ORDER else 9, m.get('size', ''), m['title']))
    kinds = [k for k in ORDER if any(m['kind'] == k for m in models)]
    sizes = uniq(m.get('size') for m in models)
    head = [['Тип', ', '.join(kinds)]] + ([['Формат, см', ', '.join(sorted(sizes, key=lambda s: [float(v.replace(',', '.')) for v in s.split('×')]))]] if sizes else [])
    c = OrderedDict(slug='', name=kw['name'], url=kw.get('url', ''), kind=kinds, surf=kw.get('surf', []), about=kw.get('about', ''),
                    specs=head + [r for r in kw.get('specs', []) if r[1]])
    if kw.get('tour'):
        c['tour'] = kw['tour']  # the factory's 3D tour of the collection (Artkera Group)
    base = uniq(m.get('size') for m in models if m['kind'] != 'Декор и бордюр')
    if len(base) == 1:
        c['size'] = mm(base[0])
    # each position's own type (the source's word: «Бордюр», «Панно»), size in cm (its photo is cut to it, tools/tile_style.py)
    # and article for the tile list; art only where it is not the code
    c['models'] = [OrderedDict(code=m['code'], title=m['title'], kind=m.get('type') or m['kind'], size=m.get('size', ''),
                               art=m.get('art', m['code'])) for m in models]
    return c


def finish(dirname, cols):
    seen = {}
    cols.sort(key=lambda c: c['name'].lower())
    for c in cols:
        s = slugify(c['name'])
        seen[s] = seen.get(s, 0) + 1
        c['slug'] = s if seen[s] == 1 else s + '-' + str(seen[s])
        titles = {}
        for m in c['models']:  # two positions with the same name: the code tells them apart
            titles.setdefault(m['title'], []).append(m)
        for t, ms in titles.items():
            if len(ms) > 1:
                for m in ms:
                    m['title'] = t + ', арт. ' + m.get('art', m['code'])
        for m in c['models']:
            if m.get('art') == m['code']:
                m.pop('art')
    d = os.path.join(ROOT, 'web', dirname)
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, dirname + '.json'), 'w', encoding='utf-8') as f:
        json.dump(cols, f, ensure_ascii=False, indent=1)
    print(dirname, 'collections', len(cols), 'models', sum(len(c['models']) for c in cols))


def rows(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    r = list(wb.worksheets[0].iter_rows(values_only=True))
    return [dict(zip(r[0], x)) for x in r[1:] if any(v not in (None, '') for v in x)]


def fname(code):
    return re.sub(r'[/\\:*?"<>| ]', '_', code)


# ---- Global Tile ----
if '--gt' in ARGS:
    BRAND = {'GlobalTile': 'globaltile'}
    groups = OrderedDict()
    for x in rows(ARGS['--gt']):
        if x.get('Статус') == 'Out' or x.get('Марка') not in BRAND or not x.get('Артикул'):
            continue
        groups.setdefault((BRAND[x['Марка']], x['Коллекция']), []).append(x)
    out = {}
    for (d, coll), xs in groups.items():
        models = []
        for x in xs:
            art = str(x['Артикул']).strip()
            n = re.sub(r'\s+', ' ', str(x['Наименование']))
            n = n[len(art):].strip() if n.startswith(art) else re.sub(r'^\S+\s+', '', n)
            typ = n[:n.find(coll)].strip() if coll in n else ''
            rest = n[n.find(coll) + len(coll):] if coll in n else n
            rest = re.sub(r'\s*\d+\s*\\\s*[\d,.]+\s*$', '', rest)
            rest = re.sub(r'\d+(?:[.,]\d+)?\s*[xх×*]\s*\d+(?:[.,]\d+)?', ' ', rest)
            col = str(x.get('Цвет') or '').strip()
            rest = rest.replace(col, ' ', 1) if col and col != '_' else rest
            rest = re.sub(r'^BL\b', '', re.sub(r'[_\s]+', ' ', rest).strip()).strip()
            typ = typ.replace('облиц.', 'облицовочная')
            size = cm(x.get('Формат'))
            mat = 'Керамогранит' if x.get('Материал') == 'Керамогранит' else 'Напольная плитка' if x.get('Назначение') == 'Напольная' else 'Настенная плитка'
            kind = 'Декор и бордюр' if re.search(r'декор|бордюр|панно|вставка', typ + ' ' + rest, re.I) else mat
            title = ' '.join(v for v in [typ or kind, color(col), size, rest] if v)
            code = str(x['Код']).strip()
            PHOTO.setdefault(d, {})[code] = ['globaltile', fname(art)]
            models.append(dict(code=code, title=title, kind=kind, size=size, art=art))
        pei = uniq(x.get('PEI') for x in xs)
        specs = [['Поверхность', ', '.join(uniq(x.get('Тип поверхности') for x in xs))],
                 ['Рисунок', ', '.join(uniq(x.get('Рисунок') for x in xs))],
                 ['Эффект', ', '.join(uniq(x.get('Эффекты') for x in xs))],
                 ['Назначение', ', '.join(uniq(x.get('Назначение') for x in xs))],
                 ['Ректификация', 'Да' if any(x.get('Ректификация') == 'Да' for x in xs) else ''],
                 ['Морозостойкость', 'Да' if all(x.get('Морозостойкость') == 'Да' for x in xs) else ''],
                 ['Класс износостойкости (PEI)', ', '.join(map(str, pei))],
                 ['Страна', ', '.join(v.capitalize() for v in uniq(x.get('Страна') for x in xs))]]
        out.setdefault(d, []).append(collection(models, name=rus(coll), surf=surfaces(x.get('Тип поверхности') for x in xs), specs=specs))
    for d, cols in out.items():
        finish(d, cols)

# ---- Artkera Group: Artkera Group, AltaCera, NewTrend, Delacora, LCM, ALMA ceramica ----
if '--artkera' in ARGS:
    A = ARGS['--artkera']
    C = rows(glob.glob(os.path.join(A, '*Коллекции.xlsx'))[0])
    T = rows(glob.glob(os.path.join(A, '*Плитки.xlsx'))[0])
    BR = OrderedDict([('Artkera Group', 'artkera'), ('AltaCera', 'altacera'), ('NewTrend', 'newtrend'), ('Delacora', 'delacora'), ('LCM', 'lcm'),
                      ('ALMA ceramica', 'almaceramica')])
    page = lambda c: str(c['Интерьеры']).split('#')[0].rstrip('/')
    # --pages: the downloads' report of the interiors ({"<dir>/<slug>": {"page": the collection's page}}), checked on artkera.ru
    PAGES = {k: v['page'].split('#')[0].rstrip('/') for k, v in json.load(open(ARGS['--pages'], encoding='utf-8')).items()
             if 'artkera.ru/collections/' in (v.get('page') or '')} if '--pages' in ARGS else {}
    info = {}  # article → the collection rows (description, link) that list it
    for c in C:
        for a in re.split(r'[\s,;]+', str(c.get('Состав коллекции') or '').strip()):
            if a:
                info.setdefault(a, []).append(c)
    KIND = {'керамогранит': 'Керамогранит', 'плитка настенная': 'Настенная плитка', 'мозаика': 'Мозаика'}
    groups = OrderedDict()
    for t in T:
        a = str(t.get('Артикул') or '').strip()
        if not a:
            continue
        for b, d in BR.items():
            for cn in re.split(r'\s*,\s*', str(t.get('В коллекции ' + b) or '').strip()):  # a tile can be in several collections
                if cn:
                    groups.setdefault((d, b, cn), OrderedDict())[a] = t
    out = {}
    for (d, b, cn), ts in groups.items():
        models, rowsc = [], []
        for a, t in ts.items():
            k = KIND.get(str(t.get('Тип') or '').strip().lower(), 'Декор и бордюр')
            size = cm(t.get('Формат, вxш, мм'))
            PHOTO.setdefault(d, {})[a] = ['artkera', fname(a)]
            typ = str(t.get('Тип') or '').strip().capitalize()
            models.append(dict(code=a, title=' '.join(v for v in [rus(t.get('Наименование')), size] if v), kind=k, size=size,
                               type=k if k != 'Декор и бордюр' else typ or k))
            rowsc += [c for c in info.get(a, []) if c.get('Бренд') and b in str(c['Бренд']) and c not in rowsc]
        # a tile shared by several collections lists them all, so the page, text and 3D tour come from the collection's own row:
        # the one whose page is the collection's page on artkera.ru as checked on the site (--pages), else the one with its name;
        # the xlsx has a few wrong links (Джаст → Islandia), and another collection's text is worse than none
        own = [c for c in rowsc if rus(c.get('Наименование')).lower() == rus(cn).lower()]
        url = PAGES.get(d + '/' + slugify(rus(cn)), '') or next((page(c) for c in own + rowsc if c.get('Интерьеры')), '')
        mine = [c for c in C if c.get('Интерьеры') and page(c).lower() == url.lower()] or own
        about = max((str(c.get('Описание') or '').strip() for c in mine), key=len, default='')
        tour = next((str(c['3D-тур']).strip() for c in mine if c.get('3D-тур')), '')
        if tour and url.rsplit('/', 1)[-1].split('-')[0].lower() not in tour.lower():  # a tour of another collection (Special Marmo → Soul)
            tour = ''
        tv = list(ts.values())
        specs = [['Поверхность', ', '.join(uniq(t.get('Поверхность') for t in tv))],
                 ['Рельеф', 'Есть' if any(str(t.get('Рельеф') or '') == 'Да' for t in tv) else ''],
                 ['Ректификация', 'Да' if any(str(t.get('Ректификация') or '') == 'Да' for t in tv) else ''],
                 ['Класс износостойкости (PEI)', ', '.join(uniq(t.get('Класс износостойкости') for t in tv))],
                 ['Противоскольжение', ', '.join(uniq(t.get('Коэффициент противоскольжения') for t in tv))]]
        out.setdefault(d, []).append(collection(models, name=rus(cn), url=url, about=about, tour=tour, surf=surfaces(t.get('Поверхность') for t in tv), specs=specs))
    for d, cols in out.items():
        finish(d, cols)

# ---- LB Ceramics ----
if '--lb' in ARGS:
    with open(ARGS['--lb'], encoding='utf-8-sig', newline='') as f:
        L = list(csv.DictReader(f, delimiter='\t'))
    groups = OrderedDict()
    for x in L:
        if x.get('ID'):
            groups.setdefault(x['Коллекция'], []).append(x)
    cols = []
    for coll, xs in groups.items():
        name, models = rus(coll), []
        for x in xs:
            t = (x.get('Тип') or '').lower()
            mat = x.get('Материал') or ''
            kind = 'Декор и бордюр' if 'decor' in t or 'set' in t else 'Керамогранит' if 'грани' in mat.lower() else 'Напольная плитка' if t == 'floor' else 'Настенная плитка'
            size = cm(x.get('Формат'), 'cm')
            n = re.sub(r'\(ст\. ?арт\.[^)]*\)', '', x.get('Название') or '')
            n = n.replace(x.get('Артикул') or '\0', '').replace(name, '')
            n = re.sub(r'\d+(?:[.,]\d+)?\s*[xх×]\s*\d+(?:[.,]\d+)?', size, n)
            title = re.sub(r'\s+', ' ', n).strip()
            PHOTO.setdefault('lbceramics', {})[x['ID']] = ['lb', fname(x['ID'])]
            models.append(dict(code=x['ID'], title=title, kind=kind, size=size, art=(x.get('Артикул') or x['ID']).strip()))
        url = re.sub(r'[^/]+/?$', '', xs[0].get('URL') or '')
        specs = [['Поверхность', ', '.join(uniq(x.get('Тип поверхности') for x in xs))],
                 ['Эффект', ', '.join(uniq(x.get('Декоративный эффект поверхности') for x in xs))],
                 ['Назначение', ', '.join(uniq(x.get('Назначение') for x in xs))],
                 ['Толщина, мм', ', '.join(uniq(x.get('Толщина') for x in xs))],
                 ['Ректификация', 'Да' if any((x.get('Ректификат') or '').lower() in ('да', 'y', '1') for x in xs) else ''],
                 ['Класс износостойкости (PEI)', ', '.join(uniq(x.get('Класс износостойкости') for x in xs))],
                 ['Противоскольжение', ', '.join(uniq(x.get('Степень противоскольжения') for x in xs))]]
        cols.append(collection(models, name=name, url=url, surf=surfaces(x.get('Тип поверхности') for x in xs), specs=specs))
    finish('lbceramics', cols)

# ---- ITACA (azzoceramics.com, the distributor) ----
# The site files the tiles by format and finish (six series: Porcelain 60×60, Craft, Glossy...). In the catalogue ITACA goes like
# every other brand (owner, 24.12.2026): a collection is one design, inside are its colours, sizes and finishes.
# The design is the tile's name without the colour at the end («Adison Dark», «Adison Pista» → «Adison»).
ITACA_TONE = set('Aqua Beige Bianco Black Blue Brown Crema Dark Dove Gold Green Grey Gris Ivory Light Natural Nero Pearl Pista Pure Silver Sky Snow Steel White'.split())
ITACA_WHOLE = {'Brazilian Blue', 'Ethipian White', 'Royal White', 'Super White'}  # the colour is part of the stone's name
ITACA_FINISH = OrderedDict([('GLOSSY', 'Glossy'), ('CRAFT', 'Craft'), ('FLEX', 'Flex Lappato'), ('SUGAR', 'Sugar'), ('PUNCH', 'Punch')])
# the site does not say what surface Craft, Punch and the 60×60 have: they stay out of the surface filter
ITACA_SURF = {'Glossy': 'Глянцевая', 'Flex Lappato': 'Лаппатированная', 'Sugar': 'Сахарный эффект'}


def itaca_design(n):
    w = n.split()
    return n if n in ITACA_WHOLE or len(w) == 1 or w[-1] not in ITACA_TONE else ' '.join(w[:-1])


if '--itaca' in ARGS:
    I = json.load(open(ARGS['--itaca'], encoding='utf-8'))
    groups = OrderedDict()
    for x in I:
        ser = x['series'].upper()
        fin = next((v for k, v in ITACA_FINISH.items() if k in ser), '')
        n = re.sub(r'\s+', ' ', x['name']).strip().upper()
        n = re.sub(r'^(?:%s)\s+' % '|'.join(ITACA_FINISH), '', n).title()
        # the series' own size first: a few photo names on the site carry another one (royal-white 60x120 in 60×60)
        fs = re.search(r'\d+\s*[xх×]\s*\d+', x['series'])
        size = cm(fs.group(0) if fs else x.get('format') or '', 'cm')
        # the same design in two series: the downloads named its photo <slug>__<series> (field file)
        code = os.path.splitext(x.get('file') or x['slug'])[0]
        PHOTO.setdefault('itaca', {})[code] = ['itaca', fname(code)]
        # no article: code is the design's slug; the finish in the name tells apart the same colour in two series
        groups.setdefault(itaca_design(n), []).append((x, fin, dict(code=code, title=' '.join(v for v in [n, fin, size] if v),
                                                                    kind='Керамогранит', size=size, art='')))
    cols = []
    for name, xs in groups.items():
        surf = surfaces(ITACA_SURF.get(f, '') for _, f, _ in xs)
        # one tile: its own page; several: the brand's page, the site has none for a design
        url = xs[0][0]['url'] if len(xs) == 1 else 'https://azzoceramics.com/katalog/itaca/'
        cols.append(collection([m for _, _, m in xs], name=name, url=url, surf=surf, specs=[]))
    finish('itaca', cols)

# ---- Ennface, Eternal (ennface.ru, eternaltiles.ru: the brands' own sites, Winer Group) ----
if '--winer' in ARGS:
    # winer.json: [{brand, coll, name, art, size «600x1200», mm (thickness), surf, tex, faces}], one row a position with a photo;
    # coll is the family of designs (Camelot Olive, Camelot Sand → Camelot): the sites list positions only
    WS = {'MATT+RELIEF': ('матовая с рельефом', 'матовая/рельефная'), 'STRUCTURED': ('структурированная', 'структурированная'),
          'CARVING': ('карвинг', 'карвинг'), 'FULL LAPPATO': ('лаппатированная', 'лаппатированная'), 'LAPPATO MATT': ('лаппатированная', 'лаппатированная'),
          'GLOSSY': ('глянцевая', 'глянцевая'), 'HIGH GLOSSY': ('глянцевая', 'глянцевая'), 'METALLIC': ('металлик', ''), 'BRUSHED': ('брашированная', ''),
          'GLU': ('', '')}  # the rest are kinds of matt: SP, SCS, DG, Digi, Flex
    WT = {'STONE': 'Камень', 'MONOCOLOR': 'Однотонный', 'WOOD': 'Дерево', 'MARBLE': 'Мрамор', 'LOFT': 'Лофт', 'PATTERN': 'Узор', 'ONIX': 'Оникс',
          'INDUSTRIAL': 'Индустриальный', 'FLORISTRY': 'Растения'}
    groups = OrderedDict()
    for x in json.load(open(ARGS['--winer'], encoding='utf-8')):
        groups.setdefault((x['brand'].lower(), x['coll']), []).append(x)
    out = {}
    for (d, coll), xs in groups.items():
        models, surf, words, slip = [], [], [], []
        for x in xs:
            r = re.search(r'R1?\d$', x['surf'].strip())
            word, facet = WS.get(re.sub(r'\s*R1?\d$', '', x['surf'].strip().upper()), ('матовая', 'матовая'))
            size = cm(x['size'])
            PHOTO.setdefault(d, {})[x['art']] = [d, x['art']]
            title = ', '.join(v for v in [x['name'] + ' ' + size, word, x['mm'] + ' мм' if float(x['mm']) >= 15 else ''] if v)
            models.append(dict(code=x['art'], title=title, kind='Керамогранит', size=size))
            surf.append(facet)
            words.append(word.capitalize())
            slip.append(r.group(0) if r else '')
        faces = sorted({int(x['faces']) for x in xs if x.get('faces')})
        specs = [['Поверхность', ', '.join(uniq(words))], ['Рисунок', ', '.join(uniq(WT.get(x['tex']) for x in xs))],
                 ['Толщина, мм', ', '.join(sorted(uniq(x['mm'] for x in xs), key=float))],
                 ['Разных рисунков плитки', '–'.join(map(str, uniq([faces[0], faces[-1]]))) if faces and faces[-1] > 1 else ''],
                 ['Противоскольжение', ', '.join(uniq(slip))]]
        out.setdefault(d, []).append(collection(models, name=coll, surf=surfaces(surf), specs=specs))
    for d, cols in out.items():
        finish(d, cols)

if '--map' in ARGS:
    json.dump(PHOTO, open(ARGS['--map'], 'w', encoding='utf-8'), ensure_ascii=False)
