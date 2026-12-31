/* rr-home : platine (artiste du jour), mosaïque d'accueil, onglets (jeux, application, communauté, à propos), cartes à collectionner */
const RRH={day:null,bac:{g:'roots',i:0,list:[]},cards:{},sec:{},cur:null};
try{RRH.cards=JSON.parse(localStorage.getItem('rr-cards')||'{}')||{}}catch(e){RRH.cards={}}
function rrSaveCards(){try{localStorage.setItem('rr-cards',JSON.stringify(RRH.cards))}catch(e){}}
function rrRarity(a){const y=a&&a.year||0;if(y&&y<1970)return{k:'pionnier',l:'Pionnier',c:'#1f9d55'};if(y&&y<1990)return{k:'legende',l:'Légende',c:'#f2b705'};if(y>=2010)return{k:'vague',l:'Nouvelle vague',c:'#d7263d'};return{k:'classique',l:'Classique',c:'#f3ecd9'}}
function rrPlayQueue(q,i){q=q.filter(x=>ytId(x.video));if(!q.length)return;i=Math.max(0,Math.min(q.length-1,i));
  try{RP.src=RRH.nextSrc||'radio';RRH.nextSrc=null;RP.q=q;RP.startedAt=Date.now();rpEl().hidden=false;rpEl().classList.remove('min');rpMusicOff();setTimeout(rpMusicOff,600);setTimeout(rpMusicOff,1500);rpLoad(i)}catch(e){}}
/* artiste du jour : rotation quotidienne (minuit, heure locale), en alternant les familles de genres,
   sans répétition avant d'avoir fait le tour de tous les artistes qui ont une vidéo */
const RR_FAM={ska:'ska',rocksteady:'ska',early:'ska',twotone:'ska',skinhead:'ska',roots:'roots',nyabinghi:'roots',dub:'dub',poetry:'dub',lovers:'lovers',deejay:'dancehall',dancehall:'dancehall',ragga:'dancehall',fusion:'fusion',seggae:'roots'};
const RR_FAMS=['roots','dancehall','ska','dub','lovers','fusion'];
let RR_SEQ=null,RR_SEQN=-1;
function rrDaySeq(){const A=all().filter(a=>ytId(a.video));if(RR_SEQ&&RR_SEQN===A.length)return RR_SEQ;
  const g={};RR_FAMS.forEach(f=>g[f]=[]);
  A.forEach(a=>{const f=RR_FAM[(a.genres||[])[0]]||'roots';(g[f]||g.roots).push(a)});
  RR_FAMS.forEach(f=>g[f].sort((x,y)=>(rrHash('jour:'+x.name)-rrHash('jour:'+y.name))||x.name.localeCompare(y.name)));
  const seq=[];let left=true;for(let r=0;left;r++){left=false;RR_FAMS.forEach(f=>{if(r<g[f].length){seq.push(g[f][r]);left=true}})}
  RR_SEQ=seq;RR_SEQN=A.length;return seq}
/* RR_DAY_SKIP : nombre d'artistes sautés dans la rotation (+1 = passer au suivant) */
const RR_DAY_SKIP=1;
function rrDayIndex(d){d=d||new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,28))/864e5)+RR_DAY_SKIP}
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
    d.innerHTML=`<div class="rr-plinth"><span class="rr-brand" aria-hidden="true">RR-1950 <i>·</i> Direct Drive</span>
        <div class="rr-platter"><i class="rr-strobe"></i><div class="rr-mat"></div><div class="rr-disc"><div class="rr-lab" id="rrLab"></div><i class="rr-hole"></i></div><i class="rr-sheen"></i><i class="rr-spindle"></i></div>
        <i class="rr-lamp" aria-hidden="true"></i>
        <div class="rr-armbase" aria-hidden="true"><i class="rr-weight"></i><i class="rr-gimbal"></i></div>
        <i class="rr-rest" aria-hidden="true"></i><i class="rr-cue" aria-hidden="true"></i>
        <div class="rr-arm" aria-hidden="true"><i class="rr-tube"></i><i class="rr-head"><i class="rr-cart"></i><i class="rr-lift"></i></i></div>
        <div class="rr-pitch" aria-hidden="true"><i class="rr-pitch-t"></i><i class="rr-pitch-k"></i><b>Pitch</b></div>
        <div class="rr-speed" aria-hidden="true"><span class="on">33</span><span>45</span></div>
        <button type="button" class="rr-start" id="rrStart" aria-label="Lancer ou arrêter la platine"><i class="rr-led"></i><span>Start · Stop</span></button></div>
      <div class="rr-now" id="rrNow"><div class="rr-now-t"><small>Sur la platine aujourd'hui</small><b id="rrNowName">…</b><span id="rrNowMeta"></span><em id="rrNowNext"></em><em id="rrNowEc" hidden></em></div><button type="button" id="rrNeedle">▶ Poser l'aiguille</button></div>`;
    hd.appendChild(d);document.body.classList.add('rr-has-deck');
    $('rrNeedle').onclick=()=>{const a=RRH.day;if(a){RRH.nextSrc='platine';const q=all().filter(x=>ytId(x.video)&&x!==a);rrPlayQueue([a,...q.sort(()=>0)],0)}};
    $('rrNowName').onclick=()=>{if(RRH.day)openSheet(RRH.day)};
    $('rrStart').onclick=()=>{if($('rrDeck').classList.contains('spin')){try{if(RP.yt&&!rpEl().hidden)RP.yt.pauseVideo()}catch(e){}try{if(RRL.sheetYT)RRL.sheetYT.pauseVideo()}catch(e){}try{const pl=$('player');if(pl&&pl.classList.contains('on'))$('playBtn').click()}catch(e){}}else $('rrNeedle').click()};}
  if(typeof SYNCED!=='undefined'&&!SYNCED)return;
  const a=rrDayArtist();if(!a)return;RRH.day=a;if(RRH.labFor!==a.name){RRH.labFor=a.name;$('rrLab').innerHTML=rrLabelHTML(a);$('rrLab').title='Macaron : '+a.name}$('rrNowName').textContent=a.name;$('rrNowMeta').textContent=rrMeta(a);$('rrNowNext').textContent='Prochain artiste dans '+rrNextIn();try{rrEcStats()}catch(e){}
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
      <div class="rr-tile rr-t-full rr-t-ecoute" id="rrTEc"><div class="rr-ec-live"><h3><i class="rr-dot"></i>Écoutes en direct</h3><b id="rrEcNow">0</b><span id="rrEcNowL">auditeur en ce moment</span><div class="rr-ec-src"><span>📻 Radio <b id="rrEcR">0</b></span><span>💿 Platine <b id="rrEcP">0</b></span><span>▶ Vidéos <b id="rrEcV">0</b></span><span>🎙️ Replays <b id="rrEcRp">0</b></span></div></div>
        <div class="rr-ec-num"><div><b id="rrEcDay">—</b><span>écoutes aujourd'hui</span></div><div><b id="rrEcTot">—</b><span>écoutes depuis le début</span></div></div>
        <div class="rr-ec-top"><h3>Les plus écoutés (7 jours)</h3><ol id="rrEcTop"><li class="rr-ec-empty">Les premières écoutes arrivent…</li></ol></div></div>
      <div class="rr-tile rr-t-full rr-t-sel" id="rrTSel"><h3>Sélection du moment</h3></div>`;
    wrap.before(b);
    const tk=$('ticker');if(tk)$('rrTSel').appendChild(tk);
    const dn=$('don');if(dn)$('rrTDon').appendChild(dn);
    const grabBu=()=>{const bu=$('bigup');if(bu&&bu.parentNode!==$('rrTBu')){$('rrTBu').appendChild(bu);return true}return false};
    if(!grabBu()){let n=0;const t=setInterval(()=>{if(grabBu()||++n>60)clearInterval(t)},1000)}
    $('rrTColl').onclick=()=>rrTab('jeux','rrPColl');
    $('rrBuSend').onclick=()=>{const b=document.querySelector('[data-go="m"]')||$('commBtn')||$('commLink');if(b)b.click()};
    $('rrEcTop').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const a=all().find(x=>x.name===b.dataset.n);if(a)openSheet(a)};
    $('rrTRadio').onclick=()=>{const p=$('playAll');if(p&&!p.disabled)p.click()};
    const st=$('rrStats');if(st)$('rrTStats').appendChild(st);}
  if(typeof SYNCED!=='undefined'&&!SYNCED)return;
  const A=all();
  const v=A.filter(a=>ytId(a.video)).length;$('rrTRadioN').textContent=`${rrFmt(v)} vidéos`;
  const n=Object.keys(RRH.cards).length;$('rrTColl').innerHTML=`<h3>Ma collection</h3><b>${n}</b><span>carte${n>1?'s':''} sur ${rrFmt(A.length)}</span><i class="rr-prog"><i style="width:${Math.min(100,n/(A.length||1)*100)}%"></i></i><em>Voir mes cartes →</em>`;
}
/* ---------- écoutes : comptées en temps réel (radio en continu, platine, vidéos des fiches, replays du lecteur intégré) ---------- */
/* une écoute = au moins 20 secondes de lecture d'un même artiste ; le serveur ignore les doublons (même appareil, même artiste, 10 min) */
const RRL={cur:null,sheetYT:null,sheetFor:null,ch:null,live:{},stats:null,t:0,pend:0,key:''};
function rrFmtN(n){return rrFmt(Number(n||0))}
function rrEcNowPlaying(){
  try{if(RP.yt&&RP.ready&&!rpEl().hidden&&RP.yt.getPlayerState&&RP.yt.getPlayerState()===1){const a=RP.q[RP.i];if(a)return{src:RP.src==='platine'?'platine':(RP.src==='fiche'&&a.name===RP.ficheName?'fiche':'radio'),name:a.name}}}catch(e){}
  try{if(RRL.sheetYT&&RRL.sheetYT.getPlayerState&&RRL.sheetYT.getPlayerState()===1&&$('sheet').classList.contains('open')&&RRL.sheetFor)return{src:'fiche',name:RRL.sheetFor}}catch(e){}
  try{const au=$('track'),pl=$('player');if(au&&pl&&pl.classList.contains('on')&&!au.paused&&!au.ended){const n=rrReplayName();if(n)return{src:'replay',name:n}}}catch(e){}
  return null}
/* lecteur intégré (replays, avant-premières) : on rattache le morceau à l'artiste du répertoire quand c'est possible */
function rrLetters(x){return norm(String(x||'')).replace(/[^a-z0-9]/g,'')}
function rrReplayName(){const raw=($('plTitle')&&$('plTitle').textContent)||'';const i=raw.lastIndexOf(' · ');const art=i>0?raw.slice(i+3):'',title=i>0?raw.slice(0,i):raw;
  if(art){if(RRL.rmKey===art)return RRL.rmName;
    const toks=String(art).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(t=>t.length>=3&&t!=='aka'&&t!=='the');
    const hit=all().find(x=>norm(x.name)===norm(art))||(toks.length?all().find(x=>{const L=rrLetters(x.name);return toks.every(t=>L.includes(t))}):null);
    RRL.rmKey=art;RRL.rmName=(hit?hit.name:art).slice(0,120);return RRL.rmName}
  return title.slice(0,120)}
function rrEcAttachSheet(){const fr=document.querySelector('#sheetBox .vframe iframe');
  if(!fr){RRL.sheetYT=null;return}if(fr.dataset.rrl)return;fr.dataset.rrl='1';RRL.sheetFor=(typeof cur!=='undefined'&&cur)?cur.name:null;RRL.sheetYT=null;
  if(!/enablejsapi=1/.test(fr.src))return;
  rpApi().then(()=>{try{RRL.sheetYT=new YT.Player(fr,{events:{onStateChange:e=>{if(e.data===1){try{if(RP.yt&&RP.yt.pauseVideo)RP.yt.pauseVideo()}catch(er){}try{rpMusicOff()}catch(er){}}}}})}catch(e){}}).catch(()=>{})}
function rrEcTick(){
  const np=rrEcNowPlaying(),k=np?np.src+'|'+np.name:'';
  if(np){if(!RRL.cur||RRL.cur.k!==k)RRL.cur={k,src:np.src,name:np.name,sec:0,done:false};RRL.cur.sec++;
    if(RRL.cur.sec>=20&&!RRL.cur.done){RRL.cur.done=true;rrEcAdd(RRL.cur.name,RRL.cur.src)}}
  if(k!==RRL.key){RRL.key=k;rrEcTrack(np)}
  if(++RRL.t>=60){RRL.t=0;rrEcStats()}
  if(!RRL.ch&&window.rrSB)rrEcInit()}
function rrEcAdd(name,src){const sb=window.rrSB;if(!sb)return;
  sb.rpc('add_listen',{p_name:name,p_src:src,p_uid:window.rrUID||''}).then(({data})=>{if(data===true){try{RRL.ch.send({type:'broadcast',event:'ecoute',payload:{n:name,s:src}})}catch(e){}rrEcBump(name)}})}
function rrEcBump(name){const S=RRL.stats;if(S){S.total=(+S.total||0)+1;S.today=(+S.today||0)+1;if(RRH.day&&RRH.day.name===name)S.artist=(+S.artist||0)+1;rrEcDraw()}clearTimeout(RRL.pend);RRL.pend=setTimeout(rrEcStats,4000)}
function rrEcTrack(np){try{if(RRL.ch&&RRL.ch.state==='joined')RRL.ch.track(np?{s:np.src,a:np.name}:{s:''})}catch(e){}}
function rrEcInit(){const sb=window.rrSB;if(!sb||RRL.ch)return;
  const ch=sb.channel('ecoutes',{config:{presence:{key:window.rrUID||String(Math.random())},broadcast:{self:false}}});RRL.ch=ch;
  ch.on('presence',{event:'sync'},()=>{const st=ch.presenceState(),c={radio:0,platine:0,fiche:0,replay:0};Object.values(st).forEach(arr=>{const p=(arr||[]).find(x=>x.s)||{};if(c[p.s]!=null)c[p.s]++});RRL.live=c;rrEcDraw()});
  ch.on('broadcast',{event:'ecoute'},m=>{const n=m&&m.payload&&m.payload.n;if(n)rrEcBump(n)});
  ch.subscribe(s=>{if(s==='SUBSCRIBED')rrEcTrack(rrEcNowPlaying())});
  rrEcStats()}
function rrEcStats(){const sb=window.rrSB;if(!sb)return;
  sb.rpc('listen_stats',{p_name:RRH.day?RRH.day.name:null}).then(({data})=>{if(data){RRL.stats=typeof data==='string'?JSON.parse(data):data;rrEcDraw()}})}
function rrEcDraw(){const c=RRL.live||{},n=(c.radio||0)+(c.platine||0)+(c.fiche||0)+(c.replay||0),S=RRL.stats;
  if($('rrEcNow')){$('rrEcNow').textContent=rrFmtN(n);$('rrEcNowL').textContent=n>1?'auditeurs en ce moment':'auditeur en ce moment';$('rrEcR').textContent=c.radio||0;$('rrEcP').textContent=c.platine||0;$('rrEcV').textContent=c.fiche||0;$('rrEcRp').textContent=c.replay||0}
  if(!S)return;
  if($('rrEcDay')){$('rrEcDay').textContent=rrFmtN(S.today);$('rrEcTot').textContent=rrFmtN(S.total);
    const top=Array.isArray(S.top)?S.top:[];$('rrEcTop').innerHTML=top.length?top.map(t=>`<li><button type="button" data-n="${esc(t.name)}">${esc(t.name)}</button><span>${rrFmtN(t.n)}</span></li>`).join(''):'<li class="rr-ec-empty">Les premières écoutes arrivent…</li>'}
  const e=$('rrNowEc');if(e&&S.artist!=null){e.hidden=false;e.textContent='🎧 '+rrFmtN(S.artist)+(+S.artist>1?' écoutes':' écoute')}}
/* ---------- onglets ---------- */
const RR_TABS=[['rep','🎵','Répertoire'],['jeux','🎮','Jeux'],['app','📲','Application'],['comm','💬','Communauté'],['about','ℹ️','À propos']];
function rrTabs(){
  const hd=document.querySelector('header');if(!hd||$('rrTabs'))return;
  const n=document.createElement('nav');n.id='rrTabs';n.className='rr-tabsbar';n.setAttribute('aria-label','Sections du site');
  n.innerHTML=`<div class="rr-tabs-in" role="tablist">${RR_TABS.map(([k,i,l])=>`<button type="button" role="tab" id="rrTab-${k}" data-t="${k}" aria-selected="${k==='rep'}" aria-controls="${k==='rep'?'rrRep':'rrPane'}"><span aria-hidden="true">${i}</span>${l}</button>`).join('')}</div>`;
  hd.before(n);
  const pane=document.createElement('section');pane.id='rrPane';pane.className='rr-pane';pane.setAttribute('role','tabpanel');pane.hidden=true;hd.after(pane);
  document.body.classList.add('rr-has-tabs');RRH.tab='rep';
  n.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(b)rrTab(b.dataset.t)});
  n.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const ks=RR_TABS.map(t=>t[0]);let i=ks.indexOf(RRH.tab)+(e.key==='ArrowRight'?1:-1);i=(i+ks.length)%ks.length;rrTab(ks[i]);$('rrTab-'+ks[i]).focus();e.preventDefault()});
  const nav=$('rrNav');if(nav)nav.addEventListener('click',e=>{if(e.target.closest('button')&&RRH.tab!=='rep')rrTab('rep',null,true)},true);
}
function rrTab(k,focusId,quiet){
  RRH.tab=k;document.body.dataset.rrTab=k;
  document.querySelectorAll('#rrTabs [data-t]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.t===k));b.tabIndex=b.dataset.t===k?0:-1});
  const pane=$('rrPane');pane.hidden=k==='rep';pane.setAttribute('aria-labelledby','rrTab-'+k);
  if(k==='jeux')rrPaneJeux();else if(k==='app')rrPaneApp();else if(k==='comm')rrPaneComm();else if(k==='about')rrPaneAbout();
  if(quiet)return;
  const sm=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
  if(k==='rep'){scrollTo({top:0,behavior:sm});return}
  const t=focusId&&$(focusId)||pane,bar=$('rrTabs').offsetHeight;
  scrollTo({top:Math.max(0,t.getBoundingClientRect().top+scrollY-bar-12),behavior:sm});
}
const rrClick=id=>{const b=$(id);if(b){b.hidden=false;b.click()}};
function rrPaneHead(sm,h,p){return `<div class="rr-pane-h"><small>${sm}</small><h2>${h}</h2><p>${p}</p></div>`}
function rrPaneJeux(){
  const A=all(),own=A.filter(a=>RRH.cards[a.name]).sort((x,y)=>RRH.cards[y.name]-RRH.cards[x.name]);
  const by={};own.forEach(a=>{const k=rrRarity(a).l;by[k]=(by[k]||0)+1});const pc=A.length?Math.round(own.length/A.length*1000)/10:0;
  $('rrPane').innerHTML=rrPaneHead('Jouer','Jeux','Deux façons de s’amuser avec le répertoire : un jeu d’arcade et une collection de cartes qui se remplit en écoutant.')+
   `<div class="rr-pane-grid">
     <article class="rr-pcard rr-pc-snake"><div class="rr-pc-ico" aria-hidden="true">🐍</div><h3>Snake Reggae</h3><p>Le jeu du serpent aux couleurs du reggae : guide-le, grandis sans te mordre la queue et bats ton record.</p><button type="button" class="rr-pbtn" id="rrPSnake">▶ Jouer</button></article>
     <article class="rr-pcard rr-pc-coll" id="rrPColl"><div class="rr-pc-ico" aria-hidden="true">🃏</div><h3>Cartes à collectionner</h3><p>Écoute un artiste avec le lecteur pendant au moins 20 secondes pour gagner sa carte. Ta collection reste sur cet appareil.</p>
       <div class="rr-cprog"><b>${own.length} carte${own.length>1?'s':''}</b><span>sur ${rrFmt(A.length)} · ${String(pc).replace('.',',')} %</span></div><span class="rr-prog" aria-hidden="true"><i style="width:${Math.min(100,pc)}%"></i></span>
       <div class="rr-ctags">${[['Pionnier','avant 1970'],['Légende','1970–1989'],['Classique','1990–2009'],['Nouvelle vague','depuis 2010']].map(([k,d])=>`<span title="${d}">${k} : ${by[k]||0}</span>`).join('')}</div></article>
   </div>
   <div class="rr-cards rr-cards-inline" id="rrPCards">${own.length?own.map(a=>`<button type="button" class="rr-cbtn" data-n="${esc(a.name)}" aria-label="${esc(a.name)} — ouvrir la fiche">${rrCardHTML(a)}</button>`).join(''):'<p class="rr-empty">Pas encore de carte. Va dans Répertoire et lance une vidéo avec ▶ pour gagner ta première !</p>'}</div>`;
  $('rrPSnake').onclick=()=>rrClick('snakeBtn');
  $('rrPCards').onclick=e=>{const c=e.target.closest('[data-n]');if(!c)return;const a=all().find(x=>x.name===c.dataset.n);if(a)openSheet(a)};
}
function rrPaneApp(){
  const st=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const x=window.rrInstallSteps?window.rrInstallSteps():null;
  $('rrPane').innerHTML=rrPaneHead('Sur ton écran d’accueil','Application','Installe le Répertoire Reggae comme une vraie appli : gratuite, sans store et sans compte.')+
   `<div class="rr-pane-grid">
     <article class="rr-pcard"><h3>Pourquoi l’installer ?</h3><ul class="rr-plist"><li><b>En un geste</b> : l’icône vinyle sur ton écran d’accueil ou ton bureau.</li><li><b>Plein écran</b> : sans la barre du navigateur.</li><li><b>Même hors connexion</b> : le répertoire reste consultable.</li><li><b>Toujours à jour</b> : de nouveaux artistes répertoriés en temps réel, régulièrement !</li></ul></article>
     <article class="rr-pcard rr-pc-app">${st?'<h3>C’est déjà fait ✓</h3><p>Tu utilises l’appli installée sur cet appareil.</p>':`<h3>${x?x.t:'Installer l’appli'}</h3>${x?`<ol class="rr-psteps">${x.s.map(s=>`<li>${s}</li>`).join('')}</ol>`:''}<button type="button" class="rr-pbtn" id="rrPInstall">📲 Installer maintenant</button>`}</article>
   </div>`;
  if($('rrPInstall'))$('rrPInstall').onclick=()=>rrClick('installBtn');
}
function rrPaneComm(){
  $('rrPane').innerHTML=rrPaneHead('Ensemble','Communauté','Un espace gratuit pour partager ta passion avec les autres fans.')+
   `<div class="rr-pane-grid rr-pg3">
     <article class="rr-pcard"><div class="rr-pc-ico" aria-hidden="true">📣</div><h3>Big up signés</h3><p>Envoie un big up à un artiste ou à la communauté, signé de ton pseudo.</p></article>
     <article class="rr-pcard"><div class="rr-pc-ico" aria-hidden="true">💬</div><h3>Tchat en direct</h3><p>Discute avec les autres fans pendant que la musique tourne.</p></article>
     <article class="rr-pcard"><div class="rr-pc-ico" aria-hidden="true">🗳️</div><h3>Vote et propositions</h3><p>Vote pour l’artiste du mois et propose un artiste qui manque au répertoire.</p></article>
   </div><div class="rr-pane-act"><button type="button" class="rr-pbtn" id="rrPComm">💬 Ouvrir la communauté</button><button type="button" class="rr-pbtn rr-pbtn2" id="rrPShare">★ Partager ma sélection</button></div>`;
  $('rrPComm').onclick=()=>rrClick('commBtn');$('rrPShare').onclick=()=>rrClick('selBtn');
}
function rrPaneAbout(){
  const ab=document.querySelector('#about .box');let h='';
  if(ab){const c=ab.cloneNode(true);c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));c.querySelectorAll('button.close,[data-close],.act button,.kick,h2').forEach(e=>e.remove());h=c.innerHTML}
  $('rrPane').innerHTML=rrPaneHead('Le projet','À propos','')+`<div class="about rr-pabout"><article class="rr-pcard">${h||'<p>Le Répertoire Reggae recense les artistes reggae de 1950 à aujourd’hui.</p>'}</article></div>`;
}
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
function rrEarn(a){if(!a||RRH.cards[a.name])return;RRH.cards[a.name]=Date.now();rrSaveCards();const r=rrRarity(a);toast(`🃏 Nouvelle carte : ${a.name} (${r.l})`);try{rrBento()}catch(e){}try{if(RRH.tab==='jeux')rrPaneJeux()}catch(e){}}
let RR_LASTDAY=rrDayIndex();
/* artiste « en cours » pour le macaron : aussi pendant le chargement ou une pub YouTube (tant que la lecture n'est ni en pause ni finie) */
function rrLabelNow(){
  try{if(RP.yt&&!rpEl().hidden&&RP.yt.getPlayerState){const st=RP.yt.getPlayerState(),a=RP.q[RP.i];if(a&&st!==2&&st!==0&&st!==5)return{src:'radio',name:a.name}}}catch(e){}
  try{if(RRL.sheetYT&&RRL.sheetYT.getPlayerState&&$('sheet').classList.contains('open')&&RRL.sheetFor){const st=RRL.sheetYT.getPlayerState();if(st===1||st===3||st===-1&&RRL.sheetStarted)return{src:'fiche',name:RRL.sheetFor}}}catch(e){}
  return null}
function rrTick(){let playing=false;try{rrEcAttachSheet();rrEcTick()}catch(e){}
  const di=rrDayIndex();if(di!==RR_LASTDAY){RR_LASTDAY=di;try{rrDeck()}catch(e){}}
  if(new Date().getSeconds()===0&&$('rrNowNext'))$('rrNowNext').textContent='Prochain artiste dans '+rrNextIn();
  try{const pl=$('player');if(pl&&pl.classList.contains('on'))playing=true}catch(e){}
  try{if(RRL.sheetYT&&RRL.sheetYT.getPlayerState&&RRL.sheetYT.getPlayerState()===1&&RRL.sheetFor){const a=all().find(x=>x.name===RRL.sheetFor);if(a){RRH.sec[a.name]=(RRH.sec[a.name]||0)+1;if(RRH.sec[a.name]>=20)rrEarn(a)}}}catch(e){}
  try{if(RP.yt&&RP.ready&&!rpEl().hidden&&RP.yt.getPlayerState&&RP.yt.getPlayerState()===1){playing=true;const a=RP.q[RP.i];if(a){RRH.sec[a.name]=(RRH.sec[a.name]||0)+1;if(RRH.sec[a.name]>=20)rrEarn(a)}}}catch(e){}
  /* le macaron du vinyle prend le nom de l'artiste en écoute (radio, platine, fiche, artiste au hasard…), sinon celui de l'artiste du jour */
  try{const np=rrEcNowPlaying()||rrLabelNow(),la=np?all().find(x=>x.name===np.name):null;if(la)playing=true;const tg=la||RRH.day,lb=$('rrLab');
    if(tg&&lb&&RRH.labFor!==tg.name){RRH.labFor=tg.name;lb.innerHTML=rrLabelHTML(tg);lb.title=(la?'En écoute : ':'Macaron : ')+tg.name}}catch(e){}
  const d=$('rrDeck');if(d)d.classList.toggle('spin',playing);}
/* fermer une fiche dont la vidéo joue : la vidéo continue dans la petite fenêtre du lecteur, au même moment, puis enchaîne comme la radio */
function rrSheetToMini(){const p=RRL.sheetYT;if(!p||!p.getPlayerState||!$('sheet').classList.contains('open'))return;
  const st=p.getPlayerState();if(st!==1&&st!==3)return;
  const a=all().find(x=>x.name===RRL.sheetFor),id=a&&ytId(a.video);if(!id)return;
  let t=0;try{t=p.getCurrentTime()||0}catch(e){}try{p.pauseVideo()}catch(e){}
  let q=last.filter(x=>ytId(x.video)),i=q.indexOf(a);if(i<0){q=[a,...q.filter(x=>x!==a)];i=0}
  RP.src='fiche';RP.ficheName=a.name;RP.q=q;RP.startedAt=Date.now();
  const el=rpEl();el.hidden=false;el.classList.remove('min');const mb=$('rpMin');if(mb){mb.textContent='▾';mb.setAttribute('aria-label','Réduire la vidéo')}
  try{rpMusicOff()}catch(e){}rpLoad(i);
  let n=0;const iv=setInterval(()=>{n++;try{if(RP.yt&&RP.ready&&RP.yt.getVideoData&&RP.yt.getVideoData().video_id===id&&RP.yt.getPlayerState()===1){if(t>2)RP.yt.seekTo(t,true);clearInterval(iv)}}catch(e){}if(n>60)clearInterval(iv)},250);
  toast('▶ '+a.name+' continue dans le lecteur')}
if(typeof closeSheet==='function'&&!closeSheet.rrMini){const _cs=closeSheet;closeSheet=function(){try{rrSheetToMini()}catch(e){}return _cs.apply(this,arguments)};closeSheet.rrMini=1}
function rrHome(){try{rrDeck()}catch(e){}try{rrBento()}catch(e){}try{rrTabs()}catch(e){}}
setInterval(rrTick,1000);
try{rrHome()}catch(e){}
