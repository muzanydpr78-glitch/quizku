'use strict';
(()=>{
 const script=document.currentScript;
 if(!script||!window.isSecureContext||!('serviceWorker' in navigator))return;
 const root=new URL('../',script.src);
 if(root.origin!==location.origin)return;
 const translate=s=>window.QuizKuI18n?.t(s)??s;
 let promptEvent=null,installed=false,busy=false;
 const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const regions=()=>Array.from(document.querySelectorAll('[data-pwa-install]'));
 const sync=()=>regions().forEach(region=>{region.hidden=installed||standalone();const button=region.querySelector('button');if(button)button.disabled=busy});
 const showHelp=(region,message)=>{
  const help=region.querySelector('[data-pwa-help]'),button=region.querySelector('button');
  if(!help)return;help.textContent=translate(message);help.hidden=false;button?.setAttribute('aria-expanded','true');
 };
 const instructions='Di Chrome atau Edge, buka menu browser dan pilih Instal aplikasi atau Tambahkan ke layar utama jika tersedia. Di Safari iPhone, pilih Bagikan lalu Tambah ke Layar Utama.';
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;sync()});
 window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;sync()});
 const display=window.matchMedia('(display-mode: standalone)');
 if(display.addEventListener)display.addEventListener('change',sync);else display.addListener?.(sync);
 function ready(){
  for(const region of regions()){
   const button=region.querySelector('button');if(!button)continue;
   button.addEventListener('click',async()=>{
    if(installed||standalone()||busy)return;
    if(!promptEvent){const help=region.querySelector('[data-pwa-help]');if(help&&!help.hidden){help.hidden=true;button.setAttribute('aria-expanded','false')}else showHelp(region,instructions);return}
    const event=promptEvent;promptEvent=null;busy=true;sync();
    try{await event.prompt();const choice=await event.userChoice;if(choice?.outcome==='accepted')showHelp(region,'Ikuti proses instalasi dari browser.');else showHelp(region,instructions)}
    catch{showHelp(region,instructions)}
    finally{busy=false;sync()}
   });
  }
  sync();
  navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname,updateViaCache:'none'}).catch(error=>console.warn('QuizKu PWA: service worker registration failed.',error?.name||'Error'));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
