// node scripts/import.mjs [<корень демо>] [--media <папка portal-media>]
// Переносит сайт из собранной демо-версии (корень репозитория) в Svelte-версию:
//   katalog.html           → src/lib/server/generated/catalog.json (разделы, фильтры, коллекции, бренды сантехники, документы, реквизиты)
//   <фабрика>/s-*.json, l-*.json (пакеты base64) → static/foto/<фабрика>/s|l/<модель>.webp
//   <фабрика>/i/*.webp     → static/foto/<фабрика>/i/ (интерьеры плитки, обложки каталогов обоев)
//   <фабрика>/colors.json  → static/foto/<фабрика>/colors/<id>.webp, названия цветов в catalog.json
//   <фабрика>/k-<серия>.json → static/foto/<фабрика>/kit/<серия>/<n>.webp и src/lib/server/generated/kit/<фабрика>-<серия>.json
//   ../portal-media/       → static/foto/ (обои: s, l, n, данные артикулов d; фотоотчёты главной: static/foto/otchety/)
//   photos/                → static/photos/ (фото главной и логотипы брендов)
//   src31/*.css            → src/lib/styles/generated/ (scripts/styles.mjs)
//   данные поиска          → static/seek.json
//   src/lib/site.ts        → static/robots.txt и, если назван SITE_URL, static/sitemap.xml
// Всё, что пишет скрипт, в git не попадает (.gitignore): источник один — сборка демо tools/build31.mjs.
// Запускается сам перед npm run dev и npm run build. Фото не изменились — файлы не переписываются, лишние удаляются.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, rmSync, openSync, readSync, closeSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { styles } from "./styles.mjs";
import { changed } from "./ported.mjs";

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), mi = args.indexOf("--media");
const mediaArg = mi >= 0 ? args.splice(mi, 2)[1] : null;
const ROOT = resolve(args[0] || join(APP, ".."));
const MEDIA = resolve(mediaArg || process.env.MEDIA || join(ROOT, "..", "portal-media"));
const GEN = join(APP, "src/lib/server/generated");
const CSS = join(APP, "src/lib/styles/generated");
const STATIC = join(APP, "static");
const R = (p) => readFileSync(join(ROOT, p), "utf8");
const t0 = Date.now();
const stop = (msg) => { console.error("import: " + msg); process.exit(1); };

if (!existsSync(join(ROOT, "katalog.html"))) stop("нет " + join(ROOT, "katalog.html") + ". Укажите корень собранной демо-версии: node scripts/import.mjs <папка>");
if (!existsSync(join(MEDIA, "foto"))) stop("нет фото обоев и фотоотчётов в " + MEDIA + ". Это репозиторий portal-media: положите его рядом с проектом или укажите папку в переменной MEDIA");

// ---- данные каталога из скрипта katalog.html: те же F, SECTIONS, ITEMS, DOCS, что видит покупатель в демо ----
const html = R("katalog.html");
function slice(from, to) {
  const a = html.indexOf(from), b = html.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error("import: в katalog.html не нашлось «" + from + "» … «" + to + "»: поменялась сборка демо?");
  return html.slice(a, b);
}
const core = new Function(slice("  var F = {", "  // ---- state ----") + "\nreturn { F: F, SECTIONS: SECTIONS, ITEMS: ITEMS, SANT: SANT };")();
const legal = new Function(slice("  var LEGAL = ", "  var docBox") + "\nreturn { LEGAL: LEGAL, DOCS: DOCS };")();
// номер счётчика Метрики: сборка демо подставляет его в окно cookie (r31/legal.json, поле metrika)
const META = (/var ID = String\(window\.PortalMetrikaId \|\| "(\d*)"\)/.exec(html) || [])[1] || "";
const { F, SECTIONS, ITEMS, SANT } = core;
if (!Array.isArray(ITEMS) || !ITEMS.length) throw new Error("import: в katalog.html нет коллекций");

// ---- фото: пакет base64 → файл webp, размеры из заголовка webp ----
function webpSize(buf) {
  const tag = buf.toString("ascii", 12, 16);
  if (tag === "VP8X") return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (tag === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (tag === "VP8L") { const b = buf.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; }
  return [0, 0];
}
function fileSize(p) {
  const buf = Buffer.alloc(32), fd = openSync(p, "r");
  try { readSync(fd, buf, 0, 32, 0); } finally { closeSync(fd); }
  return webpSize(buf);
}
let wrote = 0, kept = 0;
// что уже положено в этот раз: адрес → картинка (для пакетов) или файл, откуда она
const placed = new Map();
function save(rel, buf) {
  const out = join(STATIC, rel);
  // сверяем содержимое, а не размер: у повёрнутой плитки новый файл бывает той же длины, что старый
  if (existsSync(out) && statSync(out).size === buf.length && readFileSync(out).equals(buf)) { kept++; return; }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buf);
  wrote++;
}
/** картинка из пакета; twin — другой адрес на случай, если по этому уже лежит другая картинка. Возвращает адрес и размеры */
function put(rel, dataUrl, twin) {
  const m = /^data:image\/(webp|png|jpeg);base64,(.*)$/s.exec(dataUrl || "");
  if (!m) throw new Error("import: не картинка " + rel);
  if (placed.has(rel) && placed.get(rel) !== dataUrl) {
    if (!twin) throw new Error("import: две разные картинки " + rel);
    return put(twin, dataUrl);
  }
  const buf = Buffer.from(m[2], "base64");
  if (!placed.has(rel)) { placed.set(rel, dataUrl); save(rel, buf); }
  return { u: rel, wh: webpSize(buf) };
}
/** готовый файл из демо или portal-media */
function copy(rel, from) {
  if (!existsSync(from)) throw new Error("import: нет файла " + from);
  if (placed.has(rel)) return rel;
  placed.set(rel, from);
  save(rel, readFileSync(from));
  return rel;
}
// пакеты фото большие: в памяти держим только последние, фабрики идут подряд
const packs = new Map();
function pack(base, p) {
  const key = join(base, p + ".json");
  if (!packs.has(key)) {
    if (packs.size > 40) packs.delete(packs.keys().next().value);
    packs.set(key, JSON.parse(readFileSync(key, "utf8")));
  }
  return packs.get(key);
}

const slugOf = (it) => it.code.toLowerCase();
const items = ITEMS.map((it) => {
  const [dir, coll] = String(it.pack).split("/"), base = it.at ? MEDIA : ROOT;
  const { at, pack: _pack, ...rest } = it;
  const vars = it.vars.map(({ p, ...v }) => {
    // p: компаньон плитки, его фото лежит в пакете своей коллекции
    const [d, c] = p ? p.split("/") : [dir, coll];
    const s = pack(base, d + "/s-" + c)[v.code];
    if (!s) throw new Error("import: нет фото " + it.code + " " + v.code);
    // один артикул бывает в двух коллекциях с разными снимками: второй получает имя коллекции
    const S = put(`foto/${d}/s/${v.code}.webp`, s, `foto/${d}/s/${v.code}--${c}.webp`);
    let l;
    if (it.lf) l = copy(`foto/${d}/l/${v.code}.webp`, join(base, d, "l", v.code + ".webp"));
    else {
      const big = pack(base, d + "/l-" + c)[v.code];
      if (!big) throw new Error("import: нет крупного фото " + it.code + " " + v.code);
      l = put(`foto/${d}/l/${v.code}.webp`, big, `foto/${d}/l/${v.code}--${c}.webp`).u;
    }
    return { ...v, s: S.u, l, sw: S.wh[0], sh: S.wh[1] };
  });
  const out = { ...rest, slug: slugOf(it), dir, coll, vars };
  // картинка коллекции отдельным файлом: 1 — интерьер плитки, 2 — обложка каталога обоев
  if (it.ci) {
    const from = join(base, dir, "i", coll + ".webp"), wh = fileSize(from);
    out.pic = { u: copy(`foto/${dir}/i/${coll}.webp`, from), w: wh[0], h: wh[1] };
  }
  // обои: данные артикулов (характеристики, другие цвета, сколько интерьеров) грузятся, когда открыта карточка дизайна
  if (it.lf) {
    const from = join(base, dir, "d-" + coll + ".json");
    out.designs = copy(`foto/${dir}/d/${coll}.json`, from);
    for (const [code, x] of Object.entries(JSON.parse(readFileSync(from, "utf8"))))
      for (let k = 1; k <= (x.n || 0); k++) copy(`foto/${dir}/n/${code}-${k}.webp`, join(base, dir, "n", `${code}-${k}.webp`));
  }
  return out;
});
const slugs = new Set(items.map((i) => i.s + "/" + i.slug));
if (slugs.size !== items.length) throw new Error("import: повторяются адреса коллекций");

// ---- входные двери: цвета отделки квадратиками и комплектация по прайсу фабрики ----
const colors = {};
for (const dir of new Set(items.filter((i) => i.fin).map((i) => i.dir))) {
  colors[dir] = {};
  for (const [id, [name, url]] of Object.entries(pack(ROOT, dir + "/colors"))) { put(`foto/${dir}/colors/${id}.webp`, url); colors[dir][id] = name; }
}
rmSync(join(GEN, "kit"), { recursive: true, force: true });
mkdirSync(join(GEN, "kit"), { recursive: true });
let kits = 0;
for (const it of items.filter((i) => i.kit)) {
  const k = pack(ROOT, it.dir + "/k-" + it.coll);
  let n = 0;
  const tile = (t) => { const rel = `foto/${it.dir}/kit/${it.coll}/${++n}.webp`; put(rel, t.u); return { ...t, u: rel }; };
  const out = {
    m: k.m, dev: (k.dev || []).map(tile), hw: (k.hw || []).map(tile),
    base: (k.base || []).map((b) => ({ t: b.t, i: b.i.map(tile) })),
    opts: (k.opts || []).map((o) => ({ ...o, i: o.i.map(tile) })),
    more: k.more || []
  };
  writeFileSync(join(GEN, "kit", it.dir + "-" + it.coll + ".json"), JSON.stringify(out));
  kits++;
}

// ---- главная: фотоотчёты (r31/foto.json), фото в двух размерах, логотипы брендов сантехники ----
const FOTO = JSON.parse(R("r31/foto.json")).objects.map((o) => ({ id: o.id, photos: o.photos.map(([w, h], k) => {
  const small = `${o.id}-${k + 1}-480.webp`, big = `${o.id}-${k + 1}-1280.webp`;
  return { s: copy("foto/otchety/" + small, join(MEDIA, "foto", small)), l: copy("foto/otchety/" + big, join(MEDIA, "foto", big)), w, h };
}) }));
let photos = 0;
for (const f of readdirSync(join(ROOT, "photos")).filter((f) => /^(k-[a-z-]+-\d+\.webp|og-[a-z0-9-]+\.jpg|logo\.svg)$/.test(f))) { copy("photos/" + f, join(ROOT, "photos", f)); photos++; }
for (const b of SANT.brands) if (b.logo) copy(`photos/brands/${b.id}.webp`, join(ROOT, "photos/brands", b.id + ".webp"));

// 3D-проект: какие коллекции стоят на его странице (r31/proekt.json) и план комнаты, те же, что в демо
const { hero, examples } = JSON.parse(R("r31/proekt.json"));
for (const c of [hero, ...examples]) if (!items.some((i) => i.code === c && i.tour && i.pic)) throw new Error("import: 3D-проект, нет коллекции с интерьером и туром " + c);
const PROEKT = { hero, examples, plan: R("r31/proekt-plan.svg").trim() };

// ---- что видит сайт ----
const { metrika, max, ...LEGAL } = legal.LEGAL || {};  // metrika сборка демо уже убрала из реквизитов
// адрес сайта для превью ссылок (Open Graph), canonical и карты сайта: SITE_URL=https://… npm run build
const SITE = String(process.env.SITE_URL || "").replace(/\/+$/, "");
mkdirSync(GEN, { recursive: true });
writeFileSync(join(GEN, "catalog.json"), JSON.stringify({ F, sections: SECTIONS, items, colors, docs: legal.DOCS, legal: LEGAL,
  metrika: String(metrika || META || ""), max: String(max || ""), sant: SANT, foto: FOTO, proekt: PROEKT,
  site: SITE }));

// ---- поисковики ----
// robots.txt и карта сайта. Карте нужны полные адреса, поэтому она есть, только когда назван SITE_URL.
const open = /export const INDEXING = true;/.test(readFileSync(join(APP, "src/lib/site.ts"), "utf8"));
const urls = ["", "3d-proekt/", "katalog/", ...SECTIONS.map((s) => `katalog/${s.id}/`), ...items.map((i) => `katalog/${i.s}/${i.slug}/`), ...Object.keys(legal.DOCS).map((d) => `dokumenty/${d}/`)];
const at = SITE + (process.env.BASE_PATH || "").replace(/\/$/, "") + "/", map = join(STATIC, "sitemap.xml");
if (open && SITE) writeFileSync(map, '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + urls.map((u) => `<url><loc>${new URL(at + u).href}</loc></url>`).join("\n") + "\n</urlset>\n");
else rmSync(map, { force: true });
writeFileSync(join(STATIC, "robots.txt"), "User-agent: *\n" + (open ? "Allow: /\n" + (SITE ? `\nSitemap: ${at}sitemap.xml\n` : "") : "Disallow: /\n"));

mkdirSync(CSS, { recursive: true });
for (const [name, css] of Object.entries(styles({ base: R("src31/base.css"), home: R("src31/home.css"), catalog: R("src31/catalog.css") })))
  writeFileSync(join(CSS, name + ".css"), "/* Собрано из src31/" + name + ".css (scripts/styles.mjs), руками не править */\n" + css);

// поиск: те же данные, что у главной демо-версии (x1/seek.json), плюс адрес коллекции и её фото.
// t: адрес фото, когда он не foto/<фабрика>/s/<код>.webp; c: картинка коллекции отдельным файлом
const drop = (o) => { for (const k of Object.keys(o)) if (o[k] == null || o[k] === false) delete o[k]; return o; };
mkdirSync(STATIC, { recursive: true });
writeFileSync(join(STATIC, "seek.json"), JSON.stringify({ F, chips: {},
  sections: SECTIONS.map((s) => drop({ id: s.id, name: s.name, short: s.short, brands: s.brands, facets: s.facets.map((f) => drop({ id: f.id, label: f.label, opts: f.opts || null })) })),
  items: items.map((i) => drop({ s: i.s, brand: i.brand, name: i.name, code: i.code, slug: i.slug, dir: i.dir, cover: i.cover || null, c: i.pic ? i.pic.u : null, f: i.f,
    vars: i.vars.map((v) => drop({ name: v.name, code: v.code, fin: v.fin, t: v.s === `foto/${i.dir}/s/${v.code}.webp` ? null : v.s })) })) }));

// фото удалённых и переименованных коллекций не должны остаться на сайте
let gone = 0;
function prune(rel) {
  for (const e of readdirSync(join(STATIC, rel), { withFileTypes: true })) {
    const p = rel + "/" + e.name;
    if (e.isDirectory()) { prune(p); if (!readdirSync(join(STATIC, p)).length) rmSync(join(STATIC, p), { recursive: true }); }
    else if (!placed.has(p)) { rmSync(join(STATIC, p)); gone++; }
  }
}
for (const d of ["foto", "photos"]) if (existsSync(join(STATIC, d))) prune(d);

const models = items.reduce((n, i) => n + i.vars.length, 0);
console.log(`import: коллекций ${items.length}, моделей ${models}, комплектаций ${kits}, брендов сантехники ${SANT.brands.length}, фотоотчётов ${FOTO.length}, фото главной ${photos}; ` +
  `файлов фото записано ${wrote}, без изменений ${kept}, лишних удалено ${gone}; ${((Date.now() - t0) / 1000).toFixed(1)} с`);
for (const [f, to] of changed(ROOT)) console.warn(`import: ВНИМАНИЕ, ${f} поменялся после переноса: перенесите правки в ${to}, затем node scripts/ported.mjs --save`);
