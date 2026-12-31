#!/usr/bin/env python3
"""Artiste du jour de la platine, recalculé depuis les pages statiques du site (même règle que index.html).
usage : daily_artist.py SITE_DIR YYYY-MM-DD   -> affiche {"name":..., "slug":...}
"""
import sys, os, re, html, json, datetime

SITE, DAY = sys.argv[1], sys.argv[2]
REV = {'ska': 'ska', 'rocksteady': 'rocksteady', 'early reggae': 'early', 'roots reggae': 'roots', 'dub': 'dub',
       'lovers rock': 'lovers', 'deejay / toasting': 'deejay', 'dancehall': 'dancehall', 'ragga': 'ragga',
       'reggae fusion': 'fusion', 'seggae': 'seggae', 'dub poetry': 'poetry', '2-tone': 'twotone',
       'skinhead reggae': 'skinhead', 'nyabinghi': 'nyabinghi'}
FAM = {'ska': 'ska', 'rocksteady': 'ska', 'early': 'ska', 'twotone': 'ska', 'skinhead': 'ska', 'roots': 'roots',
       'nyabinghi': 'roots', 'dub': 'dub', 'poetry': 'dub', 'lovers': 'lovers', 'deejay': 'dancehall',
       'dancehall': 'dancehall', 'ragga': 'dancehall', 'fusion': 'fusion', 'seggae': 'roots'}
FAMS = ['roots', 'dancehall', 'ska', 'dub', 'lovers', 'fusion']
SKIP, EPOCH = 1, datetime.date(2026, 12, 28)

def rr_hash(s):
    h = 2166136261
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8); h = (h * 16777619) & 0xFFFFFFFF
    return h

def tx(s): return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()

arts = []
for slug in os.listdir(os.path.join(SITE, 'a')):
    p = os.path.join(SITE, 'a', slug, 'index.html')
    if not os.path.isfile(p): continue
    h = open(p, encoding='utf-8').read()
    if 'youtube-nocookie.com/embed/' not in h: continue
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', h, re.S)
    name = None
    if m:
        try: name = json.loads(m.group(1).replace('<\\/', '</')).get('name')
        except Exception: pass
    if not name: name = re.sub(r'^\d{4}\s*', '', tx(re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S).group(1)))
    g = re.search(r'<dt>Genres</dt>\s*<dd>(.*?)</dd>', h, re.S)
    g0 = REV.get(tx(g.group(1)).split(', ')[0], 'roots') if g else 'roots'
    arts.append({'name': name, 'slug': slug, 'fam': FAM.get(g0, 'roots')})

groups = {f: [] for f in FAMS}
for a in arts: groups[a['fam']].append(a)
def locale_key(n): return n  # départage rare (hash identique)
for f in FAMS: groups[f].sort(key=lambda a: (rr_hash('jour:' + a['name']), locale_key(a['name'])))
seq, r = [], 0
while True:
    left = False
    for f in FAMS:
        if r < len(groups[f]): seq.append(groups[f][r]); left = True
    if not left: break
    r += 1

if DAY == '--seq':
    print('\n'.join(a['name'] for a in seq)); sys.exit()
d = datetime.date.fromisoformat(DAY)
i = ((d - EPOCH).days + SKIP) % len(seq)
print(json.dumps({'name': seq[i]['name'], 'slug': seq[i]['slug'], 'index': i, 'total': len(seq)}, ensure_ascii=False))
