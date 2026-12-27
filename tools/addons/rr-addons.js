/* rr-addons : frise chronologique + lecture en continu (inséré dans le bloc principal) */
const FR0=1950,FR1=Math.max(2026,new Date().getFullYear());
function yrOK(a){if(st.y0==null&&st.y1==null)return true;const y=a.year?Math.max(FR0,a.year):0;return !!y&&y>=(st.y0??FR0)&&y<=(st.y1??FR1)}
function drawFrise(){
  const fz=$('frise');if(!fz)return;
  const rows=filt({...st,noYR:true},dec),m=new Array(FR1-FR0+1).fill(0);
  rows.forEach(a=>{if(a.year){const y=Math.min(FR1,Math.max(FR0,a.year));m[y-FR0]++}});
  const mx=Math.max(1,...m),a0=st.y0??FR0,a1=st.y1??FR1;
  $('frBars').innerHTML=m.map((n,i)=>`<i class="${FR0+i>=a0&&FR0+i<=a1?'in':''}" style="height:${n?Math.max(6,n/mx*100):3}%" title="${FR0+i} : ${n} artiste${n>1?'s':''}"></i>`).join('');
  $('frA').value=a0;$('frB').value=a1;
  const W=FR1-FR0;$('frSel').style.left=`calc(11px + (100% - 22px) * ${(a0-FR0)/W})`;$('frSel').style.width=`calc((100% - 22px) * ${(a1-a0)/W})`;
  const full=a0===FR0&&a1===FR1;
  $('frLab').textContent=full?`${FR0} → aujourd'hui`:a0===a1?`${a0}`:`${a0} → ${a1}`;
  $('frReset').hidden=full;
}
(()=>{if(!$('frise'))return;
  $('frA').min=$('frB').min=FR0;$('frA').max=$('frB').max=FR1;
  $('frTicks').innerHTML=[1950,1960,1970,1980,1990,2000,2010,2020].filter(y=>FR1-y>=5).concat([FR1]).map(y=>`<span style="left:${(y-FR0)/(FR1-FR0)*100}%">${y}</span>`).join('');
  let raf=0;
  const upd=src=>{let a=+$('frA').value,b=+$('frB').value;if(a>b){if(src==='a')a=b;else b=a}
    st.y0=a===FR0&&b===FR1?null:a;st.y1=a===FR0&&b===FR1?null:b;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{shown=150;render()})};
  $('frA').addEventListener('input',()=>upd('a'));$('frB').addEventListener('input',()=>upd('b'));
  /* toucher la barre déplace la poignée la plus proche */
  $('frBars').addEventListener('click',e=>{const r=$('frBars').getBoundingClientRect(),y=Math.min(FR1,Math.max(FR0,Math.round(FR0+(e.clientX-r.left)/r.width*(FR1-FR0))));
    const a0=st.y0??FR0,a1=st.y1??FR1;if(Math.abs(y-a0)<=Math.abs(y-a1))$('frA').value=y;else $('frB').value=y;upd('x')});
  $('frReset').onclick=()=>{st.y0=st.y1=null;shown=150;render()};
})();

/* ---------- lecture en continu ---------- */
const RP={q:[],i:0,shuf:false,yt:null,ready:false,startedAt:0};
const rpEl=()=>$('rrPlayer');
function rpLabel(){try{rrDesign()}catch(e){}const b=$('playAll');if(!b)return;const n=last.filter(a=>ytId(a.video)).length;b.textContent=`▶ Tout écouter (${n} vidéo${n>1?'s':''})`;b.disabled=!n}
function rpMusicOff(){/* met en pause le lecteur musical du site sans changer sa préférence enregistrée */
  const pl=$('player');if(!pl||!pl.classList.contains('on'))return;let prev=null;try{prev=localStorage.getItem('reggae-music')}catch(e){}
  try{$('playBtn').click()}catch(e){}try{prev==null?localStorage.removeItem('reggae-music'):localStorage.setItem('reggae-music',prev)}catch(e){}}
function rpApi(){return new Promise(res=>{if(window.YT&&YT.Player)return res();const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();res()};
  if(!document.getElementById('rrYTapi')){const s=document.createElement('script');s.id='rrYTapi';s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)}})}
function rpShow(){const a=RP.q[RP.i];if(!a)return;$('rpName').textContent=a.name;$('rpPos').textContent=`${RP.i+1} / ${RP.q.length} · ${a.country||''}${a.year?' · '+a.year:''}`;$('rpPlay').textContent='❚❚'}
async function rpLoad(i){if(!RP.q.length)return;RP.i=(i+RP.q.length)%RP.q.length;rpShow();const id=ytId(RP.q[RP.i].video);
  await rpApi();
  if(!RP.yt){RP.yt=new YT.Player('rpYT',{host:'https://www.youtube-nocookie.com',videoId:id,playerVars:{autoplay:1,rel:0,playsinline:1,modestbranding:1},
     events:{onReady:e=>{RP.ready=true;try{e.target.playVideo()}catch(err){}},
       onStateChange:e=>{if(e.data===0)rpLoad(RP.i+1);if(e.data===1){$('rpPlay').textContent='❚❚';rpMusicOff()}if(e.data===2)$('rpPlay').textContent='▶'},
       onError:()=>setTimeout(()=>rpLoad(RP.i+1),400)}});}
  else{try{RP.yt.loadVideoById(id)}catch(e){}}
}
function rpStart(){
  let q=last.filter(a=>ytId(a.video));if(!q.length){toast('Aucune vidéo pour ces filtres');return}
  if(RP.shuf){q=q.slice();for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]]}}
  RP.q=q;RP.startedAt=Date.now();rpEl().hidden=false;rpEl().classList.remove('min');rpMusicOff();setTimeout(rpMusicOff,600);setTimeout(rpMusicOff,1500);rpLoad(0);
  toast(`Lecture en continu : ${q.length} vidéo${q.length>1?'s':''}`);
}
function rpStop(){try{RP.yt&&RP.yt.stopVideo()}catch(e){}rpEl().hidden=true}
(()=>{if(!$('playAll'))return;
  $('playAll').onclick=rpStart;
  $('rpPrev').onclick=()=>rpLoad(RP.i-1);$('rpNext').onclick=()=>rpLoad(RP.i+1);
  $('rpPlay').onclick=()=>{if(!RP.yt||!RP.ready)return;const s=RP.yt.getPlayerState();s===1?RP.yt.pauseVideo():RP.yt.playVideo()};
  $('rpShuf').onclick=()=>{RP.shuf=!RP.shuf;$('rpShuf').classList.toggle('on',RP.shuf);$('rpShuf').setAttribute('aria-pressed',RP.shuf);
    if(RP.q.length>1&&RP.shuf){const cur=RP.q[RP.i],rest=RP.q.filter((_,k)=>k!==RP.i);for(let i=rest.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]]}RP.q=[cur,...rest];RP.i=0;rpShow()}};
  $('rpMin').onclick=()=>{const m=rpEl().classList.toggle('min');$('rpMin').textContent=m?'▴':'▾';$('rpMin').setAttribute('aria-label',m?'Afficher la vidéo':'Réduire la vidéo')};
  $('rpClose').onclick=rpStop;
  $('rpTi').onclick=()=>{const a=RP.q[RP.i];if(a)openSheet(a)};
  /* si le lecteur musical du site repart, on met la vidéo en pause (sauf juste après le lancement) */
  const pl=$('player');if(pl)new MutationObserver(()=>{if(!pl.classList.contains('on')||rpEl().hidden||!RP.yt||!RP.ready)return;
    if(Date.now()-RP.startedAt<3000){rpMusicOff();return}try{if(RP.yt.getPlayerState()===1)RP.yt.pauseVideo()}catch(e){}}).observe(pl,{attributes:true,attributeFilter:['class']});
})();
try{drawFrise();rpLabel()}catch(e){}
