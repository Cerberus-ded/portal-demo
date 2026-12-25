// node build31.mjs <project dir> [<out dir>] [--packs <dir with the packs already built>]
// The catalogue from scratch by collection: interior doors of Lord, Zodchij, Andora, Chameleon, Adema and the Лайн series, Torex entrance doors:
//   site31/index.html        the catalogue (r31 sources)
//   site31/<factory>/*.json  door photos in packs: covers (one door per collection), s-<collection> small, l-<collection> large
//   site31/glavnaya.html     the homepage inside the catalogue artifact; glavnaya31.html its own address
//   site31/x1/seek.json      what the homepage's search reads
// --packs <dir>: the source photos (web/<factory>/s, l, swatch, web/torex/kit/<series>/) live only on the owner's computer.
// Without them the pages can still be built: every picture is taken from the packs already built in <dir> (the repository
// root), the packs come out the same, and only the pages, the search data and the texts change. A door photo that is there
// as a source (web/<factory>/s/<code>.webp and l/<code>.webp) is taken from the source instead, so a new factory's photos can
// be put in web/ and built in the cloud. A model with a photo in neither stops the build.
// --media <dir>: where the packs of the factories kept out of the site live (wallpaper: the repository portal-media, next to
// this one; at in FACTORIES), for --packs; by default ../portal-media beside the --packs folder.
// Wallpaper (lf in FACTORIES): the large photo of a design is a file of its own, <dir>/l/<code>.webp, and so are its interiors,
// <dir>/n/<code>-<k>.webp (web/<dir>/l/, n/ as sources, else the files already in --media); the design's own data
// (web/<dir>/designs.json: article, specs, other colours, interiors) goes to <dir>/d-<collection>.json for the design's card.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, rmSync, realpathSync } from "node:fs";
import { join, resolve, sep, relative, isAbsolute } from "node:path";
const root = process.argv[2];
const R = (p) => readFileSync(join(root, p), "utf8");
const flag = process.argv.indexOf("--packs");
const PACKS = flag > 0 ? process.argv[flag + 1] : null;
if (flag > 0 && !PACKS) throw new Error("--packs: name the folder with the built packs, the repository root: --packs .");
const OUT = (process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : null) || join(root, "site31");
const mflag = process.argv.indexOf("--media");
const MEDIA = mflag > 0 ? process.argv[mflag + 1] : PACKS && existsSync(join(PACKS, "..", "portal-media")) ? join(PACKS, "..", "portal-media") : null;
// the out dir is deleted whole first: never the project, a dir above it, one of its source dirs or a dir inside one,
// nor any dir that holds sources or git (the door photos in web/ exist only on the owner's computer)
const real = (p) => { const r = resolve(p); let x; try { x = realpathSync.native(r); } catch (e) { x = r; } return process.platform === "win32" ? x.toLowerCase() : x; };
const within = (a, b) => { a = real(a); b = real(b); return a === b || a.startsWith(b.endsWith(sep) ? b : b + sep); };
const KEEP = ["r31", "src31", "web", "tools", "photos", ".git"];
if (within(root, OUT) || KEEP.some((d) => within(OUT, join(root, d))) || ["r31", "src31", "web", ".git"].some((d) => existsSync(join(OUT, d))))
  throw new Error("will not delete " + OUT + ": it is the project, holds it or is part of it; give the build a dir of its own, e.g. _build/site31");
// the out folder is wiped first: it must not hold the packs we read from
if (PACKS) {
  const rel = relative(resolve(OUT), resolve(PACKS));
  if (!rel || (!rel.startsWith("..") && !isAbsolute(rel))) throw new Error("--packs must not be the out folder or inside it");
  if (!existsSync(join(PACKS, "lord", "covers.json"))) throw new Error("--packs " + PACKS + ": no built packs there (lord/covers.json)");
}
const packCache = new Map();
// a pack already built, {} when there is none; a factory kept out of the site (at) has its packs in --media
const oldPack = (p) => {
  const base = FACTORIES.some((f) => f.at && f.dir === p.split("/")[0]) ? MEDIA : PACKS;
  if (!packCache.has(p)) packCache.set(p, base && existsSync(join(base, p)) ? JSON.parse(readFileSync(join(base, p), "utf8")) : {});
  return packCache.get(p);
};
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
for (const d of ["", "x1", "photos"]) mkdirSync(join(OUT, d), { recursive: true });
const W = (p, s) => writeFileSync(join(OUT, p), s, "utf8");

// ---- LORD's collections: what the factory says about each, read into rows ----
const NAMES = { "Варианты покрытия": "Покрытие", "Варианты оформления проёма двери": "Оформление проёма", "Стандартные размеры": "Размеры",
  "Нестандартные размеры": "Под заказ", "Варианты остекления": "Остекление", "Цветовые варианты патины": "Патина",
  "Варианты цветов молдинга": "Цвет молдинга", "Варианты цветов кромки": "Цвет кромки" };
function parse(paras) {
  const about = [], groups = [];
  let g = null;
  for (const p of paras) for (let line of p.split("\n")) {
    line = line.replace(/\s+/g, " ").trim();
    if (!line) continue;
    if (/:$/.test(line) && line.length < 60) { g = { head: line.slice(0, -1).trim(), vals: [] }; groups.push(g); continue; }
    if (g) g.vals.push(line); else about.push(line);
  }
  const specs = [], coat = [];
  for (const x of groups) {
    if (!x.vals.length) continue;
    const head = NAMES[x.head] || x.head;
    const sized = x.vals.some((v) => /:/.test(v));
    specs.push([head, x.vals.join(sized ? "; " : ", ").replace(/:,/g, ":").replace(/\s+,/g, ",").replace(/Полипропелен/g, "Полипропилен")]);
    if (x.head === "Варианты покрытия") x.vals.forEach((v) => { const c = v.replace(/[.,]$/, "").replace("Полипропелен", "Полипропилен"); if (!coat.includes(c)) coat.push(c); });
  }
  return { about: about.join(" ").replace(/\s+/g, " ").trim(), specs, coat };
}
const plural = (n, a, b, c) => { const x = n % 100, y = n % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
const variants = (n) => n + " " + plural(n, "вариант", "варианта", "вариантов");

// LORD: the factory's paragraphs, read into rows, then what its corrected price list says (web/lord/price.json, made by
// tools/lord_price.py from the order form, no prices): the price's names, the models it no longer lists left out, how the door
// can be made. Lacobel brown and chamois left the standard range on 12.11.2026: ordered as painted glass by RAL or NCS.
const LORD_PRICE = existsSync(join(root, "web/lord/price.json")) ? JSON.parse(R("web/lord/price.json")).collections : {};
const LACOBEL_NOTE = "лакобель коричневый и шамуа — только как крашеное стекло по RAL или NCS";
const lacobel = (v) => v.replace(/(Лакобель:)([^;]*)/g, (m, a, list) => a + list.replace(/\.\s*$/, "").split(",").filter((x) => !/шамуа|коричнев/i.test(x)).join(","));
function loadLord() {
  return JSON.parse(R("web/lord/lord.json")).map((c) => {
    const { about, specs, coat } = parse(c.paras || []);
    const pr = LORD_PRICE[c.slug] || {};
    const gone = new Set(pr.gone || []), names = pr.names || {};
    const models = (c.models.length ? c.models : [{ code: c.slug, title: c.name }]).filter((m) => !gone.has(m.code));
    let glass = false;
    const rows = specs.map(([k, v, l]) => {
      if (k === "Лакобель") { glass = true; return [k, v.replace(/\.\s*$/, "").split(",").filter((x) => !/шамуа|коричнев/i.test(x)).join(","), l]; }
      if (/Лакобель:/.test(v)) { glass = true; return [k, lacobel(v), l]; }
      return [k, v, l];
    });
    if (glass) rows.push(["Лакобель под заказ", LACOBEL_NOTE]);
    return { slug: c.slug, name: pr.name || c.name, url: c.url, styles: c.styles, coat, about, specs: rows.concat(pr.rows || []),
      vars: models.map((m) => ({ name: names[m.code] || m.title.replace(/^Межкомнатная дверь\s+/i, "").trim(), code: m.code })) };
  });
}
// Zodchij: series with the factory's style, characteristics, and every covering of its models
const ZOD_STYLE = { "Классические": "Классика", "Неоклассика": "Неоклассика", "Современные": "Современные", "Дизайнерские": "Дизайн",
  "С декором": "С декором", "ЛИ – Лучшая Италия": "Лучшая Италия" };
// покрытия Зодчего на сайте фабрики — список цветов, вид покрытия виден по ним: «(мэджик ПЭТ)» в названии цвета — ПЭТ, остальные плёнка ПВХ
const zodCoat = (list) => { const pet = list.filter((x) => /ПЭТ/.test(x)).length; return (list.length > pet ? ["ПВХ"] : []).concat(pet ? ["ПЭТ"] : []); };
const ZOD_NAMES = { "Доступная высота": "Высота", "Доступная ширина": "Ширина" };
function loadZod() {
  return JSON.parse(R("web/zodchij/zodchij.json")).map((c) => {
    const styles = c.style_key === "invisible" ? ["Скрытые"] : c.styles.map((s) => ZOD_STYLE[s] || s);
    const specs = c.specs.filter(([k]) => k !== "Дополнительные параметры").map(([k, v]) => [ZOD_NAMES[k] || k, v]);
    if (c.coats.length) specs.push(["Покрытия", variants(c.coats.length), c.coats]);
    return { slug: c.slug, name: c.name, url: c.url, styles, coat: zodCoat(c.coats), about: c.about, specs,
      vars: c.models.map((m) => ({ name: m.title, code: m.code, on: m.color || undefined })) };
  });
}
// Andora: the characteristics and the door's make-up from the model pages, the film colours
const AND_NAMES = { "Реализуемая высота": "Высота", "Реализуемая ширина": "Ширина", "Дополнительно погонаж": "Погонаж" };
const tidy = (v) => v.replace(/(\d+)\s*мм\s*-\s*(\d+)\s*мм/g, "$1–$2 мм").replace(/([а-яё])\s*-\s*(?=\d|от\s)/gi, "$1 ")
  .replace(/\s+-\s*/g, " — ").replace(/(\d)\s*мм\.?/g, "$1 мм").replace(/\s+,/g, ",").replace(/\.;/g, ";").replace(/\.\s*$/, "")
  .replace(/аллюминев/g, "алюминиев").replace(/\s+/g, " ").trim();
function loadAndora() {
  return JSON.parse(R("web/andora/andora.json")).map((c) => {
    const keys = c.specs.map(([k]) => k);
    const specs = c.specs.filter(([k]) => k !== "#PROP_TITLE#" && k !== c.film && k !== "ПВХ пленка"
      && !(k === "Молдинг" && keys.some((x) => /^Молдинг \d/.test(x))) && !((k === "Стекло лакобель" || k === "Зеркало") && keys.includes("Стекло")))
      .map(([k, v]) => [AND_NAMES[k] || k, tidy(v)]);
    if (c.colours.length) specs.push([/ПВХ/i.test(c.film) ? "Цвета плёнки" : "Цвета", variants(c.colours.length), c.colours]);
    const coat = c.coat.map((x) => /ПВХ/i.test(x) ? "ПВХ" : x);
    const slug = c.slug.replace(/^kollektsiya_/, "");
    return { slug, name: c.slug === "simpl" ? "Симпл" : c.name, url: c.url, styles: c.slug === "simpl" ? ["Скрытые"] : [], coat,
      about: c.about, specs, vars: c.models.map((m) => ({ name: m.title, code: m.code })) };
  });
}
// Chameleon: the characteristics most models of a collection share and what comes by default
function loadCham() {
  return JSON.parse(R("web/chameleon/chameleon.json")).map((c) => {
    const specs = c.specs.map(([k, v]) => {
      if (k !== "По умолчанию") return [k, v];
      // «Толщина МДФ» is already a row of its own
      const rest = v.split(/;\s*/).filter((x) => !/^Толщина МДФ/i.test(x));
      return rest.length ? [k, rest.join("; ")] : null;
    }).filter(Boolean);
    return { slug: c.slug, name: c.name, url: c.url, styles: c.slug === "invisible" ? ["Скрытые"] : [], coat: c.coat, about: c.about, specs,
      vars: c.models.map((m) => ({ name: m.title, code: m.code })) };
  });
}
// ADEMA and the Лайн series come from PDF catalogues (tools/mira_build.py): names, photos, what the catalogue says
const loadPdf = (dir) => () => JSON.parse(R("web/" + dir + "/" + dir + ".json")).map((c) => ({ slug: c.slug, name: c.name, url: c.url || "",
  styles: c.styles, coat: c.coat, about: c.about, specs: c.specs, vars: c.models.map((m) => ({ name: m.title, code: m.code })) }));
// Torex entrance doors (web/torex/torex.json, the salon's photos): a series is one collection, its design is any of the
// factory's, so it has one picture, the door outside and inside side by side, and no models (any: the price depends on the design)
// fin: the series' colours from torex.ru (tools/torex_finishes.py, web/torex/finishes.json), shown as squares
// kit: the factory's retail price list (tools/torex_price.py → web/torex/kit/<series>.json), WITHOUT prices: its table of the
// basic set replaces the torex.ru specs, its pictures of the basic set and of the options go into a pack of their own
function loadTorex() {
  const FIN = existsSync(join(root, "web/torex/finishes.json")) ? JSON.parse(R("web/torex/finishes.json")) : {};
  return JSON.parse(R("web/torex/torex.json")).map((c) => {
    const kp = "web/torex/kit/" + c.slug + ".json";
    const kit = existsSync(join(root, kp)) ? JSON.parse(R(kp)) : null;
    // a group of the table ("Полотно", "Короб") is a row with no value; "2150*" — sizes made to order
    const specs = kit ? kit.specs.map(([k, v]) => (v === null ? [k, null] : [k, v])) : c.specs;
    return { slug: c.slug, name: c.name, url: c.url, styles: [], coat: [], about: c.about,
      specs, any: true, f: { kind: [].concat(c.kind), lock: [].concat(c.lock) }, fin: kit ? null : FIN[c.slug], kit,
      vars: c.models.map((m) => ({ name: m.title, code: m.code, on: "пример дизайна: снаружи и изнутри" })) };
  });
}
// other entrance doors (web/<dir>/<dir>.json, catalog-data): series as the factory's site has them, each with its models;
// kind and lock fill the section's filters, any: the series' design is any of the factory's, like Torex's
// [{ slug, name, url, kind: "Квартирные"|"Уличные", lock: "Механические"|"Электронный" or a list, about, specs: [[k, v]],
//    any?, fin?: { m, p, i: colour ids }, more?: ["what else can be ordered"], models: [{ code: "MS-…", title, on? }] }]
// fin: the series' colours outside (m metal, p panel) and inside (i), squares from web/<dir>/colors.json and swatch/<id>.webp
// kit: web/<dir>/kit/<slug>.json, the same as Torex's (what the door is made of, the panels' patterns, the options), no prices
// rows «Основной замок, тип» go under a group «Основной замок» as «Тип»; the row «Основной замок» itself becomes its «Модель»
function groupRows(specs) {
  const heads = new Set(specs.map(([k]) => (/^(.+?), /.exec(k) || [])[1]).filter(Boolean)), out = [], seen = new Set();
  const head = (g) => { if (!seen.has(g)) { seen.add(g); out.push([g, null]); } };
  for (const [k, v, l] of specs) {
    const m = /^(.+?), (.+)$/.exec(k);
    if (heads.has(k)) { head(k); out.push(["Модель", v, l]); }
    else if (m && heads.has(m[1])) { head(m[1]); out.push([m[2].charAt(0).toUpperCase() + m[2].slice(1), v, l]); }
    else out.push([k, v, l]);
  }
  return out;
}
const loadEntry = (dir) => () => JSON.parse(R("web/" + dir + "/" + dir + ".json")).map((c) => {
  const kp = "web/" + dir + "/kit/" + c.slug + ".json";
  const kit = existsSync(join(root, kp)) ? JSON.parse(R(kp)) : null;
  // status: the factory's own page for the series is not finished yet («раздел в разработке»)
  return { slug: c.slug, name: c.name, url: c.url || "", styles: [], coat: [], about: c.about || "",
    specs: kit && kit.specs && kit.specs.length ? kit.specs : groupRows(c.specs || []), any: !!c.any, kit, fin: c.fin || null, more: kit ? null : c.more,
    note: c.status ? "Новинка: страница серии у фабрики ещё в разработке, состав и цвета уточнит менеджер." : null,
    f: { kind: [].concat(c.kind || []), lock: [].concat(c.lock || []) },
    vars: c.models.map((m) => ({ name: m.title, code: m.code, on: m.on || (c.any ? "пример дизайна: снаружи и изнутри" : undefined) })) };
});
// floor coverings (web/<dir>/<dir>.json, catalog-data): collections with their decors; the decor's photo is a square,
// the decor edge to edge (tools/floor_style.py). kind: «Ламинат», «SPC», «ПВХ-плитка»…, cls: the wear class («33», «33/43»)
// [{ slug, name, url, kind, cls, about, specs: [[k, v]], models: [{ code: "TK-…", title }] }]
// the class filter goes by single numbers («23/34» is both 23 and 34); the table shows the type and the class as the factory writes them
const loadFloor = (dir) => () => JSON.parse(R("web/" + dir + "/" + dir + ".json")).map((c) => {
  const cls = String(c.cls || "").trim(), kind = [].concat(c.kind || []);
  const head = [["Тип покрытия", kind.join(", ")]].concat(cls ? [["Класс износостойкости", cls.replace(/\s*\/\s*/g, "/")]] : []);
  return { slug: c.slug, name: c.name, url: c.url || "", styles: [], coat: [], about: c.about || "", specs: head.concat(c.specs || []),
    f: { kind, cls: [...new Set(cls.split(/[^0-9]+/).filter(Boolean))] }, vars: c.models.map((m) => ({ name: m.title, code: m.code })) };
});
// tiles (tools/tiles_data.py from the factories' dealer files): the same as floors, a type and a surface for the filters,
// the size of the collection's tiles (one for all its plain tiles)
// cover: the code of the model on the collection's card (wallpaper: the most patterned design), else the first
// плитка: у позиции тип, артикул, размер и коллекция компаньона (k, a, z, o: from, tools/tile_compose.py) для списка плиток (артикул — код позиции, если art не сказан, art "" — артикула нет);
// у коллекции интерьер (web/<dir>/interiors.json: код коллекции → откуда снимок,
// сам снимок web/<dir>/i/<slug>.webp, tools/tile_interior.py), он идёт на карточку коллекции отдельным файлом <dir>/i/<slug>.webp,
// а не в пачку: обложки пачками грузятся все сразу, а интерьер — когда карточка видна.
// У обоев на этом месте обложка каталога (альбома) коллекции, как её показывают в салоне: web/<dir>/books.json
// (код коллекции → откуда снимок, tools/oboi_covers.py), снимок тот же web/<dir>/i/<slug>.webp; у такой коллекции ci: 2
const tileSlug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
// формат для фильтра «Размер, см»: размеры основной плитки коллекции (без декоров и бордюров), меньшая сторона первой,
// 24,9 и 24,6 → 25, 60,2 → 60, 41,8 → 42: как формат называют в салоне (60×60, 30×60, 60×120)
const BASE = new Set(["Керамогранит", "Настенная плитка", "Напольная плитка"]);
const cm = (x) => { const m5 = Math.round(x / 5) * 5; return Math.abs(x - m5) <= 0.7 ? m5 : Math.round(x); };
const fmtOf = (models) => [...new Set(models.filter((m) => BASE.has(m.kind) && m.size && !m.from).map((m) => {
  const n = m.size.replace(/,/g, ".").split(/[×x*]/).map((t) => cm(parseFloat(t))).filter((t) => t > 0).sort((a, b) => a - b);
  return n.length === 2 ? n[0] + "×" + n[1] : ""; }).filter(Boolean))];
const loadTile = (dir) => () => { const I = existsSync(join(root, "web", dir, "interiors.json")) ? JSON.parse(R("web/" + dir + "/interiors.json")) : {};
  const B = existsSync(join(root, "web", dir, "books.json")) ? JSON.parse(R("web/" + dir + "/books.json")) : {};
  return JSON.parse(R("web/" + dir + "/" + dir + ".json")).map((c) => ({ slug: c.slug, name: c.name, url: c.url || "", cover: c.cover,
  styles: [], coat: [], about: c.about || "", specs: c.specs || [], f: Object.assign({ kind: c.kind || [], surf: c.surf || [], fmt: fmtOf(c.models) }, c.size ? { size: c.size } : {}),
  interior: B[tileSlug(c.slug)] || I[tileSlug(c.slug)] || "", book: !!B[tileSlug(c.slug)], tour: c.tour || "",
  vars: c.models.map((m) => { const v = { name: m.title, code: m.code }; if (m.kind) { v.k = m.kind; v.a = m.art !== undefined ? m.art : m.code; } if (m.size) v.z = m.size; if (m.from) v.o = m.from; if (m.pk) v.p = m.pk; return v; }) })); };
// the price list's pictures for the series page: every tile inlined, so the series is one request
// old (--packs): the series' pack already built; its pictures stand in for the price list's, tile by tile in the same place,
// and a tile whose size differs means the price list's pictures changed: that needs the owner's computer
function kitPack(kit, old) {
  // a picture that is there as a source is taken from it, as door photos are
  const pic = (x, o) => {
    if (existsSync(join(root, x.img))) return b64(join(root, x.img));
    if (!PACKS) throw new Error("no kit picture " + x.img);
    if (!o || !o.u || o.w !== x.w || o.h !== x.h) throw new Error("kit picture not in the built packs: " + x.img + " (build on the owner's computer)");
    return o.u;
  };
  const t = (x, o) => { const r = { u: pic(x, o), w: x.w, h: x.h }; if (x.cap) r.c = x.cap; if (x.sw) r.sw = 1; if (x.cut) r.k = 1; return r; };
  const at = (list, i) => (Array.isArray(list) ? list[i] : undefined);
  const tidy = (s) => String(s || "").replace(/\s+/g, " ").trim();
  old = old || {};
  return {
    m: kit.models, dev: kit.device.map((x, i) => t(x, at(old.dev, i))), hw: (kit.hw || []).map((x, i) => t(x, at(old.hw, i))),
    base: kit.base.map((b, j) => ({ t: tidy(b.title), i: b.items.map((x, i) => t(x, at((at(old.base, j) || {}).i, i))) })),
    opts: kit.opts.filter((g) => g.items.length).map((g, j) => {
      const o = { c: g.cat, x: g.texts, i: g.items.map((x, i) => t(x, at((at(old.opts, j) || {}).i, i))) };
      if (g.name) o.t = g.name;
      return o;
    }),
    more: kit.more.map((m) => ({ c: m.cat, x: m.text }))
  };
}
// skip: a model whose photo the factory's site does not have (a broken link) is left out, said aloud at build time
// s: the catalogue section, interior doors unless said
// pair: the photos show the door outside and inside side by side (entrance doors), the cards are wide
// flat: square photos of a floor decor, edge to edge
// opt: a factory whose data is still being gathered; with no web/<dir>/<dir>.json it is left out, said aloud at build time
// lf: large photos and interiors as files, a card for each design (wallpaper, tools/oboi_photos.py; see the head of this file)
// at: the factory's packs are not beside the pages but at this address (cat.js and the homepage fetch them from there);
//   wallpaper photos live in the repository portal-media, published next to this one on GitHub Pages, so the site stays under
//   Pages' 1 GB. build_demo31.py writes such packs to a folder of their own (_build/media), not into the site
const WALLS = "../portal-media/";
const FACTORIES = [
  { dir: "lord", brand: "Лорд", tag: "LORD", load: loadLord },
  { dir: "zodchij", brand: "Зодчий", tag: "ZODCHIJ", load: loadZod },
  { dir: "andora", brand: "Андора", tag: "ANDORA", load: loadAndora },
  { dir: "chameleon", brand: "Хамелеон", tag: "CHAMELEON", load: loadCham, skip: true },
  { dir: "adema", brand: "Адема", tag: "ADEMA", load: loadPdf("adema") },
  { dir: "raznye", brand: "Разные производители", tag: "RAZNYE", load: loadPdf("raznye") },
  { dir: "torex", brand: "Торекс", tag: "TOREX", s: "vhodnye", pair: true, load: loadTorex },
  { dir: "mastino", brand: "Мастино", tag: "MASTINO", s: "vhodnye", pair: true, load: loadEntry("mastino"), opt: true },
  // Кова и TRX с сайта поставщика «Двери мира» (tools/dveri_mira.py): серия — коллекция, дверь сайта — модель с её отделкой
  { dir: "kova", brand: "Кова", tag: "KOVA", s: "vhodnye", pair: true, load: loadEntry("kova"), opt: true },
  { dir: "trx", brand: "TRX", tag: "TRX", s: "vhodnye", pair: true, load: loadEntry("trx"), opt: true },
  { dir: "tarkett", brand: "Таркетт", tag: "TARKETT", s: "poly", flat: true, load: loadFloor("tarkett"), opt: true },
  { dir: "laminext", brand: "Laminext", tag: "LAMINEXT", s: "poly", flat: true, load: loadFloor("laminext"), opt: true },
  { dir: "kastamonu", brand: "Кастамону", tag: "KASTAMONU", s: "poly", flat: true, load: loadFloor("kastamonu"), opt: true },
  { dir: "aroma", brand: "Арома", tag: "AROMA", s: "poly", flat: true, load: loadFloor("aroma"), opt: true },
  { dir: "royal", brand: "Royal Floor", tag: "ROYAL", s: "poly", flat: true, load: loadFloor("royal"), opt: true },
  { dir: "globaltile", brand: "Global Tile", tag: "GLOBALTILE", s: "plitka", flat: true, skip: true, load: loadTile("globaltile"), opt: true },
  { dir: "lbceramics", brand: "LB Ceramics", tag: "LBCERAMICS", s: "plitka", flat: true, skip: true, load: loadTile("lbceramics"), opt: true },
  { dir: "artkera", brand: "Artkera Group", tag: "ARTKERA", s: "plitka", flat: true, skip: true, load: loadTile("artkera"), opt: true },
  { dir: "altacera", brand: "AltaCera", tag: "ALTACERA", s: "plitka", flat: true, skip: true, load: loadTile("altacera"), opt: true },
  { dir: "delacora", brand: "Delacora", tag: "DELACORA", s: "plitka", flat: true, skip: true, load: loadTile("delacora"), opt: true },
  { dir: "newtrend", brand: "NewTrend", tag: "NEWTREND", s: "plitka", flat: true, skip: true, load: loadTile("newtrend"), opt: true },
  { dir: "lcm", brand: "LCM", tag: "LCM", s: "plitka", flat: true, skip: true, load: loadTile("lcm"), opt: true },
  { dir: "almaceramica", brand: "ALMA ceramica", tag: "ALMACERAMICA", s: "plitka", flat: true, skip: true, load: loadTile("almaceramica"), opt: true },
  { dir: "itaca", brand: "ITACA", tag: "ITACA", s: "plitka", flat: true, skip: true, load: loadTile("itaca"), opt: true },
  // Ennface и Eternal с сайтов ennface.ru и eternaltiles.ru (tools/tiles_winer.py)
  { dir: "ennface", brand: "Ennface", tag: "ENNFACE", s: "plitka", flat: true, skip: true, load: loadTile("ennface"), opt: true },
  { dir: "eternal", brand: "Eternal", tag: "ETERNAL", s: "plitka", flat: true, skip: true, load: loadTile("eternal"), opt: true },
  // обои поставщика «Студия 106» (tools/oboi_data.py): как плитка, f.size — размер рулона («1,06 × 10,05 м»)
  { dir: "andrearossi", brand: "Andrea Rossi", tag: "ANDREAROSSI", s: "oboi", flat: true, skip: true, load: loadTile("andrearossi"), opt: true, at: WALLS, lf: true },
  { dir: "allori", brand: "Alessandro Allori", tag: "ALLORI", s: "oboi", flat: true, skip: true, load: loadTile("allori"), opt: true, at: WALLS, lf: true },
  { dir: "bartalucci", brand: "Bernardo Bartalucci", tag: "BARTALUCCI", s: "oboi", flat: true, skip: true, load: loadTile("bartalucci"), opt: true, at: WALLS, lf: true },
  { dir: "borzagi", brand: "Roberto Borzagi", tag: "BORZAGI", s: "oboi", flat: true, skip: true, load: loadTile("borzagi"), opt: true, at: WALLS, lf: true },
  // обои Сургаза с surgaz.ru (tools/oboi_surgaz.py), так же в portal-media
  { dir: "marburg", brand: "Marburg", tag: "MARBURG", s: "oboi", flat: true, skip: true, load: loadTile("marburg"), opt: true, at: WALLS, lf: true },
  { dir: "grandeco", brand: "Grandeco", tag: "GRANDECO", s: "oboi", flat: true, skip: true, load: loadTile("grandeco"), opt: true, at: WALLS, lf: true },
  { dir: "rasch", brand: "Rasch", tag: "RASCH", s: "oboi", flat: true, skip: true, load: loadTile("rasch"), opt: true, at: WALLS, lf: true },
  { dir: "artsimple", brand: "Artsimple", tag: "ARTSIMPLE", s: "oboi", flat: true, skip: true, load: loadTile("artsimple"), opt: true, at: WALLS, lf: true },
  { dir: "hygge", brand: "Hygge", tag: "HYGGE", s: "oboi", flat: true, skip: true, load: loadTile("hygge"), opt: true, at: WALLS, lf: true }
];

const ITEMS = [];
// описания коллекций от салона (r31/about.json) вместо текста с сайта фабрики: ключ — код коллекции, как в адресе каталога
const ABOUT = existsSync(join(root, "r31/about.json")) ? JSON.parse(R("r31/about.json")) : {};
delete ABOUT._;
const aboutUsed = new Set();
// 3D-туры и примерочные фабрик (web/tours.json, собраны с сайтов фабрик): код коллекции → {url, kind: tour | panorama | fitting};
// у плитки Artkera Group тур лежит в её данных (tour), этот файл его дополняет
const TOURS = existsSync(join(root, "web/tours.json")) ? JSON.parse(R("web/tours.json")) : {};
delete TOURS._;
// значения фильтров, которых нет в данных фабрик (web/filters.json): код коллекции → { фильтр: [значения], src: откуда }, главнее данных
const FILTERS = existsSync(join(root, "web/filters.json")) ? JSON.parse(R("web/filters.json")) : {};
delete FILTERS._;
const filtersUsed = new Set();
const b64 = (p) => "data:image/webp;base64," + readFileSync(p).toString("base64");
// обои: данные артикулов web/<dir>/designs.json (tools/oboi_photos.py): код → { a: артикул, s: [[характеристика, значение]],
// g: группа «другие цвета» (артикулы одного рисунка), n: сколько интерьеров }
const designCache = new Map();
const DESIGNS = (dir) => {
  if (!designCache.has(dir)) designCache.set(dir, existsSync(join(root, "web", dir, "designs.json")) ? JSON.parse(R("web/" + dir + "/designs.json")) : {});
  return designCache.get(dir);
};
let packBytes = 0, files = 0;
for (const fab of FACTORIES) {
  if (fab.opt && !existsSync(join(root, "web", fab.dir, fab.dir + ".json"))) { console.log("no data yet, left out:", fab.brand); continue; }
  mkdirSync(join(OUT, fab.dir), { recursive: true });
  const covers = {};
  for (const c of fab.load()) {
    const slug = c.slug.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const oldS = () => oldPack(fab.dir + "/s-" + slug + ".json"), oldL = () => oldPack(fab.dir + "/l-" + slug + ".json");
    const srcS = (v) => join(root, "web", fab.dir, "s", v.code + ".webp"), srcL = (v) => join(root, "web", fab.dir, "l", v.code + ".webp");
    const fromSrc = (v) => existsSync(srcS(v)) && existsSync(srcL(v));
    // обои (lf): большое фото — файл <dir>/l/<code>.webp, из web/ или уже собранный в --media; маленькое — из web/ или из пачки
    const wasL = (v) => (MEDIA ? join(MEDIA, fab.dir, "l", v.code + ".webp") : "");
    const fileL = (v) => (existsSync(srcL(v)) ? srcL(v) : wasL(v) && existsSync(wasL(v)) ? wasL(v) : null);
    const hasS = (v) => existsSync(srcS(v)) || (!!PACKS && !!oldS()[v.code]);
    // компаньон плитки (v.p): фото в пачке его коллекции, она собирается в этом же проходе
    const has = (v) => !!v.p || (fab.lf ? hasS(v) && !!fileL(v) : fromSrc(v) || (!!PACKS && !!(oldS()[v.code] && oldL()[v.code])));
    if (fab.skip) c.vars.filter((v) => !has(v)).forEach((v) => console.log("left out, no photo:", fab.brand, c.name, v.name, v.code));
    const vars = c.vars.filter((v) => !fab.skip || has(v)).map((v) => {
      const o = { name: v.name, code: v.code, fin: "none" };
      for (const k of ["on", "k", "a", "z", "o", "p"]) if (v[k]) o[k] = v[k];
      return o;
    });
    // коллекция, у которой нет своих позиций с фото, а есть только компаньоны, на сайт не идёт
    if (!vars.some((v) => !v.p)) continue;
    const f = Object.assign({ style: c.styles }, c.f || {});
    if (c.coat.length) f.coat = c.coat;
    const item = { s: fab.s || "mezhkomnatnye", brand: fab.brand, name: c.name, code: fab.tag + "-" + slug.toUpperCase(), pack: fab.dir + "/" + slug, cover: Math.max(0, vars.findIndex((v) => v.code === c.cover)), url: c.url, f, vars };
    if (FILTERS[item.code]) {
      const { src, ...own } = FILTERS[item.code];
      Object.assign(f, own);
      filtersUsed.add(item.code);
    }
    if (c.any) item.any = 1;
    if (fab.pair) item.pair = 1;
    if (fab.flat) item.flat = 1;
    if (fab.at) item.at = fab.at;
    if (fab.lf) item.lf = 1;
    // интерьер коллекции: из web/<dir>/i/ или, при --packs, уже собранный файл рядом с пачками
    if (c.interior) {
      const rel = fab.dir + "/i/" + slug + ".webp", src = join(root, "web", fab.dir, "i", slug + ".webp");
      const was = PACKS ? join(fab.at ? MEDIA || "" : PACKS, rel) : "";
      const from = existsSync(src) ? src : was && existsSync(was) ? was : null;
      if (!from) throw new Error("no interior " + rel + (PACKS ? " (put web/" + fab.dir + "/i/" + slug + ".webp)" : ""));
      mkdirSync(join(OUT, fab.dir, "i"), { recursive: true });
      copyFileSync(from, join(OUT, rel));
      packBytes += readFileSync(from).length; files++;
      // 1 — интерьер (во всю карточку), 2 — обложка каталога обоев (целиком, на светлом поле)
      item.ci = c.book ? 2 : 1;
    }
    const own = ABOUT[item.code];
    if (own) aboutUsed.add(item.code);
    if (own || c.about) item.about = own || c.about;
    if (c.specs.length) item.specs = c.specs;
    if (c.more && c.more.length) item.more = c.more;
    if (c.tour) item.tour = c.tour; // 3D-тур фабрики по коллекции (Artkera Group), кнопка на странице коллекции
    const t3 = TOURS[item.code];
    // запись в web/tours.json главнее тура из данных фабрики; url "" — тур не об этой коллекции, кнопки нет
    if (t3) { delete item.tour; if (t3.url) { if (t3.kind === "fitting") item.fit = t3.url; else item.tour = t3.url; } }
    if (c.note) item.specNote = [c.note];
    if (c.kit) {
      item.kit = 1;
      // сноски таблицы: «* с доплатой» у размеров — это размер под заказ, цену не пишем
      const notes = (c.kit.notes || []).join(" ").split(/\s+(?=\*)/).map((x) => x.trim()).filter(Boolean)
        .map((x) => (/^\*\s*с доплатой$/i.test(x) ? "* размер под заказ" : x.replace(/"([^"]+)"/g, "«$1»")));
      if (notes.length) item.specNote = notes;
      const txt = JSON.stringify(kitPack(c.kit, PACKS ? oldPack(fab.dir + "/k-" + slug + ".json") : null));
      W(fab.dir + "/k-" + slug + ".json", txt);
      packBytes += txt.length; files++;
    }
    ITEMS.push(item);
    const s = {}, l = {};
    if (fab.lf) {
      // обои: маленькие фото пачкой, большое и интерьеры файлами, данные артикулов (characteristics, other colours) пачкой d-
      const D = DESIGNS(fab.dir), d = {};
      mkdirSync(join(OUT, fab.dir, "l"), { recursive: true });
      for (const v of vars) {
        s[v.code] = existsSync(srcS(v)) ? b64(srcS(v)) : oldS()[v.code];
        if (!s[v.code]) throw new Error("no photo " + fab.dir + " " + c.slug + " " + v.code);
        const from = fileL(v);
        copyFileSync(from, join(OUT, fab.dir, "l", v.code + ".webp"));
        packBytes += readFileSync(from).length; files++;
        const x = D[v.code];
        if (!x) continue;
        d[v.code] = x;
        for (let k = 1; k <= (x.n || 0); k++) {
          const rel = fab.dir + "/n/" + v.code + "-" + k + ".webp", src = join(root, "web", rel), was = MEDIA ? join(MEDIA, rel) : "";
          const at = existsSync(src) ? src : was && existsSync(was) ? was : null;
          if (!at) throw new Error("no interior photo " + rel + " (put web/" + rel + ")");
          mkdirSync(join(OUT, fab.dir, "n"), { recursive: true });
          copyFileSync(at, join(OUT, rel));
          packBytes += readFileSync(at).length; files++;
        }
      }
      if (!item.ci) covers[item.code] = s[vars[item.cover].code];
      for (const [k, x] of [["s-" + slug, s], ["d-" + slug, d]]) {
        const txt = JSON.stringify(x);
        W(fab.dir + "/" + k + ".json", txt);
        packBytes += txt.length; files++;
      }
      continue;
    }
    for (const v of vars) {
      if (v.p) continue;
      if (fromSrc(v)) { s[v.code] = b64(srcS(v)); l[v.code] = b64(srcL(v)); continue; }
      if (!PACKS) throw new Error("no photo " + fab.dir + " " + c.slug + " " + v.code);
      if (!has(v)) throw new Error("no photo in the built packs " + fab.dir + " " + c.slug + " " + v.code
        + " (put web/" + fab.dir + "/s/" + v.code + ".webp and l/ to build it here, or build on the owner's computer)");
      s[v.code] = oldS()[v.code]; l[v.code] = oldL()[v.code];
    }
    // у плитки с интерьером обложка — сам интерьер (<dir>/i/<slug>.webp), в covers.json её нет: этот файл каталог грузит целиком сразу
    if (!item.ci) covers[item.code] = s[vars[item.cover].code];
    // the series' colours (colour ids): outside metal (the MP variant), outside panel (PP), inside panel
    if (c.fin) item.fin = { m: c.fin.m, p: c.fin.p, i: c.fin.i };
    for (const [k, d] of [["s-" + slug, s], ["l-" + slug, l]]) {
      const txt = JSON.stringify(d);
      W(fab.dir + "/" + k + ".json", txt);
      packBytes += txt.length; files++;
    }
  }
  W(fab.dir + "/covers.json", JSON.stringify(covers)); files++;
  // the factory's colours as squares, one pack for every series: colour id → [name, picture] (web/<dir>/colors.json, swatch/<id>.webp)
  if (ITEMS.some((i) => i.fin && i.brand === fab.brand) && existsSync(join(root, "web", fab.dir, "colors.json"))) {
    const cols = JSON.parse(R("web/" + fab.dir + "/colors.json")), d = {};
    for (const [id, x] of Object.entries(cols)) {
      const sw = join(root, "web", fab.dir, "swatch", id + ".webp");
      if (existsSync(sw)) { d[id] = [x.name, b64(sw)]; continue; }
      const was = PACKS ? oldPack(fab.dir + "/colors.json")[id] : null;
      if (!(was && was[1])) throw new Error("no colour square " + fab.dir + " " + id + (PACKS ? " in the built packs (build on the owner's computer)" : ""));
      d[id] = [x.name, was[1]];
    }
    const txt = JSON.stringify(d);
    W(fab.dir + "/colors.json", txt);
    packBytes += txt.length; files++;
  }
}
const aboutLost = Object.keys(ABOUT).filter((k) => !aboutUsed.has(k));
if (aboutLost.length) throw new Error("r31/about.json: no such collection " + aboutLost.join(", "));
const filtersLost = Object.keys(FILTERS).filter((k) => !filtersUsed.has(k));
if (filtersLost.length) throw new Error("web/filters.json: no such collection " + filtersLost.join(", "));
// компаньон плитки, чья коллекция не собралась или собралась без его фото, не показывается (иначе пустая карточка)
const BUILT = new Map(ITEMS.map((i) => [i.pack, new Set(i.vars.filter((v) => !v.p).map((v) => v.code))]));
for (const i of ITEMS) i.vars = i.vars.filter((v) => !v.p || (BUILT.get(v.p) || new Set()).has(v.code)
  || (console.log("left out, companion photo not built:", i.brand, i.name, v.code, v.p), false));
const codes = ITEMS.map((i) => i.code);
if (new Set(codes).size !== codes.length) throw new Error("duplicate collection codes");
for (const fab of FACTORIES) {
  const mine = ITEMS.filter((i) => i.brand === fab.brand);
  console.log(fab.brand, "collections", mine.length, "models", mine.reduce((n, i) => n + i.vars.length, 0));
}
console.log("collections", ITEMS.length, "models", ITEMS.reduce((n, i) => n + i.vars.length, 0), "packs", files, "MB", (packBytes / 1e6).toFixed(1));

// ---- the catalogue page ----
let js = R("r31/cat.js");
if (!js.includes("/*DATA*/[]")) throw new Error("DATA slot missing");
js = js.replace("/*DATA*/[]", () => JSON.stringify(ITEMS));
// ---- бренды сантехники по категориям (r31/santehnika.json); логотип, если есть: photos/brands/<id>.webp ----
const SANT = JSON.parse(R("r31/santehnika.json"));
delete SANT._;
const LOGOS = "photos/brands";
// the size of a WebP from its header (VP8X, VP8L or VP8)
const webpSize = (p, from = root) => {
  const b = readFileSync(join(from, p)), kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  throw new Error("not a WebP: " + p);
};
for (const b of SANT.brands) {
  if (!/^[a-z0-9-]+$/.test(b.id) || !b.cats.length || b.cats.some((c) => !SANT.cats.some((x) => x.id === c))) throw new Error("r31/santehnika.json: bad brand " + b.name);
  if (existsSync(join(root, LOGOS, b.id + ".webp"))) b.logo = webpSize(`${LOGOS}/${b.id}.webp`);
}
for (const k of ["id", "name"]) if (new Set(SANT.brands.map((b) => b[k])).size !== SANT.brands.length) throw new Error("r31/santehnika.json: a brand twice");
if (!js.includes("/*SANT*/{ cats: [], brands: [] }")) throw new Error("SANT slot missing");
js = js.replace("/*SANT*/{ cats: [], brands: [] }", () => JSON.stringify(SANT));
const logos = SANT.brands.filter((b) => b.logo).map((b) => b.id + ".webp");
if (logos.length) mkdirSync(join(OUT, LOGOS), { recursive: true });
for (const f of logos) copyFileSync(join(root, LOGOS, f), join(OUT, LOGOS, f));
// the section cards on the catalogue's first screen (ROOMS in cat.js); tools/room_photos.py makes them
mkdirSync(join(OUT, "photos"), { recursive: true });
for (const k of ["dveri", "vhodnye", "plitka", "poly", "oboi", "santehnika"]) copyFileSync(join(root, `photos/k-${k}-640.webp`), join(OUT, `photos/k-${k}-640.webp`));
console.log("bathroom brands", SANT.brands.length, "logos", logos.length);
// the salon's legal details (r31/legal.json): into the consent and the policy, and into the pages' {{key|hint}} slots;
// an empty one shows its hint, marked for the salon to fill in
const LEGAL = JSON.parse(R("r31/legal.json"));
delete LEGAL._;
// the cookie window and Yandex Metrika on both pages; the counter number comes from legal.json, none = no counter at all
const METRIKA = String(LEGAL.metrika || "").trim();
delete LEGAL.metrika;
if (METRIKA && !/^\d+$/.test(METRIKA)) throw new Error("metrika: the counter number only");
const cookiesJs = R("src31/cookies.js");
if (!cookiesJs.includes('/*METRIKA*/""')) throw new Error("METRIKA slot missing");
const cookies = (doc) => "<script>\nwindow.PortalCookieDoc = " + JSON.stringify(doc) + ";\n" + cookiesJs.replace('/*METRIKA*/""', () => JSON.stringify(METRIKA)) + "</script>\n";
if (!js.includes("/*LEGAL*/{}")) throw new Error("LEGAL slot missing");
js = js.replace("/*LEGAL*/{}", () => JSON.stringify(LEGAL));
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fill = (html) => html.replace(/\{\{(\w+)\|([^}]*)\}\}/g, (m, k, hint) => LEGAL[k] ? esc(LEGAL[k]) : `<mark class="legal-fill">${hint}</mark>`);
if (!js.includes("/*ADMIN*/")) throw new Error("ADMIN slot missing");
js = js.replace(/^ {2}\/\*ADMIN\*\/\r?\n/m, () => R("src31/admin.js"));
if (!js.includes("function renderAdmin")) throw new Error("admin.js did not go in");
// ---- 3D-проект (r31/proekt.json): примеры на его странице, коллекции плитки с интерьером и 3D-туром фабрики ----
const PROEKT = JSON.parse(R("r31/proekt.json"));
const projItem = (code) => {
  const i = ITEMS.find((x) => x.code === code);
  if (!i || !i.tour || i.ci !== 1) throw new Error("r31/proekt.json: " + code + (i ? " has no interior or no 3D tour" : ": no such collection"));
  return i;
};
const projName = (i) => esc(i.name.replace(/\s+\d+[xх×]\d+$/, "")); // «Невада 249x500» here is «Невада»
const projLink = (i) => `<a href="#${i.s}-${i.code}">${projName(i)}</a>`;
const tours = PROEKT.examples.map(projItem).map((i) => {
  const shot = i.pack.replace("/", "/i/") + ".webp", [w, h] = webpSize(shot, OUT);
  return `\n        <li class="tour"><a class="tour__pic" href="${esc(i.tour)}" target="_blank" rel="noopener" aria-label="Открыть 3D-тур: ${projName(i)}, ${esc(i.brand)}"><img src="${shot}" alt="Интерьер с плиткой ${projName(i)}" width="${w}" height="${h}" loading="lazy" decoding="async"><span>Открыть 3D-тур ↗</span></a>` +
    `<p class="tour__name">${projLink(i)}<span>${esc(i.brand)}</span></p></li>`;
}).join("") + "\n      ";
const toured = ITEMS.filter((i) => i.s === "plitka" && i.tour).length;
const hero = projItem(PROEKT.hero);
let catBody = R("r31/cat.body.html");
for (const [slot, html] of [["PLAN", R("r31/proekt-plan.svg").trim()], ["PROEKT", tours], ["PROEKT-HERO", `плитка ${projLink(hero)}, ${esc(hero.brand)}`],
  ["PROEKT-COUNT", `Такой тур есть у ${toured} ${toured % 10 === 1 && toured % 100 !== 11 ? "коллекции" : "коллекций"} плитки: кнопка «Посмотреть в 3D-интерьере» на странице коллекции.`]]) {
  if (!catBody.includes(`<!--${slot}-->`)) throw new Error("catalogue: no place for " + slot);
  catBody = catBody.replace(`<!--${slot}-->`, () => html);
}
const PROEKT_PICS = ["k-proekt", "k-proekt-eskiz"].flatMap((k) => [720, 1440].map((w) => `${k}-${w}.webp`)); // tools/project_sketch.py
for (const f of [...PROEKT_PICS, "logo.svg"]) copyFileSync(join(root, "photos", f), join(OUT, "photos", f)); // logo.svg: the header of both pages
const seek = R("src31/seek.js"), base = R("src31/base.css");
W("index.html", R("r31/cat.head.html") + "<style>\n" + base + R("src31/catalog.css") + fill(catBody) + cookies("#cookie") + "<script>\n" + seek + js + "</script>\n");

// ---- what the homepage's search reads ----
const dataSrc = js.slice(js.indexOf("  var F = {"), js.indexOf("  // ---- state ----"));
const { F, SECTIONS } = new Function("var ITEMS; " + dataSrc + "; return { F: F, SECTIONS: SECTIONS };")();
// коллекции, которых фильтр раздела не найдёт: у них не заполнено его значение (дополнить можно в web/filters.json)
for (const s of SECTIONS) for (const x of s.facets) {
  const gaps = x.id === "brand" ? [] : ITEMS.filter((i) => i.s === s.id && !(i.f[x.id] || []).length).map((i) => i.code);
  if (gaps.length) console.log("filter not filled:", s.name, "/", x.label, gaps.length + ":", gaps.join(", "));
}
const drop = (o) => { for (const k of Object.keys(o)) if (o[k] == null || o[k] === false) delete o[k]; return o; };
W("x1/seek.json", JSON.stringify({ F, chips: {},
  sections: SECTIONS.map((s) => drop({ id: s.id, name: s.name, short: s.short, brands: s.brands, facets: s.facets.map((f) => drop({ id: f.id, label: f.label, opts: f.opts || null })) })),
  // pack: the factory's folder, where the homepage's search finds the collection's cover (lord/covers.json)
  items: ITEMS.map((i) => drop({ s: i.s, brand: i.brand, name: i.name, code: i.code, pack: i.pack, at: i.at, ci: i.ci, f: i.f, vars: i.vars.map((v) => ({ name: v.name, code: v.code, fin: v.fin })) })) }));

// ---- the homepage: its catalogue menu and the counts on its section cards ----
const count = (id) => ITEMS.filter((x) => x.s === id).length;
const CAT = "https://claude.ai/artifact/MTMYB5MvJyFsLYuVuPdNih";
const coll = (n) => n + " " + plural(n, "коллекция", "коллекции", "коллекций");
let menu = `<li><a href="${CAT}#katalog"><b>Весь каталог</b><em>${coll(ITEMS.length)}</em></a></li>\n`;
for (const s of SECTIONS) {
  const n = count(s.id), own = !n && s.brands;   // own: a section shown by its brands, no collections yet
  menu += `              <li><a href="${CAT}#${s.id}"><b>${s.name}</b><em>${n ? coll(n) : own ? own.length + " " + plural(own.length, "бренд", "бренда", "брендов") : "скоро"}</em></a></li>\n`;
}
let home = fill(R("r31/home.body.html")).replace("<!--SEEK-->", () => "<script>\n" + seek + "</script>\n" + cookies(CAT + "#cookie"));
// ---- фотоотчёты (r31/foto.json): готовые объекты из постов группы ВК, каждый своей группой фото, как на странице работ у Весты ----
// Фото лежат в репозитории portal-media (foto/<объект>-<n>-<ширина>.webp): в самом сайте им не хватило бы места (1 ГБ GitHub Pages).
const FOTO = existsSync(join(root, "r31/foto.json")) ? JSON.parse(R("r31/foto.json")).objects : [];
const FOTO_DIR = join(MEDIA || join(root, "..", "portal-media"), "foto");
const FOTO_SMALL = 480, FOTO_BIG = 1280, FOTO_FIRST = 4;
const fotoPic = (o, n, w) => `${WALLS}foto/${o.id}-${n}-${w}.webp`;
for (const o of FOTO) {
  if (!/^[a-z0-9-]+$/.test(o.id) || !o.photos.length) throw new Error("r31/foto.json: bad object " + o.id);
  o.photos.forEach((wh, k) => { for (const w of [FOTO_SMALL, FOTO_BIG]) if (!existsSync(join(FOTO_DIR, `${o.id}-${k + 1}-${w}.webp`))) throw new Error("photo missing: " + join(FOTO_DIR, `${o.id}-${k + 1}-${w}.webp`)); });
}
const fotoObjs = FOTO.map((o, i) => `<section class="foto__obj mat" aria-label="Объект ${i + 1}, ${o.photos.length} фото"${i >= FOTO_FIRST ? " hidden" : ""}>\n          <ul class="foto__grid">\n` +
  o.photos.map(([w, h], k) => `            <li><a class="foto__pic" href="${fotoPic(o, k + 1, FOTO_BIG)}"><img src="${fotoPic(o, k + 1, FOTO_SMALL)}" alt="Объект ${i + 1}, фото ${k + 1} из ${o.photos.length}" width="${FOTO_SMALL}" height="${Math.round(FOTO_SMALL * h / w)}" loading="lazy" decoding="async"></a></li>`).join("\n") +
  `\n          </ul>\n        </section>`).join("\n        ");
if (!home.includes("<!--FOTO-->")) throw new Error("homepage: no place for the photo reports");
home = home.replace("<!--FOTO-->", () => fotoObjs);
// Макс (r31/legal.json, поле max): ссылка салона в мессенджере. Пока её нет, в контактах подсказка, а кнопки «Написать в Макс» нет
if (LEGAL.max && !/^https:\/\/[^\s"<>]+$/.test(LEGAL.max)) throw new Error("r31/legal.json: max is not an https link");
home = home.replace(/<a class="btn[^"]*" href="\{\{max\}\}"[^>]*>[^<]*<\/a>\s*/g, (m) => LEGAL.max ? m : "")
  .replace(/<a href="\{\{max\}\}"[^>]*>[^<]*<\/a>/g, (m) => LEGAL.max ? m : '<mark class="legal-fill">ссылка на Макс</mark>')
  .split("{{max}}").join(esc(LEGAL.max || ""));
if (home.includes("<!--SEEK-->") || !home.includes("window.PortalSeek = function")) throw new Error("search script missing on the homepage");
home = home.replace(/(<div class="nav__drop" id="catmenu" hidden>\s*<ul>\s*)[\s\S]*?(\s*<\/ul>)/, (m, a, b) => a + menu.trimEnd() + b);
const ROOM = { mezhkomnatnye: count("mezhkomnatnye") + count("vhodnye"), plitka: count("plitka"), poly: count("poly"), oboi: count("oboi"), santehnika: count("santehnika") };
const BRANDED = Object.fromEntries(SECTIONS.filter((s) => s.brands && !count(s.id)).map((s) => [s.id, s.brands.length]));
for (const [id, n] of Object.entries(ROOM)) {
  const nb = BRANDED[id];
  const rx = new RegExp(`(<a class="room mat" href="${CAT}#${id}">[\\s\\S]*?<span class="room__fig"><b>)[^<]*(</b><span>)[^<]*`);
  if (!rx.test(home)) throw new Error("room card " + id);
  home = home.replace(rx, (m, a, b) => a + (n || nb || "Скоро") + b + (n ? plural(n, "коллекция", "коллекции", "коллекций") : nb ? plural(nb, "бренд", "бренда", "брендов") : "наполняем раздел"));
}
home = home.replace(/class="room mat"/g, 'class="room mat lift"');
// the factories on the homepage: a name with collections in the catalogue opens its section filtered by it (cat.js, splitQuery)
const brandSec = {};
for (const i of ITEMS) if (!brandSec[i.brand]) brandSec[i.brand] = i.s;
let linked = 0;
if (!home.includes("<!--SANT-->")) throw new Error("homepage: no place for the bathroom brands");
home = home.replace("<!--SANT-->", () => SANT.brands.map((b) => `<li>${esc(b.name)}</li>`).join(""));
home = home.replace(/<div class="facts">[\s\S]*?<\/div>/, (block) => block.replace(/<li>([^<]+)<\/li>/g, (m, name) => {
  if (!brandSec[name]) return m;
  linked++;
  return `<li><a href="${CAT}#${brandSec[name]}?brand=${encodeURIComponent(name)}">${name}</a></li>`;
}));
if (!linked) throw new Error("homepage factories: none linked to the catalogue");
// a section still empty: its card says «Скоро» and on a phone folds into a short row under the full ones (src31/home.css)
for (const [id, n] of Object.entries(ROOM)) if (!n && !BRANDED[id]) home = home.replace(`<a class="room mat lift" href="${CAT}#${id}">`, `<a class="room mat lift room--soon" href="${CAT}#${id}">`);
const PICS = { "k-hero": [1280, 1920], "k-dveri": [640, 960], "k-plitka": [480, 640], "k-poly": [640, 1000], "k-oboi": [640, 1200], "k-santehnika": [640, 1200], "k-proekt": [720, 1440], "k-proekt-eskiz": [720, 1440] };
home = home.replace(/<img src="photos\/(k-[a-z-]+)\.jpg"([^>]*?)>/g, (m, k, rest) => {
  const [a, b] = PICS[k];
  const lazyNow = /loading="lazy"/.test(rest);
  rest = rest.replace(/ loading="lazy"/, "");
  return `<img src="photos/${k}-${b}.webp" srcset="photos/${k}-${a}.webp ${a}w, photos/${k}-${b}.webp ${b}w"${rest}${lazyNow ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`;
});
const src = R("r31/home.head.html") + "<style>\n" + base + R("src31/home.css") + home;
writeFileSync(join(OUT, "..", "glavnaya31.src.html"), src, "utf8");
// inside the catalogue artifact: one size of each photo, relative links; its own address: catalogue links open a new tab
let inside = src.split(CAT).join("index.html").replace(/ srcset="[^"]*"/g, "").replace(/ sizes="[^"]*"/g, "");
const i = inside.indexOf('<div class="protobar">');
inside = '<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' + inside.slice(0, i) + "</head>\n<body>\n" + inside.slice(i) + "\n</body>\n</html>\n";
W("glavnaya.html", inside);
writeFileSync(join(OUT, "..", "glavnaya31.html"), src.replace(new RegExp(`href="(${CAT.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^"]*)"`, "g"), 'href="$1" target="_blank" rel="noopener"'), "utf8");
const used = new Set([...inside.matchAll(/photos\/(k-[a-z-]+-\d+\.webp)/g)].map((m) => m[1]));
for (const f of used) copyFileSync(join(root, "photos", f), join(OUT, "photos", f));
// the fonts of both pages (src31/base.css reads them from fonts/): files of the site itself, no Google
mkdirSync(join(OUT, "fonts"), { recursive: true });
const fonts = readdirSync(join(root, "fonts")).filter((f) => /\.(woff2|txt)$/.test(f));
for (const f of fonts) copyFileSync(join(root, "fonts", f), join(OUT, "fonts", f));
for (const m of base.matchAll(/url\("(fonts\/[^"]+)"\)/g)) if (!existsSync(join(OUT, m[1]))) throw new Error("font missing: " + m[1]);
console.log("index.html", readFileSync(join(OUT, "index.html")).length,
  "glavnaya.html", inside.length, "photos", used.size, "files", files + 2 + used.size + 1);
