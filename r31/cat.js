(function () {
  "use strict";
  // Каталог салона «Портал», собранный заново. Сейчас в нём межкомнатные двери фабрик Лорд, Зодчий, Андора, Хамелеон, Адема и серия «Лайн», коллекциями,
  // и входные двери сериями, квартирные и уличные: у Торекса дизайн серии любой на выбор, цена по запросу (item.any).
  // На фото входной двери она снаружи и изнутри рядом (item.pair): карточки и плитки моделей шире.
  // Этот файл и есть исходник скрипта каталога: tools/build31.mjs подставляет в него данные и админку.
  // Карточка коллекции показывает одну её модель. Внутри коллекции все модели: нажатие открывает дверь крупно.
  // Анимаций у дверей нет: карточка только приподнимается под курсором.

  var F = {
    white: "белый", ivory: "слоновая кость", cream: "кремовый", beige: "бежевый",
    sand: "песок", grey: "серый", graphite: "графит", black: "чёрный",
    "oak-light": "дуб светлый", oak: "дуб натуральный", "oak-dark": "дуб тёмный",
    wenge: "венге", walnut: "орех", clay: "глина", sage: "шалфей", blue: "синий",
    red: "красный", burgundy: "бордо", navy: "тёмно-синий", teal: "морская волна", yellow: "жёлтый"
  };

  // Бренды сантехники по категориям: r31/santehnika.json, logo — размеры логотипа photos/brands/<id>.webp, если он есть
  var SANT = /*SANT*/{ cats: [], brands: [] };

  // Разделы салона. Наполнен пока один, остальные ждут своей очереди и честно об этом говорят.
  var SOON = "Каталог собираем заново, по коллекциям фабрик. Начали с дверей, этот раздел добавим следующим. Пока ассортимент можно посмотреть в салоне или спросить по телефону.";
  var SECTIONS = [
    { id: "mezhkomnatnye", name: "Двери межкомнатные", short: "Межкомнатные двери",
      intro: "Коллекции фабрик Лорд, Зодчий, Андора, Хамелеон и Адема, антивандальная серия «Лайн». Карточка показывает одну модель коллекции, внутри все модели: нажмите на дверь, чтобы рассмотреть её крупно.",
      facets: [
        { id: "brand", label: "Фабрика", opts: ["Лорд", "Зодчий", "Андора", "Хамелеон", "Адема", "Разные производители"] },
        { id: "style", label: "Стиль", opts: ["Классика", "Неоклассика", "Современные", "Минимализм", "Дизайн", "С декором", "Лучшая Италия", "Скрытые", "Алюминиевые"] },
        { id: "coat", label: "Покрытие" }
      ] },
    { id: "vhodnye", name: "Двери входные", short: "Входные двери",
      intro: "Входные двери Торекс, Мастино, Кова и TRX сериями: в квартиру и в частный дом. Серия определяет, как устроена дверь: металл, толщину полотна, утеплитель и замки. У Торекса и Мастино дизайн и цвет отделки у каждой серии на выбор, у Кова и TRX показаны готовые двери с их отделкой снаружи и изнутри. Цена зависит от отделки и называется по запросу. На странице серии описано, как устроена дверь, у Торекса и Мастино ещё и что можно заказать дополнительно.",
      facets: [
        { id: "brand", label: "Фабрика", opts: ["Торекс"] },
        { id: "kind", label: "Назначение", opts: ["Квартирные", "Уличные"] },
        { id: "lock", label: "Замки", opts: ["Механические", "Электронный"] }
      ] },
    // плитка тоже наполняется из данных (tools/tiles_data.py): без её коллекций раздел «скоро»
    { id: "plitka", name: "Плитка", short: "Плитка", soonIf: true,
      intro: "Керамогранит и керамическая плитка брендов Global Tile, LB Ceramics, Artkera Group, AltaCera, Delacora, NewTrend, LCM, ALMA ceramica, ITACA, Ennface и Eternal. На карточке коллекция в интерьере, внутри все позиции: основная плитка, декоры и бордюры, каждая в пропорциях своего размера, с типом и артикулом. Нажмите на плитку, чтобы рассмотреть крупно. Количество, цену и наличие назовёт менеджер.",
      facets: [
        { id: "brand", label: "Бренд", opts: [] },
        // формат основной плитки (60×60, 30×60, 60×120), по возрастанию сторон
        { id: "fmt", label: "Размер, см", num: true },
        { id: "kind", label: "Тип" },
        { id: "surf", label: "Поверхность" }
      ] },
    // полы наполняются, когда в данных появились их коллекции; без них раздел, как остальные, «скоро»
    { id: "poly", name: "Напольные покрытия", short: "Полы", soonIf: true,
      intro: "Ламинат, SPC и ПВХ-плитка фабрик Таркетт, Laminext, Кастамону, Арома и Royal Floor. Ламинат и SPC собираются на замок, ПВХ-плитку клеят к основанию. Карточка показывает один декор коллекции, внутри все декоры: нажмите, чтобы рассмотреть крупно. Количество, цену и наличие назовёт менеджер.",
      facets: [
        { id: "brand", label: "Фабрика", opts: [] },
        { id: "kind", label: "Тип покрытия" },
        { id: "cls", label: "Класс износостойкости" }
      ] },
    // обои наполняются из данных поставщика (tools/oboi_data.py): без их коллекций раздел «скоро»
    { id: "oboi", name: "Обои и фрески", short: "Обои", soonIf: true,
      intro: "Обои Marburg, Grandeco, Rasch, Artsimple, Hygge и итальянские Andrea Rossi, Alessandro Allori, Bernardo Bartalucci, Roberto Borzagi. Карточка показывает один дизайн коллекции, внутри все дизайны: нажмите, чтобы рассмотреть крупно. Количество, цену и наличие назовёт менеджер.",
      facets: [
        { id: "brand", label: "Бренд", opts: [] },
        { id: "kind", label: "Основа" },
        { id: "surf", label: "Покрытие" }
      ] },
    // сантехника показана брендами, а не коллекциями (r31/santehnika.json): сначала все бренды, ниже они же по категориям
    { id: "santehnika", name: "Сантехника и мебель для ванных", short: "Сантехника", brands: SANT.brands.map(function (b) { return b.name; }),
      intro: "Бренды, сантехнику которых можно заказать в салоне: сначала все по алфавиту, ниже по категориям. Модель, цену и срок подскажет менеджер.",
      facets: [{ id: "brand", label: "Бренд", opts: [] }] }
  ];

  // Коллекции фабрик: название, стиль, покрытия и характеристики с сайта фабрики, модели по порядку фабрики.
  // pack: папка фабрики и коллекция, где лежат фото моделей (lord/punta). cover: какая модель стоит на карточке.
  var ITEMS = /*DATA*/[];
  function brandCount(n) { return n + " " + (n % 10 === 1 && n % 100 !== 11 ? "бренд" : n % 10 > 1 && n % 10 < 5 && (n % 100 < 11 || n % 100 > 14) ? "бренда" : "брендов"); }
  // фабрики в фильтре раздела: сначала перечисленные выше, затем новые из данных по порядку сборки
  SECTIONS.forEach(function (s) {
    if (s.soonIf && !ITEMS.some(function (i) { return i.s === s.id; })) { s.soon = true; s.intro = SOON; s.facets = [{ id: "brand", label: "Бренд", opts: [] }]; }
    if (s.soon) s.empty = { tag: "скоро" };
    if (s.brands) s.empty = { tag: "бренды", line: brandCount(s.brands.length) };
    var b = s.facets[0];
    if (b.id === "brand") ITEMS.forEach(function (i) { if (i.s === s.id && b.opts.indexOf(i.brand) < 0) b.opts.push(i.brand); });
  });

  // ---- state ----
  var current = SECTIONS[0].id;
  var active = {};
  var openId = null;
  var sortBy = "brand";
  var view = "root";               // root: все разделы, section: раздел или коллекция, cart: корзина, inbox: заявки, admin: админка, project: 3D-проект
  var selected = 0, nextSel = null;  // выбранная модель на странице коллекции
  var backY = 0, backSec = null;     // куда вернуться из коллекции в сетку
  var cart = readCart();
  var cartDone = null;               // заявка из корзины, которая только что ушла
  var gone = null;                   // что убрали из корзины последним: { say, at, was }, чтобы вернуть
  // Что покупатель уже ввёл: не теряем при смене варианта.
  var draft = { name: "", phone: "", via: "call", comment: "", ok: false };
  var openFacets = {};
  // в корзине одна строка на товар: повторы, сохранённые прежней корзиной, складываются
  function inCart(list, l) { return list.filter(function (x) { return x.s === l.s && x.code === l.code && x.vcode === l.vcode; })[0]; }
  function readCart() {
    var kept = null, list = [];
    try { kept = JSON.parse(localStorage.getItem("cart")); } catch (e) {}
    (Array.isArray(kept) ? kept : []).forEach(function (l) {
      var was = inCart(list, l);
      if (was) was.qty = (was.qty || 0) + (l.qty || 0) || null; else list.push(l);
    });
    return list;
  }
  if (cart.length) saveCart();       // счётчик на главной считает строки: пусть видит уже сложенные
  function saveCart() { try { localStorage.setItem("cart", JSON.stringify(cart)); } catch (e) {} }

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; };
  var text = function (tag, cls, s) { var n = el(tag, cls); n.textContent = s; return n; };

  function section() { return SECTIONS.filter(function (s) { return s.id === current; })[0]; }
  function pool() { return ITEMS.filter(function (i) { return i.s === current; }); }
  function itemId(i) { return i.s + "-" + i.code; }
  function countIn(id) { return ITEMS.filter(function (x) { return x.s === id; }).length; }

  // ---- фото моделей: маленькие для сетки и большие для показа лежат пачками, по файлу на коллекцию ----
  // Так коллекция грузится одним запросом, а большие снимки только когда их открыли.
  var packs = {}, got = {};
  // пачки, которые лежат не рядом со страницей (фото обоев — в соседнем репозитории portal-media): папка фабрики → адрес
  var packAt = {};
  ITEMS.forEach(function (i) { if (i.at) packAt[String(i.pack).split("/")[0]] = i.at; });
  function pack(name) {
    if (!packs[name]) {
      packs[name] = fetch((packAt[name.split("/")[0]] || "") + name + ".json").then(function (r) {
        if (!r.ok) throw new Error("pack " + r.status);
        return r.json();
      }).then(function (d) { got[name] = d; return d; });
      packs[name].catch(function () { delete packs[name]; });
    }
    return packs[name];
  }
  // куда за снимком: салон загрузил свой (prod), или он в пачке фабрики
  function where(item, vi, size) {
    var x = item.vars[vi] || item.vars[0];
    if (x.prod) return { url: x.prod };
    var p = String(item.pack || "/").split("/");
    // у коллекции плитки на обложке интерьер: отдельный файл, грузится, когда карточка видна
    if (size === "c" && item.ci) return { url: (item.at || "") + p[0] + "/i/" + p[1] + ".webp", lazy: true };
    if (size === "c") return { name: p[0] + "/covers", key: item.code };
    // обои (lf): большое фото дизайна — отдельный файл <dir>/l/<код>.webp, а не пачка на всю коллекцию
    if (size === "l" && item.lf) return { url: (item.at || "") + p[0] + "/l/" + x.code + ".webp" };
    // компаньон плитки из другой коллекции: его фото в пачке той коллекции (x.p)
    if (x.p) p = x.p.split("/");
    return { name: p[0] + "/" + size + "-" + p[1], key: x.code };
  }
  // папки фабрик: обложки всех коллекций нужны сразу, сетке и поиску
  function packDirs() {
    var seen = [];
    ITEMS.forEach(function (i) { var d = String(i.pack || "").split("/")[0]; if (d && seen.indexOf(d) < 0) seen.push(d); });
    return seen;
  }
  function srcOf(item, vi, size) {
    var w = where(item, vi, size);
    return w.url || (got[w.name] || {})[w.key] || "";
  }
  function photo(cls, item, vi, size, alt) {
    var img = el("img", cls), w = where(item, vi, size);
    img.alt = alt || "";
    img.decoding = "async";
    if (w.url) { if (w.lazy) img.loading = "lazy"; img.src = w.url; return img; }
    if (item.vars[vi] && item.vars[vi].none) { img.setAttribute("data-none", "1"); return img; }
    img.setAttribute("data-pack", w.name);
    img.setAttribute("data-key", w.key);
    if (got[w.name]) { if (got[w.name][w.key]) img.src = got[w.name][w.key]; }
    else pack(w.name).then(function (d) {
      [].forEach.call(document.querySelectorAll('img[data-pack="' + w.name + '"]'), function (n) {
        var u = d[n.getAttribute("data-key")];
        if (u && !n.getAttribute("src")) n.src = u;
      });
    }, function () {});
    return img;
  }

  function valuesOf(item, facet) {
    if (facet.id === "brand") return [item.brand];
    if (facet.variantLevel) {
      var seen = [];
      item.vars.forEach(function (x) { if (F[x.fin] && seen.indexOf(F[x.fin]) < 0) seen.push(F[x.fin]); });
      return seen;
    }
    var val = item.f[facet.id];
    return val ? [].concat(val) : [];
  }

  function optionsOf(facet) {
    if (facet.opts) return facet.opts;
    var seen = [];
    pool().forEach(function (i) {
      valuesOf(i, facet).forEach(function (val) { if (seen.indexOf(val) < 0) seen.push(val); });
    });
    // размеры «20×60»: по меньшей стороне, потом по большей, а не как попались
    if (facet.num) seen.sort(function (a, b) {
      var x = a.split("×").map(Number), y = b.split("×").map(Number);
      return x[0] - y[0] || x[1] - y[1];
    });
    return seen;
  }

  function matches(item, skip) {
    return section().facets.every(function (facet) {
      if (facet.id === skip) return true;
      var chosen = active[facet.id];
      if (!chosen || !chosen.length) return true;
      var vals = valuesOf(item, facet);
      return chosen.some(function (c) { return vals.indexOf(c) >= 0; });
    });
  }

  function brandRank(item) {
    var i = (section().facets[0].opts || []).indexOf(item.brand);
    return i < 0 ? 999 : i;
  }

  // входные двери у фабрики делятся на квартирные и уличные (для частного дома): сначала квартирные
  var KINDS = [["Квартирные", "Квартирные двери"], ["Уличные", "Уличные двери для частного дома"]];
  // входные двери фабрики называют сериями, межкомнатные — коллекциями
  function series(i) { return i.s === "vhodnye"; }
  // у полов (item.flat) вместо моделей декоры, их фото квадратные, во весь кадр
  // у плитки (s plitka, тоже flat) позиции: основная плитка, декоры, бордюры
  function tile(i) { return i.s === "plitka"; }
  // картинка коллекции отдельным файлом (ci): интерьер плитки во всю карточку или обложка каталога обоев целиком
  function picClass(i, other) { return i.ci === 2 ? "pic pic--book" : i.ci ? "pic pic--int" : other || "pic"; }
  // у обоев (s oboi, тоже flat) дизайны: рисунок обоев во весь кадр
  function wall(i) { return i.s === "oboi"; }
  function units(i, n) { return tile(i) ? plural(n, "позиция", "позиции", "позиций") : wall(i) ? plural(n, "дизайн", "дизайна", "дизайнов") : i.flat ? plural(n, "декор", "декора", "декоров") : plural(n, "модель", "модели", "моделей"); }
  function kindOf(i) { return [].concat((i.f && i.f.kind) || [])[0] || ""; }
  function kindRank(i) {
    for (var k = 0; k < KINDS.length; k++) if (KINDS[k][0] === kindOf(i)) return k;
    return KINDS.length;
  }
  function found() {
    var list = pool().filter(function (i) { return matches(i, null); });
    return list.sort(function (a, b) {
      if (sortBy === "vars") return b.vars.length - a.vars.length || a.name.localeCompare(b.name, "ru");
      if (sortBy === "brand") return brandRank(a) - brandRank(b) || kindRank(a) - kindRank(b) || a.name.localeCompare(b.name, "ru");
      return a.name.localeCompare(b.name, "ru");
    });
  }

  function plural(n, one, few, many) {
    var a = n % 100, b = n % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b > 1 && b < 5) return few;
    return many;
  }

  // ---- адреса: у каждого раздела и каждой коллекции свой, кнопка «назад» в браузере работает ----
  // Адрес коллекции простой, из латиницы и дефисов: такую ссылку можно переслать, и она откроет ту же коллекцию.
  function hashOf(item) { return item.s + "-" + item.code; }
  function readHash() { try { return decodeURIComponent((location.hash || "").replace("#", "")); } catch (e) { return ""; } }
  var lastHash = null;

  // раздел с фильтрами, которые выбрал поиск: их ставим, когда раздел откроется
  var pendingActive = null;
  // Фильтры в адресе: «mezhkomnatnye?brand=Лорд&style=Классика». Такую ссылку можно переслать, её ставят главная (фабрики)
  // и акции, а при смене фильтров адрес раздела переписывается сам (без новой записи в истории).
  function splitQuery(h) {
    var q = h.indexOf("?");
    if (q < 0) return { path: h, filters: null };
    var filters = {};
    h.slice(q + 1).split("&").forEach(function (pair) {
      var eq = pair.indexOf("="), k = eq > 0 ? pair.slice(0, eq) : "", v = eq > 0 ? pair.slice(eq + 1) : "";
      if (!k || !v) return;
      filters[k] = filters[k] || [];
      if (filters[k].indexOf(v) < 0) filters[k].push(v);
    });
    return { path: h.slice(0, q), filters: filters };
  }
  // только фильтры этого раздела: чужой или выдуманный ключ в адресе ничего не ломает
  function filtersFor(id, filters) {
    var sec = SECTIONS.filter(function (x) { return x.id === id; })[0], out = {};
    if (sec) sec.facets.forEach(function (f) { if (filters[f.id]) out[f.id] = filters[f.id].slice(); });
    return out;
  }
  function queryOf(sel) {
    var out = [];
    section().facets.forEach(function (f) { (sel[f.id] || []).forEach(function (v) { out.push(f.id + "=" + encodeURIComponent(v)); }); });
    return out.length ? "?" + out.join("&") : "";
  }
  // сетка раздела: адрес повторяет выбранные фильтры
  function syncHash() {
    if (view !== "section" || openId || splitQuery(readHash()).path !== current) return;
    var want = current + queryOf(active), plain;
    try { plain = decodeURIComponent(want); } catch (e) { plain = want; }
    if (readHash() === plain) return;
    lastHash = plain;
    try { history.replaceState(history.state, "", "#" + want); } catch (e) {}
  }
  function apply(h) {
    var sq = splitQuery(h);
    h = sq.path;
    // старый вид адреса «plitka/КОД» тоже открывается
    var parts = h.split("/"), id = parts[0];
    if (parts.length < 2) {
      var dash = h.indexOf("-"), head = dash > 0 ? h.slice(0, dash) : "";
      if (SECTIONS.some(function (x) { return x.id === head; })) parts = [head, h.slice(dash + 1)];
      id = parts[0];
    }
    var leaving = view === "section" && !!openId;
    if (id === "glavnaya") {
      // ссылка «каталог#glavnaya» открывает главную: она лежит рядом с каталогом и читает ту же базу
      try { location.replace("glavnaya.html"); return; } catch (e) {}
    }
    if (DOCS[id]) {
      // прямая ссылка на согласие или политику: документ поверх каталога
      if (view !== "section") { view = "root"; openId = null; }
      pendingActive = null;
      renderAll();
      openDoc(id);
      return;
    }
    if (id === "zayavki") {
      view = "inbox"; openId = null;
    } else if (id === "admin") {
      view = "admin"; openId = null;
    } else if (id === "3d-proekt") {
      view = "project"; openId = null;
    } else if (id === "korzina") {
      view = "cart"; openId = null;
    } else if (SECTIONS.some(function (x) { return x.id === id; })) {
      if (id !== current) {
        current = id; active = {}; openFacets = {};
      }
      view = "section";
      if (sq.filters && !parts[1]) pendingActive = filtersFor(id, sq.filters);
      if (pendingActive) { active = pendingActive; openFacets = {}; Object.keys(active).forEach(function (k) { openFacets[k] = true; }); }
      var it = parts[1] ? ITEMS.filter(function (x) { return x.s === id && x.code === parts[1]; })[0] : null;
      openId = it ? itemId(it) : null;
      if (it) {
        // «#раздел-КОД?v=код-модели»: так ведут акции с главной, коллекция открывается на этой модели
        var named = sq.filters && sq.filters.v ? it.vars.map(function (x) { return x.code; }).indexOf(sq.filters.v[0]) : -1;
        selected = nextSel !== null && nextSel < it.vars.length ? nextSel : named >= 0 ? named : (it.cover || 0);
        nextSel = null;
      }
    } else {
      view = "root"; openId = null;
    }
    pendingActive = null;
    renderAll();
    // Из коллекции обратно в сетку: туда же, где были, с теми же фильтрами.
    window.scrollTo({ top: leaving && view === "section" && !openId && backSec === current ? backY : 0, behavior: "auto" });
  }

  // Экраны меняются сразу, без анимации перехода.
  function route(h) { apply(h); }
  function go(h, from) {
    lastHash = h;
    try { location.hash = h; } catch (e) {}
    route(h, from);
  }
  window.addEventListener("hashchange", function () {
    var h = readHash();
    if (h !== lastHash) { lastHash = h; route(h); }
  });

  function goTo(id) {
    if (view === "section" && current === id && !openId) return;
    go(id);
  }

  // ---- render: the sections, in the rail and on the drop panel ----
  function renderCats() {
    var box = $("cats");
    box.textContent = "";
    SECTIONS.forEach(function (s) {
      var n = countIn(s.id);
      var b = el("button");
      b.type = "button";
      b.setAttribute("aria-current", s.id === current ? "true" : "false");
      b.appendChild(text("span", null, s.name));
      // пустой раздел: «скоро», а не ноль, который читается как пустой каталог
      b.appendChild(text("em", null, n ? String(n) : (s.empty ? s.empty.tag : "0")));
      b.addEventListener("click", function () { goTo(s.id); });
      box.appendChild(b);
    });

    var links = $("catlinks");
    links.textContent = "";
    var allLi = el("li"), all = el("a");
    all.href = "#katalog";
    all.setAttribute("aria-current", view === "root" ? "true" : "false");
    all.appendChild(text("b", null, "Весь каталог"));
    all.appendChild(text("em", null, ITEMS.length + " " + plural(ITEMS.length, "коллекция", "коллекции", "коллекций")));
    all.addEventListener("click", function (ev) { ev.preventDefault(); setDrop(false); setMenu(false); go("katalog"); });
    allLi.appendChild(all);
    links.appendChild(allLi);
    SECTIONS.forEach(function (s) {
      var n = countIn(s.id);
      var li = el("li");
      var b = el("a");
      b.href = "#" + s.id;
      b.setAttribute("aria-current", view === "section" && s.id === current ? "true" : "false");
      b.appendChild(text("b", null, s.name));
      b.appendChild(text("em", null, n ? n + " " + plural(n, "коллекция", "коллекции", "коллекций") : (s.empty ? s.empty.line || s.empty.tag : "")));
      b.addEventListener("click", function (ev) { ev.preventDefault(); setDrop(false); setMenu(false); goTo(s.id); });
      li.appendChild(b);
      links.appendChild(li);
    });
  }

  function openedItem() { return openId ? ITEMS.filter(function (i) { return itemId(i) === openId; })[0] : null; }

  function renderHead() {
    var sheet = view === "section" && !!openId;
    $("head").hidden = sheet || view === "project";
    $("seekfield").hidden = view !== "root";
    $("browse").hidden = view !== "section" || sheet;
    $("overview").hidden = view !== "root";
    $("intro").hidden = view === "root";
    renderDoors();
    $("inbox").hidden = view !== "inbox";
    $("admin").hidden = view !== "admin";
    $("project").hidden = view !== "project";
    $("crumbCatLi").hidden = view === "project";
    if (view === "project") { $("navCat").removeAttribute("aria-current"); $("navProj").setAttribute("aria-current", "page"); }
    else { $("navCat").setAttribute("aria-current", "page"); $("navProj").removeAttribute("aria-current"); }
    if (view === "cart") $("cart").setAttribute("aria-current", "page"); else $("cart").removeAttribute("aria-current");

    var now = $("crumbNow"), secLi = $("crumbSecLi"), cat = $("crumbCat"), it = openedItem();
    if (view === "root") {
      now.hidden = true; secLi.hidden = true; cat.setAttribute("aria-current", "page");
      $("title").textContent = "Каталог";
      document.title = "Каталог салона «Портал», Димитровград: межкомнатные и входные двери";
    } else if (view === "project") {
      now.hidden = false; secLi.hidden = true;
      now.textContent = "3D-проект";
      document.title = "3D-проект комнаты: раскладка плитки и визуализация, салон «Портал», Димитровград";
    } else if (view === "cart") {
      now.hidden = false; secLi.hidden = true; cat.removeAttribute("aria-current");
      now.textContent = "Корзина";
      $("title").textContent = "Корзина";
      $("intro").textContent = "Цен на сайте нет: соберите товары и отправьте одну заявку, менеджер проверит наличие и назовёт цену.";
      document.title = "Корзина, салон Портал";
    } else if (view === "admin") {
      now.hidden = false; secLi.hidden = true; cat.removeAttribute("aria-current");
      now.textContent = "Админка";
      $("title").textContent = "Админка салона";
      $("intro").textContent = "Здесь салон сам меняет сайт: акции и работы на главной и новые коллекции в каталоге. Сохранённое сразу видно на сайте.";
      document.title = "Админка, салон Портал";
    } else if (view === "inbox") {
      now.hidden = false; secLi.hidden = true; cat.removeAttribute("aria-current");
      now.textContent = "Заявки менеджеру";
      $("title").textContent = "Заявки менеджеру";
      $("intro").textContent = "Сюда приходят заявки с карточек и из корзины, оплаты на сайте нет. На рабочем сайте каждая заявка сразу придёт в админку и на почту салона.";
      document.title = "Заявки менеджеру, салон Портал";
    } else {
      now.hidden = false; cat.removeAttribute("aria-current");
      secLi.hidden = !it;
      if (it) { $("crumbSec").textContent = section().short; $("crumbSec").href = "#" + current; }
      now.textContent = it ? it.name : section().short;
      $("title").textContent = section().name;
      $("intro").textContent = section().intro;
      document.title = it ? it.name + ", " + it.brand + ": " + section().short.toLowerCase() + " в салоне «Портал», Димитровград"
        : section().name + " в Димитровграде: каталог салона «Портал»";
    }
  }

  // ---- обзор каталога: те же пять карточек, что на главной (.room в base.css), остальные разделы строкой «скоро» ----
  // двери одной карточкой, между межкомнатными и входными переключают кнопки под заголовком раздела (renderDoors)
  // фото разделов photos/k-<имя>-640.webp делает tools/room_photos.py
  var ROOMS = {
    mezhkomnatnye: ["dveri", "Бирюзовая межкомнатная дверь в светлой стене"],
    plitka: ["plitka", "Стена из плитки под белый мрамор и бирюзовое кресло"],
    poly: ["poly", "Гостиная с полом под дуб"],
    oboi: ["oboi", "Стена с серыми обоями, столик с вазой"],
    santehnika: ["santehnika", "Раковина на бирюзовой тумбе и круглое зеркало"]
  };
  function renderOverview() {
    var box = $("overview");
    box.textContent = "";
    if (view !== "root") return;
    var soon = [], cards = el("div", "rooms");
    SECTIONS.forEach(function (s) {
      var n = countIn(s.id);
      if (!n && !s.brands) { soon.push(s); return; }
      if (s.id === "vhodnye") return;
      if (s.id === "mezhkomnatnye") n += countIn("vhodnye");
      var card = el("a", "room mat lift");
      card.href = "#" + s.id;
      var fig = el("figure", "mat__fig"), shot = el("img");
      shot.src = "photos/k-" + ROOMS[s.id][0] + "-640.webp"; shot.alt = ROOMS[s.id][1]; shot.width = 640; shot.height = 800; shot.decoding = "async";
      fig.appendChild(shot);
      card.appendChild(fig);
      var body = el("span", "room__body"), num = el("span", "room__fig");
      body.appendChild(text("span", "room__name", s.id === "mezhkomnatnye" ? "Двери" : s.short));
      num.appendChild(text("b", null, String(n || s.brands.length)));
      num.appendChild(text("span", null, n ? plural(n, "коллекция", "коллекции", "коллекций") : plural(s.brands.length, "бренд", "бренда", "брендов")));
      body.appendChild(num);
      card.appendChild(body);
      card.addEventListener("click", function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
        ev.preventDefault();
        goTo(s.id);
      });
      cards.appendChild(card);
    });
    box.appendChild(cards);
    if (soon.length) {
      var next = el("section", "soon");
      next.appendChild(text("h2", null, "Скоро в каталоге"));
      next.appendChild(text("p", null, "Каталог собираем заново, по коллекциям фабрик. Эти разделы наполним следующими, а пока их ассортимент можно посмотреть в салоне."));
      var ul = el("ul");
      soon.forEach(function (s) {
        var li = el("li"), a = text("a", null, s.name);
        a.href = "#" + s.id;
        a.addEventListener("click", function (ev) { ev.preventDefault(); goTo(s.id); });
        li.appendChild(a);
        ul.appendChild(li);
      });
      next.appendChild(ul);
      box.appendChild(next);
    }
  }

  function renderDoors() {
    var box = $("doors"), on = view === "section" && !openedItem() && (current === "mezhkomnatnye" || current === "vhodnye");
    box.hidden = !on;
    box.textContent = "";
    if (!on) return;
    [["mezhkomnatnye", "Межкомнатные"], ["vhodnye", "Входные"]].forEach(function (d) {
      var a = el("a");
      a.href = "#" + d[0];
      if (d[0] === current) a.setAttribute("aria-current", "page");
      a.appendChild(text("span", null, d[1]));
      a.appendChild(text("em", null, String(countIn(d[0]))));
      a.addEventListener("click", function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
        ev.preventDefault();
        goTo(d[0]);
      });
      box.appendChild(a);
    });
  }

  function renderFacets() {
    var box = $("facets");
    box.textContent = "";
    section().facets.forEach(function (facet) {
      // Только то, что есть в разделе: строка с вечным нулём выглядит как пустой каталог.
      // Без товаров раздел показывает будущие фильтры целиком, а один вариант на всех ничего не отбирает.
      var opts = optionsOf(facet), all = pool();
      if (all.length) {
        opts = opts.filter(function (val) { return all.some(function (i) { return valuesOf(i, facet).indexOf(val) >= 0; }); });
        if (opts.length === 1 && all.every(function (i) { return valuesOf(i, facet).indexOf(opts[0]) >= 0; })) return;
      }
      if (!opts.length) return;
      var d = el("details", "facet");
      d.open = openFacets[facet.id] !== false;
      d.addEventListener("toggle", function () { openFacets[facet.id] = d.open; });
      d.appendChild(text("summary", null, facet.label));
      var body = el("div", "facet__body");
      opts.forEach(function (val) {
        var id = "f-" + current + "-" + facet.id + "-" + opts.indexOf(val);
        var chosen = (active[facet.id] || []).indexOf(val) >= 0;
        var n = pool().filter(function (i) {
          return matches(i, facet.id) && valuesOf(i, facet).indexOf(val) >= 0;
        }).length;
        var lab = el("label", "opt");
        lab.setAttribute("for", id);
        var cb = el("input");
        cb.type = "checkbox"; cb.id = id; cb.checked = chosen; cb.disabled = n === 0 && !chosen;
        cb.addEventListener("change", function () {
          var list = active[facet.id] || [];
          active[facet.id] = cb.checked
            ? list.concat([val])
            : list.filter(function (x) { return x !== val; });
          if (!active[facet.id].length) delete active[facet.id];
          renderAll();
        });
        lab.appendChild(cb);
        lab.appendChild(text("span", null, val));
        lab.appendChild(text("em", null, String(n)));
        body.appendChild(lab);
      });
      d.appendChild(body);
      box.appendChild(d);
    });
  }

  function renderChips() {
    var box = $("chips");
    box.textContent = "";
    var any = false;
    section().facets.forEach(function (facet) {
      (active[facet.id] || []).forEach(function (val) {
        any = true;
        var b = el("button", "chip");
        b.type = "button";
        b.setAttribute("aria-label", "Убрать фильтр " + facet.label.toLowerCase() + ": " + val);
        b.appendChild(text("b", null, val));
        b.appendChild(text("i", null, "×"));
        b.addEventListener("click", function () {
          active[facet.id] = (active[facet.id] || []).filter(function (x) { return x !== val; });
          if (!active[facet.id].length) delete active[facet.id];
          renderAll();
        });
        box.appendChild(b);
      });
    });
    $("reset").disabled = !any;
  }

  function renderSort() {
    var sel = $("sort");
    var want = [["brand", "по фабрикам"], ["name", "по названию"], ["vars", "по числу моделей"]];
    sel.textContent = "";
    want.forEach(function (o) {
      var op = el("option");
      op.value = o[0]; op.textContent = o[1];
      sel.appendChild(op);
    });
    sel.value = sortBy;
  }

  // ---- раздел из брендов: все бренды сеткой логотипов, ниже они же по категориям ----
  function brandGrid(list) {
    var ul = el("ul", "brands__grid");
    list.forEach(function (b) {
      var li = el("li", "brands__item");
      li.title = b.name;
      if (b.logo) {
        var img = el("img");
        img.src = "photos/brands/" + b.id + ".webp"; img.alt = b.name; img.width = b.logo[0]; img.height = b.logo[1];
        img.loading = "lazy"; img.decoding = "async";
        li.appendChild(img);
      } else li.appendChild(text("span", null, b.name));
      ul.appendChild(li);
    });
    return ul;
  }
  function brandBlock(name, list) {
    var sec = el("section", "brands__sec"), head = el("div", "grid__group");
    head.appendChild(text("h2", null, name));
    head.appendChild(text("span", null, brandCount(list.length)));
    sec.appendChild(head);
    sec.appendChild(brandGrid(list));
    return sec;
  }
  function renderBrands() {
    var box = $("brands"), on = view === "section" && !openId && !!section().brands;
    box.textContent = "";
    box.hidden = !on;
    if (!on) return;
    var all = SANT.brands.slice().sort(function (a, b) { return a.name.localeCompare(b.name, "en", { sensitivity: "base" }); });
    box.appendChild(brandBlock("Все бренды", all));
    var jump = el("div", "brands__jump");
    jump.setAttribute("role", "group");
    jump.setAttribute("aria-label", "Перейти к категории");
    box.appendChild(jump);
    SANT.cats.forEach(function (c) {
      var list = all.filter(function (b) { return b.cats.indexOf(c.id) >= 0; });
      if (!list.length) return;
      var sec = brandBlock(c.name, list), b = el("button", "chip");
      b.type = "button";
      b.appendChild(text("b", null, c.name));
      b.appendChild(text("i", null, String(list.length)));
      b.addEventListener("click", function () { sec.scrollIntoView({ block: "start" }); });
      jump.appendChild(b);
      box.appendChild(sec);
    });
    var ask = el("div", "brands__ask"), tel = text("a", "btn", "Позвонить в салон");
    ask.appendChild(text("p", null, "Назовите менеджеру бренд и что нужно, он подберёт модели и скажет цену и срок."));
    tel.href = "tel:+79962203622";
    ask.appendChild(tel);
    box.appendChild(ask);
  }

  // ---- сетка коллекций: на карточке одна модель коллекции ----
  function renderGrid() {
    var grid = $("grid"), empty = $("empty");
    grid.textContent = ""; empty.textContent = "";
    if (view !== "section" || openId) return;

    // раздел из брендов: вместо «Раздел наполняем» его показывает renderBrands
    if (!pool().length && section().brands) { grid.hidden = true; empty.hidden = true; return; }
    if (!pool().length) {
      grid.hidden = true; empty.hidden = false;
      empty.appendChild(text("h2", null, "Раздел наполняем"));
      // SOON уже стоит под заголовком страницы: здесь только куда идти дальше
      empty.appendChild(text("p", null, "Образцы стоят в салоне на Гончарова, 11. Позвоните, менеджер подскажет, что есть в наличии."));
      var act = el("div", "empty__act");
      var tel = text("a", "btn btn--outline", "Позвонить в салон");
      tel.href = "tel:+79962203622";
      act.appendChild(tel);
      if (current !== "mezhkomnatnye") {
        var go1 = text("a", "btn", "Межкомнатные двери");
        go1.href = "#mezhkomnatnye";
        go1.addEventListener("click", function (ev) { ev.preventDefault(); goTo("mezhkomnatnye"); });
        act.appendChild(go1);
      }
      empty.appendChild(act);
      $("count").textContent = "Раздел пока пуст";
      return;
    }

    var list = found();
    $("count").textContent = "Показано " + list.length + " из " + pool().length + " " + (pool().some(series) ? plural(pool().length, "серии", "серий", "серий") : plural(pool().length, "коллекции", "коллекций", "коллекций"));
    if (!list.length) {
      grid.hidden = true; empty.hidden = false;
      empty.appendChild(text("h2", null, "Под эти фильтры ничего не подошло"));
      empty.appendChild(text("p", null, "Снимите один из фильтров сверху или сбросьте все и начните заново."));
      var btn = text("button", "btn", "Сбросить фильтры");
      btn.type = "button";
      btn.addEventListener("click", resetAll);
      empty.appendChild(btn);
      return;
    }

    grid.hidden = false; empty.hidden = true;
    var lastBrand = null, lastKind = null;
    list.forEach(function (item) {
      if (sortBy === "brand" && item.brand !== lastBrand) {
        lastBrand = item.brand; lastKind = null;
        var inBrand = list.filter(function (x) { return x.brand === item.brand; }).length;
        var group = el("div", "grid__group");
        group.appendChild(text("h2", null, item.brand));
        group.appendChild(text("span", null, inBrand + " " + (series(item) ? plural(inBrand, "серия", "серии", "серий") : plural(inBrand, "коллекция", "коллекции", "коллекций"))));
        grid.appendChild(group);
      }
      // внутри фабрики входных дверей: квартирные отдельно, уличные отдельно
      if (sortBy === "brand" && item.s === "vhodnye" && kindOf(item) && kindOf(item) !== lastKind) {
        lastKind = kindOf(item);
        var inKind = list.filter(function (x) { return x.brand === item.brand && kindOf(x) === lastKind; }).length;
        var kname = (KINDS.filter(function (k) { return k[0] === lastKind; })[0] || [lastKind, lastKind])[1];
        var sub = el("div", "grid__group grid__group--sub");
        sub.appendChild(text("h3", null, kname));
        sub.appendChild(text("span", null, inKind + " " + plural(inKind, "серия", "серии", "серий")));
        grid.appendChild(sub);
      }
      var card = el("article", item.pair ? "card card--pair lift" : item.flat ? "card card--flat lift" : "card lift");
      card.setAttribute("data-id", itemId(item));
      // без интерьера на карточке плитка коллекции в своих пропорциях; у обоев — обложка каталога коллекции
      var pic = el("div", picClass(item, tile(item) ? "pic pic--tile" : "pic"));
      pic.appendChild(photo("pic__img", item, item.cover || 0, "c", item.vars[item.cover || 0].name + ", " + item.brand));
      card.appendChild(pic);
      var body = el("div", "card__body");
      var h3 = el("h3"), link = text("a", "card__link", item.name);
      link.href = "#" + hashOf(item);
      h3.appendChild(link);
      body.appendChild(h3);
      body.appendChild(text("p", "card__brand", [item.brand].concat(item.f.style || [], item.flat ? item.f.kind || [] : []).join(" · ")));
      var meta = el("div", "card__meta"), mv = el("span"), n = item.vars.length;
      if (item.any) mv.appendChild(text("b", null, "Дизайн на выбор"));
      else {
        mv.appendChild(text("b", null, String(n)));
        mv.appendChild(document.createTextNode(" " + units(item, n)));
      }
      meta.appendChild(mv);
      meta.appendChild(text("span", "card__price", "цена по запросу"));
      body.appendChild(meta);
      card.appendChild(body);
      card.addEventListener("click", function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
        ev.preventDefault();
        backY = window.scrollY; backSec = current;
        go(hashOf(item));
      });
      grid.appendChild(card);
    });
  }

  function qtyUnit(item) {
    if (item.s === "plitka" || item.s === "poly" || item.f.mural === "Да") return "м²";
    if (item.s === "oboi") return "рулонов";
    return "шт.";
  }

  function lineOf(item, x, qty) {
    return { s: item.s, brand: item.brand, coll: item.name, code: item.code, variant: (x.model ? x.model + ", " : "") + x.name, vcode: x.code,
             finish: x.finish || F[x.fin], unit: qtyUnit(item), qty: qty };
  }
  function qtyText(q) { return String(q).replace(".", ","); }
  // «1 рулон», «3 рулона»; штуки и метры не склоняются
  function unitText(unit, q) { return unit === "рулонов" && q ? plural(q, "рулон", "рулона", "рулонов") : unit; }
  function lineName(l) { return String(l.variant).indexOf(l.coll) === 0 ? l.variant : l.coll + ", " + l.variant; }

  function lineText(l) {
    return l.brand + ", " + lineName(l).replace(", арт. ", ", артикул производителя ") + (l.finish ? ", " + l.finish : "") + (l.qty ? ", " + qtyText(l.qty) + " " + unitText(l.unit, l.qty) : "");
  }

  // как покупатель просит связаться; старые заявки прототипа могли прийти со способом «Телеграм»
  function viaText(v) { return v === "max" ? "написать в MAX" : v === "telegram" ? "написать в Телеграм" : "позвонить"; }

  function orderText(order) {
    return ["Заявка с сайта салона Портал"].concat(order.lines.map(lineText), [
      "Имя: " + order.name, "Телефон: " + order.phone,
      "Связаться: " + viaText(order.via)
    ], order.comment ? ["Комментарий: " + order.comment] : []).join("\n");
  }

  // ---- заявка ----
  // Оплаты за формой нет. Заявка ложится в базу, менеджер видит её на экране «Заявки менеджеру».
  function cap(name) {
    // в демо-версии хранилище лежит в браузере посетителя (PortalDemo), на сайте в Claude это база страницы
    var host = window.PortalDemo || window.claude;
    try { return host && host.use ? host.use(name) : Promise.resolve(null); }
    catch (e) { return Promise.resolve(null); }
  }

  function sendOrder(order) {
    var work = Promise.all([cap("db"), cap("user")]).then(function (c) {
      if (!c[0] || !c[1]) throw new Error("no_store");
      return c[1].id().then(function (uid) {
        if (!uid) throw new Error("no_id");
        var ref = c[0].doc("orders/" + uid);
        function put() {
          return ref.get().then(function (snap) {
            var body = snap.exists ? snap.data() : null;
            var had = body && Array.isArray(body.list) ? body.list : [];
            return ref.set({ list: had.concat([order]) });
          });
        }
        return put().catch(function (e) {
          if (e && e.code === "unavailable") return new Promise(function (ok) { setTimeout(ok, 900); }).then(put);
          throw e;
        });
      });
    });
    var late = new Promise(function (ok, no) { setTimeout(function () { no(new Error("timeout")); }, 15000); });
    return Promise.race([work, late]);
  }

  function phoneDigits(v) {
    var d = String(v).replace(/\D/g, "");
    if (d.length === 11 && d.charAt(0) === "8") d = "7" + d.slice(1);
    if (d.length === 10) d = "7" + d;
    return d;
  }
  function phoneNice(v) {
    var d = phoneDigits(v);
    if (d.length !== 11 || d.charAt(0) !== "7") return String(v).trim();
    return "+7 (" + d.slice(1, 4) + ") " + d.slice(4, 7) + "-" + d.slice(7, 9) + "-" + d.slice(9);
  }
  function orderNo() {
    var t = new Date(), p = function (n) { return String(n).padStart(2, "0"); };
    return p(t.getDate()) + p(t.getMonth() + 1) + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function doneNote(order, again) {
    var d = el("div", "order order--done");
    d.setAttribute("role", "status");
    d.tabIndex = -1;
    d.appendChild(text("h2", null, "Заявка № " + order.id + " ушла менеджеру"));
    if (window.PortalDemo) d.appendChild(text("p", "order__demo", "Это демо-версия: заявка никуда не ушла, она сохранилась в этом браузере. Посмотрите её глазами менеджера: кнопка «Заявки менеджеру» в верхней полосе."));
    d.appendChild(text("p", "order__lead", (order.via === "max" ? "Менеджер напишет вам в MAX" : "Менеджер позвонит вам") + " по номеру " + order.phone + " в часы работы салона: будни с 10:00 до 18:00, суббота и воскресенье с 10:00 до 16:00. Платить сейчас ничего не нужно."));
    var ul = el("ul", "order__list");
    order.lines.forEach(function (l) { ul.appendChild(text("li", null, lineText(l))); });
    d.appendChild(ul);
    if (again) {
      var b = text("button", "btn btn--outline", "Оставить ещё одну заявку");
      b.type = "button";
      b.addEventListener("click", again);
      d.appendChild(b);
    }
    return d;
  }

  // ---- юридические документы: согласие на обработку персональных данных и политика их обработки ----
  // Согласие отдельным документом, как требует ст. 9 152-ФЗ (с 1 сентября 2025 его нельзя прятать в другие тексты),
  // политика доступна там, где собирают данные (ст. 18.1). Реквизиты салона подставляет сборка из r31/legal.json:
  // [[ключ|подсказка]] становится значением, а пока его нет, выделенной подсказкой.
  var LEGAL = /*LEGAL*/{};
  var OPERATOR = "[[name|Полное наименование: ИП Фамилия Имя Отчество или ООО «…»]], ИНН [[inn|…]], ОГРН/ОГРНИП [[ogrn|…]]. Адрес: Ульяновская область, г. Димитровград, ул. Гончарова, д. 11, салон «Портал». Телефон: +7 (996) 220-36-22, электронная почта: [[email|e-mail салона]].";
  var DATA_LIST = ["имя (как ко мне обращаться);", "номер телефона;", "удобный способ связи: звонок или сообщение в мессенджере MAX;",
    "комментарий к заявке, если его написали;", "состав заявки: выбранные модели и количество, дата и время отправки."];
  var DOCS = {
    soglasie: { title: "Согласие на обработку персональных данных", v: "24 декабря 2026", blocks: [
      ["p", "Отправляя заявку на сайте салона отделочных материалов «Портал» и отмечая галочку согласия в форме заявки, я своей волей и в своём интересе даю согласие на обработку моих персональных данных на условиях ниже. Согласие дано в соответствии со статьёй 9 Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных»."],
      ["h3", "1. Кто обрабатывает данные (оператор)"],
      ["p", OPERATOR],
      ["h3", "2. Какие данные"],
      ["ul", DATA_LIST],
      ["h3", "3. Зачем"],
      ["p", "Чтобы принять и выполнить мою заявку: связаться со мной по телефону или в MAX, уточнить наличие, цену, размеры, замер, доставку и установку. Для рекламы и рассылок данные не используются."],
      ["h3", "4. Что с данными делают"],
      ["p", "Сбор, запись, систематизация, накопление, хранение, уточнение (обновление, изменение), извлечение, использование, блокирование, удаление и уничтожение, с использованием средств автоматизации и без них. Заявка сохраняется в закрытом разделе сайта и приходит на электронную почту салона, доступ к ней есть только у сотрудников, которые её обрабатывают."],
      ["h3", "5. Передача другим лицам"],
      ["p", "Оператор не передаёт и не распространяет мои данные, кроме случаев, предусмотренных законом. Обработку по поручению оператора ведёт: [[processor|если работу сайта или доставку заявок обеспечивает другая организация, её наименование и адрес; если нет, этот пункт убрать]]."],
      ["h3", "6. Сколько действует согласие"],
      ["p", "Один год с даты отправки заявки или до отзыва согласия, если я отзову его раньше. После этого данные уничтожаются, кроме случаев, когда закон требует хранить их дольше."],
      ["h3", "7. Как отозвать согласие"],
      ["p", "В любой момент: письменным заявлением по адресу оператора или письмом на электронную почту [[email|e-mail салона]]. Оператор прекращает обработку и уничтожает данные в сроки, установленные статьёй 21 Закона № 152-ФЗ."],
      ["p", "Без согласия заявку через сайт отправить нельзя. Можно позвонить в салон или прийти лично: Димитровград, ул. Гончарова, 11. Как салон обращается с данными, описано в {politika}."]
    ] },
    politika: { title: "Политика обработки персональных данных", v: "24 декабря 2026", blocks: [
      ["p", "Политика описывает, как салон отделочных материалов «Портал» обрабатывает и защищает персональные данные посетителей сайта, и принята во исполнение части 2 статьи 18.1 Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных». Действует для всех данных, которые оператор получает через этот сайт."],
      ["h3", "1. Оператор"],
      ["p", OPERATOR],
      ["p", "Ответственный за организацию обработки персональных данных: [[responsible|фамилия, имя, отчество и контакт ответственного]]."],
      ["h3", "2. Цели обработки"],
      ["ul", ["принять заявку с сайта и ответить на неё: связаться по телефону или в MAX, уточнить наличие, цену, размеры, замер, доставку и установку;",
        "заключить и исполнить договор купли-продажи, если покупатель решит купить товар;",
        "вести статистику посещаемости сайта с помощью Яндекс Метрики, чтобы улучшать сайт, если посетитель на это согласился."]],
      ["p", "Для рекламы конкретному человеку и для рассылок данные не используются."],
      ["h3", "3. Правовые основания"],
      ["p", "Согласие субъекта персональных данных (п. 1 ч. 1 ст. 6 Закона № 152-ФЗ), его дают галочкой в форме заявки, текст: {soglasie}. Заключение и исполнение договора, стороной которого является субъект (п. 5 ч. 1 ст. 6). Для cookie и Яндекс Метрики отдельное согласие: его дают кнопкой «Разрешить» в окне о cookie, текст: {cookie}."],
      ["h3", "4. Чьи данные и какие"],
      ["p", "Данные посетителей сайта, которые оставили заявку:"],
      ["ul", DATA_LIST],
      ["p", "Если посетитель разрешил cookie и Метрику, сервис Яндекс Метрика собирает: файлы cookie и идентификаторы посетителя, IP-адрес, сведения о браузере, устройстве и операционной системе, адреса просмотренных страниц и откуда посетитель пришёл, время и действия на сайте (нажатия, прокрутку, отправку заявки, нажатие на телефон), примерное местоположение по IP-адресу. Запись действий на странице (Вебвизор) не ведётся. Без согласия Метрика не загружается."],
      ["p", "Корзина, недописанная заявка и выбор посетителя о cookie хранятся только в его браузере: это нужно для работы сайта и оператору не передаётся, пока заявку не отправили. Специальные категории данных (о здоровье, убеждениях и т. п.) и биометрические данные не обрабатываются."],
      ["h3", "5. Как обрабатываются данные"],
      ["p", "Сбор, запись, систематизация, накопление, хранение, уточнение, извлечение, использование, блокирование, удаление и уничтожение, с использованием средств автоматизации и без них. Запись, систематизация, накопление, хранение, уточнение и извлечение данных граждан России ведутся с использованием баз данных, находящихся в России (ч. 5 ст. 18 Закона № 152-ФЗ)."],
      ["p", "Заявка сохраняется в закрытом разделе сайта и приходит на электронную почту салона. Доступ к данным есть только у сотрудников, которые обрабатывают заявки. Оператор не передаёт и не распространяет данные, кроме случаев, предусмотренных законом. Обработку по поручению оператора ведёт: [[processor|если работу сайта или доставку заявок обеспечивает другая организация, её наименование и адрес; если нет, этот пункт убрать]]. Сервис Яндекс Метрика предоставляет ООО «ЯНДЕКС» (Москва, ул. Льва Толстого, д. 16): данные о посещениях оно обрабатывает по поручению оператора на серверах в России. Трансграничная передача данных не ведётся."],
      ["h3", "6. Как данные защищены"],
      ["p", "Оператор назначил ответственного за обработку данных, ограничил доступ к ним кругом сотрудников, которым они нужны для работы, защищает учётные записи почты и сайта паролями, передаёт заявки с сайта по защищённому соединению (HTTPS) и знакомит сотрудников с этой политикой (ст. 18.1 и 19 Закона № 152-ФЗ)."],
      ["h3", "7. Сроки"],
      ["p", "Данные обрабатываются, пока это нужно для цели: не дольше одного года с даты заявки или до отзыва согласия, если оно отозвано раньше. Если с покупателем заключён договор, данные хранятся столько, сколько требует закон о бухгалтерском учёте и налогах. Затем они уничтожаются в течение 30 дней (ст. 21 Закона № 152-ФЗ). Cookie Метрики хранятся в браузере посетителя не дольше года, удалить их можно в любой момент: отказом в «Настройках cookie» внизу страницы или в настройках браузера."],
      ["h3", "8. Права посетителя"],
      ["ul", ["узнать, обрабатываются ли его данные, какие, зачем и как (ст. 14);",
        "потребовать уточнить, заблокировать или уничтожить данные, если они неполные, устарели, неточны или не нужны для цели;",
        "отозвать согласие в любой момент, в том числе отказаться от cookie и Метрики в «Настройках cookie» внизу любой страницы сайта;",
        "обжаловать действия оператора в Роскомнадзоре или в суде."]],
      ["h3", "9. Как обратиться"],
      ["p", "Письмом на электронную почту [[email|e-mail салона]], письменно по адресу салона или по телефону +7 (996) 220-36-22. Оператор отвечает в течение 10 рабочих дней с даты обращения, срок можно продлить ещё на 5 рабочих дней, объяснив причину (ст. 14 и 20 Закона № 152-ФЗ)."],
      ["h3", "10. Изменения"],
      ["p", "Действующая редакция политики всегда опубликована на этом сайте. Дата редакции указана в начале документа."]
    ] }
  };
  DOCS.cookie = { title: "Согласие на обработку данных с помощью cookie и Яндекс Метрики", v: "18 ноября 2026", blocks: [
    ["p", "Нажимая «Разрешить» в окне о cookie на сайте салона отделочных материалов «Портал», я своей волей и в своём интересе даю согласие на обработку моих данных с помощью файлов cookie и сервиса Яндекс Метрика на условиях ниже, в соответствии со статьёй 9 Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных». Это согласие отдельно от согласия на обработку данных из заявки."],
    ["h3", "1. Оператор"],
    ["p", OPERATOR],
    ["h3", "2. Какие данные"],
    ["ul", ["файлы cookie и идентификаторы, которые Метрика присваивает браузеру;", "IP-адрес и примерное местоположение по нему;",
      "сведения о браузере, устройстве, операционной системе, языке и размере экрана;",
      "адреса просмотренных страниц, откуда я пришёл на сайт, время посещения;",
      "действия на сайте: нажатия, прокрутка, отправка заявки, нажатие на номер телефона."]],
    ["p", "Запись действий на странице (Вебвизор) не ведётся."],
    ["h3", "3. Зачем"],
    ["p", "Чтобы вести статистику посещаемости: видеть, какие разделы и коллекции нужны покупателям, откуда приходят посетители и где сайт неудобен, и улучшать его. Для рекламы конкретному человеку данные не используются."],
    ["h3", "4. Что с данными делают и кто ещё их обрабатывает"],
    ["p", "Сбор, запись, систематизация, накопление, хранение, уточнение, извлечение, использование, обезличивание, удаление и уничтожение с использованием средств автоматизации. Сервис Яндекс Метрика предоставляет ООО «ЯНДЕКС» (Москва, ул. Льва Толстого, д. 16): оно обрабатывает данные по поручению оператора на серверах в России, оператор видит их в виде обезличенной статистики. Трансграничная передача не ведётся."],
    ["h3", "5. Сколько действует согласие"],
    ["p", "До отзыва, но cookie Метрики хранятся в браузере не дольше года. Когда в этот текст вносятся изменения, сайт спрашивает согласие заново."],
    ["h3", "6. Как отозвать согласие"],
    ["p", "В любой момент: «Настройки cookie» внизу любой страницы сайта, кнопка «Отказаться». Cookie Метрики при этом удаляются, счётчик больше не загружается. Можно также удалить cookie в настройках браузера или написать на электронную почту [[email|e-mail салона]]."],
    ["p", "Без этого согласия сайт работает полностью, только без Метрики. Как салон обращается с данными, описано в {politika}."]
  ] };
  var docBox = null, docAt = null;
  // [[ключ|подсказка]]: реквизит салона или выделенная подсказка; {soglasie} и {politika}: ссылка на другой документ
  function rich(tag, cls, s) {
    var n = el(tag, cls);
    s.split(/(\[\[.*?\]\]|\{soglasie\}|\{politika\}|\{cookie\})/).forEach(function (part) {
      if (/^\[\[/.test(part)) {
        var bits = part.slice(2, -2).split("|"), key = bits.length > 1 ? bits[0] : null, hint = bits[bits.length - 1];
        if (key && LEGAL[key]) n.appendChild(document.createTextNode(LEGAL[key]));
        else n.appendChild(text("mark", "legal-fill", hint));
      } else if (part === "{soglasie}" || part === "{politika}" || part === "{cookie}") {
        var k = part.slice(1, -1), a = text("a", null, { soglasie: "Согласии на обработку персональных данных", politika: "Политике обработки персональных данных",
          cookie: "Согласии на обработку данных с помощью cookie и Яндекс Метрики" }[k]);
        a.href = "#" + k;
        a.addEventListener("click", function (ev) { ev.preventDefault(); openDoc(k); });
        n.appendChild(a);
      } else if (part) n.appendChild(document.createTextNode(part));
    });
    return n;
  }
  function openDoc(key) {
    var doc = DOCS[key];
    if (!doc) return;
    if (!docBox) {
      var d = el("dialog", "doc");
      d.setAttribute("aria-labelledby", "doc-h");
      var head = el("div", "doc__head"), h = el("h2");
      h.id = "doc-h";
      var shut = text("button", "btn btn--outline btn--mini", "Закрыть");
      shut.type = "button";
      shut.addEventListener("click", function () { d.close(); });
      head.appendChild(h);
      head.appendChild(shut);
      d.appendChild(head);
      d.appendChild(el("div", "doc__body"));
      // клик мимо документа закрывает; закрыли открытый по прямой ссылке: адрес снова каталог
      d.addEventListener("click", function (ev) { if (ev.target === d) d.close(); });
      d.addEventListener("close", function () {
        if (DOCS[readHash()]) { lastHash = "katalog"; try { history.replaceState(null, "", "#katalog"); } catch (e) {} }
      });
      document.body.appendChild(d);
      docBox = d;
    }
    if (docAt !== key) {
      docAt = key;
      docBox.querySelector("#doc-h").textContent = doc.title;
      var body = docBox.querySelector(".doc__body");
      body.textContent = "";
      body.appendChild(text("p", "doc__ver", "Редакция от " + doc.v));
      doc.blocks.forEach(function (b) {
        if (b[0] === "ul") {
          var ul = el("ul");
          b[1].forEach(function (s) { ul.appendChild(rich("li", null, s)); });
          body.appendChild(ul);
        } else body.appendChild(rich(b[0], null, b[1]));
      });
      if (body.querySelector("mark.legal-fill")) body.appendChild(text("p", "doc__note", "Поля, выделенные цветом, салон заполнит своими реквизитами. Перед запуском сайта текст стоит показать юристу."));
    }
    if (!docBox.open) docBox.showModal();
    docBox.querySelector(".doc__body").scrollTop = 0;
  }
  function openConsent() { openDoc("soglasie"); }
  // окно о cookie (src31/cookies.js) открывает документы здесь же
  window.PortalOpenDoc = openDoc;
  var CONSENT = DOCS.soglasie;

  // o.key: приставка id полей. o.lines(qty): позиции заявки. o.qty: {unit, one} поле количества для одной позиции.
  // o.title, o.lead, o.note: свой заголовок формы, вступление и подпись комментария.
  // o.what(): подпись выбранного. o.done(order): что показать после отправки. o.hint: подсказка к комментарию.
  function orderForm(o) {
    var box = el("div"), whatEl = null;
    function mount() {
      box.textContent = "";
      var f = el("form", "order");
      f.noValidate = true;
      f.id = o.key + "-order";
      f.appendChild(text("h2", null, o.title || "Заявка менеджеру"));
      f.appendChild(text("p", "order__lead", o.lead || "Платить сейчас не нужно. Заявка уйдёт менеджеру, он свяжется с вами, подтвердит наличие и цену."));
      whatEl = o.what ? text("p", "order__what", o.what()) : null;
      if (whatEl) f.appendChild(whatEl);
      var grid = el("div", "order__fields"), rows = {};

      function row(id, label, input, wide) {
        var w = el("div", "field" + (wide ? " field--wide" : ""));
        var l = text("label", null, label);
        l.htmlFor = o.key + "-" + id;
        input.id = l.htmlFor;
        var err = el("p", "field__err");
        err.id = l.htmlFor + "-err";
        err.hidden = true;
        w.appendChild(l); w.appendChild(input); w.appendChild(err);
        grid.appendChild(w);
        rows[id] = { input: input, err: err };
        return input;
      }
      function say(id, msg) {
        var r = rows[id];
        r.err.textContent = msg || "";
        r.err.hidden = !msg;
        if (msg) { r.input.setAttribute("aria-invalid", "true"); r.input.setAttribute("aria-describedby", r.err.id); }
        else { r.input.removeAttribute("aria-invalid"); r.input.removeAttribute("aria-describedby"); }
      }

      var qty = null;
      if (o.qty) {
        qty = el("input");
        qty.type = "number"; qty.min = o.qty.one ? "1" : "0"; qty.step = o.qty.one ? "1" : "any";
        qty.inputMode = o.qty.one ? "numeric" : "decimal";
        if (o.qty.one) qty.value = "1"; else qty.placeholder = "посчитает менеджер";
        row("qty", "Количество, " + o.qty.unit, qty, true);
      }
      var name = el("input");
      name.type = "text"; name.autocomplete = "name"; name.value = draft.name;
      name.addEventListener("input", function () { draft.name = name.value; say("name"); });
      row("name", "Как к вам обращаться", name);
      var phone = el("input");
      phone.type = "tel"; phone.autocomplete = "tel"; phone.inputMode = "tel"; phone.placeholder = "+7 900 000-00-00"; phone.value = draft.phone;
      phone.addEventListener("input", function () { draft.phone = phone.value; say("phone"); });
      phone.addEventListener("blur", function () { if (phone.value) { phone.value = phoneNice(phone.value); draft.phone = phone.value; } });
      row("phone", "Телефон", phone);

      var fs = el("fieldset", "field field--wide");
      fs.appendChild(text("legend", null, "Как связаться"));
      var via = el("div", "via");
      [["call", "Позвонить"], ["max", "Написать в MAX"]].forEach(function (p) {
        var l = el("label"), r = el("input");
        r.type = "radio"; r.name = o.key + "-via"; r.value = p[0]; r.checked = draft.via === p[0];
        r.addEventListener("change", function () { draft.via = p[0]; });
        l.appendChild(r);
        l.appendChild(document.createTextNode(p[1]));
        via.appendChild(l);
      });
      fs.appendChild(via);
      grid.appendChild(fs);

      var note = el("textarea");
      note.placeholder = o.hint || "Что важно знать менеджеру";
      note.value = draft.comment;
      note.addEventListener("input", function () { draft.comment = note.value; });
      row("note", o.note || "Комментарий, если нужно", note, true);
      f.appendChild(grid);

      var okLabel = el("label", "order__ok"), okBox = el("input");
      okBox.type = "checkbox"; okBox.checked = draft.ok; okBox.id = o.key + "-ok";
      okLabel.appendChild(okBox);
      var okText = el("span");
      okText.appendChild(document.createTextNode("Даю согласие на обработку моих персональных данных (имя, телефон, комментарий), чтобы менеджер ответил на эту заявку, на условиях "));
      var okDoc = text("a", null, "Согласия на обработку персональных данных");
      okDoc.href = "#soglasie";
      // ссылка внутри подписи открывает документ и не ставит галочку
      okDoc.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); openConsent(); });
      okText.appendChild(okDoc);
      okText.appendChild(document.createTextNode("."));
      okLabel.appendChild(okText);
      // политика должна быть доступна там, где собирают данные (ст. 18.1 152-ФЗ)
      var pol = el("p", "order__policy");
      pol.appendChild(document.createTextNode("Как салон обращается с данными: "));
      var polA = text("a", null, "Политика обработки персональных данных");
      polA.href = "#politika";
      polA.addEventListener("click", function (ev) { ev.preventDefault(); openDoc("politika"); });
      pol.appendChild(polA);
      pol.appendChild(document.createTextNode("."));
      var okErr = el("p", "field__err");
      okErr.id = o.key + "-ok-err"; okErr.hidden = true;
      okBox.addEventListener("change", function () { draft.ok = okBox.checked; okErr.hidden = true; okBox.removeAttribute("aria-invalid"); });
      f.appendChild(okLabel);
      f.appendChild(okErr);
      f.appendChild(pol);

      var fail = el("div", "order__fail");
      fail.hidden = true;
      f.appendChild(fail);

      var foot = el("div", "order__foot");
      var send = text("button", "btn", "Отправить заявку менеджеру");
      send.type = "submit";
      foot.appendChild(send);
      foot.appendChild(text("p", null, "Ответим в часы работы салона: будни с 10:00 до 18:00, суббота и воскресенье с 10:00 до 16:00."));
      f.appendChild(foot);
      box.appendChild(f);

      function check() {
        var first = null;
        function need(id, msg) { say(id, msg); if (msg && !first) first = rows[id].input; }
        need("name", name.value.trim().length < 2 ? "Напишите, как к вам обращаться" : "");
        var d = phoneDigits(phone.value);
        need("phone", d.length < 11 || d.length > 15 ? "Нужен номер целиком, например +7 900 000-00-00" : "");
        if (qty) {
          var q = qty.value === "" ? 0 : Number(qty.value);
          need("qty", (o.qty.one && !(q >= 1)) || q < 0 ? "Укажите количество" : "");
        }
        okErr.textContent = okBox.checked ? "" : "Без согласия мы не можем принять заявку: в ней ваши имя и телефон";
        okErr.hidden = okBox.checked;
        if (okBox.checked) okBox.removeAttribute("aria-invalid"); else { okBox.setAttribute("aria-invalid", "true"); if (!first) first = okBox; }
        return first;
      }

      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var bad = check();
        if (bad) { bad.focus(); return; }
        var q = qty && qty.value !== "" ? Number(qty.value) : null;
        var at = new Date().toISOString();
        var order = {
          id: orderNo(), at: at, lines: o.lines(q),
          name: name.value.trim(), phone: phoneNice(phone.value), via: draft.via, comment: note.value.trim(),
          // какую редакцию согласия человек принял и когда
          consent: { given: true, v: CONSENT.v, at: at }
        };
        send.disabled = true; send.textContent = "Отправляем заявку";
        fail.hidden = true;
        sendOrder(order).then(function () {
          if (window.PortalCookies) window.PortalCookies.goal("order");
          draft.comment = ""; draft.ok = false;
          o.done(order, box, mount);
        }, function (err) {
          send.disabled = false; send.textContent = "Отправить заявку менеджеру";
          showFail(fail, order, err);
        });
      });
    }
    mount();
    return { el: box, what: function () { if (whatEl && o.what) whatEl.textContent = o.what(); },
      focus: function () {
      var f = box.querySelector("form");
      if (!f) return;
      f.scrollIntoView({ block: "start" });
      var empty = [].filter.call(f.querySelectorAll("input[type=text], input[type=tel]"), function (i) { return !i.value; })[0];
      (empty || f.querySelector("input")).focus({ preventScroll: true });
    } };
  }

  // Не отправилось: честно говорим об этом и даём готовый текст, чтобы заявка не пропала.
  function showFail(box, order, err) {
    box.textContent = "";
    box.hidden = false;
    // страницу открыли по ссылке для просмотра: отсюда заявки не уходят, и это не ошибка
    var demo = !!(err && err.message === "no_store");
    box.appendChild(text("b", demo ? "order__demo" : null, demo ? "В этой версии сайта заявка не уходит менеджеру" : "Заявка не отправилась"));
    var p = el("p");
    p.appendChild(document.createTextNode(demo ? "Страница открыта для просмотра. Чтобы заказать, позвоните " : "Ничего не потеряно: позвоните "));
    var tel = text("a", null, "+7 (996) 220-36-22");
    tel.href = "tel:+79962203622";
    p.appendChild(tel);
    p.appendChild(document.createTextNode(" или напишите во "));
    var vk = text("a", null, "ВКонтакте");
    vk.href = "https://vk.ru/portaldd"; vk.target = "_blank"; vk.rel = "noopener";
    p.appendChild(vk);
    p.appendChild(document.createTextNode(", текст заявки уже готов."));
    box.appendChild(p);
    var ta = el("textarea");
    ta.readOnly = true;
    ta.value = orderText(order);
    ta.setAttribute("aria-label", "Текст заявки");
    box.appendChild(ta);
    var act = el("div", "order__fail-act");
    var copy = text("button", "btn btn--outline btn--mini", "Скопировать текст");
    copy.type = "button";
    copy.addEventListener("click", function () {
      ta.select();
      var said = function () { copy.textContent = "Скопировано"; };
      var hand = function () { copy.textContent = "Выделено, нажмите копирование"; };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(ta.value).then(said, hand); return; }
        if (document.execCommand("copy")) { said(); return; }
      } catch (e) {}
      hand();
    });
    act.appendChild(copy);
    box.appendChild(act);
  }

  // снимок во всю сцену с сохранением пропорций: мелкий исходник растягивается (не больше чем втрое),
  // а не стоит маркой посреди экрана; пустое место вокруг остаётся сценой, клик по нему закрывает
  function fitTo(img, stage, d) {
    function fit() {
      var w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h || !d.open) return;
      var cs = getComputedStyle(stage);
      var aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      var k = Math.min(aw / w, ah / h, 3);
      if (!(k > 0)) return;
      img.style.width = Math.floor(w * k) + "px";
      img.style.height = Math.floor(h * k) + "px";
    }
    img.addEventListener("load", fit);
    window.addEventListener("resize", fit);
    return fit;
  }

  // интерьер коллекции плитки на весь экран: закрывается кнопкой, Esc или нажатием на снимок
  var intBox = null;
  function openInterior(item, src) {
    if (!intBox) {
      var d = el("dialog", "viewer viewer--int"), stage = el("div", "viewer__stage"), img = el("img", "viewer__img");
      d.setAttribute("aria-label", "Интерьер крупно");
      img.decoding = "async";
      stage.appendChild(img);
      d.appendChild(stage);
      var bar = el("div", "viewer__bar"), what = el("div", "viewer__what");
      var name = text("p", "viewer__name", ""), sub = text("p", "viewer__sub", "");
      what.appendChild(name); what.appendChild(sub); bar.appendChild(what);
      var acts = el("div", "viewer__acts"), shut = text("button", "viewer__btn", "Закрыть");
      shut.type = "button";
      acts.appendChild(shut); bar.appendChild(acts); d.appendChild(bar);
      document.body.appendChild(d);
      var fit = fitTo(img, stage, d);
      shut.addEventListener("click", function () { d.close(); });
      d.addEventListener("click", function (ev) { if (ev.target === d || ev.target === stage || ev.target === img) d.close(); });
      intBox = { d: d, img: img, name: name, sub: sub, shut: shut, fit: fit };
    }
    intBox.name.textContent = "Коллекция " + item.name + " в интерьере";
    intBox.sub.textContent = item.brand;
    intBox.img.alt = "Интерьер с плиткой " + item.name + ", " + item.brand;
    intBox.img.style.width = intBox.img.style.height = "";
    intBox.img.src = src;
    if (!intBox.d.open) intBox.d.showModal();
    intBox.fit();
    intBox.shut.focus();
  }
  // плитка в масштабе (14.12.2026, владелец: «чтобы видно было соотношение размера»): размер «20×80» в см, длинная и короткая сторона
  var TILE_REF = 120;
  function cmOf(x) {
    var p = String(x && x.z || "").split("×").map(function (t) { t = t.trim(); return { t: t, n: parseFloat(t.replace(",", ".")) }; });
    if (p.length !== 2 || !(p[0].n > 0) || !(p[1].n > 0)) return null;
    return p[0].n >= p[1].n ? { long: p[0], short: p[1] } : { long: p[1], short: p[0] };
  }
  // общий масштаб каталога: 120 см почти во всё фото карточки. В коллекциях с крупными плитами (Ennface, до 300 см) масштаб свой, по самой длинной:
  // иначе из-за них вся остальная плитка была бы мелкой
  function tileMax(item) {
    return item.vars.reduce(function (m, x) { var c = cmOf(x); return c ? Math.max(m, c.long.n) : m; }, TILE_REF);
  }

  // фото крупно поверх карточки; закрывается кнопкой или Esc. Обои открываются не меньше своего размера (на телефоне шире экрана,
  // их двигают пальцем), нажатие на фото — целиком на экране и обратно. Остальное (whole) всегда целиком: приближения (лупы)
  // нет по просьбе салона, нажатие закрывает
  var zoomBox = null;
  function openZoom(src, alt, host, whole) {
    if (!zoomBox) {
      var d = el("dialog", "wzoom"), stage = el("div", "wzoom__stage"), im = el("img", "wzoom__img");
      d.setAttribute("aria-label", "Фото крупно");
      im.decoding = "async";
      stage.appendChild(im);
      d.appendChild(stage);
      var shut = text("button", "wzoom__x", "Закрыть"), hint = text("p", "wzoom__hint", "");
      shut.type = "button";
      d.appendChild(shut); d.appendChild(hint);
      // внутри карточки: окно поверх окна, стрелки карточки его не листают
      (host || document.body).appendChild(d);
      var z = { d: d, stage: stage, im: im, fit: false, whole: false };
      z.size = function () {
        var w = im.naturalWidth, h = im.naturalHeight;
        if (!w || !h || !d.open) return;
        var k = Math.min(stage.clientWidth / w, stage.clientHeight / h), big = Math.min(Math.max(1, k), 1.5), s = z.whole ? Math.min(k, 3) : z.fit ? Math.min(k, big) : big;
        im.style.width = Math.floor(w * s) + "px";
        im.style.height = Math.floor(h * s) + "px";
        var pan = w * s > stage.clientWidth + 1 || h * s > stage.clientHeight + 1;
        hint.textContent = z.whole ? "" : pan ? "Двигайте фото пальцем. Нажмите на фото, чтобы увидеть целиком." : big > k + 0.01 ? "Нажмите на фото, чтобы увеличить." : "";
        hint.hidden = !hint.textContent;
        stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
        stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
      };
      im.addEventListener("load", z.size);
      window.addEventListener("resize", z.size);
      im.addEventListener("click", function () { if (z.whole) { d.close(); return; } z.fit = !z.fit; z.size(); });
      shut.addEventListener("click", function () { d.close(); });
      zoomBox = z;
    }
    zoomBox.fit = false;
    zoomBox.whole = !!whole;
    zoomBox.im.alt = alt || "";
    zoomBox.im.style.width = zoomBox.im.style.height = "";
    zoomBox.im.src = src;
    if (!zoomBox.d.open) zoomBox.d.showModal();
    zoomBox.size();
  }

  // ---- карточка товара, одна для всех разделов (владелец 25.12.2026: «к общему виду с обоями»; у обоев она с 17.12.2026,
  // по образцу магазина обоев): квадратное фото с миниатюрами, характеристики, другие цвета или модели, заявка и корзина; без цены.
  // Обои (item.lf): данные артикулов — пачка d-<коллекция> (tools/oboi_photos.py: s — характеристики, g — рисунок, n — сколько
  // интерьеров), фото — файлы l/<код>.webp и n/<код>-<k>.webp. У остальных характеристики коллекции, крупное фото в пачке l-<коллекция>
  var wcard = null;
  // обои: характеристики коллекции, когда у артикула своих нет: как их называет карточка
  var WALL_KEYS = { "Размер рулона": "Размеры", "Страна": "Производство", "Страна происхождения": "Производство", "Раппорт (см)": "Раппорт" };
  var WALL_ROWS = ["Производство", "Размеры", "Раппорт", "Основа", "Покрытие", "Вес"];
  // остальное: тип и размер самой позиции уже стоят выше; в карточку идут первые SPEC_MAX коротких строк, полная таблица на странице
  var SPEC_SKIP = ["Тип", "Тип покрытия", "Формат, см"], SPEC_MAX = 8, SPEC_LONG = 60, MATES_MAX = 12;
  // чем позиция раздела зовётся в карточке: t тип товара, id её имя в шапке, alt подпись фото, mates заголовок соседних
  function cardWords(item, x) {
    if (wall(item)) return { t: "Обои", id: "артикул производителя", alt: "Обои ", mates: "Другие дизайны коллекции" };
    if (tile(item)) return { t: x.k || kindOf(item) || "Плитка", id: x.a ? "артикул производителя" : "плитка", alt: "Плитка ", mates: "Плитка коллекции" };
    if (item.flat) return { t: kindOf(item) || "Напольное покрытие", id: "декор", alt: "Декор ", mates: "Другие декоры коллекции" };
    if (series(item)) return { t: "Входная дверь" + (kindOf(item) === "Уличные" ? ", уличная" : kindOf(item) === "Квартирные" ? ", квартирная" : ""), id: item.any ? "дизайн" : "модель", alt: "Дверь ", mates: "Другие модели серии" };
    return { t: "Межкомнатная дверь", id: "модель", alt: "Дверь ", mates: "Другие модели коллекции" };
  }
  // «Авеню 1 | стекло гладкое», «Вега-3 · Оазис»: до знака модель, после него её исполнение
  function baseName(x) { return x.name.split(/ [|·] /)[0]; }
  function buildCard() {
    var d = el("dialog", "wcard");
    var box = el("div", "wcard__box");
    var head = el("div", "wcard__head"), ids = el("dl", "wcard__ids");
    head.appendChild(ids);
    var shut = text("button", "wcard__x", "Закрыть");
    shut.type = "button";
    head.appendChild(shut);
    box.appendChild(head);
    var body = el("div", "wcard__body");
    var media = el("div", "wcard__media"), main = el("div", "wcard__main"), fig = el("span", "wcard__fig"), img = el("img", "wcard__img");
    img.decoding = "async";
    fig.appendChild(img);
    // плитка в масштабе: подписи сторон, как на чертеже (ширина под плиткой, высота сбоку)
    var dimW = el("span", "wcard__dim wcard__dim--w"), dimH = el("span", "wcard__dim wcard__dim--h");
    [dimW, dimH].forEach(function (n) { n.appendChild(el("span")); n.setAttribute("aria-hidden", "true"); fig.appendChild(n); });
    main.appendChild(fig);
    var nav = el("div", "wcard__nav");
    function arrow(label, cls, say) { var b = text("button", "wcard__arrow " + cls, label); b.type = "button"; b.setAttribute("aria-label", say); nav.appendChild(b); return b; }
    var prev = arrow("←", "wcard__arrow--prev", "Предыдущая позиция"), next = arrow("→", "wcard__arrow--next", "Следующая позиция");
    main.appendChild(nav);
    // увеличить фото (владелец 17.12.2026): кнопка в углу или нажатие на само фото
    var zoom = text("button", "wcard__zoom", "⤢ Увеличить");
    zoom.type = "button";
    main.appendChild(zoom);
    media.appendChild(main);
    var thumbs = el("div", "wcard__thumbs");
    media.appendChild(thumbs);
    body.appendChild(media);
    var info = el("div", "wcard__info");
    info.appendChild(text("h3", "wcard__h", "Характеристики"));
    var tbl = el("table", "wcard__specs"), tb = el("tbody");
    tbl.appendChild(tb);
    info.appendChild(tbl);
    var allSpecs = text("button", "wcard__more", "Все характеристики");
    allSpecs.type = "button";
    info.appendChild(allSpecs);
    var mates = el("div", "wcard__colors"), matesHead = text("p", "wcard__h", ""), matesList = el("div", "wcard__swatches");
    mates.appendChild(matesHead);
    mates.appendChild(matesList);
    info.appendChild(mates);
    var acts = el("div", "wcard__acts");
    var toForm = text("button", "btn", "Оставить заявку"), toCart = text("button", "btn btn--outline", "В корзину");
    toForm.type = toCart.type = "button";
    acts.appendChild(toForm); acts.appendChild(toCart);
    info.appendChild(acts);
    var note = text("p", "wcard__note", "");
    info.appendChild(note);
    body.appendChild(info);
    box.appendChild(body);
    d.appendChild(box);
    document.body.appendChild(d);

    var st = { item: null, at: 0, pic: 0, info: null };
    // фото позиции: сама она (пока крупное едет, стоит мелкое), дальше её интерьеры
    function pics(x, inf) {
      var item = st.item, p = String(item.pack).split("/"), out = [srcOf(item, st.at, "l") || srcOf(item, st.at, "s")];
      if (wall(item)) for (var k = 1; k <= (inf.n || 0); k++) out.push((item.at || "") + p[0] + "/n/" + x.code + "-" + k + ".webp");
      else if (item.ci === 1 && !x.prod) out.push(where(item, st.at, "c").url);
      return out;
    }
    function row(k, v) {
      if (!v) return;
      var tr = el("tr");
      tr.appendChild(text("th", null, k));
      tr.appendChild(text("td", null, v));
      tb.appendChild(tr);
    }
    function idRow(k, v) {
      var g = el("div");
      g.appendChild(text("dt", null, k));
      g.appendChild(text("dd", null, v));
      ids.appendChild(g);
    }
    // характеристики; возвращает, сколько строк коллекции в карточку не вошло
    function specRows(item, x, inf, w, art) {
      var specs = item.specs || [], told = 0;
      if (wall(item)) {
        // что это за полотно, когда это не рулон: «бордюр», «панно»
        var what = /,\s*(.+)$/.exec(x.name), own = {};
        row("Тип товара", what ? w.t + ", " + what[1] : w.t);
        row("Бренд", item.brand);
        row("Коллекция", item.name);
        row("Артикул производителя", art);
        // характеристики артикула или, пока их нет, коллекции
        (inf.s || []).forEach(function (r) { own[r[0]] = r[1]; });
        specs.forEach(function (r) {
          var k = WALL_KEYS[r[0]] || r[0];
          if (WALL_ROWS.indexOf(k) < 0) return;
          told++;
          if (!inf.s && !own[k]) own[k] = r[1];
        });
        WALL_ROWS.forEach(function (k) { row(k, own[k]); });
        return specs.length - told;
      }
      row("Тип товара", w.t);
      row("Бренд", item.brand);
      row(series(item) ? "Серия" : "Коллекция", x.o || item.name);
      if (tile(item) && x.a) { row("Название", art.name); row("Артикул производителя", x.a); }
      else if (!item.any) row(w.id.charAt(0).toUpperCase() + w.id.slice(1), x.name);
      row("Размер", x.z ? x.z + " см" : "");
      row("На фото", x.on);
      // плитка из другой коллекции: характеристики этой коллекции не про неё
      if (x.o) return 0;
      var left = 0, n = 0;
      specs.forEach(function (r) {
        if (!r[1] || r[1] === "—" || SPEC_SKIP.indexOf(r[0]) >= 0) return;
        if (n >= SPEC_MAX || r[1].length > SPEC_LONG) { left++; return; }
        n++;
        row(r[0], r[1]);
      });
      return left;
    }
    // соседи: тот же рисунок обоев в других цветах, та же модель двери в других исполнениях, а нет таких — вся коллекция
    function paintMates(item, x, inf, w) {
      var same = [], head = w.mates;
      if (wall(item)) {
        head = "Другие цвета";
        if (inf.g) item.vars.forEach(function (y, i) { if (((st.info || {})[y.code] || {}).g === inf.g) same.push(i); });
      } else {
        if (!item.flat) item.vars.forEach(function (y, i) { if (baseName(y) === baseName(x)) same.push(i); });
        if (same.length > 1) head = "Другие исполнения";
        else same = item.vars.map(function (y, i) { return i; });
      }
      var total = same.length;
      if (total > MATES_MAX && !wall(item)) {
        var from = Math.min(Math.max(0, same.indexOf(st.at) - 5), total - MATES_MAX);
        same = same.slice(from, from + MATES_MAX);
      }
      mates.hidden = total < 2;
      matesHead.textContent = head;
      matesList.className = "wcard__swatches" + (item.pair ? " wcard__swatches--pair" : item.flat ? "" : " wcard__swatches--door");
      matesList.textContent = "";
      if (total < 2) return;
      same.forEach(function (i) {
        var y = item.vars[i], b = el("button", "wcard__swatch");
        b.type = "button";
        b.title = y.name;
        b.setAttribute("aria-label", (wall(item) ? "Цвет " : "") + y.name);
        if (i === st.at) b.setAttribute("aria-current", "true");
        b.appendChild(photo("wcard__swatch-img", item, i, "s", ""));
        b.addEventListener("click", function () { if (i !== st.at) pickAt(i); });
        matesList.appendChild(b);
      });
      if (same.length === total) return;
      var all = text("button", "wcard__more", "Все " + total);
      all.type = "button";
      all.addEventListener("click", function () { leaveTo(".coll__models"); });
      matesList.appendChild(all);
    }
    // закрыть карточку и показать это место страницы коллекции
    function leaveTo(sel) {
      var to = document.querySelector("#detail " + sel);
      d.close();
      if (to) to.scrollIntoView({ block: "start" });
    }
    // плитка в общем масштабе каталога, остальное во всё фото
    function scale() {
      var c = !st.pic && tile(st.item) ? cmOf(st.item.vars[st.at]) : null, w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) c = null;
      fig.toggleAttribute("data-dims", !!c);
      fig.style.width = fig.style.height = "";
      if (!c) return;
      // плитка лежит, как у фабрики на фото: у альбомной длинная сторона по ширине
      var a = w >= h ? c.long : c.short, b = w >= h ? c.short : c.long, k = 84 / tileMax(st.item);
      fig.style.width = a.n * k + "%";
      fig.style.height = b.n * k + "%";
      dimW.firstChild.textContent = a.t + " см";
      dimH.firstChild.textContent = b.t + " см";
    }
    img.addEventListener("load", scale);
    function paint() {
      var item = st.item, x = item.vars[st.at], inf = (st.info || {})[x.code] || {}, n = item.vars.length, w = cardWords(item, x);
      // обои и плитка зовутся по артикулу производителя; у плитки в названии он лишний
      var art = wall(item) ? inf.a || x.name.replace(/,.*$/, "") : { name: x.name.replace(/, арт\. .*$/, "") };
      var name = wall(item) ? art : tile(item) && x.a ? x.a : item.any ? "на выбор" : x.name;
      d.setAttribute("aria-label", w.alt + item.brand + ", " + item.name + ", " + w.id + " " + name);
      ids.textContent = "";
      idRow("бренд", item.brand); idRow(series(item) ? "серия" : "коллекция", item.name); idRow(w.id, name);
      tb.textContent = "";
      allSpecs.hidden = !specRows(item, x, inf, w, art);
      // миниатюры: сама позиция и её интерьеры
      var list = pics(x, inf);
      if (st.pic >= list.length) st.pic = 0;
      if (list[st.pic]) img.src = list[st.pic]; else img.removeAttribute("src");
      img.alt = (st.pic ? (wall(item) ? "Интерьер с обоями " : "Интерьер с плиткой ") : w.alt) + item.brand + " " + item.name + ", " + w.id + " " + name;
      main.className = "wcard__main" + (st.pic ? " wcard__main--int" : tile(item) ? " wcard__main--tile" : item.flat ? "" : " wcard__main--door");
      scale();
      thumbs.textContent = "";
      thumbs.hidden = list.length < 2;
      if (list.length > 1) list.forEach(function (u, k) {
        var b = el("button", "wcard__thumb"), t = k ? el("img") : photo("", item, st.at, "s", "");
        b.type = "button";
        b.setAttribute("aria-label", k ? "Интерьер " + k : "Фото товара");
        b.setAttribute("aria-pressed", k === st.pic ? "true" : "false");
        if (k) { t.alt = ""; t.decoding = "async"; t.loading = "lazy"; t.src = u; }
        b.appendChild(t);
        b.addEventListener("click", function () { st.pic = k; paint(); });
        thumbs.appendChild(b);
      });
      paintMates(item, x, inf, w);
      prev.hidden = next.hidden = n < 2;
      paintAdd(toCart, item, st.at);
      note.textContent = item.any ? "Дизайн снаружи и изнутри любой на выбор из каталога фабрики. Цена зависит от дизайна, назовём её по запросу."
        : wall(item) ? "Образцы этих обоев можно посмотреть в салоне: цвет и фактуру по экрану не выбрать." : "Образцы стоят в салоне: цвет и фактуру по экрану не выбрать.";
      // крупное фото в пачке: пока едет, стоит мелкое
      var big = where(item, st.at, "l"), at = st.at;
      if (big.name && !got[big.name]) pack(big.name).then(function () { if (st.item === item && st.at === at && !st.pic) img.src = srcOf(item, at, "l") || img.src; }, function () {});
    }
    function pickAt(i) {
      st.at = i; st.pic = 0;
      choose(i);
      paint();
    }
    function move(k) {
      var n = st.item.vars.length;
      if (n > 1) pickAt((st.at + k + n) % n);
    }
    prev.addEventListener("click", function () { move(-1); });
    next.addEventListener("click", function () { move(1); });
    shut.addEventListener("click", function () { d.close(); });
    allSpecs.addEventListener("click", function () { leaveTo(".specs"); });
    toCart.addEventListener("click", function () {
      if (addToCart(st.item, st.at)) { paintAdd(toCart, st.item, st.at); choose(st.at); return; }
      d.close();
      go("korzina");
    });
    toForm.addEventListener("click", function () { d.close(); choose(st.at); if (st.form) st.form.focus(); });
    d.addEventListener("keydown", function (ev) {
      if (zoomBox && zoomBox.d.open) return;
      if (ev.key === "ArrowLeft") { ev.preventDefault(); move(-1); }
      if (ev.key === "ArrowRight") { ev.preventDefault(); move(1); }
    });
    // клик мимо карточки закрывает
    d.addEventListener("click", function (ev) { if (ev.target === d) d.close(); });
    // пальцем вбок по фото: соседняя позиция
    var downX = null, swiped = 0;
    main.addEventListener("pointerdown", function (ev) { downX = ev.isPrimary ? ev.clientX : null; });
    main.addEventListener("pointercancel", function () { downX = null; });
    main.addEventListener("pointerup", function (ev) {
      if (downX === null) return;
      var dx = ev.clientX - downX;
      downX = null;
      if (Math.abs(dx) > 48) { swiped = Date.now(); move(dx < 0 ? 1 : -1); }
    });
    function enlarge() { if (img.getAttribute("src")) openZoom(img.currentSrc || img.src, img.alt, d, !wall(st.item)); }
    zoom.addEventListener("click", enlarge);
    img.addEventListener("click", function () { if (Date.now() - swiped > 400) enlarge(); });
    st.open = function (item, at, form) {
      st.item = item; st.at = at; st.form = form; st.pic = 0;
      var p = String(item.pack).split("/"), name = item.lf ? p[0] + "/d-" + p[1] : "";
      st.info = got[name] || null;
      paint();
      if (!d.open) d.showModal();
      body.scrollTop = 0;
      shut.focus();
      if (name && !st.info) pack(name).then(function (x) { if (st.item === item) { st.info = x; paint(); } }, function () {});
    };
    return st;
  }
  function openCard(item, i, form) {
    if (!wcard) wcard = buildCard();
    wcard.open(item, i, form);
  }

  // положить в корзину; товар уже там — false, и кнопка ведёт в корзину. Сколько метров и рулонов, посчитает менеджер
  function addToCart(item, i) {
    var l = lineOf(item, item.vars[i], qtyUnit(item) === "шт." ? 1 : null);
    if (inCart(cart, l)) return false;
    cart.push(l);
    cartChanged();
    return true;
  }
  function paintAdd(b, item, i) {
    var there = !!inCart(cart, lineOf(item, item.vars[i], null));
    b.textContent = there ? "✓ В корзине, открыть" : "В корзину";
    b.toggleAttribute("data-in", there);
  }

  // выбор модели на странице: рамка у двери, подпись и заявка идут за ним, адрес не меняется
  var choose = function () {};

  // ---- страница коллекции: все модели, крупно по нажатию, заявка на выбранную ----
  var askWatch = null;
  function stopBar() {
    if (askWatch) { askWatch.disconnect(); askWatch = null; }
    document.body.removeAttribute("data-askbar");
  }
  // на телефоне кнопка заявки закреплена внизу, пока на экране нет ни одного из away: верхней кнопки, самой формы
  function askBar(form, away) {
    var bar = el("div", "askbar"), b = text("button", "btn", "Оставить заявку"), seen = [];
    b.type = "button";
    b.addEventListener("click", function () { form.focus(); });
    bar.appendChild(el("span"));
    bar.appendChild(b);
    bar.hidden = true;
    if (window.IntersectionObserver) {
      askWatch = new IntersectionObserver(function (list) {
        list.forEach(function (e) { seen[away.indexOf(e.target)] = e.isIntersecting; });
        bar.hidden = seen.some(Boolean);
        if (bar.hidden) document.body.removeAttribute("data-askbar"); else document.body.setAttribute("data-askbar", "1");
      });
      away.forEach(function (n) { askWatch.observe(n); });
    }
    return bar;
  }
  function renderDetail() {
    var box = $("detail");
    stopBar();
    box.textContent = "";
    var item = view === "section" ? openedItem() : null;
    box.hidden = !item;
    choose = function () {};
    if (!item) return;
    if (selected >= item.vars.length) selected = 0;
    var n = item.vars.length;

    // назад в сетку раздела: на то же место и с теми же фильтрами, что были до открытия коллекции
    var back = text("a", "btn btn--outline btn--mini detail__back", series(item) ? "← Назад к сериям" : "← Назад к коллекциям");
    back.href = "#" + current;
    back.addEventListener("click", function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault();
      go(current);
    });
    box.appendChild(back);

    var top = el("div", "detail__top"), tt = el("div", "detail__title");
    tt.appendChild(text("p", "detail__kick", [section().short, item.brand].concat(item.f.style || []).join(" · ")));
    tt.appendChild(text("h1", null, item.name));
    top.appendChild(tt);
    top.appendChild(text("p", null, item.any ? "Дизайн любой на выбор · цена по запросу" : n + " " + units(item, n) + " · цена по запросу"));
    box.appendChild(top);
    // плитка: сначала интерьер коллекции, как она смотрится в комнате, ниже каждая плитка в своих пропорциях
    // (обложка каталога обоев остаётся на карточке: на странице коллекции сразу её дизайны)
    if (item.ci === 1) {
      // нажатие открывает интерьер на весь экран, как на сайтах фабрик
      var hero = el("figure", "detail__hero"), zoom = el("button", "detail__hero-btn");
      zoom.type = "button";
      zoom.setAttribute("aria-label", "Открыть интерьер крупно");
      var heroImg = photo("detail__hero-img", item, item.cover || 0, "c", "Интерьер с плиткой " + item.name + ", " + item.brand);
      zoom.appendChild(heroImg);
      zoom.appendChild(text("span", "detail__hero-zoom", "⤢ Крупно"));
      zoom.addEventListener("click", function () { openInterior(item, heroImg.currentSrc || heroImg.src); });
      hero.appendChild(zoom);
      box.appendChild(hero);
    }
    // 3D-тур фабрики: комната с этой коллекцией, которую можно повернуть; примерочная: своя комната с этой дверью или полом.
    // Открываются на сайте фабрики, в новой вкладке
    [[item.tour, "Посмотреть в 3D-интерьере ↗"], [item.fit, "Примерить в интерьере ↗"]].forEach(function (t) {
      if (!t[0]) return;
      var a = text("a", "btn btn--outline detail__tour", t[1]);
      a.href = t[0]; a.target = "_blank"; a.rel = "noopener";
      box.appendChild(a);
    });

    // входная дверь (item.pair): фото рядом с заявкой, характеристики и цвета ниже во всю ширину, колонками,
    // чтобы страница серии не тянулась узкой лентой (просьба владельца 03.12.2026)
    var cols = el("div", item.pair ? "coll coll--pair" : "coll");
    var models = el("section", "coll__models");
    models.setAttribute("aria-labelledby", "models-h");
    var hd = el("div", "variants__head"), h2 = text("h2", null, item.any ? "Пример дизайна" : series(item) ? "Модели серии" : tile(item) ? "Плитка коллекции" : wall(item) ? "Дизайны коллекции" : item.flat ? "Декоры коллекции" : "Модели коллекции");
    h2.id = "models-h";
    hd.appendChild(h2);
    hd.appendChild(text("span", "count", item.pair ? "снаружи и изнутри, нажмите, чтобы рассмотреть" : tile(item) ? "нажмите на плитку, чтобы рассмотреть" : wall(item) ? "нажмите на дизайн, чтобы рассмотреть" : item.flat ? "нажмите на декор, чтобы рассмотреть" : "нажмите на дверь, чтобы рассмотреть"));
    models.appendChild(hd);
    var ul = el("ul", item.pair ? "models models--pair" : tile(item) ? "models models--tile" : item.flat ? "models models--flat" : "models"), tiles = [];
    item.vars.forEach(function (x, i) {
      var li = el("li"), b = el("button", item.pair ? "model model--pair" : tile(item) ? "model model--tile" : "model");
      b.type = "button";
      b.setAttribute("aria-pressed", i === selected ? "true" : "false");
      b.setAttribute("aria-label", "Рассмотреть крупно: " + x.name);
      var pic = el("span", "model__pic");
      pic.appendChild(photo("model__img", item, i, "s", (tile(item) ? "Плитка " : wall(item) ? "Обои " : item.flat ? "Декор " : "Дверь ") + x.name));
      b.appendChild(pic);
      // у плитки артикул стоит строкой ниже, в названии он лишний
      b.appendChild(text("span", "model__name", tile(item) && x.a ? x.name.replace(/, арт\. .*$/, "") : x.name));
      // плитка: тип, артикул и размер под фото, как в каталогах фабрик
      if (tile(item)) {
        var facts = el("span", "model__facts");
        [["Тип", x.k], ["Артикул производителя", x.a], ["Размер", x.z ? x.z + " см" : ""], ["Коллекция", x.o]].forEach(function (r) {
          if (!r[1]) return;
          var row = el("span", "model__fact");
          row.appendChild(text("span", null, r[0]));
          row.appendChild(text("span", null, r[1]));
          facts.appendChild(row);
        });
        b.appendChild(facts);
      }
      b.addEventListener("click", function () { choose(i); openCard(item, i, form); });
      li.appendChild(b);
      ul.appendChild(li);
      tiles.push(b);
    });
    models.appendChild(ul);
    var finSec = item.fin ? finishes(item) : null;
    if (finSec && !item.pair) models.appendChild(finSec);
    cols.appendChild(models);

    var side = el("div", "coll__side");
    var pick = el("div", "pick"), info = el("div", "pick__info");
    var tag = text("p", "pick__tag", item.any ? "Серия " + item.name : tile(item) ? "Выбрана плитка" : wall(item) ? "Выбран дизайн" : item.flat ? "Выбран декор" : "Выбрана модель"), nm = text("p", "pick__name", "");
    var fin = text("p", "pick__fin", item.brand + (item.any ? ([].concat(item.f.kind || []).indexOf("Уличные") >= 0 ? ", уличная входная дверь" : ", квартирная входная дверь") : (series(item) ? ", серия " : ", коллекция ") + item.name));
    info.appendChild(tag); info.appendChild(nm); info.appendChild(fin);
    pick.appendChild(info);
    // дизайн серии любой: так и говорим, цену называет менеджер
    if (item.any) pick.appendChild(text("p", "pick__note", "Дизайн снаружи и изнутри любой на выбор из каталога фабрики. Цена зависит от выбранного дизайна, назовём её по запросу."));
    var act = el("div", "pick__act");
    var ask = text("button", "btn", "Оставить заявку");
    ask.type = "button";
    act.appendChild(ask);
    var add = el("button", "btn btn--outline");
    add.type = "button";
    add.addEventListener("click", function () { if (addToCart(item, selected)) paintAdd(add, item, selected); else go("korzina"); });
    act.appendChild(add);
    var look = text("button", "btn btn--outline", "Рассмотреть крупно");
    look.type = "button";
    look.addEventListener("click", function () { openCard(item, selected, form); });
    act.appendChild(look);
    pick.appendChild(act);
    side.appendChild(pick);
    // что фабрика пишет о коллекции
    var specs = el("section", "specs");
    specs.appendChild(text("h2", null, series(item) ? "О серии" : "О коллекции"));
    if (item.about) specs.appendChild(text("p", "specs__about", item.about));
    // у входной двери таблица режется на части по группам («Полотно», «Короб»), части встают колонками;
    // таблица без групп режется на три части поровну
    var parts = item.pair ? el("div", "specs__cols") : null, tbl, tb, tb0, rowsIn = 0;
    var total = 3 + (item.specs || []).length, per = parts && !(item.specs || []).some(function (p) { return p[1] === null; }) && total > 6 ? Math.ceil(total / 3) : 0;
    function part() {
      tbl = el("table"); tb = el("tbody"); tbl.appendChild(tb); rowsIn = 0;
      if (!tb0) tb0 = tb;
      if (parts) { var box = el("div", "specs__part"); box.appendChild(tbl); parts.appendChild(box); }
    }
    part();
    // list: длинный перечень (цвета покрытия) прячется под строкой «N вариантов» и раскрывается по нажатию
    function row(k, v, list) {
      var tr = el("tr");
      if (parts && rowsIn && (v === null || (per && rowsIn >= per))) part();
      rowsIn++;
      // строка без значения — группа таблицы из прайса фабрики («Полотно», «Короб»)
      if (v === null) {
        tr.className = "specs__grp";
        var gh = text("th", null, k);
        gh.colSpan = 2;
        gh.scope = "colgroup";
        tr.appendChild(gh);
        tb.appendChild(tr);
        return;
      }
      tr.appendChild(text("th", null, k));
      var td = el("td");
      if (list && list.length) {
        var det = el("details", "specs__list"), sum = text("summary", null, v);
        det.appendChild(sum);
        det.appendChild(text("p", null, list.join(", ")));
        td.appendChild(det);
      } else td.textContent = v;
      tr.appendChild(td);
      tb.appendChild(tr);
    }
    row("Фабрика", item.brand);
    var styles = [].concat(item.f.style || []);
    if (styles.length) row("Стиль", styles.join(", "));
    (item.specs || []).forEach(function (p) { row(p[0], p[1], p[2]); });
    if (item.sizes) row("Размеры", item.sizes);
    // итоговая строка у входной двери — в первую часть, к фабрике и назначению
    if (parts && !per) { tb = tb0; rowsIn = 0; }
    if (item.any) row("Дизайн", "любой на выбор, цена зависит от дизайна, по запросу");
    else row(series(item) ? "Моделей в серии" : tile(item) ? "Позиций в коллекции" : wall(item) ? "Дизайнов в коллекции" : item.flat ? "Декоров в коллекции" : "Моделей в коллекции", String(n));
    specs.appendChild(parts || tbl);
    (item.specNote || []).forEach(function (s) { specs.appendChild(text("p", "specs__note", s)); });
    // что ещё можно заказать к серии, когда у фабрики нет картинок комплектации (с ними это в блоке комплектации ниже)
    if (item.more && item.more.length) {
      specs.appendChild(text("p", "kit__cat", "Ещё можно заказать"));
      var mul = el("ul", "kit__more");
      item.more.forEach(function (m) { mul.appendChild(text("li", null, m)); });
      specs.appendChild(mul);
    }
    if (item.url) {
      var src = text("a", "detail__src", (series(item) ? "Серия" : "Коллекция") + " на сайте фабрики " + item.brand);
      src.href = item.url; src.target = "_blank"; src.rel = "noopener";
      specs.appendChild(src);
    }
    if (!item.pair) side.appendChild(specs);

    var visit = el("section", "visit");
    visit.appendChild(text("h2", null, "Посмотреть вживую"));
    visit.appendChild(text("p", null, "Образцы стоят в салоне: цвет и фактуру по экрану не выбрать."));
    var vdl = el("dl");
    var vdd = function (k, val, href) {
      vdl.appendChild(text("dt", null, k));
      var dd = el("dd");
      if (href) {
        var a = text("a", null, val);
        a.href = href;
        if (/^http/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
        dd.appendChild(a);
      } else { dd.textContent = val; }
      vdl.appendChild(dd);
    };
    vdd("Адрес", "Димитровград, улица Гончарова, 11");
    vdd("Телефон", "+7 (996) 220-36-22", "tel:+79962203622");
    vdd("Часы", "будни с 10:00 до 18:00, суббота и воскресенье с 10:00 до 16:00");
    vdd("Пишите", "ВКонтакте", "https://vk.ru/portaldd");
    visit.appendChild(vdl);
    side.appendChild(visit);
    cols.appendChild(side);
    if (item.pair) cols.appendChild(specs);
    if (finSec && item.pair) cols.appendChild(finSec);
    box.appendChild(cols);
    if (item.kit) box.appendChild(kitSection(item));

    var form = orderForm({
      key: "one",
      // плитка и полы в м², обои в рулонах: сколько, посчитает менеджер
      qty: qtyUnit(item) === "м²" ? { unit: "м²", one: false } : wall(item) ? { unit: "рулонов", one: false } : { unit: "шт.", one: true },
      hint: tile(item) ? "Площадь пола или стен, какая плитка нравится, нужны ли клей, затирка и укладка" : wall(item) ? "Размеры комнаты, какой дизайн нравится, нужны ли клей и поклейка" : item.flat ? "Площадь комнаты, какой декор нравится, нужны ли подложка, плинтус и укладка" : item.any ? "Размер проёма, сторона открывания, какой дизайн нравится снаружи и изнутри, нужен ли замер"
        : series(item) ? "Размер проёма, сторона открывания, какая модель и цвет нравятся, нужен ли замер" : "Размер проёма, сторона открывания, покрытие и цвет, нужен ли замер",
      what: function () { return lineText(lineOf(item, item.vars[selected], null)); },
      lines: function (q) { return [lineOf(item, item.vars[selected], q)]; },
      done: function (order, into, again) {
        into.textContent = "";
        var note = doneNote(order, again);
        into.appendChild(note);
        note.focus({ preventScroll: true });
        note.scrollIntoView({ block: "center" });
      }
    });
    var formBox = el("div", "coll__form");
    formBox.appendChild(form.el);
    box.appendChild(formBox);
    ask.addEventListener("click", function () { form.focus(); });

    var bar = askBar(form, [ask, form.el]), barName = bar.firstChild;
    box.appendChild(bar);

    choose = function (i) {
      selected = i;
      tiles.forEach(function (t, k) { t.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      nm.textContent = item.vars[i].name;
      barName.textContent = item.vars[i].name;
      paintAdd(add, item, i);
      form.what();
    };
    choose(selected);
    // из поиска пришли к конкретной модели: она в рамке и видна
    if (selected) tiles[selected].scrollIntoView({ block: "nearest" });
  }

  // ---- отделки серии входных дверей: какие цвета можно заказать снаружи и внутри, по каталогу фабрики ----
  // Как в прайсе салона: квадратики с цветом и его названием. Ничего не выбирается и не нажимается, доплаты и цены не пишем,
  // их называет менеджер. Образцы всех серий фабрики в одной пачке <фабрика>/colors.json (номер цвета: название и картинка),
  // у серии item.fin: номера её цветов, m снаружи металл, p снаружи панель, i внутри панель.
  var FIN = [["m", "Снаружи: металл с покрытием"], ["p", "Снаружи: панель"], ["i", "Внутри: панель"]];
  function finishes(item) {
    var sec = el("section", "fins"), hd = el("div", "variants__head"), h2 = text("h2", null, "Цвета отделки");
    sec.setAttribute("aria-labelledby", "fins-h");
    h2.id = "fins-h";
    hd.appendChild(h2);
    hd.appendChild(text("span", "count", "по каталогу фабрики " + item.brand));
    sec.appendChild(hd);
    sec.appendChild(text("p", "fins__note", "Какие цвета бывают у серии снаружи и изнутри. Цвет и рисунок панели подберём при заказе, цену назовём по запросу."));
    var grids = [];
    FIN.forEach(function (g) {
      var ids = item.fin[g[0]] || [], n = ids.length;
      if (!n) return;
      sec.appendChild(text("h3", "fins__side", g[1] + " · " + n + " " + plural(n, "цвет", "цвета", "цветов")));
      grids.push([ids, sec.appendChild(el("ul", "fins__grid"))]);
    });
    pack(String(item.pack).split("/")[0] + "/colors").then(function (d) {
      grids.forEach(function (g) {
        g[0].forEach(function (id) {
          var x = d[id];
          if (!x) return;
          var li = el("li", "fin"), img = el("img", "fin__img");
          img.alt = "";
          img.decoding = "async";
          img.src = x[1];
          li.appendChild(img);
          li.appendChild(text("span", "fin__name", x[0]));
          g[1].appendChild(li);
        });
      });
    }).catch(function () {
      sec.appendChild(text("p", "fins__note", "Образцы цветов не загрузились. Обновите страницу или спросите менеджера."));
    });
    return sec;
  }

  // ---- комплектация серии по прайсу или каталогу фабрики (Торекс, Мастино): справа что входит в дверь, слева что можно добавить ----
  // Картинки и подписи взяты из розничного прайса фабрики, цен и доплат нет: цену с опциями называет менеджер.
  // Ничего не нажимается. Пачка <фабрика>/k-<серия>: m исполнения, dev разрез двери, hw фурнитура в комплекте,
  // base блоки базовой комплектации, opts опции с картинками (c раздел прайса, t название, x строки; плашку «Скоро в продаже» из прайса не показываем),
  // more опции без картинок. Плитка: u картинка, w и h её размер, c подпись, sw образец цвета (квадратом), k вырезана из сборной.
  var KIT_CAT = { "цвета отделки": "Цвета", "рисунок отделки": "Рисунки отделки", "защита": "Замки и защита", "прочие": "Фурнитура и другое" };
  function kitTiles(list, tall) {
    var ul = el("ul", "kit__tiles");
    list.forEach(function (t) {
      var li = el("li", t.sw ? "kit__tile kit__tile--sw" : "kit__tile");
      var img = el("img", "kit__img");
      img.alt = t.c || "";
      img.decoding = "async";
      // как в прайсе, не крупнее своего размера; высокие картинки (двери в рост) не выше 160 точек (разрез двери tall),
      // плитки-образцы из сборной картинки (k) не шире 84 точек: у фабрики они бывают крупными
      var k = t.sw ? 1 : t.k && t.h < t.w * 1.6 ? Math.min(1, 84 / t.w) : Math.min(1, (tall || 160) / t.h);
      img.width = Math.round(t.w * k);
      img.height = Math.round(t.h * k);
      img.src = t.u;
      li.appendChild(img);
      if (t.c) li.appendChild(text("span", "kit__cap", t.c));
      ul.appendChild(li);
    });
    return ul;
  }
  // исполнения серии: МР — снаружи металл, РР — снаружи панель (в прайсе буквы бывают латинские)
  function kitModels(m) {
    var kinds = [];
    (m || []).forEach(function (x) {
      var end = String(x).replace(/P/g, "Р").replace(/M/g, "М").trim().slice(-2);
      if (end === "МР" && kinds.indexOf("МР — снаружи металл") < 0) kinds.push("МР — снаружи металл");
      if (end === "РР" && kinds.indexOf("РР — снаружи панель МДФ") < 0) kinds.push("РР — снаружи панель МДФ");
    });
    if (!kinds.length) return null;
    return kinds.length > 1 ? "Два исполнения: " + kinds.join(", ") + "." : "Исполнение " + kinds[0] + ".";
  }
  function kitSection(item) {
    var sec = el("section", "kit");
    sec.setAttribute("aria-labelledby", "kit-h");
    var h2 = text("h2", null, "Что входит в дверь и что можно добавить");
    h2.id = "kit-h";
    sec.appendChild(h2);
    sec.appendChild(text("p", "kit__lead", "Базовая комплектация — то, что входит в дверь серии " + item.name + ". Дополнительные опции — что можно поменять или добавить при заказе. Картинки и подписи из каталога фабрики " + item.brand + ", цену с выбранными опциями назовёт менеджер."));
    var cols = el("div", "kit__cols");
    var base = el("div", "kit__base"), opts = el("div", "kit__opts");
    cols.appendChild(base);
    cols.appendChild(opts);
    // переключатель «Базовая комплектация / Опции»: на экране одна часть, чтобы не листать обе (просьба владельца 03.12.2026)
    var tabs = el("div", "kit__tabs"), panes = [[base, "Базовая комплектация"], [opts, "Опции"]];
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Комплектация серии");
    var btns = panes.map(function (p, i) {
      var b = text("button", "kit__tab", p[1]);
      b.type = "button"; b.id = "kit-tab-" + i;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", "kit-pane-" + i);
      p[0].id = "kit-pane-" + i;
      p[0].setAttribute("role", "tabpanel");
      p[0].setAttribute("aria-labelledby", b.id);
      b.addEventListener("click", function () { showPane(i); });
      b.addEventListener("keydown", function (ev) {
        if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
        ev.preventDefault();
        showPane(1 - i);
        btns[1 - i].focus();
      });
      tabs.appendChild(b);
      return b;
    });
    function showPane(i) {
      panes.forEach(function (p, j) {
        p[0].hidden = j !== i;
        btns[j].setAttribute("aria-selected", j === i ? "true" : "false");
        btns[j].tabIndex = j === i ? 0 : -1;
      });
    }
    showPane(0);
    sec.appendChild(tabs);
    sec.appendChild(cols);
    var wait = text("p", "kit__wait", "Загружаем картинки из каталога фабрики…");
    sec.appendChild(wait);
    // cat: подпись раздела опций («Цвета») идёт внутри первой группы раздела, чтобы колонка не оторвала её от группы
    var cat = null;
    function group(into, title, lines, tiles, tall) {
      if (!tiles.length && !(lines && lines.length)) return;
      var g = el("div", "kit__grp");
      if (cat) { g.appendChild(text("p", "kit__cat", cat)); cat = null; }
      if (title) g.appendChild(text("h4", "kit__name", title));
      (lines || []).forEach(function (x) { g.appendChild(text("p", "kit__what", x)); });
      if (tiles.length) g.appendChild(kitTiles(tiles, tall));
      into.appendChild(g);
    }
    pack(String(item.pack).replace("/", "/k-")).then(function (k) {
      wait.remove();
      var mt = kitModels(k.m);
      if (mt) base.appendChild(text("p", "kit__models", mt));
      group(base, "Как устроена дверь", null, k.dev || [], 260);
      group(base, "Фурнитура в комплекте", null, k.hw || []);
      (k.base || []).forEach(function (b) { group(base, b.t, null, b.i); });
      var last = null;
      (k.opts || []).forEach(function (o) {
        if (o.c !== last) {
          last = o.c;
          cat = KIT_CAT[o.c] || (o.c ? o.c.charAt(0).toUpperCase() + o.c.slice(1) : "Ещё");
        }
        // одна строка без своего названия — сама и есть название блока
        if (!o.t && o.x.length === 1) group(opts, o.x[0], null, o.i);
        else group(opts, o.t || null, o.x, o.i);
      });
      if (k.more && k.more.length) {
        var mg = el("div", "kit__grp");
        mg.appendChild(text("p", "kit__cat", "Ещё можно заказать"));
        var ul = el("ul", "kit__more");
        k.more.forEach(function (m) { ul.appendChild(text("li", null, m.x)); });
        mg.appendChild(ul);
        opts.appendChild(mg);
      }
    }).catch(function () {
      wait.textContent = "Картинки комплектации не загрузились. Обновите страницу или спросите менеджера.";
    });
    return sec;
  }

  // ---- экран менеджера: все заявки и их статус ----
  var STATUS = [["new", "Новая"], ["talk", "Связались"], ["work", "В работе"], ["closed", "Закрыта"]];
  var desk = { checked: false, on: false, db: null, orders: [], marks: {}, state: "loading" };

  function deskCount() {
    var fresh = desk.orders.filter(function (x) { return !desk.marks[x.id] || desk.marks[x.id] === "new"; }).length;
    $("inboxN").textContent = String(fresh);
  }

  function watchDesk() {
    cap("user").then(function (u) {
      return u ? u.canEdit() : false;
    }).then(function (can) {
      return can ? cap("db") : null;
    }).then(function (db) {
      desk.checked = true;
      if (!db) { renderInbox(); return; }
      desk.on = true; desk.db = db;
      $("inboxLink").hidden = false;
      $("adminLink").hidden = false;
      var slow = setTimeout(function () { desk.state = "slow"; renderInbox(); }, 10000);
      db.collection("orders").onSnapshot(function (snap) {
        clearTimeout(slow);
        desk.state = "ready";
        var all = [];
        snap.docs.forEach(function (d) {
          var body = d.data();
          if (body && Array.isArray(body.list)) all = all.concat(body.list);
        });
        desk.orders = all.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
        deskCount();
        renderInbox();
      }, function () {
        clearTimeout(slow);
        desk.state = "error";
        renderInbox();
      });
      db.doc("manager/statuses").onSnapshot(function (snap) {
        desk.marks = snap.exists ? (snap.data() || {}) : {};
        deskCount();
        renderInbox();
      }, function () {});
    }, function () { desk.checked = true; renderInbox(); });
  }

  function renderInbox() {
    var box = $("inbox");
    if (view !== "inbox") { box.textContent = ""; return; }
    if (box.contains(document.activeElement) && document.activeElement.tagName === "SELECT") return;
    box.textContent = "";
    if (!desk.on) {
      box.appendChild(text("p", "inbox__note", desk.checked ? "Заявки видят только менеджер и те, кому открыт доступ на изменение." : "Проверяем доступ к заявкам."));
      return;
    }
    if (desk.state === "loading") { box.appendChild(text("p", "inbox__note", "Загружаем заявки.")); return; }
    if (desk.state === "slow") { box.appendChild(text("p", "inbox__note", "Заявки пока не загрузились. Проверьте соединение, экран обновится сам.")); return; }
    if (desk.state === "error") { box.appendChild(text("p", "inbox__note", "Заявки не загрузились. Обновите страницу.")); return; }
    if (!desk.orders.length) { box.appendChild(text("p", "inbox__note", "Заявок пока нет. Они появятся здесь сразу после отправки формы.")); return; }

    var n = desk.orders.length, fresh = $("inboxN").textContent;
    box.appendChild(text("p", "inbox__count", n + " " + plural(n, "заявка", "заявки", "заявок") + ", новых " + fresh));
    desk.orders.forEach(function (order) {
      var mark = desk.marks[order.id] || "new";
      var t = el("article", "ticket");
      t.setAttribute("data-status", mark);
      var head = el("div", "ticket__top");
      var who = el("div");
      who.appendChild(text("p", "ticket__no", "№ " + order.id));
      var when = new Date(order.at);
      who.appendChild(text("p", "ticket__at", isNaN(when) ? "" : when.toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })));
      head.appendChild(who);
      var sel = el("select");
      sel.setAttribute("aria-label", "Статус заявки " + order.id);
      STATUS.forEach(function (p) {
        var op = text("option", null, p[1]);
        op.value = p[0];
        sel.appendChild(op);
      });
      sel.value = mark;
      sel.addEventListener("change", function () {
        sel.disabled = true;
        var next = {};
        Object.keys(desk.marks).forEach(function (k) { next[k] = desk.marks[k]; });
        next[order.id] = sel.value;
        desk.db.doc("manager/statuses").set(next).then(function () {
          sel.disabled = false;
          sel.blur();
          desk.marks = next;
          deskCount();
          renderInbox();
        }, function () { sel.disabled = false; sel.value = mark; });
      });
      head.appendChild(sel);
      t.appendChild(head);

      var ul = el("ul");
      (Array.isArray(order.lines) ? order.lines : []).forEach(function (l) {
        ul.appendChild(text("li", null, lineText(l)));
      });
      t.appendChild(ul);

      var dl = el("dl");
      function line(k, val, href) {
        dl.appendChild(text("dt", null, k));
        var d = el("dd");
        if (href) { var a = text("a", null, val); a.href = href; d.appendChild(a); } else d.textContent = val;
        dl.appendChild(d);
      }
      line("Имя", String(order.name || ""));
      line("Телефон", String(order.phone || ""), "tel:+" + phoneDigits(order.phone || ""));
      line("Связаться", viaText(order.via));
      if (order.comment) line("Комментарий", String(order.comment));
      if (order.consent) line("Согласие на обработку данных", order.consent.v ? "дано, редакция от " + order.consent.v : "дано");
      t.appendChild(dl);
      box.appendChild(t);
    });
  }

  // ---- корзина: свой экран #korzina (владелец 26.12.2026: «сделай нормальную корзину») ----
  // Слева товары с фото и количеством, справа заявка на все сразу. Цен нет.
  function goodsCount(n) { return n + " " + plural(n, "товар", "товара", "товаров"); }
  function cartChanged() { saveCart(); renderCart(); }
  // убрали товар или всё сразу: до следующего действия можно вернуть, как было
  function takeOut(say, at, left) {
    gone = { say: say, at: at, was: cart };
    cart = left;
    cartChanged();
    $("basket").querySelector(".basket__gone button").focus();
  }
  function goneNote(tag) {
    var n = el(tag, "basket__gone"), back = text("button", "btn btn--outline btn--mini", "Вернуть");
    n.setAttribute("role", "status");
    n.appendChild(text("span", null, gone.say));
    back.type = "button";
    back.addEventListener("click", function () { cart = gone.was; gone = null; cartChanged(); });
    n.appendChild(back);
    return n;
  }

  // количество: − поле +. Двери штуками, не меньше одной; метраж и рулоны можно не указывать, их посчитает менеджер
  function qtyBox(l, name) {
    var must = l.unit === "шт.", whole = l.unit !== "м²", box = el("div", "qty"), field = el("div", "qty__field");
    function step(label, say, by) {
      var b = text("button", null, label);
      b.type = "button";
      b.setAttribute("aria-label", say + ": " + name);
      b.addEventListener("click", function () { set((l.qty || 0) + by); });
      return b;
    }
    var less = step("−", "Меньше", -1), more = step("+", "Больше", 1), q = el("input"), unit = text("span", "qty__unit", "");
    q.type = "text"; q.inputMode = whole ? "numeric" : "decimal"; q.autocomplete = "off"; q.maxLength = 7; q.placeholder = "—";
    q.setAttribute("aria-label", "Количество, " + l.unit + ": " + name);
    field.appendChild(less); field.appendChild(q); field.appendChild(more);
    box.appendChild(field); box.appendChild(unit);
    if (!must) box.appendChild(text("small", "qty__note", "посчитает менеджер"));
    function read() {
      var v = parseFloat(q.value.replace(",", ".").replace(/[^\d.]/g, "")) || 0;
      return whole ? Math.round(v) : Math.round(v * 100) / 100;
    }
    function set(v, typing) {
      v = Math.min(9999, Math.round(v * 100) / 100);
      l.qty = v > 0 ? v : must ? 1 : null;
      if (!typing) q.value = l.qty ? qtyText(l.qty) : "";
      unit.textContent = unitText(l.unit, l.qty);
      less.disabled = must ? l.qty <= 1 : !l.qty;
      box.toggleAttribute("data-empty", !l.qty);
      saveCart();
    }
    q.addEventListener("input", function () { set(read(), true); });
    q.addEventListener("change", function () { set(read()); });
    set(l.qty || 0);
    return box;
  }

  function basketLine(l, i) {
    var item = ITEMS.filter(function (x) { return x.s === l.s && x.code === l.code; })[0];
    var at = item ? item.vars.map(function (x) { return x.code; }).indexOf(l.vcode) : -1, x = at < 0 ? null : item.vars[at];
    var name = lineName(l).replace(/, арт\. .*$/, "");
    // точка остаётся в конце строки, а не переезжает на следующую
    var sub = (x ? [cardWords(item, x).t] : []).concat(l.brand, x && x.a ? "арт. " + x.a : [], l.finish || []).join("\u00a0· ");
    var li = el("li", "basket__line"), pic = el(x ? "a" : "span", "basket__pic"), what = el("div", "basket__what"), nm = el("p", "basket__name");
    if (x) {
      // фото и название ведут к этой же модели на странице коллекции
      pic.href = "#" + l.s + "-" + l.code + "?v=" + encodeURIComponent(l.vcode);
      pic.tabIndex = -1;
      pic.setAttribute("aria-hidden", "true");
      pic.appendChild(photo("", item, at, "s", ""));
      var a = text("a", null, name);
      a.href = pic.href;
      nm.appendChild(a);
    } else nm.textContent = name;
    what.appendChild(nm);
    what.appendChild(text("p", "basket__sub", sub));
    var rm = text("button", "basket__x", "×");
    rm.type = "button";
    rm.setAttribute("aria-label", "Убрать из корзины: " + name);
    rm.addEventListener("click", function () { takeOut("Убрали: " + name, i, cart.filter(function (y) { return y !== l; })); });
    [pic, what, qtyBox(l, name), rm].forEach(function (n) { li.appendChild(n); });
    return li;
  }

  // список словами: отправить родным, во ВКонтакте или показать в салоне. На телефоне окно «Поделиться», на компьютере копия
  function shareButton() {
    var phone = !!navigator.share && matchMedia("(pointer: coarse)").matches;
    var b = text("button", "btn btn--outline", phone ? "Поделиться списком" : "Скопировать список");
    b.type = "button";
    b.addEventListener("click", function () {
      var list = cartText();
      if (phone) { navigator.share({ text: list }).catch(function () {}); return; }
      navigator.clipboard.writeText(list).then(function () { b.textContent = "Список скопирован"; }, function () { b.textContent = "Не скопировалось"; });
    });
    return b;
  }
  function cartText() {
    return ["Список из каталога салона «Портал»:"].concat(cart.map(function (l, i) { return i + 1 + ". " + lineText(l); })).join("\n");
  }

  function renderCart() {
    var box = $("basket"), n = cart.length;
    $("cartN").textContent = n || "";
    box.hidden = view !== "cart";
    box.textContent = "";
    if (view !== "cart") { cartDone = gone = null; return; }
    stopBar();
    box.classList.toggle("basket--one", !n);

    var main = el("div", "basket__main"), acts = el("div", "basket__acts"), more = text("a", n ? "btn btn--outline" : "btn", n ? "Добавить ещё" : "В каталог");
    more.href = "#katalog";
    box.appendChild(main);
    if (!n) {
      if (cartDone) main.appendChild(doneNote(cartDone));
      else {
        main.appendChild(text("h2", null, "В корзине пока пусто"));
        main.appendChild(text("p", "basket__lead", "Откройте коллекцию, выберите модель и нажмите «В корзину». Здесь соберётся список, и на всё сразу хватит одной заявки."));
        if (gone) main.appendChild(goneNote("p"));
      }
      acts.appendChild(more);
      main.appendChild(acts);
      return;
    }

    var head = el("div", "basket__head"), clear = text("button", "rail__reset", "Очистить корзину");
    head.appendChild(text("h2", null, goodsCount(n)));
    clear.type = "button";
    clear.addEventListener("click", function () { takeOut("Корзина очищена.", 0, []); });
    head.appendChild(clear);
    main.appendChild(head);
    var ul = el("ul", "basket__list");
    cart.forEach(function (l, i) { ul.appendChild(basketLine(l, i)); });
    if (gone) ul.insertBefore(goneNote("li"), ul.children[gone.at] || null);
    main.appendChild(ul);
    acts.appendChild(more);
    acts.appendChild(shareButton());
    main.appendChild(acts);

    var form = orderForm({
      key: "cart",
      lines: function () { return cart.map(function (l) { return Object.assign({}, l); }); },
      done: function (order) {
        cart = []; gone = null; cartDone = order;
        cartChanged();
        window.scrollTo(0, 0);
        $("basket").querySelector(".order--done").focus({ preventScroll: true });
      }
    });
    box.appendChild(form.el);
    var bar = askBar(form, [form.el]);
    bar.firstChild.textContent = goodsCount(n);
    box.appendChild(bar);
  }

  /*ADMIN*/
  function resetAll() { active = {}; renderAll(); }

  // Пустой раздел: счётчику, сортировке и фильтрам нечего отбирать, остаются список разделов и «Раздел наполняем».
  // Коллекция, добавленная в админке, раздел наполняет: renderAll вызывается снова, и всё возвращается.
  function renderEmpty() {
    $("browse").classList.toggle("layout--empty", view === "section" && !openId && !pool().length);
  }

  // ---- 3D-проект: страница лежит в cat.body.html, здесь её заявка, переходы к блокам и сравнение эскиза с комнатой ----
  var projDone = false;
  function renderProject() {
    var box = $("projForm");
    if (view !== "project") { if (!projDone) box.textContent = ""; return; }
    if (box.firstChild) return;
    box.appendChild(orderForm({
      key: "project", title: "Заявка на 3D-проект",
      lead: "Менеджер свяжется с вами, уточнит размеры и расскажет, как пойдёт работа над проектом.",
      note: "Комната и пожелания", hint: "Например: ванная 2,4 × 1,8 м, высота 2,6 м, нравится светлая плитка под камень",
      lines: function () { return [{ s: "project", brand: "Услуга салона", coll: "3D-проект", code: "3D-PROEKT", variant: "3D-проект комнаты", vcode: "", finish: "", unit: "", qty: null }]; },
      done: function (order, slot, again) {
        projDone = true;
        slot.textContent = "";
        var d = doneNote(order, function () { projDone = false; again(); });
        slot.appendChild(d);
        d.focus({ preventScroll: true });
        d.scrollIntoView({ block: "center" });
      }
    }).el);
  }
  [].forEach.call(document.querySelectorAll("[data-proj]"), function (b) {
    b.addEventListener("click", function () { $(b.getAttribute("data-proj")).scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
  });
  [].forEach.call(document.querySelectorAll(".cmp__range"), function (r) {
    r.addEventListener("input", function () { r.parentNode.style.setProperty("--v", r.value / 100); });
  });

  function renderAll() {
    renderCats();
    renderHead();
    renderEmpty();
    renderSort();
    renderFacets();
    renderChips();
    renderGrid();
    renderBrands();
    renderOverview();
    renderDetail();
    renderCart();
    renderInbox();
    renderAdmin();
    renderProject();
    syncHash();
  }

  // ---- the catalogue drop panel and the small-screen menu ----
  var navTop = $("navCat"), navCaret = $("navCaret"), drop = $("catmenu"), item = navCaret.closest(".nav__item");
  var wide = window.matchMedia("(min-width: 1181px)");
  var bar = $("topbar"), burger = $("burger");

  function setDrop(on) {
    navCaret.setAttribute("aria-expanded", on ? "true" : "false");
    drop.hidden = !on;
  }
  function setMenu(on) {
    bar.setAttribute("data-open", on ? "1" : "0");
    burger.setAttribute("aria-expanded", on ? "true" : "false");
  }

  // Вкладка ведёт в каталог. Разделы раскрываются наведением, а без мыши стрелкой рядом с ней.
  var over = false, shut = null;
  navTop.addEventListener("click", function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    setDrop(false); setMenu(false);
    go("katalog");
  });
  navCaret.addEventListener("click", function () { setDrop(over && wide.matches ? true : drop.hidden); });
  item.addEventListener("mouseenter", function () { over = true; clearTimeout(shut); if (wide.matches) setDrop(true); });
  item.addEventListener("mouseleave", function () {
    over = false;
    if (wide.matches) shut = setTimeout(function () { setDrop(false); }, 160);
  });
  document.addEventListener("click", function (ev) { if (!item.contains(ev.target)) setDrop(false); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") { setDrop(false); setMenu(false); } });
  burger.addEventListener("click", function () { setMenu(bar.getAttribute("data-open") !== "1"); });
  [].forEach.call(document.querySelectorAll(".nav a"), function (a) {
    a.addEventListener("click", function () { setMenu(false); setDrop(false); });
  });

  // ---- the filter rail folds away on a narrow screen ----
  var rail = $("rail"), railToggle = $("railtoggle");
  function syncRail() {
    if (wide.matches) { rail.hidden = false; railToggle.setAttribute("aria-expanded", "false"); return; }
    rail.hidden = railToggle.getAttribute("aria-expanded") !== "true";
  }
  railToggle.addEventListener("click", function () {
    railToggle.setAttribute("aria-expanded", railToggle.getAttribute("aria-expanded") === "true" ? "false" : "true");
    syncRail();
  });
  if (wide.addEventListener) wide.addEventListener("change", syncRail);

  $("reset").addEventListener("click", resetAll);
  $("sort").addEventListener("change", function () { sortBy = $("sort").value; renderGrid(); });
  // корзину поменяли в соседней вкладке
  window.addEventListener("storage", function (ev) { if (ev.key === "cart") { cart = readCart(); gone = null; renderCart(); choose(selected); } });
  $("crumbCat").addEventListener("click", function (ev) { ev.preventDefault(); go("katalog"); });
  $("crumbSec").addEventListener("click", function (ev) { ev.preventDefault(); go(current); });
  $("inboxLink").addEventListener("click", function (ev) { ev.preventDefault(); go("zayavki"); });
  $("adminLink").addEventListener("click", function (ev) { ev.preventDefault(); go("admin"); });

  // Высота шапки: от неё считаются липкая колонка фильтров, образец коллекции и отступ при прокрутке к форме.
  // Открытое меню на телефоне не в счёт: оно лежит поверх страницы.
  function measureBar() {
    if (bar.getAttribute("data-open") === "1") return;
    document.documentElement.style.setProperty("--bar-h", Math.round(bar.getBoundingClientRect().height) + "px");
  }
  if (window.ResizeObserver) new ResizeObserver(measureBar).observe(bar);
  measureBar();
  // шапка прилипла к верху: под ней появляется лёгкая тень
  var proto = document.querySelector(".protobar");
  if (proto && window.IntersectionObserver) {
    new IntersectionObserver(function (seen) { bar.setAttribute("data-stuck", seen[0].isIntersecting ? "0" : "1"); }).observe(proto);
  }

  // ---- поиск: коллекция или раздел с фильтрами открываются здесь же ----
  var seekApi = window.PortalSeek({
    load: function () { return { items: ITEMS, sections: SECTIONS, F: F, chips: {} }; },
    home: "#katalog",
    cuts: true,
    // модель, чья пачка ещё не загружена, пока показывает обложку коллекции
    thumb: function (it, vi) { return (vi >= 0 && srcOf(it, vi, "s")) || srcOf(it, it.cover || 0, "c"); },
    href: function (it) { return "#" + hashOf(it); },
    sectionHref: function (id) { return "#" + id; },
    pick: function (it, vi) {
      nextSel = vi >= 0 ? vi : null; backY = 0; backSec = null;
      setMenu(false); setDrop(false);
      go(hashOf(it));
    },
    cut: function (id, pick) {
      pendingActive = pick;
      setMenu(false); setDrop(false);
      go(id);
    }
  });
  // обложки коллекций нужны и сетке, и поиску: берём их сразу
  packDirs().forEach(function (d) { pack(d + "/covers").catch(function () {}); });
  // ссылки на согласие и политику в подвале открывают документ здесь же
  [].forEach.call(document.querySelectorAll("[data-doc]"), function (a) {
    a.addEventListener("click", function (ev) { ev.preventDefault(); openDoc(a.getAttribute("data-doc")); });
  });

  // Ссылки на рабочие материалы видит только владелец: у клиента по ссылке они открыли бы страницу входа.
  cap("user").then(function (u) { return u && u.isOwner ? u.isOwner() : false; }).then(function (own) {
    if (own) [].forEach.call(document.querySelectorAll("[data-owner]"), function (n) { n.hidden = false; });
  }, function () {});

  setMenu(false);
  setDrop(false);
  syncRail();
  lastHash = readHash();
  try { apply(lastHash); } finally { document.body.setAttribute("data-ready", "1"); }
  watchDesk();
  watchSite();
})();
