/* rr-home : platine (artiste du jour), mosaïque d'accueil, bac à vinyles, cartes à collectionner */
const RRH={day:null,bac:{g:'roots',i:0,list:[]},cards:{},sec:{},cur:null};
try{RRH.cards=JSON.parse(localStorage.getItem('rr-cards')||'{}')||{}}catch(e){RRH.cards={}}
function rrSaveCards(){try{localStorage.setItem('rr-cards',JSON.stringify(RRH.cards))}catch(e){}}
function rrRarity(a){const y=a&&a.year||0;if(y&&y<1970)return{k:'pionnier',l:'Pionnier',c:'#1f9d55'};if(y&&y<1990)return{k:'legende',l:'Légende',c:'#f2b705'};if(y>=2010)return{k:'vague',l:'Nouvelle vague',c:'#d7263d'};return{k:'classique',l:'Classique',c:'#f3ecd9'}}
function rrPlayQueue(q,i){q=q.filter(x=>ytId(x.video));if(!q.length)return;i=Math.max(0,Math.min(q.length-1,i));
  try{RP.q=q;RP.startedAt=Date.now();rpEl().hidden=false;rpEl().classList.remove('min');rpMusicOff();setTimeout(rpMusicOff,600);setTimeout(rpMusicOff,1500);rpLoad(i)}catch(e){}}
function rrDayArtist(){const A=all().filter(a=>ytId(a.video));if(!A.length)return null;A.sort((x,y)=>x.name.localeCompare(y.name,'fr'));const d=new Date(),key=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();return A[rrHash(key)%A.length]}
function rrMeta(a){return [a.country,a.year?String(a.year):'',(a.genres||[]).slice(0,2).map(glabel).join(', ')].filter(Boolean).join(' · ')}
function rrCountryCounts(A){const m={};A.forEach(a=>{if(a.country)m[a.country]=(m[a.country]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function rrCardHTML(a){const r=rrRarity(a);return `<div class="rr-card" style="--rim:${r.c}"><div class="rr-card-in"><div class="rr-card-top"><span>${r.l}</span></div><div class="rr-card-art">${rrArtHTML(a)}</div><b>${esc(a.name)}</b><small>${esc(rrMeta(a))}</small></div></div>`}
function rrArtHTML(a){const t=rrThumb(a);if(t&&t.kind==='photo')return `<img src="${esc(t.src)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${esc(t.alt||'')}'">`;return rrWaveSVG(a.name,'')}
/* ---------- platine ---------- */
function rrDeck(){
  const hd=document.querySelector('header');if(!hd)return;
  if(!$('rrDeck')){const md=$('medal');const d=document.createElement('div');d.className='rr-deck';d.id='rrDeck';
    d.innerHTML=`<div class="rr-plinth"><div class="rr-platter"><div class="rr-disc"><div class="rr-lab">${md&&md.src?`<img src="${md.src}" alt="">`:''}</div><i class="rr-hole"></i></div></div><div class="rr-pivot"></div><div class="rr-arm"></div><div class="rr-speed"><span class="on">33</span><span>45</span></div></div>
      <div class="rr-now" id="rrNow"><small>Sur la platine aujourd'hui</small><b id="rrNowName">…</b><span id="rrNowMeta"></span><button type="button" id="rrNeedle">▶ Poser l'aiguille</button></div>`;
    hd.appendChild(d);document.body.classList.add('rr-has-deck');
    $('rrNeedle').onclick=()=>{const a=RRH.day;if(a){const q=all().filter(x=>ytId(x.video)&&x!==a);rrPlayQueue([a,...q.sort(()=>0)],0)}};
    $('rrNowName').onclick=()=>{if(RRH.day)openSheet(RRH.day)};}
  if(typeof SYNCED!=='undefined'&&!SYNCED)return;
  const a=rrDayArtist();if(!a)return;RRH.day=a;$('rrNowName').textContent=a.name;$('rrNowMeta').textContent=rrMeta(a);
}
/* ---------- mosaïque ---------- */
function rrBento(){
  const wrap=document.querySelector('.wrap');if(!wrap)return;
  if(!$('rrBento')){const b=document.createElement('section');b.className='rr-bento';b.id='rrBento';b.setAttribute('aria-label','En bref');
    b.innerHTML=`<div class="rr-tile rr-t-stats" id="rrTStats"></div>
      <div class="rr-tile rr-t-new"><h3>Nouveautés</h3><div id="rrTNew"></div></div>
      <div class="rr-tile rr-t-pays"><h3>Pays</h3><div id="rrTPays"></div></div>
      <button type="button" class="rr-tile rr-t-coll" id="rrTColl"></button>
      <div class="rr-tile rr-t-wide rr-t-bu" id="rrTBu"><h3><i class="rr-dot"></i>Big up en direct</h3><div class="rr-bu-empty"><p>Pas de big up en ce moment : sois le premier !</p><button type="button" id="rrBuSend">Envoyer un big up</button></div></div>
      <div class="rr-tile rr-t-wide rr-t-don" id="rrTDon"></div>
      <button type="button" class="rr-tile rr-t-frise" id="rrTFrise"><h3>Frise</h3><div class="rr-mini" id="rrTMini"></div></button>
      <button type="button" class="rr-tile rr-t-radio" id="rrTRadio"><h3>Radio en continu</h3><b>Tout écouter</b><span id="rrTRadioN"></span><em>▶ Lancer</em></button>
      <div class="rr-tile rr-t-wide rr-t-sel" id="rrTSel"><h3>Sélection du moment</h3></div>`;
    wrap.before(b);
    const tk=$('ticker');if(tk)$('rrTSel').appendChild(tk);
    const dn=$('don');if(dn)$('rrTDon').appendChild(dn);
    const grabBu=()=>{const bu=$('bigup');if(bu&&bu.parentNode!==$('rrTBu')){$('rrTBu').appendChild(bu);return true}return false};
    if(!grabBu()){let n=0;const t=setInterval(()=>{if(grabBu()||++n>60)clearInterval(t)},1000)}
    $('rrTColl').onclick=rrOpenColl;
    $('rrBuSend').onclick=()=>{const b=document.querySelector('[data-go="m"]')||$('commBtn')||$('commLink');if(b)b.click()};
    $('rrTFrise').onclick=()=>{const f=$('frise');if(f)scrollTo({top:f.getBoundingClientRect().top+scrollY-12,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
    $('rrTRadio').onclick=()=>{const p=$('playAll');if(p&&!p.disabled)p.click()};
    const st=$('rrStats');if(st)$('rrTStats').appendChild(st);}
  if(typeof SYNCED!=='undefined'&&!SYNCED)return;
  const A=all();
  $('rrTNew').innerHTML=A.slice(-3).reverse().map(a=>`<button type="button" class="rr-li" data-n="${esc(a.name)}"><b>${esc(a.name)}</b><small>${esc([a.country,(a.genres||[])[0]&&glabel(a.genres[0])].filter(Boolean).join(' · '))}</small></button>`).join('');
  const cc=rrCountryCounts(A).slice(0,4),tot=A.length||1;
  $('rrTPays').innerHTML=cc.map(([n,c])=>`<div class="rr-bar"><span>${esc(n)}</span><span>${c}</span><i><i style="width:${(c/tot*100).toFixed(1)}%"></i></i></div>`).join('');
  const dec={};A.forEach(a=>{if(a.year){const d=Math.max(1950,Math.floor(a.year/10)*10);dec[d]=(dec[d]||0)+1}});const ds=[1950,1960,1970,1980,1990,2000,2010,2020],mx=Math.max(1,...ds.map(d=>dec[d]||0));
  $('rrTMini').innerHTML=ds.map((d,i)=>`<span><i style="height:${Math.max(4,(dec[d]||0)/mx*64)}px;background:${['#d7263d','#f2b705','#1f9d55'][i%3]}"></i><small>${String(d).slice(2)}</small></span>`).join('');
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
function rrTick(){let playing=false;
  try{const pl=$('player');if(pl&&pl.classList.contains('on'))playing=true}catch(e){}
  try{if(RP.yt&&RP.ready&&!rpEl().hidden&&RP.yt.getPlayerState&&RP.yt.getPlayerState()===1){playing=true;const a=RP.q[RP.i];if(a){RRH.sec[a.name]=(RRH.sec[a.name]||0)+1;if(RRH.sec[a.name]>=20)rrEarn(a)}}}catch(e){}
  const d=$('rrDeck');if(d)d.classList.toggle('spin',playing);}
function rrHome(){try{rrDeck()}catch(e){}try{rrBento()}catch(e){}try{rrBac()}catch(e){}}
setInterval(rrTick,1000);
try{rrHome()}catch(e){}
