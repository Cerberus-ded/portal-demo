"""python -I tools/room_photos.py <корень проекта>
Фото карточек разделов (главная и обзор каталога), все 4:5: photos/k-<раздел>-<ширина>.webp.
Двери: дверь из каталога на простой стене, пол тоже из каталога. Плитка и сантехника: интерьеры коллекций плитки
в гамме главного экрана (белый мрамор и бирюза): Global Tile «Анима» и New Trend «Интенсити».
Полы: интерьер коллекции Blackwood с сайта Таркетт, не фото выполненных работ (слово владельца, 25.12.2026).
Исходник лежит в web/tarkett/src/ и в git не хранится: без него k-poly остаётся прежним.
Обои (k-oboi) здесь не делаются: их фото прежнее.
"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = sys.argv[1]
W, H, FLOOR_Y, DOOR_H = 1200, 1500, 1290, 1130


def packed(pack, code):
    """фото модели из собранного пакета фабрики"""
    with open(os.path.join(ROOT, pack + ".json"), encoding="utf-8") as f:
        return Image.open(io.BytesIO(base64.b64decode(json.load(f)[code].split(",", 1)[1])))


def perspective(dst, src):
    a, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return list(np.linalg.solve(np.array(a, float), np.array(b, float)))


def shade(im, rects, blur, colour, box):
    """мягкая тень: прямоугольники (x0, y0, x1, y1, сила) размыты на четверти размера и видны только внутри box"""
    small = Image.new("L", (W // 4, H // 4), 0)
    d = ImageDraw.Draw(small)
    for x0, y0, x1, y1, a in rects:
        d.rectangle((x0 // 4, y0 // 4, x1 // 4, y1 // 4), fill=a)
    big = small.filter(ImageFilter.GaussianBlur(blur)).resize((W, H), Image.BICUBIC)
    mask = Image.new("L", (W, H), 0)
    mask.paste(big.crop(box), box[:2])
    return Image.composite(Image.new("RGB", (W, H), colour), im, mask)


def door_scene(door, floor, wall):
    # стена: свет мягко падает слева сверху
    y, x = np.mgrid[0:150, 0:120]
    light = Image.fromarray(np.clip(255 - 1.05 * x - 0.42 * y, 0, 255).astype("uint8")).resize((W, H), Image.BICUBIC)
    im = Image.composite(Image.new("RGB", (W, H), tuple(min(255, c + 14) for c in wall)),
                         Image.new("RGB", (W, H), tuple(c - 20 for c in wall)), light)
    # пол: доски из каталога в перспективе
    floor = floor.convert("RGB")
    fw, fh = floor.size
    row = Image.new("RGB", (fw * 4, fh))
    for i in range(4):
        row.paste(floor if i % 2 == 0 else floor.transpose(Image.FLIP_LEFT_RIGHT), (i * fw, 0))
    near, deep = fw * 1.16, H - FLOOR_Y
    far, cx = near / 0.58, fw * 2
    im.paste(row.transform((W, deep), Image.PERSPECTIVE, perspective(
        [(0, 0), (W, 0), (W, deep), (0, deep)],
        [(cx - far, 0), (cx + far, 0), (cx + near, fh * .62), (cx - near, fh * .62)]), Image.BICUBIC), (0, FLOOR_Y))
    dw = round(door.width * DOOR_H / door.height)
    door = door.resize((dw, DOOR_H), Image.LANCZOS)
    x0, y0 = (W - dw) // 2, FLOOR_Y - DOOR_H + 4
    d = ImageDraw.Draw(im)
    top = FLOOR_Y - 78
    for a, b in ((0, x0), (x0 + dw, W)):    # плинтус
        d.rectangle((a, top, b, FLOOR_Y - 1), fill=(240, 241, 239))
        d.line((a, top, b, top), fill=(252, 252, 251), width=3)
        d.line((a, top - 2, b, top - 2), fill=(196, 200, 198), width=2)
    im = shade(im, [(x0 + 6, y0 + 8, x0 + dw + 22, FLOOR_Y, 120)], 5, (92, 100, 98), (0, 0, W, FLOOR_Y))
    im = shade(im, [(0, FLOOR_Y, W, FLOOR_Y + 20, 120), (x0, FLOOR_Y, x0 + dw, FLOOR_Y + 32, 70)], 6, (48, 40, 34), (0, FLOOR_Y, W, H))
    im.paste(door, (x0, y0), door)
    ImageDraw.Draw(im).line((0, FLOOR_Y, W, FLOOR_Y), fill=(120, 108, 96), width=2)
    return im


def photo(path, box):
    return Image.open(path).convert("RGB").crop(box)


def save(im, name, widths):
    for w in widths:
        out = os.path.join(ROOT, "photos", f"k-{name}-{w}.webp")
        im.resize((w, w * 5 // 4), Image.LANCZOS).save(out, "WEBP", quality=82, method=6)
        print(out, os.path.getsize(out) // 1024, "KB")


inside = packed("lord/l-techno", "techno-1").convert("RGBA")
save(door_scene(inside, packed("kastamonu/l-floorpan-river", "KS-FLOORPAN-RIVER-DUB-DUNAY"), (226, 229, 227)), "dveri", (640, 960))
# у входной двери на фото две стороны рядом: берём наружную
pair = packed("kova/l-katrin", "KV-KATRIN").convert("RGBA")
outside = pair.crop((0, 0, pair.width // 2, pair.height))
save(door_scene(outside.crop(outside.getbbox()), packed("aroma/l-marmo-lvt", "AR-MARMO-LVT-BEVERA-003"), (214, 212, 205)), "vhodnye", (640,))
# фото «Анимы» сероватое: осветляем до белых стен соседних карточек
marble = photo(os.path.join(ROOT, "globaltile/i/anima.webp"), (0, 330, 696, 1200))
save(marble.point(lambda v: round(255 * (v / 255) ** 0.76)), "plitka", (480, 640))
# IN_TEE_Timber_Blackwood.jpg, 3000x1688, со страницы https://www.tarkett.ru/catalog/art-vinyl-spc/blackwood/
room = os.path.join(ROOT, "web/tarkett/src/blackwood-room.jpg")
if os.path.exists(room):
    save(photo(room, (1700, 250, 2850, 1688)), "poly", (640, 1000))
else:
    print("нет", room, "- k-poly не меняю")
save(photo(os.path.join(ROOT, "newtrend/i/intensiti.webp"), (90, 170, 786, 1040)), "santehnika", (640, 960))
