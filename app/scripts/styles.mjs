// Стили демо (src31/*.css) → src/lib/styles/generated/*.css. Вызывает scripts/import.mjs.
// Главная и каталог в демо — две отдельные страницы, и их правила спорят между собой (h1, .btn, .visit).
// Здесь страницы живут в одном приложении, поэтому правила главной действуют внутри .pg-home, каталога — внутри .pg-cat.
// :where() не добавляет веса: порядок и сила правил те же, что в демо.
import postcss from 'postcss';

const inKeyframes = (rule) => rule.parent.type === 'atrule' && /keyframes$/i.test(rule.parent.name);

/** правила одной страницы под её классом; map(selector) может вернуть свой селектор, null — правило не нужно */
function scoped(css, cls, map) {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (inKeyframes(rule)) return;
    const out = rule.selectors.map((s) => {
      const own = map(s);
      if (own !== undefined) return own;
      if (s === 'html') return `html:has(${cls})`;
      // общее для документа: переменные и состояние страницы (открытое окно, закреплённая кнопка)
      if (/^(:root|html|body)(?![\w-])/.test(s)) return s;
      return `:where(${cls}) ${s}`;
    }).filter(Boolean);
    if (out.length) rule.selectors = out;
    else rule.remove();
  });
  root.walkAtRules('media', (m) => { if (!m.nodes.length) m.remove(); });
  return root.toString();
}

export function styles({ base, home, catalog }) {
  const root = postcss.parse(base);
  // шрифты сайта подключает +layout.svelte из @fontsource: те же файлы, но с хешем в имени, их можно кэшировать навсегда
  root.walkAtRules('font-face', (f) => { f.remove(); });
  let body = 0;
  root.walkDecls('--font-body', (d) => { d.value = '"Golos Text Variable", ' + d.value; body++; });
  if (!body) throw new Error('import: в src31/base.css нет --font-body');
  return {
    base: root.toString(),
    // подвал и подсказки незаполненных реквизитов общие для всех страниц, берём их у главной
    home: scoped(home, '.pg-home', (s) => (/^\.foot|^mark\.legal-fill$/.test(s) ? s : undefined)),
    catalog: scoped(catalog, '.pg-cat', (s) => {
      if (/^\.foot|^mark\.legal-fill$/.test(s)) return null;
      // в демо каталог рисует скрипт, и до него страница спрятана; здесь она приходит готовой
      if (s.startsWith('body:not([data-ready])')) return null;
      // разделы в колонке фильтров здесь ссылки, а не кнопки
      if (s.startsWith('.cats button')) return ':where(.pg-cat) ' + s.replace('.cats button', '.cats :is(button, a)');
      return undefined;
    })
  };
}
