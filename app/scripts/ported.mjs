// Что в Svelte-версии перенесено из демо руками: разметка главной, страницы каталога, калькулятор, поиск.
// Данные, фото и стили scripts/import.mjs берёт из демо сам, а эти файлы при изменении нужно перенести ещё раз.
// ported.json помнит, какую редакцию каждого файла перенесли; поменялся файл — сборка об этом скажет.
//   node scripts/ported.mjs          показать, что поменялось
//   node scripts/ported.mjs --save   перенесли: запомнить нынешнюю редакцию
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const LIST = join(HERE, 'ported.json');
const FILES = {
  'r31/home.body.html': 'src/routes/+page.svelte, Topbar.svelte, Foot.svelte, PhotoReports.svelte',
  'r31/home.head.html': 'src/routes/+page.svelte (title, description, разметка салона)',
  'r31/cat.body.html': 'Topbar.svelte, src/routes/katalog/',
  'r31/cat.js': 'src/routes/katalog/, korzina/, zayavki/, src/lib/components/',
  'src31/calc.js': 'src/lib/calc.ts, Calc.svelte',
  'src31/seek.js': 'src/lib/seek/seek.js',
  'src31/cookies.js': 'src/lib/cookies.svelte.ts, CookieBar.svelte'
};
const sum = (root, f) => createHash('sha256').update(readFileSync(join(root, f), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);

/** файлы демо, которые поменялись после переноса: [файл, куда переносить] */
export function changed(root) {
  const was = JSON.parse(readFileSync(LIST, 'utf8'));
  return Object.entries(FILES).filter(([f]) => sum(root, f) !== was[f]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const root = resolve(HERE, '../..');
  if (process.argv.includes('--save')) {
    writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.keys(FILES).map((f) => [f, sum(root, f)])), null, 2) + '\n');
    console.log('ported: запомнили нынешнюю редакцию');
  } else {
    const list = changed(root);
    console.log(list.length ? list.map(([f, to]) => f + ' → ' + to).join('\n') : 'ported: всё перенесено');
  }
}
