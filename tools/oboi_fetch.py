# -*- coding: utf-8 -*-
# python -I tools/oboi_fetch.py <root> <out> [oboykin|studio106|surgaz ...]
# Фото и характеристики артикулов обоев с открытых сайтов (владелец 17.12.2026: «фото по артикулам, в хорошем качестве, как в жизни»;
# образец — oboykin.ru, магазин, который торгует теми же обоями). Цены и остатки не берём. Для tools/oboi_photos.py пишет в <out>:
#   colls.json, match.json        коллекции и артикулы брендов на oboykin.ru; наш код → страница артикула
#   ob/<код>.json, obimg/         oboykin.ru: характеристики («Размеры», «Раппорт», «Вес»…), другие цвета, фото: раппорт и интерьеры
#   s106/<код>.json, s106img/     studio106.ru (поставщик Andrea Rossi, Allori, Bartalucci, Borzagi): артикулы, которых нет на oboykin.ru
#   sz/<код>.json, szimg/         surgaz.ru (поставщик Marburg, Grandeco, Rasch, Artsimple, Hygge): то же; галерея — текстура, рулон, интерьер
# Картинки сохраняются JPEG q90 не больше 1600 (первая) и 1200 (остальные) по длинной стороне. Уже скачанное не качается заново.
# Облако пускает к этим сайтам, только если они разрешены в сети среды (oboykin.ru, studio106.ru, surgaz.ru).
import html as H, io, json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT, OUT = sys.argv[1], sys.argv[2]
WHAT = sys.argv[3:] or ['oboykin', 'studio106', 'surgaz']
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
norm = lambda s: re.sub(r'[^a-z0-9]', '', str(s).lower())
# наша папка фабрики → бренд на oboykin.ru
OB = {'andrearossi': 'andrea-rossi', 'allori': 'alessandro-allori', 'marburg': 'marburg', 'grandeco': 'grandeco', 'artsimple': 'artsimple', 'hygge': 'hygge'}
S106 = ['andrearossi', 'allori', 'bartalucci', 'borzagi']
SZ = {'marburg': 'marburg', 'grandeco': 'grandeco', 'rasch': 'rasch', 'artsimple': 'artsimple', 'hygge': 'hygge_roll'}


def get(url, binary=False):
    err = None
    for a in range(4):
        try:
            r = urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(url, safe=':/%?=&-_.~'), headers={'User-Agent': UA}), timeout=90)
            b = r.read()
            return b if binary else b.decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            err = e
        except Exception as e:
            err = e
        time.sleep(3 + 5 * a)
    raise err


def ours(dir):
    return json.load(open(os.path.join(ROOT, 'web', dir, dir + '.json'), encoding='utf-8'))


def art(m):
    return m['title'].split(',')[0].strip()


def save_pics(code, urls, img):
    files = []
    os.makedirs(os.path.join(OUT, img), exist_ok=True)
    for n, u in enumerate(urls[:3]):
        b = get(u, True)
        if not b:
            continue
        im = Image.open(io.BytesIO(b)).convert('RGB')
        lim = 1600 if n == 0 else 1200
        if max(im.size) > lim:
            k = lim / max(im.size)
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        fn = '%s__%d.jpg' % (code, n)
        im.save(os.path.join(OUT, img, fn), 'JPEG', quality=90)
        files.append([fn, u.rsplit('/', 1)[1], im.size])
    return files


def run(jobs, one, n=4):
    done = 0
    with ThreadPoolExecutor(n) as ex:
        for _ in ex.map(one, jobs):
            done += 1
            if done % 200 == 0:
                print(done, len(jobs), time.strftime('%H:%M:%S'), flush=True)


# ---- oboykin.ru ----
def txt(s):
    return next((p for p in (H.unescape(x).strip() for x in re.split(r'<[^>]+>', s)) if p), '')


def pairs(h, cls):
    i = h.find(cls)
    if i < 0:
        return []
    seg = h[i:h.find('</ul>', i)]
    out = []
    for li in re.findall(r'<li>(.*?)</li>', seg, re.S):
        m = re.match(r'\s*<span[^>]*>(.*?)</span>\s*<span[^>]*>(.*)</span>\s*$', li, re.S)
        if m:
            out.append([txt(m.group(1)), txt(m.group(2))])
    return out


def oboykin():
    B = 'https://www.oboykin.ru/'
    cf = os.path.join(OUT, 'colls.json')
    colls = json.load(open(cf)) if os.path.exists(cf) else {}
    for b in OB.values():
        if b in colls:
            continue
        cat = re.findall(r'href="(catalog/[^/"]+/%s/)"' % re.escape(b), get(B + 'brands/%s/' % b))[0]
        colls[b] = {}
        for c in sorted(set(re.findall(r'href="(%s[^/"]+/)"' % re.escape(cat), get(B + cat)))):
            arts = sorted(set(re.findall(r'href="(%s([^/"]+)/)"' % re.escape(c), get(B + c))))
            colls[b][c] = {'arts': [[u, a] for u, a in arts]}
        json.dump(colls, open(cf, 'w'), ensure_ascii=False, indent=0)
    # наш артикул → страница: ищем по всему бренду (коллекции у магазина бывают названы иначе)
    match = {}
    for dir, b in OB.items():
        idx = {}
        for c in colls[b].values():
            for u, a in c['arts']:
                idx.setdefault(norm(a), u)
        for c in ours(dir):
            for m in c['models']:
                u = idx.get(norm(art(m)))
                if u:
                    match[m['code']] = u
    json.dump(match, open(os.path.join(OUT, 'match.json'), 'w'), indent=0)
    os.makedirs(os.path.join(OUT, 'ob'), exist_ok=True)
    print('oboykin.ru:', len(match), 'артикулов', flush=True)

    def one(j):
        code, url = j
        jf = os.path.join(OUT, 'ob', code + '.json')
        if os.path.exists(jf):
            return
        h = get(B + url)
        if h is None:
            json.dump({'code': code, 'url': url, 'gone': 1}, open(jf, 'w'))
            return
        d = {'code': code, 'url': url, 'specs': pairs(h, 'page-tovarpage__description__list'), 'more': pairs(h, 'page-tovarpage__tabs__list')}
        i = h.find('page-tovarpage__description__var__colors')
        d['colors'] = re.findall(r'title="([^"]+)"', h[i:h.find('</div>', i)]) if i > 0 else []
        i = h.find('tovar-page-gallery')
        d['gallery'] = re.findall(r'<a [^>]*href="(/assets/images/products/[^"]+)"', h[i:h.find('page-tovarpage__gallery__thumbs', i)]) if i > 0 else []
        d['files'] = save_pics(code, [B.rstrip('/') + g for g in d['gallery']], 'obimg')
        json.dump(d, open(jf, 'w'), ensure_ascii=False)
    run(sorted(match.items()), one, 6)


# ---- studio106.ru ----
def studio106():
    match = json.load(open(os.path.join(OUT, 'match.json')))
    # коллекции поставщика: <out>/studio106.json (его собрал tools/oboi_data.py, копия в общих файлах проекта catalog-data/oboi/),
    # их товары — по страницам коллекций
    S = json.load(open(os.path.join(OUT, 'studio106.json'), encoding='utf-8'))
    lf = os.path.join(OUT, 's106_links.json')
    links = json.load(open(lf)) if os.path.exists(lf) else {}
    if not links:
        for c in S:
            n = 1
            while True:
                h = get(c['url'] if n == 1 else c['url'] + 'page-%d/' % n)
                if not h:
                    break
                got = {g for g in re.findall(r'href="(%s([^"/]+)/)"' % re.escape(c['url']), h) if not re.match(r'page-\d+$', g[1])}
                new = [g for g in got if g[0] not in links.values()]
                for full, slug in got:
                    links.setdefault(slug, full)
                if not new or ('page-%d/' % (n + 1)) not in h:
                    break
                n += 1
        json.dump(links, open(lf, 'w'), ensure_ascii=False, indent=0)
    bykey = {}
    for slug, full in links.items():
        m = re.search(r'(?<![0-9])([0-9]{3,}-[0-9]+)', slug) or re.match(r'([0-9]+)', slug)
        if m:
            bykey.setdefault(norm(m.group(1)), full)
    jobs = [(m['code'], art(m), bykey[norm(art(m))]) for dir in S106 for c in ours(dir) for m in c['models']
            if m['code'] not in match and norm(art(m)) in bykey]
    os.makedirs(os.path.join(OUT, 's106'), exist_ok=True)
    print('studio106.ru:', len(jobs), 'артикулов', flush=True)

    def one(j):
        code, a, url = j
        jf = os.path.join(OUT, 's106', code + '.json')
        if os.path.exists(jf):
            return
        h = get(url)
        if not h:
            json.dump({'code': code, 'gone': 1}, open(jf, 'w'))
            return
        specs = [[H.unescape(re.sub(r'<[^>]+>', '', k)).strip(), H.unescape(re.sub(r'<[^>]+>', ' ', v)).strip()]
                 for k, v in re.findall(r'ty-product-feature__label">(.*?)</div>\s*<div class="ty-product-feature__value">(.*?)</div>', h, re.S)]
        og = re.search(r'og:image" content="([^"]+)"', h)
        d = {'code': code, 'url': url, 'specs': specs, 'img': og.group(1) if og else None, 'files': []}
        if d['img']:
            # картинка 1140 из галереи товара: оригинал бывает огромным PNG
            th = d['img'].replace('/images/detailed/', '/images/thumbnails/1140/1140/detailed/')
            d['files'] = save_pics(code, [th], 's106img') or save_pics(code, [d['img']], 's106img')
        json.dump(d, open(jf, 'w'), ensure_ascii=False)
    run(jobs, one)


# ---- surgaz.ru ----
def surgaz():
    B = 'https://surgaz.ru'
    match = json.load(open(os.path.join(OUT, 'match.json')))
    ajax = lambda q: get(B + '/ajax.php?ajax=Y&' + urllib.parse.urlencode(q))
    jobs = []
    for dir, sb in SZ.items():
        # коллекции бренда: первые 16 на странице, остальные сайт догружает кнопкой «Показать больше» (act catalogs)
        h = get(B + '/katalog/%s/' % sb)
        w = re.search(r'id="wrap-catalogs"[^>]*', h)
        if w:
            h += ajax({'PAGEN_1': 1, 'SECTION_ID': re.search(r'data-section="(\d+)"', w.group(0)).group(1), 'PAGE_ELEMENT_COUNT': 300, 'LANGUAGE_ID': 'ru', 'act': 'catalogs'})
        colls = sorted(set(re.findall(r'href="/katalog/([^"/]+)/"', h)) - set(SZ.values()))
        for c in ours(dir):
            need = [m for m in c['models'] if m['code'] not in match]
            cand = [s for s in colls if norm(s).endswith(norm(c['slug']))]
            if not need or not cand:
                continue
            h = get(B + '/katalog/%s/' % cand[0])
            w = re.search(r'id="wrap-news"[^>]*', h)
            cnt, sec = (re.search(r'data-count="(\d+)"', w.group(0)), re.search(r'data-section="(\d+)"', w.group(0))) if w else (None, None)
            if cnt and sec and int(cnt.group(1)) > 15:
                h += ajax({'PAGEN_1': 1, 'SECTION_ID': sec.group(1), 'PAGE_ELEMENT_COUNT': cnt.group(1), 'LANGUAGE_ID': 'ru', 'act': 'collection'})
            items = {}
            for it in re.split(r'<div class="item" id=', h)[1:]:
                num = re.search(r'<strong class="number">([^<]+)', it)
                if not num:
                    continue
                mat, size = re.search(r'<ins>МАТЕРИАЛ</ins>\s*([^<]+)', it), re.search(r'<ins>РАЗМЕР</ins>\s*([^<]+)', it)
                items.setdefault(norm(H.unescape(num.group(1))), {'art': H.unescape(num.group(1)).strip(), 'gal': re.findall(r'data-fancybox="gallery_\d+" data-src="([^"]+)"', it),
                                                                 'mat': mat.group(1).strip() if mat else '', 'size': size.group(1).strip() if size else ''})
            jobs += [(m['code'], items[norm(art(m))]) for m in need if norm(art(m)) in items]
    os.makedirs(os.path.join(OUT, 'sz'), exist_ok=True)
    print('surgaz.ru:', len(jobs), 'артикулов', flush=True)

    def one(j):
        code, x = j
        jf = os.path.join(OUT, 'sz', code + '.json')
        if not os.path.exists(jf):
            json.dump(dict(x, code=code, files=save_pics(code, [B + g for g in x['gal']], 'szimg')), open(jf, 'w'), ensure_ascii=False)
    run(jobs, one)


for w in WHAT:
    {'oboykin': oboykin, 'studio106': studio106, 'surgaz': surgaz}[w]()
