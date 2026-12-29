#!/usr/bin/env python3
"""Génère une page par artiste (a/<slug>/), une image de partage par artiste (og/<slug>.jpg),
l'index A-Z (a/index.html), sitemap.xml, robots.txt et 404.html.
Les données viennent de Supabase (lecture publique) + la liste de base intégrée à index.html.
Usage : python3 tools/build_pages.py [--data fichier.json] [--no-images]
"""
import os, re, sys, json, html, hashlib, math, unicodedata, shutil, datetime, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'tools', 'fonts')
SITE = 'https://metaal-code.github.io/repertoire-reggae/'
SB = 'https://rbegvatxwehzkiuwrjpx.supabase.co/rest/v1/site_data?select=key,value&key=in.(extra,config)'
SBKEY = 'sb_publishable_HS826C4typisKX_efKgr6g_NhxkaLDB'
GEN = {'ska': 'ska', 'rocksteady': 'rocksteady', 'early': 'early reggae', 'roots': 'roots reggae', 'dub': 'dub',
       'lovers': 'lovers rock', 'deejay': 'deejay / toasting', 'dancehall': 'dancehall', 'ragga': 'ragga',
       'fusion': 'reggae fusion', 'seggae': 'seggae', 'poetry': 'dub poetry', 'twotone': '2-tone', 'skinhead': 'skinhead reggae',
       'nyabinghi': 'nyabinghi'}
REV = {v: k for k, v in GEN.items()}
E = lambda s: html.escape(str(s if s is not None else ''), quote=True)


def norm(s):
    s = unicodedata.normalize('NFKD', str(s or ''))
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    s = re.sub(r'^the\s+', '', s)
    return re.sub(r'[^a-z0-9]', '', s)


def slugify(s):
    s = unicodedata.normalize('NFD', str(s or ''))
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


# ---------- données ----------
def page_parts():
    h = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    seed = re.search(r'const SEED=`(.*?)`\.split', h, re.S).group(1)
    ccsrc = re.search(r'const CC=\{(.*?)\};', h, re.S).group(1)
    cc = {m[0]: (m[1] or m[2]) for m in re.findall(r"""(\b[A-Z]{2}):(?:'([^']*)'|"([^"]*)")""", ccsrc)}
    wiki = json.loads(re.search(r'const WIKI=(\{.*?\});\n', h, re.S).group(1))
    cfg = json.loads(re.search(r'<script id="config" type="application/json">(.*?)</script>', h, re.S).group(1) or '{}')
    return seed, cc, wiki, cfg


def country(c, cc):
    c = str(c or '').strip()
    if re.fullmatch(r'[A-Za-z]{2}', c) and c.upper() in cc:
        return cc[c.upper()]
    return c[:60] or None


def load(data_file=None):
    seed, cc, wiki, cfg = page_parts()
    if data_file:
        d = json.load(open(data_file, encoding='utf-8'))
        extra, cfg = d['extra'], d.get('config', cfg)
    else:
        req = urllib.request.Request(SB, headers={'apikey': SBKEY, 'Authorization': 'Bearer ' + SBKEY})
        rows = json.load(urllib.request.urlopen(req, timeout=60))
        m = {r['key']: r['value'] for r in rows}
        extra, cfg = m['extra'], m.get('config') or cfg
    hidden = set(cfg.get('hidden') or [])
    base = []
    for l in seed.split('\n'):
        p = l.split('|')
        if len(p) < 5: continue
        base.append({'name': p[0], 'year': int(p[1]) if p[1].isdigit() else 0, 'country': country(p[2], cc),
                     'genres': p[3].split(','), 'type': p[4]})
    arts = [a for a in base if norm(a['name']) not in hidden]
    for a in extra:
        a = dict(a)
        a['country'] = country(a.get('country'), cc)
        a['genres'] = [REV.get(g, g) for g in (a.get('genres') or [])]
        try: a['year'] = int(a.get('year') or 0)
        except Exception: a['year'] = 0
        arts.append(a)
    arts = [a for a in arts if str(a.get('name') or '').strip()]
    if len(arts) < int(os.environ.get("RR_MIN", "500")):
        raise SystemExit('Trop peu d’artistes (%d) : génération annulée' % len(arts))
    seen = {}
    for a in arts:
        s = slugify(a['name']) or 'artiste-' + hashlib.md5(a['name'].encode()).hexdigest()[:6]
        k = s; n = 2
        while k in seen: k = f'{s}-{n}'; n += 1
        seen[k] = 1; a['slug'] = k
        w = a.get('wiki') or wiki.get(a['name'])
        a['wikiurl'] = None
        if w:
            if str(w).startswith('https://'): a['wikiurl'] = w
            elif '|' in w:
                l, t = w.split('|', 1)
                a['wikiurl'] = f'https://{l}.wikipedia.org/wiki/' + urllib.parse.quote(t.replace(' ', '_'), safe='/')
    return arts


import urllib.parse


def ytid(u):
    m = re.search(r'(?:youtu\.be/|youtube(?:-nocookie)?\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|live/))([\w-]{11})', str(u or ''))
    return m.group(1) if m else None


def glabel(g): return GEN.get(g, g)


def kind(a): return 'Groupe' if a.get('type') == 'G' else 'Artiste solo' if a.get('type') == 'P' else 'Artiste'


# ---------- texte ----------
def bio_blocks(t):
    return [b.strip() for b in re.split(r'\n\s*\n', str(t or '').replace('\r', '')) if b.strip()]


def bio_html(t):
    out = []
    for i, b in enumerate(bio_blocks(t)):
        lines = b.split('\n')
        if re.match(r'^contact\s*:', b, re.I): continue
        if i == 0 and all('•' in l for l in lines):
            out.append('<p class="tagl">' + '<br>'.join(E(l) for l in lines) + '</p>'); continue
        items = [l for l in lines if re.match(r'^\s*[-•]\s+', l)]
        if items:
            head = [l for l in lines if not re.match(r'^\s*[-•]\s+', l)]
            if head: out.append('<p>' + E(' '.join(head)) + '</p>')
            out.append('<ul>' + ''.join('<li>' + E(re.sub(r'^\s*[-•]\s+', '', l)) + '</li>' for l in items) + '</ul>')
        else:
            out.append('<p>' + E(' '.join(lines)) + '</p>')
    return ''.join(out)


def description(a):
    for i, b in enumerate(bio_blocks(a.get('bio'))):
        lines = b.split('\n')
        if i == 0 and all('•' in l for l in lines): continue
        if re.match(r'^contact\s*:', b, re.I): continue
        t = ' '.join(lines)
        if len(t) > 155:
            t = t[:152].rsplit(' ', 1)[0].rstrip(',;:') + '…'
        return t
    g = ', '.join(glabel(x) for x in a.get('genres') or [])
    t = f"{a['name']} : {kind(a).lower()} reggae"
    if a.get('country'): t += f" ({a['country']})"
    if a.get('year'): t += f", actif depuis {a['year']}"
    if g: t += f" · {g}"
    return t + '. Fiche, vidéo et liens d’écoute.'


def similar(a, arts, k=6):
    G = set(a.get('genres') or [])
    sc = []
    for b in arts:
        if b is a: continue
        s = len(G & set(b.get('genres') or [])) * 3 + (2 if b.get('country') and b.get('country') == a.get('country') else 0)
        if a.get('year') and b.get('year'): s -= abs(a['year'] - b['year']) / 6
        if ytid(b.get('video')): s += .5
        sc.append((-s, b['name'], b))
    sc.sort(key=lambda x: (x[0], x[1]))
    return [x[2] for x in sc[:k]]


def links(a):
    q = urllib.parse.quote(a['name']); qr = urllib.parse.quote(a['name'] + ' reggae')
    off = set(a.get('noLinks') or [])
    if isinstance(a.get('customLinks'), list) and a['customLinks']:
        return [(l.get('n') or 'Lien', l['u']) for l in a['customLinks'] if str(l.get('u', '')).startswith('https://')]
    L = [('YouTube', 'https://www.youtube.com/results?search_query=' + qr), ('Spotify', 'https://open.spotify.com/search/' + q),
         ('Deezer', 'https://www.deezer.com/search/' + q)]
    if a.get('wikiurl'): L.append(('Wikipédia', a['wikiurl']))
    L.append(('Discogs', 'https://www.discogs.com/search/?type=artist&q=' + q))
    return [x for x in L if x[0] not in off]


# ---------- gabarits ----------
FONTLINK = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
            '<link href="https://fonts.googleapis.com/css2?family=Anton&family=Work+Sans:wght@400;600&display=swap" rel="stylesheet">')
CSS = """:root{--bg:#14110d;--ink:#f3ede2;--mut:#b5a993;--card:#1e1a15;--line:#3a332a;--gold:#f2b705;--red:#dc2a3f;--green:#20a256}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 "Work Sans",system-ui,sans-serif}
a{color:var(--gold)}.stripe{height:6px;background:linear-gradient(90deg,var(--red) 0 33.3%,var(--gold) 0 66.6%,var(--green) 0)}
.wrap{max-width:860px;margin:0 auto;padding:18px 18px 60px}header{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.home{font:400 22px/1 Anton,sans-serif;text-decoration:none;color:var(--ink);letter-spacing:.02em}.home b{color:var(--red);font-weight:400}.home i{color:var(--gold);font-style:normal}
nav.crumb{font-size:13px;color:var(--mut);margin:18px 0 4px}nav.crumb a{color:var(--mut)}
.yr{font:400 54px/1 Anton,sans-serif;color:var(--gold);margin-top:10px}h1{font:400 clamp(38px,8vw,64px)/1.05 Anton,sans-serif;margin:4px 0 14px;letter-spacing:.01em}
.facts{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;margin:0 0 18px;font-size:15px}.facts dt{color:var(--mut)}.facts dd{margin:0}
.btn{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 15px "Work Sans",sans-serif;text-decoration:none;cursor:pointer}
.btn.pri{background:var(--gold);color:#111;border-color:transparent}.acts{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 24px}
.vid{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000;margin:0 0 24px}.vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
h2{font:400 26px/1.1 Anton,sans-serif;margin:30px 0 10px;letter-spacing:.02em}.tagl{color:var(--gold);font-weight:600;font-size:14px}
.links{display:flex;flex-wrap:wrap;gap:8px}.links a{padding:8px 14px;border-radius:99px;background:var(--card);border:1px solid var(--line);text-decoration:none;color:var(--ink);font-size:14px}
.sim{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;padding:0;list-style:none}
.sim a{display:block;padding:12px 14px;border-radius:12px;background:var(--card);border:1px solid var(--line);text-decoration:none;color:var(--ink)}
.sim b{display:block;font-size:16px}.sim small{color:var(--mut)}footer{margin-top:40px;font-size:13px;color:var(--mut);border-top:1px solid var(--line);padding-top:14px}
.az{columns:3 220px;font-size:15px}.az a{color:var(--ink);text-decoration:none}.az a:hover{color:var(--gold)}.az h3{font:400 22px Anton,sans-serif;color:var(--gold);margin:14px 0 4px;break-after:avoid}
.az p{margin:2px 0}"""
HEADER = ('<div class="stripe"></div><div class="wrap"><header><a class="home" href="{root}"><b>Répertoire</b> <i>Reggae</i> · 1950 → aujourd\'hui</a>'
          '<a class="btn" href="{root}">Tout le répertoire</a></header>')
FOOT = ('<footer>Répertoire Reggae · 1950 → aujourd\'hui — un projet de Metaal-Liquide · gratuit et sans pub · '
        '<a href="{root}a/">Tous les artistes de A à Z</a></footer></div>')


def head(title, desc, url, img, extra=''):
    return f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{E(url)}">
<meta property="og:type" content="profile"><meta property="og:site_name" content="Répertoire Reggae"><meta property="og:locale" content="fr_FR">
<meta property="og:url" content="{E(url)}"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{E(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{E(title)}"><meta name="twitter:description" content="{E(desc)}"><meta name="twitter:image" content="{E(img)}">
<link rel="icon" href="{SITE}favicon.svg" type="image/svg+xml"><link rel="icon" href="{SITE}favicon-48.png" sizes="48x48" type="image/png"><link rel="apple-touch-icon" href="{SITE}apple-touch-icon.png">
<meta name="theme-color" content="#14110d"><link rel="manifest" href="{SITE}manifest.webmanifest">{FONTLINK}<style>{CSS}</style>{extra}</head><body>"""


def artist_page(a, arts):
    url = f"{SITE}a/{a['slug']}/"
    gl = ', '.join(glabel(g) for g in a.get('genres') or [])
    title = f"{a['name']} · {gl or 'reggae'}" + (f" · {a['country']}" if a.get('country') else '') + ' | Répertoire Reggae'
    desc = description(a)
    img = f"{SITE}og/{a['slug']}.jpg"
    ld = {'@context': 'https://schema.org', '@type': 'MusicGroup' if a.get('type') == 'G' else 'Person', 'name': a['name'], 'url': url,
          'description': desc}
    if gl: ld['genre' if a.get('type') == 'G' else 'knowsAbout'] = [glabel(g) for g in a.get('genres') or []]
    if a.get('wikiurl'): ld['sameAs'] = [a['wikiurl']]
    if a.get('type') == 'G' and a.get('year'): ld['foundingDate'] = str(a['year'])
    crumbs = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Répertoire Reggae', 'item': SITE},
        {'@type': 'ListItem', 'position': 2, 'name': 'Artistes', 'item': SITE + 'a/'},
        {'@type': 'ListItem', 'position': 3, 'name': a['name'], 'item': url}]}
    extra = ('<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>'
             '<script type="application/ld+json">' + json.dumps(crumbs, ensure_ascii=False).replace('</', '<\\/') + '</script>')
    yid = ytid(a.get('video'))
    root = '../../'
    o = [head(title, desc, url, img, extra), HEADER.format(root=root),
         f'<nav class="crumb"><a href="{root}">Accueil</a> › <a href="{root}a/">Artistes</a> › {E(a["name"])}</nav>',
         f'<div class="yr">{a["year"] if a.get("year") else ""}</div><h1>{E(a["name"])}</h1><dl class="facts">',
         f'<dt>Pays</dt><dd>{E(a.get("country") or "inconnu")}</dd><dt>Type</dt><dd>{kind(a)}</dd>']
    if gl: o.append(f'<dt>Genres</dt><dd>{E(gl)}</dd>')
    if a.get('year'): o.append(f'<dt>Début</dt><dd>{"vers " if a.get("est") else ""}{a["year"]}</dd>')
    if a.get('note'): o.append(f'<dt>Repère</dt><dd>{E(a["note"])}</dd>')
    o.append('</dl>')
    o.append(f'<div class="acts"><a class="btn pri" href="{root}#a={E(a["slug"])}">Voir dans le répertoire</a>'
             f'<button class="btn" id="share" type="button">🔗 Partager</button></div>')
    if yid:
        o.append(f'<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/{yid}?rel=0" title="Vidéo — {E(a["name"])}" loading="lazy" '
                 'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" '
                 'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>')
    if a.get('bio'): o.append('<h2>Biographie</h2>' + bio_html(a['bio']))
    o.append('<h2>Écouter</h2><div class="links">' + ''.join(f'<a href="{E(u)}" target="_blank" rel="noopener">{E(n)}</a>' for n, u in links(a)) + '</div>')
    sim = similar(a, arts)
    if sim:
        o.append('<h2>Artistes proches</h2><ul class="sim">' + ''.join(
            f'<li><a href="{root}a/{E(b["slug"])}/"><b>{E(b["name"])}</b><small>{E(b.get("country") or "")}'
            f'{" · " + str(b["year"]) if b.get("year") else ""} · {E(", ".join(glabel(g) for g in (b.get("genres") or [])[:2]))}</small></a></li>'
            for b in sim) + '</ul>')
    o.append(FOOT.format(root=root))
    o.append("""<script>document.getElementById('share').onclick=function(){var u=location.href.split('#')[0],t=document.title;
if(navigator.share){navigator.share({title:t,url:u}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){alert('Lien copié ✓')})}else{prompt('Lien :',u)}};</script></body></html>""")
    return ''.join(o)


def az_page(arts):
    groups = {}
    for a in sorted(arts, key=lambda x: norm(x['name']) or x['name']):
        k = (norm(a['name'])[:1] or '#').upper()
        if not k.isalpha(): k = '#'
        groups.setdefault(k, []).append(a)
    title = f'Tous les artistes de A à Z ({len(arts)}) | Répertoire Reggae'
    desc = f'Les {len(arts)} artistes et groupes du Répertoire Reggae, de 1950 à aujourd’hui : ska, rocksteady, roots, dub, lovers rock, dancehall…'
    root = '../'
    o = [head(title, desc, SITE + 'a/', SITE + 'og-image.png'), HEADER.format(root=root),
         f'<nav class="crumb"><a href="{root}">Accueil</a> › Artistes</nav><h1>Artistes de A à Z</h1>',
         '<p>' + ' · '.join(f'<a href="#l-{k}">{k}</a>' for k in groups) + '</p><div class="az">']
    for k, L in groups.items():
        o.append(f'<h3 id="l-{k}">{k}</h3>' + ''.join(f'<p><a href="{E(a["slug"])}/">{E(a["name"])}</a></p>' for a in L))
    o.append('</div>' + FOOT.format(root=root) + '</body></html>')
    return ''.join(o)


# ---------- images ----------
_fc = {}


def fonts(kind_, size):
    from PIL import ImageFont
    files = {'anton': ['anton-latin.ttf', 'anton-latinext.ttf', 'DejaVuSans-Bold.ttf'],
             'ws4': ['ws400-latin.ttf', 'ws400-latinext.ttf', 'DejaVuSans.ttf'],
             'ws6': ['ws600-latin.ttf', 'ws600-latinext.ttf', 'DejaVuSans-Bold.ttf']}[kind_]
    k = (kind_, size)
    if k not in _fc:
        from fontTools.ttLib import TTFont
        L = []
        for f in files:
            p = os.path.join(FONTS, f)
            L.append((ImageFont.truetype(p, size), set(TTFont(p).getBestCmap().keys())))
        _fc[k] = L
    return _fc[k]


def runs(text, fl):
    out = []
    for ch in text:
        f = next((f for f, cm in fl if ord(ch) in cm or ch == ' '), fl[-1][0])
        if out and out[-1][0] is f: out[-1][1] += ch
        else: out.append([f, ch])
    return out


def tw(d, text, fl): return sum(d.textlength(s, font=f) for f, s in runs(text, fl))


def draw_text(d, xy, text, fl, fill):
    x, y = xy
    for f, s in runs(text, fl):
        d.text((x, y), s, font=f, fill=fill); x += d.textlength(s, font=f)


def wrap(d, text, fl, maxw, maxlines):
    words = text.split(); lines = ['']
    for w in words:
        t = (lines[-1] + ' ' + w).strip()
        if tw(d, t, fl) <= maxw or not lines[-1]: lines[-1] = t
        else: lines.append(w)
    return lines if len(lines) <= maxlines else None


_bgcache = {}


def background():
    if 'bg' in _bgcache: return _bgcache['bg'].copy()
    from PIL import Image, ImageDraw
    W, H, S = 1200, 630, 2
    im = Image.new('RGB', (W * S, H * S), '#14110d'); d = ImageDraw.Draw(im)
    for i, c in enumerate(['#dc2a3f', '#f2b705', '#20a256']):
        d.rectangle([i * W * S // 3, 0, (i + 1) * W * S // 3, 14 * S], fill=c)
    cx, cy, R = 1090 * S, 470 * S, 330 * S
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill='#0b0a08')
    for r in range(int(R * .95), int(R * .4), -26 * S):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline='#1c1915', width=S)
    rl = int(R * .3)
    for a0, c in [(-90, '#dc2a3f'), (30, '#f2b705'), (150, '#20a256')]:
        d.pieslice([cx - rl, cy - rl, cx + rl, cy + rl], a0, a0 + 120, fill=c)
    rh = int(R * .04); d.ellipse([cx - rh, cy - rh, cx + rh, cy + rh], fill='#0b0a08')
    im = im.resize((W, H), Image.LANCZOS)
    _bgcache['bg'] = im
    return im.copy()


def rr_hash(name):
    h = 2166136261
    for ch in name:
        for cu in (ch.encode('utf-16-le')[i:i+2] for i in range(0, len(ch.encode('utf-16-le')), 2)):
            h ^= int.from_bytes(cu, 'little'); h = (h * 16777619) & 0xFFFFFFFF
    return h


def rr_rand(seed):
    st = [seed & 0xFFFFFFFF]
    def imul(x, y): return (x * y) & 0xFFFFFFFF
    def r():
        st[0] = (st[0] + 0x6D2B79F5) & 0xFFFFFFFF; a = st[0]
        t = imul(a ^ (a >> 15), 1 | a)
        t = ((t + imul(t ^ (t >> 7), 61 | t)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return r


def wave_bars(name, n):
    r = rr_rand(rr_hash(name)); ph = [r() * 6.283 for _ in range(4)]; fr = [.05 + r() * .35 for _ in range(4)]; out = []
    for i in range(n):
        v = sum(math.sin(i * fr[k] + ph[k]) for k in range(4))
        out.append(min(1, abs(v / 4) * .8 + r() * .2 + .08))
    return out


def og_image(a, path):
    from PIL import Image, ImageDraw
    W, H, S = 1200, 630, 2
    im = Image.new('RGB', (W * S, H * S), '#14110c'); d = ImageDraw.Draw(im)
    for i, c in enumerate(['#d7263d', '#f2b705', '#1f9d55']):
        d.rectangle([i * W * S // 3, 0, (i + 1) * W * S // 3, 12 * S], fill=c)
    n = 28; bars = wave_bars(a['name'], n); x0, x1, cy, hmax = 70, 1130, 215, 250
    st = (x1 - x0) / n; bw = st * .62; cols = ['#d7263d', '#f2b705', '#1f9d55']
    for i, v in enumerate(bars):
        h = max(10, v * hmax); x = x0 + i * st
        d.rounded_rectangle([x * S, (cy - h / 2) * S, (x + bw) * S, (cy + h / 2) * S], radius=int(bw * S / 2), fill=cols[min(2, int(i / n * 3))])
    im = im.resize((W, H), Image.LANCZOS); d = ImageDraw.Draw(im)
    name = a['name']; fl = None
    for size in (104, 92, 80, 70, 60, 52, 44):
        fl = fonts('anton', size)
        if tw(d, name, fl) <= 1060: break
    if tw(d, name, fl) > 1060:
        while len(name) > 4 and tw(d, name + '…', fl) > 1060: name = name[:-1]
        name += '…'
    draw_text(d, (70, 375), name, fl, '#f3ecd9')
    meta = ' · '.join(x for x in [a.get('country'), ('depuis ' + str(a['year'])) if a.get('year') else None, ', '.join(glabel(g) for g in (a.get('genres') or [])[:2])] if x)
    draw_text(d, (72, 505), meta, fonts('ws6', 32), '#f2b705')
    draw_text(d, (72, 562), 'Répertoire Reggae · metaal-code.github.io/repertoire-reggae', fonts('ws4', 24), '#a99d86')
    im.save(path, 'JPEG', quality=80, optimize=True, progressive=False)


# ---------- écriture ----------
def write_if_changed(path, data):
    b = data.encode('utf-8') if isinstance(data, str) else data
    try:
        if open(path, 'rb').read() == b: return False
    except FileNotFoundError: pass
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'wb').write(b); return True


def main():
    args = sys.argv[1:]
    data = args[args.index('--data') + 1] if '--data' in args else None
    imgs = '--no-images' not in args
    arts = load(data)
    adir, odir = os.path.join(ROOT, 'a'), os.path.join(ROOT, 'og')
    os.makedirs(adir, exist_ok=True); os.makedirs(odir, exist_ok=True)
    slugs = {a['slug'] for a in arts}
    n_html = n_img = 0
    for a in arts:
        n_html += write_if_changed(os.path.join(adir, a['slug'], 'index.html'), artist_page(a, arts))
        if imgs:
            sig = hashlib.sha1(json.dumps([a['name'], a.get('country'), a.get('year'), a.get('type'), a.get('genres'), 5], ensure_ascii=False).encode()).hexdigest()[:12]
            p = os.path.join(odir, a['slug'] + '.jpg'); sp = os.path.join(odir, '.sig', a['slug'])
            try: old = open(sp).read()
            except FileNotFoundError: old = ''
            if old != sig or not os.path.exists(p):
                og_image(a, p); write_if_changed(sp, sig); n_img += 1
    # nettoyage des artistes retirés
    removed = 0
    for s in os.listdir(adir):
        if os.path.isdir(os.path.join(adir, s)) and s not in slugs:
            shutil.rmtree(os.path.join(adir, s)); removed += 1
    for f in os.listdir(odir):
        if f.endswith('.jpg') and f[:-4] not in slugs:
            os.remove(os.path.join(odir, f))
            try: os.remove(os.path.join(odir, '.sig', f[:-4]))
            except FileNotFoundError: pass
    write_if_changed(os.path.join(adir, 'index.html'), az_page(arts))
    today = datetime.date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          f'<url><loc>{SITE}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>',
          f'<url><loc>{SITE}a/</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>']
    sm += [f'<url><loc>{SITE}a/{a["slug"]}/</loc></url>' for a in sorted(arts, key=lambda x: x['slug'])]
    sm.append('</urlset>')
    write_if_changed(os.path.join(ROOT, 'sitemap.xml'), '\n'.join(sm) + '\n')
    write_if_changed(os.path.join(ROOT, 'robots.txt'), f'User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n')
    write_if_changed(os.path.join(ROOT, '404.html'), """<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page introuvable | Répertoire Reggae</title><meta name="robots" content="noindex"><script>
(function(){var m=location.pathname.match(/\\/repertoire-reggae\\/a\\/([^\\/]+)\\/?$/);if(m)location.replace('/repertoire-reggae/#a='+m[1]);})();
</script><style>body{background:#14110d;color:#f3ede2;font:18px system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;text-align:center}a{color:#f2b705}</style></head>
<body><p>Cette page n'existe pas (ou plus).<br><a href="/repertoire-reggae/">Retour au Répertoire Reggae</a></p></body></html>
""")
    print(f'{len(arts)} artistes · pages modifiées : {n_html} · images refaites : {n_img} · retirés : {removed}')


if __name__ == '__main__':
    main()
