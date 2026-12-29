/* rr-design : éléments ajoutés par le nouveau dessin (chiffres, pastilles, bouton ▶, bandeau de fiche, barre téléphone) */
const RRI={play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>'};
/* miniatures : la photo de l'artiste si elle existe, sinon son « onde sonore » (unique, calculée depuis son nom) */
function rrHash(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h}
function rrRand(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function rrWaveBars(name,n){const r=rrRand(rrHash(name)),ph=[0,1,2,3].map(()=>r()*6.283),fr=[0,1,2,3].map(()=>.05+r()*.35),out=[];
  for(let i=0;i<n;i++){let v=0;for(let k=0;k<4;k++)v+=Math.sin(i*fr[k]+ph[k]);out.push(Math.min(1,Math.abs(v/4)*.8+r()*.2+.08))}return out}
function rrWaveSVG(name,label){const n=28,b=rrWaveBars(name,n),st=84/n,w=st*.64,cols=['#d7263d','#f2b705','#1f9d55'];
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(label||'')}" preserveAspectRatio="xMidYMid slice"><rect width="100" height="100" fill="#14110c"/>`+
    b.map((v,i)=>{const h=Math.max(5,v*80);return `<rect x="${(8+i*st).toFixed(2)}" y="${(50-h/2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${(w/2).toFixed(2)}" fill="${cols[Math.min(2,Math.floor(i/n*3))]}"/>`}).join('')+'</svg>'}
function rrThumb(a){if(!a)return null;if(Array.isArray(a.photos)&&a.photos.length){const ph=a.photos[0];return{kind:'photo',src:ph.f||ph.u,alt:ph.u}}return{kind:'wave',name:a.name}}
function rrThumbEl(t,cls){if(t.kind==='wave'){const sp=document.createElement('span');sp.className=cls+' rr-wave';sp.setAttribute('aria-hidden','true');sp.innerHTML=rrWaveSVG(t.name,'');return sp}
  const im=document.createElement('img');im.className=cls;im.alt='';im.loading='lazy';im.decoding='async';im.src=t.src;im.onerror=()=>{if(t.alt&&im.src.indexOf(t.alt)<0)im.src=t.alt;else im.replaceWith(rrThumbEl({kind:'wave',name:''},cls))};return im}
function rrFmt(n){return n>=1000?n.toLocaleString('fr-FR'):String(n)}
function rrPlayFrom(a){
  let q=last.filter(x=>ytId(x.video));let i=q.indexOf(a);
  if(i<0){q=[a,...q.filter(x=>x!==a)];i=0}
  if(!ytId(a.video)){toast('Pas de vidéo pour cet artiste');return}
  try{RP.src='radio';RP.q=q;RP.startedAt=Date.now();rpEl().hidden=false;rpEl().classList.remove('min');rpMusicOff();setTimeout(rpMusicOff,600);setTimeout(rpMusicOff,1500);rpLoad(i)}catch(e){}
}
function rrDesign(){
  /* chiffres clés */
  const sub=$('sub'),tag=document.querySelector('header .tag');
  if(tag&&!$('rrStats')){const d=document.createElement('div');d.className='rr-stats';d.id='rrStats';d.setAttribute('aria-live','polite');tag.after(d);
  }
  if($('rrStats')){
    if(typeof SYNCED!=='undefined'&&!SYNCED){$('rrStats').innerHTML='<div><b>…</b><span>chargement</span></div>';sub&&sub.classList.remove('rr-hide')}
    else{const A=all(),pays=new Set(A.map(a=>a.country).filter(Boolean)).size,v=A.filter(a=>ytId(a.video)).length;
      $('rrStats').innerHTML=`<div><b>${rrFmt(A.length)}</b><span>artistes</span></div><div><b>${pays}</b><span>pays</span></div><div><b>${rrFmt(v)}</b><span>vidéos</span></div>`;sub&&sub.classList.add('rr-hide')}
  }
  /* pastilles genre + type */
  const fl=document.querySelector('.filters');
  if(fl&&!$('rrFil')){const w=document.createElement('div');w.className='rr-fil';w.id='rrFil';
    w.innerHTML='<div class="rr-row" id="rrGen" role="group" aria-label="Genre"></div><div class="rr-row"><small>Type</small><div class="rr-seg" id="rrType" role="group" aria-label="Type"><button type="button" data-t="">Tous</button><button type="button" data-t="P">Solo</button><button type="button" data-t="G">Groupes</button></div></div>';
    fl.after(w);
    $('rrGen').addEventListener('click',e=>{const b=e.target.closest('button[data-g]');if(!b)return;st.genre=st.genre===b.dataset.g?'':b.dataset.g;rer()});
    $('rrType').addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b)return;st.type=b.dataset.t;rer()});}
  if($('rrGen')){const opts=[...$('g').options];
    $('rrGen').innerHTML='<small>Genre</small>'+opts.map(o=>{const m=o.textContent.match(/^(.*?)\s*\((\d+)\)$/)||[0,o.textContent,''];const lab=o.value?m[1]:'Tous';
      return `<button type="button" class="rr-pill" data-g="${esc(o.value)}" aria-pressed="${st.genre===o.value}">${esc(lab)}<i>${m[2]}</i></button>`}).join('');
    $('rrType').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String((st.type||'')===b.dataset.t)));}
  /* bouton ▶ sur chaque carte */
  $('list').querySelectorAll('.row').forEach(r=>{const a0=last[+r.dataset.k],t=rrThumb(a0),y=r.querySelector('.yr');
    if(t&&y&&!y.querySelector('.rr-thumb')){y.dataset.y=y.textContent.trim();y.appendChild(rrThumbEl(t,'rr-thumb'));r.classList.add('has-thumb')}});
  $('list').querySelectorAll('.row').forEach(r=>{if(r.querySelector('.rr-play'))return;const a=last[+r.dataset.k];if(!a||!ytId(a.video))return;
    const b=document.createElement('button');b.type='button';b.className='rr-play';b.dataset.p=r.dataset.k;b.setAttribute('aria-label','Écouter '+a.name);b.innerHTML=RRI.play;r.appendChild(b)});
  try{rrHome()}catch(e){}
}
(()=>{
  const L=$('list');if(!L)return;
  L.addEventListener('click',e=>{const b=e.target.closest('.rr-play');if(!b)return;e.stopPropagation();e.preventDefault();rrPlayFrom(last[+b.dataset.p])},true);
  L.addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('.rr-play')&&(e.key==='Enter'||e.key===' ')){e.stopPropagation()}},true);
  /* bandeau de la fiche artiste + bouton radio */
  const box=$('sheetBox');
  if(box)new MutationObserver(()=>{if(box.querySelector('.rr-banner'))return;const big=box.querySelector(':scope>.big'),h=box.querySelector(':scope>h2');if(!big||!h)return;
    const ban=document.createElement('div');ban.className='rr-banner';box.insertBefore(ban,big);ban.append(big,h);
    const tb=rrThumb(cur);if(tb){ban.classList.add('has-thumb');ban.appendChild(rrThumbEl(tb,'rr-bthumb'))}
    const act=box.querySelector('.act');if(act&&cur&&ytId(cur.video)&&!$('rrRadio')){const a=cur,b=document.createElement('button');b.id='rrRadio';b.type='button';b.innerHTML='▶ Lancer sa radio';b.onclick=()=>{closeSheet();rrPlayFrom(a)};act.prepend(b)}
  }).observe(box,{childList:true});
  /* barre de navigation sur téléphone */
  if(!$('rrNav')){const n=document.createElement('nav');n.id='rrNav';n.setAttribute('aria-label','Navigation');
    const ic=p=>`<span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg></span>`;
    n.innerHTML=[['home','Accueil','M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],['frise','Frise','M3 12h18M7 8v8M12 5v14M17 9v6'],['radio','Radio','M4 10h16v10H4zM8 6l8-3M9 15h.01M15 15h.01'],['sel','Sélection','M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],['comm','Communauté','M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6M2 20a6 6 0 0 1 12 0M14 20a6 6 0 0 1 8 0']]
      .map(([k,l,p],i)=>`<button type="button" data-n="${k}" aria-current="${i===0}">${ic(p)}${l}</button>`).join('');
    document.body.appendChild(n);
    const sm=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
    const go=el=>{if(el)scrollTo({top:el.getBoundingClientRect().top+scrollY-12,behavior:sm})};
    n.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;n.querySelectorAll('button').forEach(x=>x.setAttribute('aria-current',String(x===b)));
      const k=b.dataset.n;
      if(k==='home')scrollTo({top:0,behavior:sm});
      else if(k==='frise')go($('frise'));
      else if(k==='radio'){const p=$('playAll');if(p&&!p.disabled)p.click()}
      else if(k==='sel'){if(!st.fav){st.fav=true;rer()}go($('list'))}
      else if(k==='comm'){const c=$('commBtn')||$('commLink');if(c)c.click()}});}
})();
try{rrDesign()}catch(e){}
