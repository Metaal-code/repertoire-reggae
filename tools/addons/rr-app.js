/* rr-app : application installable (manifeste + service worker + bouton Installer + aide par téléphone) */
(()=>{
  const ua=navigator.userAgent||'';
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!/claude/i.test(location.hostname)){addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{try{r.update()}catch(e){}}).catch(()=>{}))}
  const b=$('installBtn');if(!b||standalone)return;
  const ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const android=/android/i.test(ua);
  const inApp=/FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|Snapchat|TikTok|Line\//i.test(ua)||(android&&/; wv\)/.test(ua));
  const samsung=/SamsungBrowser/i.test(ua),firefox=/Firefox|FxiOS/i.test(ua),iosOther=ios&&/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  let ev=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;b.hidden=false});
  addEventListener('appinstalled',()=>{b.hidden=true;closeHelp();toast('Appli installée ✓ Retrouve-la sur ton écran d’accueil')});
  if(ios||android||inApp)b.hidden=false;
  const steps=()=>{
    if(inApp)return{t:'Ouvre d’abord le site dans ton navigateur',s:['Tu es dans le navigateur intégré d’une appli (Facebook, Instagram, Messenger…), qui ne permet pas d’installer.','Touche ⋯ ou ⋮ en haut à droite, puis « Ouvrir dans le navigateur » (ou « Ouvrir dans Chrome / Safari »).','Une fois le site ouvert dans Chrome ou Safari, touche à nouveau « 📲 Installer l’appli ».'],link:true};
    if(ios&&iosOther)return{t:'Installer sur iPhone',s:['Touche le bouton Partager <b>⬆️</b> (en haut à droite ou en bas selon le navigateur).','Choisis « Sur l’écran d’accueil » (fais défiler la liste si besoin), puis « Ajouter ».','Si l’option n’apparaît pas, ouvre le site dans <b>Safari</b> et recommence.'],link:true};
    if(ios)return{t:'Installer sur iPhone / iPad',s:['Dans Safari, touche le bouton Partager <b>⬆️</b> (le carré avec une flèche, en bas de l’écran).','Fais défiler et choisis « Sur l’écran d’accueil ».','Touche « Ajouter » : l’icône vinyle apparaît sur ton écran d’accueil.']};
    if(samsung)return{t:'Installer avec Samsung Internet',s:['Touche le menu <b>≡</b> en bas à droite.','Choisis « Ajouter la page à », puis « Écran d’accueil ».','Valide avec « Ajouter ».']};
    if(firefox)return{t:'Installer avec Firefox',s:['Touche le menu <b>⋮</b>.','Choisis « Installer » ou « Ajouter à l’écran d’accueil ».','Valide : l’icône apparaît sur ton écran d’accueil.']};
    if(android)return{t:'Installer sur Android',s:['Dans Chrome, touche le menu <b>⋮</b> en haut à droite.','Choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».','Valide avec « Installer ».']};
    return{t:'Installer l’appli',s:['Dans la barre d’adresse, clique sur l’icône d’installation (écran avec une flèche).','Ou ouvre le menu du navigateur et choisis « Installer Répertoire Reggae ».']};
  };
  window.rrInstallSteps=steps;
  let box=null;
  function closeHelp(){if(box){box.remove();box=null}}
  function openHelp(){
    closeHelp();const x=steps();box=document.createElement('div');box.id='rrInstall';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',x.t);
    box.innerHTML=`<div class="ri-box"><h3>📲 ${x.t}</h3><ol>${x.s.map(s=>`<li>${s}</li>`).join('')}</ol>${x.link?'<button id="riCopy">🔗 Copier le lien du site</button>':''}<button id="riClose" class="pri">J’ai compris</button></div>`;
    document.body.appendChild(box);
    box.addEventListener('click',e=>{if(e.target===box)closeHelp()});$('riClose').onclick=closeHelp;$('riClose').focus();
    if(x.link)$('riCopy').onclick=()=>{const u=location.origin+location.pathname;(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('Lien copié ✓ Colle-le dans Chrome ou Safari'),()=>{try{prompt('Lien du site :',u)}catch(e){}})};
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeHelp()});
  b.onclick=async()=>{if(ev&&!inApp){ev.prompt();try{await ev.userChoice}catch(e){}ev=null;return}openHelp()};
})();
