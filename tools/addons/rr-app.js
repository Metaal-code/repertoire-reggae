/* rr-app : application installable (manifeste + service worker + bouton Installer) */
(()=>{
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!/claude/i.test(location.hostname)){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
  const b=$('installBtn');if(!b||standalone)return;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let ev=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;b.hidden=false});
  addEventListener('appinstalled',()=>{b.hidden=true;toast('Appli installée ✓ Retrouve-la sur ton écran d’accueil')});
  if(ios)b.hidden=false;
  b.onclick=async()=>{
    if(ev){ev.prompt();try{await ev.userChoice}catch(e){}ev=null;return}
    if(ios){toast('Sur iPhone : touche le bouton Partager ⬆️ puis « Sur l’écran d’accueil »');return}
    toast('Dans le menu du navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil »');
  };
})();
