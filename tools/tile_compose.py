# Состав коллекций плитки как на сайте фабрики: к своим позициям коллекции добавляются компаньоны,
# которые фабрика показывает на странице коллекции (Авентура у Global Tile: свои 2 плитки и ещё 3 из Мармариса, Бухары, Листелло).
#
#   python -I tools/tile_compose.py <root> <report.json> [--photos <папка>]
#
# report.json: [{code, brand, name, ok, items: [{art, title, size, img, photo?, archive?, discontinued?}]}] — что показано
# на странице коллекции у фабрики (собирается на ПК владельца, сайты фабрик из облака закрыты).
# Компаньон, который у нас есть в другой коллекции (любого бренда плитки), копируется со своими кодом, названием, типом
# и размером, с полем from — из какой он коллекции, и pk — пачка фото этой коллекции (<бренд>/<slug>): фото не дублируется.
# Компаньон, которого у нас нет нигде, добавляется, только если для него скачано фото (item.photo, лежит в --photos):
# фото потом нужно прогнать через tools/tile_style.py (коды печатаются в конце). Снятые с производства (archive, discontinued)
# не добавляются. Повторный запуск ничего не дублирует: всё, что добавил прошлый запуск (co: 1), сначала снимается.
import json, os, re, sys

ROOT, REPORT = sys.argv[1], sys.argv[2]
PHOTOS = sys.argv[sys.argv.index('--photos') + 1] if '--photos' in sys.argv else ''
DIRS = ['globaltile', 'belani', 'lbceramics', 'artkera', 'altacera', 'delacora', 'newtrend', 'lcm', 'almaceramica', 'itaca']


def norm(a):
    # артикулы на сайтах пишут то кириллицей (MСR), то с хвостом сорта (-3, /40)
    a = str(a or '').upper().translate(str.maketrans('СМРВАЕКНОТХ', 'CMPBAEKHOTX'))
    return re.sub(r'(-\d+|/\d+)$', '', a.strip())


def path(d):
    return os.path.join(ROOT, 'web', d, d + '.json')


def photo(d, code):
    return all(os.path.exists(os.path.join(ROOT, 'web', d, k, code + '.webp')) for k in ('s', 'l'))


DATA = {d: json.load(open(path(d), encoding='utf-8')) for d in DIRS if os.path.exists(path(d))}
for cs in DATA.values():
    for c in cs:
        c['models'] = [m for m in c['models'] if not m.get('co')]
IDX, SLUG = {}, {}
for d, cs in DATA.items():
    for c in cs:
        SLUG[(d, c['name'])] = re.sub(r'[^a-z0-9]+', '-', c['slug'].lower())
        for m in c['models']:
            for k in (m['code'], m.get('art') or m['code']):
                IDX.setdefault(norm(k), (d, c['name'], m))


def kind_of(t):
    return 'Керамогранит' if t.lower().startswith('керамогранит') and not re.search(r'декор|бордюр', t, re.I) \
        else 'Декор и бордюр' if re.search(r'спец|декор|бордюр|панно|вставка|листелло', t, re.I) else 'Настенная плитка'


def size_of(t, s):
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*[*xх×]\s*(\d+(?:[.,]\d+)?)', t) or re.search(r'(\d+(?:[.,]\d+)?)\s*[*xх×]\s*(\d+(?:[.,]\d+)?)', s or '')
    if not m:
        return ''
    a, b = sorted(float(v.replace(',', '.')) for v in m.groups())
    f = lambda v: ('%g' % v).replace('.', ',')
    return f(a) + '×' + f(b)


added, fresh, skipped = 0, [], 0
for r in json.load(open(REPORT, encoding='utf-8')):
    if r.get('ok') or r['brand'] not in DATA:
        continue
    d = r['brand']
    c = next((c for c in DATA[d] if c['name'] == r['name']), None)
    if not c:
        continue
    own = {norm(k) for m in c['models'] for k in (m['code'], m.get('art') or m['code'])}
    for it in r['items']:
        if it.get('archive') or it.get('discontinued'):
            continue
        k = norm(it.get('art'))
        if not k or k in own:
            continue
        hit = IDX.get(k)
        if hit:
            sd, sname, m = hit
            if not photo(sd, m['code']):
                skipped += 1
                continue
            new = dict(m)
            # фото компаньона берётся из пачки его коллекции, а не копируется в эту: иначе сайт перерастёт 1 ГБ
            new['pk'] = sd + '/' + SLUG[(sd, sname)]
            if sname != c['name']:
                new['from'] = sname
            else:
                new.pop('from', None)
        elif it.get('photo') and PHOTOS and os.path.exists(os.path.join(PHOTOS, os.path.basename(it['photo']))):
            t = re.sub(r'\s+', ' ', it.get('title') or '').strip()
            code = re.sub(r'[^A-Za-z0-9_.-]', '_', norm(it['art']))
            kind = kind_of(t)
            size = size_of(t, it.get('size'))
            col = re.search(r'\s([А-ЯЁ][а-яё-]+(?:\s[а-яё-]+)?)(?=\s+\d|\s*$)', t[t.find(it['art']) + len(it['art']):] if it['art'] in t else '')
            sname = re.search(r'([А-ЯЁ][А-Яа-яё -]+?)\s*/', t)
            new = dict(code=code, title=' '.join(v for v in [kind, col.group(1).lower() if col else '', size] if v), kind=kind, size=size, art=it['art'])
            sname = re.sub(r'^(Керамогранит|Плитка|Декор|Бордюр)\s+', '', sname.group(1).strip()) if sname else ''
            if sname and sname != c['name']:
                new['from'] = sname
            fresh.append((d, code, os.path.basename(it['photo'])))
        else:
            skipped += 1
            continue
        new['co'] = 1  # добавлено этим скриптом: следующий запуск снимает и добавляет заново
        c['models'].append(new)
        own.add(k)
        added += 1

for d, cs in DATA.items():
    with open(path(d), 'w', encoding='utf-8') as f:
        json.dump(cs, f, ensure_ascii=False, indent=1)
print('added', added, 'skipped (no photo)', skipped, 'new photos to style', len(fresh))
for d, code, src in fresh:
    print('style', d, code, src)
