# -*- coding: utf-8 -*-
# python -I build_demo31.py <site31 dir> <glavnaya31.src.html> <out dir> [<media out dir>]   (run from the project folder)
# The client demo as a plain static site (GitHub Pages): index.html is the homepage, katalog.html the catalogue.
# Orders, the manager's screen and the admin screen work against PortalDemo, a store in the visitor's own browser.
import io, json, os, re, shutil, sys

SITE, HOME, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
# the packs of the factories kept out of the site (wallpaper, «at» in tools/build31.mjs) go here, for the repository portal-media;
# by default the folder media next to OUT (_build/media)
MEDIA = sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(os.path.abspath(OUT)), 'media')


# OUT is deleted whole before writing: never the project, a folder above it, the build it reads, one of the project's
# source folders or a folder inside one, nor any folder that holds sources or git (the door photos in web/ exist only
# on the owner's computer)
def within(a, b):
    a, b = os.path.normcase(os.path.realpath(a)), os.path.normcase(os.path.realpath(b))
    return a == b or a.startswith(b.rstrip(os.sep) + os.sep)


KEEP = ('r31', 'src31', 'web', 'tools', 'photos', '.git')
for o in (OUT, MEDIA):
    if (any(within(p, o) for p in ('.', SITE, HOME))
            or any(within(o, d) for d in KEEP)
            or any(os.path.exists(os.path.join(o, d)) for d in ('r31', 'src31', 'web', '.git'))
            or within(OUT, MEDIA) or within(MEDIA, OUT)):
        sys.exit('will not delete %s: it is the project, holds it or the build, or is part of it; '
                 'give the demo and the media folders of their own, e.g. _build/demo and _build/media' % o)

CAT = 'https://claude.ai/artifact/MTMYB5MvJyFsLYuVuPdNih'
R = lambda p: io.open(p, encoding='utf-8').read()
# The site's address: link previews (Open Graph) need absolute links. When the site moves to its own domain, change it here.
SITE_URL = 'https://cerberus-ded.github.io/portal-demo/'
OG_IMAGE = 'photos/og-portal-1200.jpg'     # 1200×630, the picture of a shared link in VK, MAX, Telegram

shim = R('src31/demo.js')
LINE = ('Демо-версия сайта салона «Портал». Попробуйте его и как покупатель, и как салон: оставьте заявку и откройте «Заявки менеджеру», '
        'добавьте акцию, работу или коллекцию в «Админке». Всё сохраняется только в этом браузере и никуда не отправляется.')
RESET = '<button type="button" class="protolink" data-demo-reset>Начать демо заново</button>'
# on a phone the bar folds into one line, «Демо-версия сайта» and a button that opens the rest (src31/demo.js remembers it)
SHORT = '<span class="modeline__short">Демо-версия сайта</span><span class="modeline__full">' + LINE + '</span>'
MORE = ('<button type="button" class="protomore" data-demo-more aria-expanded="false">'
        '<span class="protomore__open">Как попробовать</span><span class="protomore__shut">Свернуть</span></button>')
ICON = ('<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E'
        '%3Crect width=%2232%22 height=%2232%22 rx=%224%22 fill=%22%2314403b%22/%3E%3Ctext x=%2216%22 y=%2223%22 font-family=%22Georgia,serif%22 '
        'font-size=%2220%22 fill=%22%23ffffff%22 text-anchor=%22middle%22%3E%D0%9F%3C/text%3E%3C/svg%3E">')
EXTRA = '''<style>
button.protolink { background: transparent; font: inherit; font-size: var(--text-sm); font-weight: 600; cursor: pointer; }
button.protolink:hover { background: var(--color-ink); color: var(--color-paper); }
[data-demo-reset][data-armed] { background: var(--color-bad); border-color: var(--color-bad); color: var(--color-paper); }
.protomore, .modeline__short, .protomore__shut { display: none; }
@media (max-width: 720px) {
  :root:not([data-demo-open]) .modeline__full, :root:not([data-demo-open]) .protobar .protolink { display: none; }
  :root:not([data-demo-open]) .modeline__short { display: inline; }
  :root:not([data-demo-open]) .protobar__in { flex-wrap: nowrap; justify-content: space-between; padding-block: var(--space-xs); }
  :root:not([data-demo-open]) .modeline { flex: 0 1 auto; font-size: var(--text-xs); font-weight: 600; color: var(--color-ink); }
  .protomore {
    display: inline-flex; align-items: center; gap: var(--space-2xs); flex: 0 0 auto; min-height: 40px; padding: 0 var(--space-sm);
    background: transparent; color: var(--color-ink); border: var(--rule-bar) solid var(--color-rule); border-radius: var(--radius-ctl);
    font: inherit; font-size: var(--text-xs); font-weight: 600; white-space: nowrap; cursor: pointer;
  }
  .protomore::after { content: ""; width: 7px; height: 7px; border: solid currentColor; border-width: 0 1.6px 1.6px 0; transform: translateY(-2px) rotate(45deg); }
  :root[data-demo-open] .protomore::after { transform: translateY(2px) rotate(-135deg); }
  :root[data-demo-open] .protomore__open { display: none; }
  :root[data-demo-open] .protomore__shut { display: inline; }
}
.order--done .order__demo { font-size: var(--text-sm); padding: var(--space-sm) var(--space-md); background: var(--color-paper-2); border-left: 3px solid var(--color-accent); max-width: 70ch; }
</style>
'''

def page(src, path):
    i = src.index('<div class="protobar">')
    head, body = src[:i], src[i:]
    head = head.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
    top = ('<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n'
           '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
           '<meta name="robots" content="noindex, nofollow">\n' + ICON + '\n'
           '<meta property="og:url" content="' + SITE_URL + path + '">\n'
           '<meta property="og:image" content="' + SITE_URL + OG_IMAGE + '">\n'
           '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
           '<meta name="twitter:card" content="summary_large_image">\n')
    return top + head + EXTRA + '</head>\n<body>\n<script>\n' + shim + '</script>\n' + body + '\n</body>\n</html>\n'

def bar(s, links, what):
    s2, n = re.subn(r'<p class="modeline">[^<]*</p>', '<p class="modeline">' + SHORT + '</p>', s, count=1)
    if n != 1:
        sys.exit(what + ': no modeline')
    j = s2.index('</p>', s2.index('<p class="modeline">')) + 4
    k = s2.index('  </div>\n</div>', j)
    return s2[:j] + '\n    ' + MORE + s2[j:k] + links + '\n' + s2[k:]

# ---- the catalogue ----
cat = R(os.path.join(SITE, 'index.html')).replace('glavnaya.html', 'index.html')
cat, n = re.subn(r'\s*<a [^>]*data-owner[^>]*>[^<]*</a>', '', cat)
cat = page(bar(cat, '    ' + RESET, 'catalogue'), 'katalog.html')

# ---- the homepage: two photo sizes, links into katalog.html in the same tab ----
home = R(HOME).replace(CAT, 'katalog.html')
home, m = re.subn(r'\s*<a [^>]*data-owner[^>]*>[^<]*</a>', '', home)
home, m2 = re.subn(r'\s*<p data-owner[^>]*>.*?</p>', '', home)
home = page(bar(home, '    <a class="protolink" href="katalog.html#zayavki">Заявки менеджеру</a>\n    ' + RESET, 'homepage'), '')
if 'claude.ai' in home or 'claude.ai' in cat:
    sys.exit('a claude.ai address is left: ' + ('home' if 'claude.ai' in home else 'catalogue'))

for o in (OUT, MEDIA):
    if os.path.isdir(o):
        shutil.rmtree(o)
    os.makedirs(o)
io.open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8', newline='\n').write(home)
io.open(os.path.join(OUT, 'katalog.html'), 'w', encoding='utf-8', newline='\n').write(cat)

# ---- what the pages load: the door packs, the search data, the homepage photos in both sizes ----
# every factory folder of the build (the one with a covers.json); one whose collections say «at» goes to MEDIA instead
away = {str(i.get('pack', '')).split('/')[0] for i in json.load(io.open(os.path.join(SITE, 'x1', 'seek.json'), encoding='utf-8'))['items'] if i.get('at')}
for fab in sorted(d for d in os.listdir(SITE) if os.path.isfile(os.path.join(SITE, d, 'covers.json'))):
    shutil.copytree(os.path.join(SITE, fab), os.path.join(MEDIA if fab in away else OUT, fab))
io.open(os.path.join(MEDIA, '.nojekyll'), 'w').write('')
os.makedirs(os.path.join(OUT, 'x1'))
shutil.copyfile(os.path.join(SITE, 'x1', 'seek.json'), os.path.join(OUT, 'x1', 'seek.json'))
used = set(re.findall(r'photos/(k-[a-z-]+-\d+\.webp)', home))
os.makedirs(os.path.join(OUT, 'photos'))
for f in sorted(used):
    shutil.copyfile(os.path.join('photos', f), os.path.join(OUT, 'photos', f))
shutil.copyfile(OG_IMAGE, os.path.join(OUT, OG_IMAGE))
# what the catalogue shows beside the packs: the pictures of the section cards and the brands' logos (r31/santehnika.json)
for k in ('dveri', 'vhodnye', 'plitka', 'poly', 'oboi', 'santehnika'):   # the section cards of the catalogue
    shutil.copyfile(os.path.join(SITE, 'photos', f'k-{k}-640.webp'), os.path.join(OUT, 'photos', f'k-{k}-640.webp'))
for f in sorted(os.listdir(os.path.join(SITE, 'photos'))):               # the salon's logo; the room and its drawing on the page «3D-проект»
    if f == 'logo.svg' or f.startswith('k-proekt'):
        shutil.copyfile(os.path.join(SITE, 'photos', f), os.path.join(OUT, 'photos', f))
if os.path.isdir(os.path.join(SITE, 'photos', 'brands')):
    shutil.copytree(os.path.join(SITE, 'photos', 'brands'), os.path.join(OUT, 'photos', 'brands'))
# the fonts: files of the site itself (src31/base.css), not Google's
shutil.copytree(os.path.join(SITE, 'fonts'), os.path.join(OUT, 'fonts'))
if 'fonts.googleapis.com' in home or 'fonts.googleapis.com' in cat:
    sys.exit('a Google Fonts link is left')
io.open(os.path.join(OUT, '.nojekyll'), 'w').write('')
# README.md, CLAUDE.md and .claude/ live in the repository itself: the build does not write them
size = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
print('demo files', sum(len(fs) for _, _, fs in os.walk(OUT)), 'MB', round(size / 1e6, 1), 'photos', len(used), 'owner links removed', n, m + m2)
msize = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(MEDIA) for f in fs)
print('media (portal-media):', ', '.join(sorted(away)) or 'none', 'MB', round(msize / 1e6, 1))
