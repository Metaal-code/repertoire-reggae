#!/usr/bin/env python3
"""Prépare index.html pour la version publique (GitHub Pages).
Idempotent : peut être relancé sur une nouvelle copie de la page admin.
Usage : python3 patch_public.py chemin/index.html
"""
import re, sys

p = sys.argv[1]
h = open(p, encoding='utf-8').read()
n0 = len(h)
done = []

def sub_once(old, new, label):
    global h
    if new in h:
        done.append(label + ' (déjà fait)'); return
    assert h.count(old) == 1, (label, h.count(old))
    h = h.replace(old, new); done.append(label)

# 1) données intégrées : la page publique lit tout depuis Supabase
for key in ('extra', 'history'):
    pat = re.compile(r'(<script id="%s" type="application/json">)(.*?)(</script>)' % key, re.S)
    m = pat.search(h)
    assert m, key
    if m.group(2) != '[]':
        h = h[:m.start(2)] + '[]' + h[m.end(2):]
    done.append('données %s vidées' % key)

# 1b) ne pas afficher un ancien total tant que les données fraîches ne sont pas arrivées
sub_once("cfg.hidden=[]}SYNCED=true}}catch(e){}",
         "cfg.hidden=[]}}}catch(e){}", 'compteur attend les données fraîches')

# 2) référencement, aperçu de partage, icônes
URL = 'https://metaal-code.github.io/repertoire-reggae/'
DESC = ("Répertoire gratuit et sans pub des artistes reggae de 1950 à aujourd'hui : "
        "ska, rocksteady, roots, dub, lovers rock, dancehall… Fiches, biographies, vidéos et liens d'écoute.")
HEAD = f'''<meta name="description" content="{DESC}">
<link rel="canonical" href="{URL}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Répertoire Reggae">
<meta property="og:locale" content="fr_FR">
<meta property="og:url" content="{URL}">
<meta property="og:title" content="Répertoire Reggae · 1950 → aujourd'hui">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="{URL}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Répertoire Reggae, de 1950 à aujourd'hui">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Répertoire Reggae · 1950 → aujourd'hui">
<meta name="twitter:description" content="{DESC}">
<meta name="twitter:image" content="{URL}og-image.png">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
'''
if 'og:image' not in h:
    anchor = '<meta name="viewport"'
    i = h.find(anchor); assert i > 0
    j = h.find('>', i) + 1
    h = h[:j] + '\n' + HEAD.rstrip('\n') + h[j:]
    done.append('balises de partage et icônes')
else:
    done.append('balises de partage (déjà fait)')

# accessibilité : textes alternatifs
sub_once('<img id="medal" src=', '<img id="medal" alt="Médaille Snake Reggae" src=', 'alt médaille')
sub_once('<img id="lbImg" alt=""', '<img id="lbImg" alt="Photo agrandie"', 'alt photo agrandie')

# 3) lien direct vers chaque fiche (#a=nom-de-l-artiste)
sub_once("function closeSheet(){$('sheet').classList.remove('open');",
         "function closeSheet(){$('sheet').classList.remove('open');try{if(/^#a=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)}catch(e){}",
         'fermer la fiche retire le lien')
DEEP = ("\n/* lien direct vers une fiche : #a=nom-de-l-artiste */\n"
        "const rrSlug=n=>String(n||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');\n"
        "const rrLink=a=>location.origin+location.pathname+'#a='+rrSlug(a.name);\n"
        "(()=>{const go=()=>{const m=location.hash.match(/^#a=([^&]+)/);if(!m)return true;let s='';try{s=decodeURIComponent(m[1])}catch(e){return true}"
        "const a=all().find(x=>rrSlug(x.name)===s);if(a){if(!$('sheet').classList.contains('open')||cur!==a)openSheet(a);return true}return false};"
        "let n=0;const t=setInterval(()=>{if((SYNCED&&go())||++n>40){clearInterval(t);if(n>40)go()}},250);addEventListener('hashchange',go)})();\n")
anchor = "$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});"
if 'const rrSlug=' not in h:
    assert h.count(anchor) == 1
    h = h.replace(anchor, anchor + DEEP); done.append('ouverture depuis un lien')
sub_once("if(!a)return;cur=a;lastFocus=document.activeElement;",
         "if(!a)return;cur=a;lastFocus=document.activeElement;try{history.replaceState(null,'','#a='+rrSlug(a.name))}catch(e){}",
         "l'adresse suit la fiche ouverte")
sub_once('<button id="shClose" class="pri">Fermer</button></div>`;',
         '<button id="shLink">🔗 Copier le lien</button><button id="shClose" class="pri">Fermer</button></div>`;',
         'bouton copier le lien')
sub_once("$('shClose').onclick=closeSheet;\n",
         "$('shClose').onclick=closeSheet;\n  $('shLink').onclick=()=>{const u=rrLink(a);const ok=()=>toast('Lien de la fiche copié ✓');(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(u):Promise.reject()).then(ok,()=>{try{prompt('Lien de la fiche :',u)}catch(e){}})};\n",
         'action copier le lien')

# 4) frise chronologique + lecture en continu (fichiers tools/addons/)
import os, re as _re
AD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'addons')
CSS = open(os.path.join(AD, 'rr-addons.css'), encoding='utf-8').read()
JS = open(os.path.join(AD, 'rr-addons.js'), encoding='utf-8').read()
def put_block(start, end, content, anchor, label, before=False):
    global h
    blk = start + content + end
    i = h.find(start)
    if i >= 0:
        j = h.find(end, i); assert j > i, label
        h = h[:i] + blk + h[j+len(end):]; done.append(label + ' (mis à jour)')
    else:
        assert h.count(anchor) == 1, (label, h.count(anchor))
        h = h.replace(anchor, (blk + anchor) if before else (anchor + blk)); done.append(label)
put_block('<style id="rr-addons">\n', '</style>\n', CSS, '</head>', 'styles frise et lecteur', before=True)
put_block('\n/* rr-addons:start */\n', '/* rr-addons:end */\n', JS, "const rer=()=>{shown=150;render()};", 'code frise et lecteur')
sub_once("const st={q:'',genre:'',country:'',type:'',order:'y',fav:false};",
         "const st={q:'',genre:'',country:'',type:'',order:'y',fav:false,y0:null,y1:null};", 'frise : état')
sub_once("&&(!f.fav||fav.has(norm(a.name)))&&inDec(a,d));",
         "&&(!f.fav||fav.has(norm(a.name)))&&inDec(a,d)&&(f.noYR||yrOK(a)));", 'frise : filtre')
sub_once("fillSelects();drawEras();drawEq();",
         "fillSelects();drawEras();drawEq();try{drawFrise()}catch(e){}", 'frise : dessin')
sub_once("$('more').hidden=r.length<=shown;\n}",
         "$('more').hidden=r.length<=shown;\n  try{rpLabel()}catch(e){}\n}", 'lecteur : compteur')
sub_once("st.q&&`« ${st.q} »`].filter(Boolean);",
         "st.q&&`« ${st.q} »`,st.y0!=null&&(st.y0===st.y1?String(st.y0):st.y0+'–'+st.y1)].filter(Boolean);", 'frise : filtre actif')
sub_once("Object.assign(st,{q:'',genre:'',country:'',type:'',fav:false});dec=null;",
         "Object.assign(st,{q:'',genre:'',country:'',type:'',fav:false,y0:null,y1:null});dec=null;", 'frise : tout effacer')
FRISE = ('\n  <div class="frise" id="frise" aria-label="Frise chronologique"><div class="fr-head"><b>Frise chronologique</b>'
         '<span id="frLab">1950 → aujourd\'hui</span><button id="frReset" hidden>Toute la période</button></div>'
         '<div class="fr-bars" id="frBars" aria-hidden="true"></div>'
         '<div class="fr-rng"><span class="fr-sel" id="frSel"></span>'
         '<input type="range" id="frA" step="1" value="1950" aria-label="Début de la période">'
         '<input type="range" id="frB" step="1" value="2026" aria-label="Fin de la période"></div>'
         '<div class="fr-ticks" id="frTicks"></div></div>')
EQ = '<div class="eq" id="eq" aria-label="Artistes par décennie de début"></div>'
if 'id="frise"' not in h:
    assert h.count(EQ) == 1; h = h.replace(EQ, EQ + FRISE); done.append('frise : bloc')
sub_once('<div class="count"><span id="count"></span><span id="active"></span></div>',
         '<div class="count"><span id="count"></span><button id="playAll" disabled>▶ Tout écouter</button><span id="active"></span></div>', 'lecteur : bouton')
PL = ('<div id="rrPlayer" hidden role="region" aria-label="Lecture en continu"><div class="rp-vid"><div id="rpYT"></div></div>'
      '<div class="rp-bar"><button class="rp-ti" id="rpTi" title="Ouvrir la fiche"><b id="rpName">—</b><small id="rpPos"></small></button>'
      '<button id="rpPrev" aria-label="Vidéo précédente">⏮</button><button id="rpPlay" aria-label="Lecture / pause">▶</button>'
      '<button id="rpNext" aria-label="Vidéo suivante">⏭</button><button id="rpShuf" aria-pressed="false" aria-label="Lecture aléatoire">🔀</button>'
      '<button id="rpMin" aria-label="Réduire la vidéo">▾</button><button id="rpClose" aria-label="Fermer le lecteur">✕</button></div></div>\n')
if 'id="rrPlayer"' not in h:
    a = '<div class="fab">'; assert h.count(a) == 1; h = h.replace(a, PL + a); done.append('lecteur : mini-lecteur')

# 5) pages par artiste : le lien copié mène à la page dédiée ; lien A-Z dans le pied de page
sub_once("const rrLink=a=>location.origin+location.pathname+'#a='+rrSlug(a.name);",
         "const rrLink=a=>location.origin+location.pathname.replace(/[^/]*$/,'')+'a/'+rrSlug(a.name)+'/';", 'lien copié vers la page artiste')
sub_once('<button class="about-link" id="aboutFoot">Qui sommes-nous ?</button></p>',
         '<button class="about-link" id="aboutFoot">Qui sommes-nous ?</button> · <a href="a/">Tous les artistes de A à Z</a></p>', 'lien A-Z')

# 6) validation Google Search Console (compte de Vincent)
GSV = '<meta name="google-site-verification" content="c_aBIv30EGfCrdS6BziSZkVsLpW4PSEy7pW51kChkMs" />'
if GSV not in h:
    i = h.find('<meta name="viewport"'); j = h.find('>', i) + 1
    h = h[:j] + '\n' + GSV + h[j:]; done.append('validation Search Console')

# 7) application installable
APPHEAD = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#14110d">\n'
           '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
           '<meta name="apple-mobile-web-app-title" content="Reggae">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">')
if 'rel="manifest"' not in h:
    i = h.find('<meta name="viewport"'); j = h.find('>', i) + 1
    h = h[:j] + '\n' + APPHEAD + h[j:]; done.append('appli : manifeste')
sub_once('<button id="rand">Artiste au hasard</button>',
         '<button id="rand">Artiste au hasard</button>     <button id="installBtn" hidden>📲 Installer l\'appli</button>', 'appli : bouton')
APPJS = open(os.path.join(AD, 'rr-app.js'), encoding='utf-8').read()
put_block('\n/* rr-app:start */\n', '/* rr-app:end */\n', APPJS, "const rer=()=>{shown=150;render()};", 'appli : code')

# 8) nouveau dessin des éléments (mêmes couleurs)
DCSS = open(os.path.join(AD, 'rr-design.css'), encoding='utf-8').read()
DJS = open(os.path.join(AD, 'rr-design.js'), encoding='utf-8').read()
put_block('<style id="rr-design">\n', '</style>\n', DCSS, '</head>', 'design : styles', before=True)
put_block('\n/* rr-design:start */\n', '/* rr-design:end */\n', DJS, "const rer=()=>{shown=150;render()};", 'design : code')

# 10) écoutes en temps réel : accès au client Supabase, source de la radio, vidéos des fiches pilotables
sub_once("const sb=sbLib.createClient(LIVE.url,LIVE.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit',storageKey:'rr-auth'}});",
         "const sb=sbLib.createClient(LIVE.url,LIVE.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit',storageKey:'rr-auth'}});window.rrSB=sb;window.rrUID=uid;", 'écoutes : client')
sub_once("function rpStart(){", "function rpStart(){RP.src='radio';", 'écoutes : source radio')
sub_once('embed/${id}?rel=0"', 'embed/${id}?rel=0&enablejsapi=1"', 'écoutes : vidéos des fiches')

# 11) style seggae (séga mauricien + reggae)
sub_once("fusion:'reggae fusion',", "fusion:'reggae fusion',seggae:'seggae',", 'seggae : style')
sub_once(" {t:'Revival roots',", " {t:'Seggae',y:'dès 1985',g:'seggae',d:1980,x:'Le séga mauricien rencontre le reggae : né à l’île Maurice avec Kaya, il gagne La Réunion et tout l’océan Indien.'},\n {t:'Revival roots',", 'seggae : époque')

# 9) platine, mosaïque, bac à vinyles, cartes à collectionner
HCSS = open(os.path.join(AD, 'rr-home.css'), encoding='utf-8').read()
HJS = open(os.path.join(AD, 'rr-home.js'), encoding='utf-8').read()
put_block('<style id="rr-home">\n', '</style>\n', HCSS, '</head>', 'accueil : styles', before=True)
put_block('\n/* rr-home:start */\n', '/* rr-home:end */\n', HJS, "/* rr-addons:end */\n", 'accueil : code')

open(p, 'w', encoding='utf-8').write(h)
print(f'{n0} -> {len(h)} caractères')
print('\n'.join(' - ' + d for d in done))
