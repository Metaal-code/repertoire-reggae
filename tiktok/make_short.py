#!/usr/bin/env python3
"""Short TikTok quotidien du Répertoire Reggae.
usage : make_short.py SITE_DIR SLUG YYYY-MM-DD OUT_DIR
Le site doit être servi sur http://127.0.0.1:8765 (python3 -m http.server 8765 dans SITE_DIR).
Produit OUT_DIR/short.mp4 et OUT_DIR/legende.txt
"""
import sys, os, re, html, json, subprocess, datetime, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SITE, SLUG, DAY, OUT = sys.argv[1:5]
HERE = os.path.dirname(os.path.abspath(__file__))
F = os.path.join(SITE, 'tools', 'fonts')
W, H, FPS = 1080, 1920, 30
RED, YEL, GRN, INK, BG = (215, 38, 61), (242, 183, 5), (31, 157, 85), (243, 236, 217), (20, 17, 12)
os.makedirs(OUT, exist_ok=True)
def font(n, s): return ImageFont.truetype(os.path.join(F, n), s)
ANTON = lambda s: font('anton-latin.ttf', s)
WS = lambda s: font('ws600-latin.ttf', s)
WSR = lambda s: font('ws400-latin.ttf', s)

# ---------- données de la fiche ----------
h = open(os.path.join(SITE, 'a', SLUG, 'index.html'), encoding='utf-8').read()
def tx(s): return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()
name = tx(re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S).group(1))
name = re.sub(r'^\d{4}\s*', '', name).strip()
dl = dict((tx(k), tx(v)) for k, v in re.findall(r'<dt>(.*?)</dt>\s*<dd>(.*?)</dd>', h, re.S))
country, genres, year, repere = dl.get('Pays', ''), dl.get('Genres', ''), dl.get('Début', ''), dl.get('Repère', '')
bio_sec = re.search(r'Biographie</h2>(.*?)<h2', h, re.S)
paras = [tx(p) for p in re.findall(r'<p[^>]*>(.*?)</p>', bio_sec.group(1), re.S)] if bio_sec else []
paras = [p for p in paras if len(p) > 25 and p.count('•') < 2]
meta = ' · '.join(x for x in [country, (('depuis ' + year) if year.isdigit() else ('actif ' + year)) if year else '', genres] if x)

# ---------- musique Metaal-Liquide (rotation quotidienne) ----------
TRACKS = [('ml-angel-of-liberty.mp4', 'Angel of Liberty'), ('ml-choisis-bien-ton-camp.mp4', 'Choisis bien ton camp'),
          ('ml-classikalidub.mp4', 'Classikalidub'), ('ml-digitaal.mp4', 'Digitaal'), ('ml-dub-session.mp4', 'Dub Session'),
          ('ml-ganja-smuggling.mp4', 'Ganja Smuggling'), ('ml-stoned.mp4', 'Stoned')]
d = datetime.date.fromisoformat(DAY)
tfile, ttitle = TRACKS[d.toordinal() % len(TRACKS)]

# ---------- habillage commun ----------
def base(img=None):
    c = Image.new('RGB', (W, H), BG)
    if img is not None:
        bg = img.copy().convert('RGB'); r = max(W / bg.width, H / bg.height)
        bg = bg.resize((int(bg.width * r) + 1, int(bg.height * r) + 1)).crop((0, 0, W, H))
        bg = bg.filter(ImageFilter.GaussianBlur(28))
        c = Image.blend(bg, Image.new('RGB', (W, H), BG), .72)
    dr = ImageDraw.Draw(c)
    for i, col in enumerate((RED, YEL, GRN)):
        dr.rectangle((i * W // 3, 0, (i + 1) * W // 3, 14), fill=col)
        dr.rectangle((i * W // 3, H - 14, (i + 1) * W // 3, H), fill=col)
    dr.text((W // 2, 70), 'RÉPERTOIRE REGGAE', font=ANTON(46), fill=YEL, anchor='mt')
    return c, dr

def wrap(dr, text, f, maxw):
    out, line = [], ''
    for w in text.split():
        t = (line + ' ' + w).strip()
        if dr.textlength(t, font=f) <= maxw: line = t
        else: out.append(line); line = w
    if line: out.append(line)
    return out

def fit(dr, text, maxw, start, mn=60):
    s = start
    while s > mn and dr.textlength(text, font=ANTON(s)) > maxw: s -= 4
    return ANTON(s), s

og = Image.open(os.path.join(SITE, 'og', SLUG + '.jpg')) if os.path.exists(os.path.join(SITE, 'og', SLUG + '.jpg')) else None
scenes = []  # (png, durée, 'still'|'scroll')

# 1. titre
c, dr = base(og)
dr.text((W // 2, 330), 'SUR LA PLATINE', font=ANTON(88), fill=INK, anchor='mt')
dr.text((W // 2, 440), "AUJOURD'HUI", font=ANTON(88), fill=RED, anchor='mt')
# disque vinyle
cx, cy, R = W // 2, 860, 270
dr.ellipse((cx - R, cy - R, cx + R, cy + R), fill=(10, 9, 7))
for rr in range(R - 20, 120, -14): dr.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), outline=(38, 34, 28), width=2)
dr.ellipse((cx - 110, cy - 110, cx + 110, cy + 110), fill=YEL)
dr.ellipse((cx - 12, cy - 12, cx + 12, cy + 12), fill=BG)
lines = wrap(dr, name.upper(), ANTON(150), W - 120)
if len(lines) > 2: lines = wrap(dr, name.upper(), ANTON(110), W - 120); fs = 110
else: fs = 150
y = 1220
for ln in lines:
    f, s = fit(dr, ln, W - 120, fs); dr.text((W // 2, y), ln, font=f, fill=INK, anchor='mt'); y += s + 20
for ln in wrap(dr, meta, WS(44), W - 140):
    dr.text((W // 2, y + 20), ln, font=WS(44), fill=YEL, anchor='mt'); y += 58
c.save(f'{OUT}/s1.png'); scenes.append((f'{OUT}/s1.png', 7, 'still'))

# 2. la fiche du site (capture ordinateur, défilement)
subprocess.run([sys.executable, os.path.join(HERE, 'shot_page.py'), SLUG, f'{OUT}/page.png'], check=True)
pg = Image.open(f'{OUT}/page.png').convert('RGB')
mx = int(pg.width * 0.16); pg = pg.crop((mx, 0, pg.width - mx, pg.height))  # on retire les marges latérales
pw = W - 80; pg = pg.resize((pw, int(pg.height * pw / pg.width)))
pg.save(f'{OUT}/page_s.png')
c, dr = base(og)
dr.text((W // 2, 170), 'Sa fiche complète, gratuite', font=WS(50), fill=INK, anchor='mt')
dr.rounded_rectangle((30, 270, W - 30, 1650), 24, fill=(0, 0, 0))
dr.text((W // 2, 1720), 'Bio · écoute · Discogs · vidéo', font=WS(46), fill=YEL, anchor='mt')
c.save(f'{OUT}/s2.png'); scenes.append((f'{OUT}/s2.png', 20, 'scroll'))

# 3. biographie en cartes
cards = paras[:3] or ([repere] if repere else [])
for i, p in enumerate(cards):
    c, dr = base(og)
    dr.text((W // 2, 260), 'LE SAVIEZ-VOUS ?' if i == 0 else name.upper(), font=ANTON(80 if i == 0 else 70), fill=RED if i == 0 else YEL, anchor='mt')
    fsz = 58 if len(p) < 260 else 50 if len(p) < 380 else 44
    ls = wrap(dr, p, WSR(fsz), W - 140)
    tot = len(ls) * int(fsz * 1.45); y = max(420, (H - tot) // 2)
    for ln in ls: dr.text((70, y), ln, font=WSR(fsz), fill=INK); y += int(fsz * 1.45)
    c.save(f'{OUT}/s3_{i}.png'); scenes.append((f'{OUT}/s3_{i}.png', max(6, round((63 + 0.6 * (len(cards) + 3) - 37) / max(len(cards), 1))), 'still'))

# 4. fin
c, dr = base(og)
dr.text((W // 2, 230), '+ DE 2000 ARTISTES', font=ANTON(104), fill=INK, anchor='mt')
dr.text((W // 2, 360), 'des pionniers de 1950 à aujourd\'hui', font=WS(50), fill=YEL, anchor='mt')
dr.rounded_rectangle((60, 460, W - 60, 680), 26, outline=GRN, width=5)
dr.text((W // 2, 495), 'Biographies français & anglais', font=ANTON(62), fill=INK, anchor='mt')
dr.text((W // 2, 585), "un bouton pour changer la langue de l'appli", font=WS(42), fill=YEL, anchor='mt')
y = 760
for i, t in enumerate(['Écoute directe', 'Discogs en un clic', 'Snake Reggae', 'Tchat & big up']):
    dr.ellipse((150, y + 18, 178, y + 46), fill=(RED, YEL, GRN)[i % 3]); dr.text((210, y), t, font=WS(56), fill=INK); y += 105
dr.text((W // 2, 1215), 'Sans pub · crée ton compte gratuitement', font=WS(44), fill=INK, anchor='mt')
dr.rounded_rectangle((60, 1320, W - 60, 1460), 30, fill=YEL)
dr.text((W // 2, 1390), 'Lien dans la bio', font=ANTON(80), fill=BG, anchor='mm')
dr.text((W // 2, 1530), 'metaal-code.github.io/repertoire-reggae', font=WS(40), fill=INK, anchor='mt')
dr.text((W // 2, 1760), f'Musique : Metaal-Liquide – {ttitle}', font=WSR(38), fill=(200, 192, 170), anchor='mt')
c.save(f'{OUT}/s4.png'); scenes.append((f'{OUT}/s4.png', 10, 'still'))

# ---------- montage ----------
parts = []
for i, (png, dur, kind) in enumerate(scenes):
    o = f'{OUT}/p{i}.mp4'
    if kind == 'still':
        vf = f"scale={W}:{H},crop={W}:{H}"
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-framerate', str(FPS), '-i', png, '-vf', vf, '-t', str(dur)]
    else:
        ph = Image.open(f'{OUT}/page_s.png').height; boxh = 1650 - 270 - 20
        travel = max(ph - boxh, 0); ch = min(ph, boxh)
        fc = (f"[1:v]crop={pw}:{ch}:0:'min({travel},max(0,(t-2)/{dur-4})*{travel})'[pg];"
              f"[0:v][pg]overlay=40:280,format=yuv420p")
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-framerate', str(FPS), '-i', png,
               '-loop', '1', '-framerate', str(FPS), '-i', f'{OUT}/page_s.png', '-filter_complex', fc, '-t', str(dur)]
    cmd += ['-r', str(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', o]
    subprocess.run(cmd, check=True); parts.append((o, dur))

# fondus enchaînés
X = 0.6; inputs = []; [inputs.extend(['-i', p]) for p, _ in parts]
fc, last, off = '', '0:v', 0
for i in range(1, len(parts)):
    off += parts[i - 1][1] - X; lab = f'v{i}'
    fc += f'[{last}][{i}:v]xfade=transition=fade:duration={X}:offset={off:.2f}[{lab}];'; last = lab
total = sum(dur for _, dur in parts) - X * (len(parts) - 1)
audio = os.path.join(SITE, tfile)
fc += f'[{len(parts)}:a]atrim=start=25:duration={total:.2f},asetpts=PTS-STARTPTS,afade=t=in:d=1.5,afade=t=out:st={total-3:.2f}:d=3[a]'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-i', audio, '-filter_complex', fc.rstrip(';'),
                '-map', f'[{last}]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
                '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', f'{OUT}/short.mp4'], check=True)

# ---------- légende ----------
tags = '#reggae #roots #dub #reggaefrancais #soundsystem #reggaemusic #' + re.sub(r'[^0-9A-Za-z]', '', name)
leg = (f"🎶 Sur la platine aujourd'hui : {name}\n{meta}\n\n"
       f"Découvre sa bio, ses sons et ses vinyles sur le Répertoire Reggae, +2000 artistes des pionniers de 1950 à aujourd'hui. "
       f"Biographies en français et en anglais, avec un bouton pour changer la langue de l'appli. Crée ton compte gratuitement, lien dans la bio 🔴🟡🟢\n\n🎧 Musique : Metaal-Liquide – {ttitle}\n\n{tags}")
open(f'{OUT}/legende.txt', 'w', encoding='utf-8').write(leg)
print(json.dumps({'artist': name, 'track': ttitle, 'duration': round(total, 1), 'video': f'{OUT}/short.mp4'}, ensure_ascii=False))
