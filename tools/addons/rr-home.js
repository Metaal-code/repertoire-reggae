/* rr-home : platine (artiste du jour), mosaïque d'accueil, bac à vinyles, cartes à collectionner */
const RRH={day:null,bac:{g:'roots',i:0,list:[]},cards:{},sec:{},cur:null};
try{RRH.cards=JSON.parse(localStorage.getItem('rr-cards')||'{}')||{}}catch(e){RRH.cards={}}
function rrSaveCards(){try{localStorage.setItem('rr-cards',JSON.stringify(RRH.cards))}catch(e){}}
function rrRarity(a){const y=a&&a.year||0;if(y&&y<1970)return{k:'pionnier',l:'Pionnier',c:'#1f9d55'};if(y&&y<1990)return{k:'legende',l:'Légende',c:'#f2b705'};if(y>=2010)return{k:'vague',l:'Nouvelle vague',c:'#d7263d'};return{k:'classique',l:'Classique',c:'#f3ecd9'}}
function rrPlayQueue(q,i){q=q.filter(x=>ytId(x.video));if(!q.length)return;i=Math.max(0,Math.min(q.length-1,i));
  try{RP.q=q;RP.startedAt=Date.now();rpEl().hidden=false;rpEl().classList.remove('min');rpMusicOff();setTimeout(rpMusicOff,600);setTimeout(rpMusicOff,1500);rpLoad(i)}catch(e){}}
/* artiste du jour : rotation quotidienne (minuit, heure locale), en alternant les familles de genres,
   sans répétition avant d'avoir fait le tour de tous les artistes qui ont une vidéo */
const RR_FAM={ska:'ska',rocksteady:'ska',early:'ska',twotone:'ska',skinhead:'ska',roots:'roots',nyabinghi:'roots',dub:'dub',poetry:'dub',lovers:'lovers',deejay:'dancehall',dancehall:'dancehall',ragga:'dancehall',fusion:'fusion'};
const RR_FAMS=['roots','dancehall','ska','dub','lovers','fusion'];
let RR_SEQ=null,RR_SEQN=-1;
function rrDaySeq(){const A=all().filter(a=>ytId(a.video));if(RR_SEQ&&RR_SEQN===A.length)return RR_SEQ;
  const g={};RR_FAMS.forEach(f=>g[f]=[]);
  A.forEach(a=>{const f=RR_FAM[(a.genres||[])[0]]||'roots';(g[f]||g.roots).push(a)});
  RR_FAMS.forEach(f=>g[f].sort((x,y)=>(rrHash('jour:'+x.name)-rrHash('jour:'+y.name))||x.name.localeCompare(y.name)));
  const seq=[];let left=true;for(let r=0;left;r++){left=false;RR_FAMS.forEach(f=>{if(r<g[f].length){seq.push(g[f][r]);left=true}})}
  RR_SEQ=seq;RR_SEQN=A.length;return seq}
function rrDayIndex(d){d=d||new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,28))/864e5)}
function rrDayArtist(){const q=rrDaySeq();if(!q.length)return null;const i=((rrDayIndex()%q.length)+q.length)%q.length;return q[i]}
function rrNextIn(){const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),ms=m-n,h=Math.floor(ms/36e5),mn=Math.floor(ms%36e5/6e4);return h?`${h} h ${String(mn).padStart(2,'0')}`:`${mn} min`}
function rrMeta(a){return [a.country,a.year?String(a.year):'',(a.genres||[]).slice(0,2).map(glabel).join(', ')].filter(Boolean).join(' · ')}
function rrCountryCounts(A){const m={};A.forEach(a=>{if(a.country)m[a.country]=(m[a.country]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function rrCardHTML(a){const r=rrRarity(a);return `<div class="rr-card" style="--rim:${r.c}"><div class="rr-card-in"><div class="rr-card-top"><span>${r.l}</span></div><div class="rr-card-art">${rrArtHTML(a)}</div><b>${esc(a.name)}</b><small>${esc(rrMeta(a))}</small></div></div>`}
function rrArtHTML(a){const t=rrThumb(a);if(t&&t.kind==='photo')return `<img src="${esc(t.src)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${esc(t.alt||'')}'">`;return rrWaveSVG(a.name,'')}
/* macaron personnalisé : couleurs de la famille de genre, nom de l'artiste imprimé en arc, photo ou onde au centre */
const RR_LABC={roots:['#1f9d55','#f3ecd9','#f2b705'],dancehall:['#d7263d','#f3ecd9','#f2b705'],ska:['#f3ecd9','#14110c','#d7263d'],dub:['#14110c','#f2b705','#d7263d'],lovers:['#f2b705','#14110c','#d7263d'],fusion:['#2b2620','#f3ecd9','#1f9d55']};
function rrLabelHTML(a){const fam=RR_FAM[(a.genres||[])[0]]||'roots',[bg,ink,acc]=RR_LABC[fam]||RR_LABC.roots;
  const nm=String(a.name||'').toUpperCase(),fs=Math.max(6.5,Math.min(11.5,190/Math.max(nm.length,1))),
    low=['FACE A','33⅓ TR/MIN',a.year?String(a.year):'',a.country?String(a.country).toUpperCase():''].filter(Boolean).join(' · '),
    t=rrThumb(a),photo=t&&t.kind==='photo';
  let mid='';if(!photo){const n=15,b=rrWaveBars(a.name,n),cols=['#d7263d','#f2b705','#1f9d55'];
    mid=b.map((h,i)=>{const hh=4+h*14,x=31+i*2.6;return `<rect x="${x.toFixed(1)}" y="${(50-hh/2).toFixed(1)}" width="1.7" height="${hh.toFixed(1)}" rx=".8" fill="${bg==='#1f9d55'||bg==='#d7263d'||bg==='#f2b705'?ink:cols[i%3]}"/>`}).join('')}
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><path id="rrLabTop" d="M14,50 A36,36 0 0 1 86,50"/><path id="rrLabBot" d="M10,50 A40,40 0 0 0 90,50"/></defs>
    <circle cx="50" cy="50" r="50" fill="${bg}"/><circle cx="50" cy="50" r="46.5" fill="none" stroke="${acc}" stroke-width="1.2"/><circle cx="50" cy="50" r="${photo?27:25}" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width=".6"/>
    <text font-family="Anton,Impact,sans-serif" font-size="${fs.toFixed(1)}" fill="${ink}" letter-spacing=".6" text-anchor="middle"><textPath href="#rrLabTop" startOffset="50%">${esc(nm)}</textPath></text>
    <text font-family="'Work Sans',sans-serif" font-weight="700" font-size="4.6" fill="${ink}" fill-opacity=".8" letter-spacing=".5" text-anchor="middle"><textPath href="#rrLabBot" startOffset="50%">${esc(low)}</textPath></text>
    ${mid}</svg>${photo?`<img src="${esc(t.src)}" alt="" onerror="this.onerror=null;this.src='${esc(t.alt||'')}'">`:''}`}
/* ---------- platine ---------- */
function rrDeck(){
  const hd=document.querySelector('header');if(!hd)return;
  if(!$('rrDeck')){const md=$('medal');const d=document.createElement('div');d.className='rr-deck';d.id='rrDeck';
    d.innerHTML=`<div class="rr-plinth"><div class="rr-platter"><div class="rr-disc"><div class="rr-lab" id="rrLab"></div><i class="rr-hole"></i></div></div><div class="rr-pivot"></div><div class="rr-arm"></div><div class="rr-speed"><span class="on">33</span><span>45</span></div></div>
      <div class="rr-now" id="rrNow"><div class="rr-now-t"><small>Sur la platine aujourd'hui</small><b id="rrNowName">…</b><span id="rrNowMeta"></span><em id="rrNowNext"></em></div><button type="button" id="rrNeedle">▶ Poser l'aiguille</button></div>`;
    hd.appendChild(d);document.body.classList.add('rr-has-deck');
    $('rrNeedle').onclick=()=>{const a=RRH.day;if(a){const q=all().filter(x=>ytId(x.video)&&x!==a);rrPlayQueue([a,...q.sort(()=>0)],0)}};
    $('rrNowName').onclick=()=>{if(RRH.day)openSheet(RRH.day)};}
  if(typeof SYNCED!=='undefined'&&!SYNCED)return;
  const a=rrDayArtist();if(!a)return;RRH.day=a;if(RRH.labFor!==a.name){RRH.labFor=a.name;$('rrLab').innerHTML=rrLabelHTML(a);$('rrLab').title='Macaron : '+a.name}$('rrNowName').textContent=a.name;$('rrNowMeta').textContent=rrMeta(a);$('rrNowNext').textContent='Prochain artiste dans '+rrNextIn();
}
/* ---------- mosaïque ---------- */
function rrBento(){
  const wrap=document.querySelector('.wrap');if(!wrap)return;
  if(!$('rrBento')){const b=document.createElement('section');b.className='rr-bento';b.id='rrBento';b.setAttribute('aria-label','En bref');
    b.innerHTML=`<div class="rr-tile rr-t-stats" id="rrTStats"></div>
      <button type="button" class="rr-tile rr-t-coll" id="rrTColl"></button>
      <button type="button" class="rr-tile rr-t-wide rr-t-radio" id="rrTRadio"><h3>Radio en continu</h3><b>Tout écouter</b><span id="rrTRadioN"></span><em>▶ Lancer</em></button>
      <div class="rr-tile rr-t-wide rr-t-bu" id="rrTBu"><h3><i class="rr-dot"></i>Big up en direct</h3><div class="rr-bu-empty"><p>Pas de big up en ce moment : sois le premier !</p><button type="button" id="rrBuSend">Envoyer un big up</button></div></div>
      <div class="rr-tile rr-t-wide rr-t-don" id="rrTDon"></div>
      <div class="rr-tile rr-t-full rr-t-sel" id="rrTSel"><h3>Sélection du moment</h3></div>`;
    wrap.before(b);
    const tk=$('ticker');if(tk)$('rrTSel').appendChild(tk);
    const dn=$('don');if(dn)$('rrTDon').appendChild(dn);
    const grabBu=()=>{const bu=$('bigup');if(bu&&bu.parentNode!==$('rrTBu')){$('rrTBu').appendChild(bu);return true}return false};
    if(!grabBu()){let n=0;const t=setInterval(()=>{if(grabBu()||++n>60)clearInterval(t)},1000)}
    $('rrTColl').onclick=rrOpenColl;
    $('rrBuSend').onclick=()=>{const b=document.querySelector('[data-go="m"]')||$('commBtn')||$('commLink');if(b)b.click()};
    $('rrTRadio').onclick=()=>{const p=$('playAll');if(p&&!p.disabled)p.click()};
    const st=$('rrStats');if(st)$('rrTStats').appendChild(st);}
  if(typeof SYNCED!=='undefined'&&!SYNCED)return;
  const A=all();
  const v=A.filter(a=>ytId(a.video)).length;$('rrTRadioN').textContent=`${rrFmt(v)} vidéos`;
  const n=Object.keys(RRH.cards).length;$('rrTColl').innerHTML=`<h3>Ma collection</h3><b>${n}</b><span>carte${n>1?'s':''} sur ${rrFmt(A.length)}</span><i class="rr-prog"><i style="width:${Math.min(100,n/(A.length||1)*100)}%"></i></i><em>Voir mes cartes →</em>`;
}
/* ---------- bac à vinyles ---------- */
function rrBac(){
  const list=$('list');if(!list)return;
  if(!$('rrBac')){const s=document.createElement('section');s.className='rr-bac';s.id='rrBac';s.setAttribute('aria-label','Bac à vinyles');
    s.innerHTML=`<div class="rr-bac-h"><div><small>Digging</small><h2>Fouille dans le bac</h2></div><div class="rr-tabs" role="tablist" aria-label="Bacs">${[['roots','Roots'],['dub','Dub'],['ska','Ska'],['lovers','Lovers'],['dancehall','Dancehall']].map(([g,l])=>`<button type="button" role="tab" data-g="${g}">${l}</button>`).join('')}</div></div>
      <div class="rr-bac-row" id="rrBacRow" tabindex="0" aria-label="Pochettes : flèches gauche et droite pour fouiller"></div>
      <div class="rr-bac-foot"><button type="button" class="rr-nav" id="rrBacPrev" aria-label="Pochette précédente">‹</button><button type="button" class="rr-bac-ti" id="rrBacTi"><b id="rrBacName"></b><small id="rrBacMeta"></small></button><button type="button" class="rr-bac-play" id="rrBacPlay" aria-label="Écouter">${RRI.play}</button><button type="button" class="rr-nav" id="rrBacNext" aria-label="Pochette suivante">›</button></div>`;
    const cnt=document.querySelector('.count');(cnt||list).before(s);
    const go=d=>{const B=RRH.bac;if(!B.list.length)return;B.i=(B.i+d+B.list.length)%B.list.length;rrBacDraw()};
    $('rrBacPrev').onclick=()=>go(-1);$('rrBacNext').onclick=()=>go(1);
    $('rrBacRow').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){go(-1);e.preventDefault()}if(e.key==='ArrowRight'){go(1);e.preventDefault()}});
    $('rrBacRow').addEventListener('click',e=>{const sl=e.target.closest('[data-o]');if(sl)go(+sl.dataset.o)});
    let x0=null;$('rrBacRow').addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});$('rrBacRow').addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)go(dx<0?1:-1);x0=null});
    s.querySelector('.rr-tabs').addEventListener('click',e=>{const b=e.target.closest('button[data-g]');if(!b)return;RRH.bac.g=b.dataset.g;RRH.bac.i=0;RRH.bac.list=[];rrBac()});
    $('rrBacPlay').onclick=()=>{const B=RRH.bac;if(B.list.length)rrPlayQueue(B.list.slice(B.i).concat(B.list.slice(0,B.i)),0)};
    $('rrBacTi').onclick=()=>{const a=RRH.bac.list[RRH.bac.i];if(a)openSheet(a)};}
  if(typeof SYNCED!=='undefined'&&!SYNCED)return;
  const B=RRH.bac;$('rrBac').querySelectorAll('.rr-tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.g===B.g)));
  if(!B.list.length){const d=new Date(),seed=rrHash(B.g+d.getFullYear()+d.getMonth()+d.getDate());
    B.list=all().filter(a=>ytId(a.video)&&(a.genres||[]).includes(B.g)).sort((x,y)=>(rrHash(x.name)^seed)-(rrHash(y.name)^seed));B.i=0}
  rrBacDraw();
}
function rrBacDraw(){const B=RRH.bac,row=$('rrBacRow');if(!row)return;if(!B.list.length){row.innerHTML='<p class="rr-empty">Ce bac est vide pour le moment.</p>';$('rrBacName').textContent='';$('rrBacMeta').textContent='';return}
  const n=B.list.length,offs=innerWidth<700?[-1,0,1]:[-3,-2,-1,0,1,2,3];
  row.innerHTML=offs.map(o=>{const a=B.list[(B.i+o+n*7)%n];return `<div class="rr-sleeve" data-o="${o}" style="--o:${Math.abs(o)}" aria-hidden="${o!==0}">${rrArtHTML(a)}</div>`}).join('');
  const a=B.list[B.i];$('rrBacName').textContent=a.name;$('rrBacMeta').textContent=rrMeta(a)+` · ${B.i+1}/${n}`;$('rrBacPlay').setAttribute('aria-label','Écouter '+a.name);}
/* ---------- cartes à collectionner ---------- */
function rrOpenColl(){
  if(!$('rrColl')){const p=document.createElement('div');p.className='panel';p.id='rrColl';
    p.innerHTML=`<div class="box rr-cbox" role="dialog" aria-modal="true" aria-labelledby="rrCollT"><h2 id="rrCollT" tabindex="-1">Ma collection</h2><p class="rr-chelp">Écoute un artiste avec le lecteur (au moins 20 secondes) pour gagner sa carte. Ta collection est gardée sur cet appareil.</p><div id="rrCollProg"></div><div class="rr-cards" id="rrCards"></div><div class="act"><small>Pionnier : avant 1970 · Légende : 1970–1989 · Classique : 1990–2009 · Nouvelle vague : depuis 2010</small><button type="button" class="pri" id="rrCollClose">Fermer</button></div></div>`;
    document.body.appendChild(p);
    const close=()=>p.classList.remove('open');$('rrCollClose').onclick=close;p.addEventListener('click',e=>{if(e.target===p)close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&p.classList.contains('open'))close()});
    $('rrCards').addEventListener('click',e=>{const c=e.target.closest('[data-n]');if(!c)return;const a=all().find(x=>x.name===c.dataset.n);if(a){close();openSheet(a)}});}
  const A=all(),own=A.filter(a=>RRH.cards[a.name]).sort((x,y)=>RRH.cards[y.name]-RRH.cards[x.name]);
  const by={};own.forEach(a=>{const k=rrRarity(a).l;by[k]=(by[k]||0)+1});
  $('rrCollProg').innerHTML=`<div class="rr-cprog"><b>${own.length} carte${own.length>1?'s':''}</b><span>sur ${rrFmt(A.length)}</span></div><div class="rr-ctags">${['Pionnier','Légende','Classique','Nouvelle vague'].map(k=>`<span>${k} : ${by[k]||0}</span>`).join('')}</div>`;
  $('rrCards').innerHTML=own.length?own.map(a=>`<button type="button" class="rr-cbtn" data-n="${esc(a.name)}" aria-label="${esc(a.name)} — ouvrir la fiche">${rrCardHTML(a)}</button>`).join(''):'<p class="rr-empty">Pas encore de carte. Lance une vidéo avec ▶ pour gagner ta première !</p>';
  $('rrColl').classList.add('open');setTimeout(()=>{try{$('rrCollT').focus()}catch(e){}},30);
}
function rrEarn(a){if(!a||RRH.cards[a.name])return;RRH.cards[a.name]=Date.now();rrSaveCards();const r=rrRarity(a);toast(`🃏 Nouvelle carte : ${a.name} (${r.l})`);try{rrBento()}catch(e){}}
let RR_LASTDAY=rrDayIndex();
function rrTick(){let playing=false;
  const di=rrDayIndex();if(di!==RR_LASTDAY){RR_LASTDAY=di;try{rrDeck()}catch(e){}}
  if(new Date().getSeconds()===0&&$('rrNowNext'))$('rrNowNext').textContent='Prochain artiste dans '+rrNextIn();
  try{const pl=$('player');if(pl&&pl.classList.contains('on'))playing=true}catch(e){}
  try{if(RP.yt&&RP.ready&&!rpEl().hidden&&RP.yt.getPlayerState&&RP.yt.getPlayerState()===1){playing=true;const a=RP.q[RP.i];if(a){RRH.sec[a.name]=(RRH.sec[a.name]||0)+1;if(RRH.sec[a.name]>=20)rrEarn(a)}}}catch(e){}
  const d=$('rrDeck');if(d)d.classList.toggle('spin',playing);}
function rrHome(){try{rrDeck()}catch(e){}try{rrBento()}catch(e){}try{rrBac()}catch(e){}}
setInterval(rrTick,1000);
try{rrHome()}catch(e){}
