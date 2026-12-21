"""Фотоотчёты на главной: фото из постов группы ВК -> photos/foto/ и r31/foto.json.

    python -I tools/foto_photos.py <папка с постами> <корень проекта> <portal-media>

В папке с постами по папке на пост, имя папки = номер поста на стене группы (wall-174872507_<номер>),
внутри фото поста в порядке поста: 1.jpg, 2.jpg, ... (как их отдаёт ВК, самый крупный размер).
Каждый пост становится объектом vk<номер>: две ширины WebP, 480 для сетки, 1280 для просмотра крупно. Фото лежат
в репозитории portal-media (foto/), в самом сайте им не хватит места; сборка берёт их оттуда по адресу ../portal-media/foto/.
Объекты в r31/foto.json идут от новых к старым (по номеру поста). Объект, который уже есть, пересобирается.
Убрать объект: удалить его из r31/foto.json и его файлы foto/vk<номер>-*.webp в portal-media.
Какие посты брать, решает салон: только готовые объекты, без процесса работ, обзоров товара и скриншотов отзывов.
"""
import io
import json
import os
import re
import sys

from PIL import Image, ImageOps

SRC, ROOT, MEDIA = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(MEDIA, 'foto')
DATA = os.path.join(ROOT, 'r31', 'foto.json')
GROUP = 174872507
SIZES = ((480, 72), (1280, 76))   # ширина, качество WebP

os.makedirs(OUT, exist_ok=True)
data = json.load(io.open(DATA, encoding='utf-8')) if os.path.exists(DATA) else {}
objects = {o['id']: o for o in data.get('objects', [])}

for post in sorted(d for d in os.listdir(SRC) if d.isdigit()):
    files = sorted((f for f in os.listdir(os.path.join(SRC, post)) if re.fullmatch(r'\d+\.(jpe?g|png|webp)', f, re.I)), key=lambda f: int(f.split('.')[0]))
    if not files:
        continue
    oid = 'vk' + post
    for old in os.listdir(OUT):
        if old.startswith(oid + '-'):
            os.remove(os.path.join(OUT, old))
    dims = []
    for n, f in enumerate(files, 1):
        im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, post, f))).convert('RGB')
        for w, q in SIZES:
            small = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            small.save(os.path.join(OUT, '%s-%d-%d.webp' % (oid, n, w)), 'WEBP', quality=q, method=5)
        big = min(im.width, SIZES[-1][0])
        dims.append([big, round(im.height * big / im.width)])
    objects[oid] = {'id': oid, 'post': 'https://vk.com/wall-%d_%s' % (GROUP, post), 'photos': dims}
    print(oid, len(dims), 'фото')

data = {
    '_': 'Фотоотчёты на главной: готовые объекты из постов группы ВК с #foto@portaldd, каждый своей группой фото, без подписей. '
         'Фото в portal-media: foto/<id>-<n>-480.webp и -1280.webp, photos: [ширина, высота] крупного. Собирает tools/foto_photos.py',
    'objects': sorted(objects.values(), key=lambda o: -int(o['id'][2:])),
}
text = re.sub(r'\[\s+(\d+),\s+(\d+)\s+\]', r'[\1, \2]', json.dumps(data, ensure_ascii=False, indent=1))   # [ширина, высота] в строку
io.open(DATA, 'w', encoding='utf-8', newline='\n').write(text + '\n')
print('объектов', len(data['objects']))
