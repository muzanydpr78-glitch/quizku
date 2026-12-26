'use strict';
(() => {
 const $=s=>document.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const paths={
 user:['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2','M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM19 8v6m-3-3h6'],
 key:['M15 7a5 5 0 1 0-5 5l2 2h3v3h3v3h3v-6l-6-7Z'],
 shield:['m12 3 8 3v6c0 5-5 8-8 9-3-1-8-4-8-9V6l8-3Zm-3 9 2 2 4-4'],
 review:['M6 4h12v17H6ZM9 4V2h6v2m-6 7 2 2 4-4m-6 7h6'],
 trash:['M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7'],
 share:['M12 3v12m-4-8 4-4 4 4M5 10v10h14V10'],
 image:['M3 4h18v16H3Zm1 12 5-5 4 4 3-3 5 5M15 8h.01'],
 form:['M5 3h14v18H5Zm4 5h6m-6 4h6m-6 4h4'],
 gear:['M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3M8 16l-3 3','M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z'],
 camera:['M3 7h4l2-3h6l2 3h4v13H3Zm9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'],
 info:['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 9v6m0-10h.01']
 };
 function icon(kind){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','icon');s.setAttribute('aria-hidden','true');for(const d of paths[kind]||paths.info){const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',d);s.append(p)}return s}
 function modalTone(id,title){
  const t=(id+' '+title).toLowerCase();
  if(/hapus|cabut|delete|dicabut|tutup form|revoke|revoked|close form/.test(t))return ['trash','danger'];
  if(/password|reset password/.test(t))return ['key','cyan'];
  if(/buat akun|akun saya|user|create account|my account/.test(t)&&!/ubah akses|change access/.test(t))return ['user','blue'];
  if(/akses|status|aktifkan|access|activate/.test(t))return ['shield','blue'];
  if(/review|uraian|nilai|score|essay/.test(t))return ['review','purple'];
  if(/bagikan|share/.test(t))return ['share','success'];
  if(/kamera|camera/.test(t))return ['camera','cyan'];
  if(/gambar|template|preview|pratinjau|image/.test(t))return ['image','blue'];
  if(/pengaturan|dimensi|konfigurasi|settings|dimension|configuration/.test(t))return ['gear','blue'];
  if(/form|kirim|sertifikat|submit|certificate/.test(t))return ['form','blue'];
  return ['info','blue'];
 }
 const modalObservers=new WeakMap();
 function setupModal(d){
  if(!d.isConnected)return;
  const head=d.querySelector('.dialog-head');if(!head)return;
  d.classList.add('qz-modal');head.classList.add('qz-context-head');
  const heading=head.querySelector('h2,h3');if(!heading)return;
  let badge=head.querySelector('.qz-modal-icon');if(!badge){badge=document.createElement('span');badge.className='qz-modal-icon';badge.setAttribute('aria-hidden','true');head.prepend(badge)}
  function update(){const [kind,tone]=modalTone(d.id,heading.textContent);if(badge.dataset.kind!==kind){badge.replaceChildren(icon(kind));badge.dataset.kind=kind}badge.dataset.tone=tone}
  update();if(!modalObservers.has(d)){const ob=new MutationObserver(update);ob.observe(heading,{childList:true,subtree:true,characterData:true});modalObservers.set(d,ob)}
  // Separate header, scrollable content and actions; preserve forms and existing DOM listeners.
  if(d.dataset.qzStructure)return;
  d.dataset.qzStructure='true';
  const form=Array.from(d.children).find(n=>n.tagName==='FORM');
  // Whitespace before the header must never become the insertion anchor.
  // Normalize element order explicitly, preserving each original node and listener.
  if(head.parentNode===d)d.prepend(head);
  const wrap=(host,exclude,footer)=>{
   const body=document.createElement('div');body.className='qz-modal-body';
   const children=Array.from(host.childNodes).filter(n=>!exclude.includes(n));
   host.insertBefore(body,footer||null);
   for(const n of children)body.append(n);
   if(footer)host.append(footer);
   return body;
  };
  const directActions=Array.from(d.children).find(n=>n.classList.contains('dialog-actions'));
  if(directActions)directActions.classList.add('qz-modal-actions');
  if(form&&Array.from(d.children).every(n=>n===head||n===form||n===directActions)){
   form.classList.add('qz-dialog-form');
   const actions=Array.from(form.children).find(n=>n.classList.contains('dialog-actions'));
   if(actions)actions.classList.add('qz-modal-actions');
   d.append(form);if(directActions)d.append(directActions);
   wrap(form,[actions],actions);
  }else wrap(d,[head,directActions],directActions);
 }
 for(const d of all('dialog'))setupModal(d);
 const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'&&r.target.tagName==='DIALOG'){if(r.target.open)setupModal(r.target);continue}for(const n of r.addedNodes){if(n.nodeType!==1)continue;if(n.tagName==='DIALOG')setupModal(n);for(const d of all('dialog',n))setupModal(d);const parent=n.closest('dialog');if(parent&&!parent.classList.contains('qz-modal'))setupModal(parent)}}});
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 // Thin auto-hide: reflect actual scrolling; no event cancellation, no custom scrolling.
 const scrollTimers=new WeakMap();
 document.addEventListener('scroll',e=>{const node=e.target===document?document.documentElement:e.target;if(!node?.classList)return;node.classList.add('qz-scrolling');clearTimeout(scrollTimers.get(node));scrollTimers.set(node,setTimeout(()=>node.classList.remove('qz-scrolling'),850))},true);
 // Focused builder derives its mode from existing view state, without replacing lifecycle logic.
 const editor=$('#editor-view');
 if(editor){
  const bar=editor.querySelector('.qz-editor-bar'),settings=editor.querySelector('.editor-settings');
  const fit=()=>{const active=!editor.hidden;document.body.classList.toggle('qz-editor-mode',active);if(!active||!bar||!settings)return;const offset=Math.ceil(bar.getBoundingClientRect().height)+22;document.documentElement.style.setProperty('--qz-editor-offset',offset+'px');settings.classList.toggle('qz-settings-fit',settings.scrollHeight<=window.innerHeight-offset-18)};
  new MutationObserver(fit).observe(editor,{attributes:true,attributeFilter:['hidden']});
  if('ResizeObserver'in window){const ro=new ResizeObserver(fit);if(bar)ro.observe(bar);if(settings)ro.observe(settings)}
  window.addEventListener('resize',fit);fit();
 }
 // Navigation: preserves normal browser links and history, so back button and deep links work.
 const nav=$('.bottom-nav'),main=$('#main'),mobile=()=>matchMedia('(max-width: 1023px)').matches,reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const name=url=>new URL(url,location.href).pathname.split('/').pop();
 const routeOrder=['dashboard.html','builder.html','results.html','super-admin.html'];
 const getStored=()=>{try{return JSON.parse(sessionStorage.getItem('quizku-route-motion')||'null')}catch{return null}};
 const clearStored=()=>{try{sessionStorage.removeItem('quizku-route-motion')}catch{}};
 let arrival=getStored();
 const age=Date.now()-arrival?.at;
 if(!arrival||!routeOrder.includes(arrival.from)||!routeOrder.includes(arrival.to)||arrival.from===arrival.to||arrival.to!==name(location.href)||!Number.isFinite(age)||age<0||age>15000)arrival=null;
 clearStored();
 if(nav&&main){
  const indicator=document.createElement('span');indicator.className='qz-nav-indicator';indicator.setAttribute('aria-hidden','true');nav.prepend(indicator);
  const root=document.documentElement,app=$('#protected-app');
  const visible=a=>!!a&&!a.hidden&&a.getBoundingClientRect().width>0;
  const current=()=>all('[aria-current="page"]',nav).find(visible);
  let navArrival=arrival,mainArrival=arrival,lastGeometry=null,slide=null;
  const geometry=a=>{if(!visible(a))return null;const ar=a.getBoundingClientRect(),nr=nav.getBoundingClientRect();return {x:ar.left-nr.left-nav.clientLeft,w:ar.width}};
  const frame=g=>({width:g.w+'px',transform:'translateX('+g.x+'px)'});
  const different=(a,b)=>!a||!b||Math.abs(a.x-b.x)>.25||Math.abs(a.w-b.w)>.25;
  function place(g){Object.assign(indicator.style,frame(g))}
  function stopSlide(){if(slide){slide.cancel();slide=null}}
  function syncNav(){
   if(!mobile()){stopSlide();lastGeometry=null;nav.classList.remove('qz-nav-ready');return}
   const dest=geometry(current());if(!dest){stopSlide();lastGeometry=null;nav.classList.remove('qz-nav-ready');return}
   // Only one explicit animation on arrival. No CSS transition during reflow,
   // auth placeholder swap, resize, or normal click on the outgoing document.
   if(navArrival){
    const old=all('a[href], [data-qz-route]',nav).find(a=>visible(a)&&(a.dataset.qzRoute||name(a.href))===navArrival.from),from=geometry(old);
    navArrival=null;stopSlide();place(dest);lastGeometry=dest;
    if(!reduced()&&from&&different(from,dest)&&typeof indicator.animate==='function'){
     slide=indicator.animate([frame(from),frame(dest)],{duration:200,easing:'cubic-bezier(.22,.68,.3,1)'});
     const active=slide;active.onfinish=()=>{if(slide===active)slide=null};
    }
    nav.classList.add('qz-nav-ready');delete root.dataset.qzMotionFrom;delete root.dataset.qzMotionDirection;
   }else if(different(lastGeometry,dest)){
    stopSlide();place(dest);lastGeometry=dest;nav.classList.add('qz-nav-ready');
   }else nav.classList.add('qz-nav-ready');
  }
  function animateContent(){
   syncNav();
   if(!mainArrival||!mobile()||reduced())return;
   const skeleton=$('.qz-route-content');
   const target=app?.hidden?(visible(skeleton)?skeleton:null):main;
   if(!target)return;
   const dir=routeOrder.indexOf(mainArrival.to)-routeOrder.indexOf(mainArrival.from);
   target.style.setProperty('--qz-route-x',(dir>=0?12:-12)+'px');target.classList.add('qz-route-arrival');
   target.addEventListener('animationend',()=>target.classList.remove('qz-route-arrival'),{once:true});
   mainArrival=null;
  }
  animateContent();
  if(app)new MutationObserver(animateContent).observe(app,{attributes:true,attributeFilter:['hidden']});
  if('ResizeObserver'in window){const ro=new ResizeObserver(syncNav);ro.observe(nav);for(const a of all('a,button',nav))ro.observe(a)}
  window.addEventListener('resize',syncNav);
  // Back/forward cache restores an existing document, not a new arrival animation.
  window.addEventListener('pageshow',e=>{if(e.persisted){navArrival=mainArrival=null;stopSlide();lastGeometry=null;delete root.dataset.qzMotionFrom;delete root.dataset.qzMotionDirection;syncNav()}});
  nav.addEventListener('click',e=>{
   const a=e.target.closest('a[href]');
   if(!a||!mobile()||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank')return;
   const from=name(location.href),to=name(a.href);
   if(from===to||!routeOrder.includes(to))return;
   // The outgoing pill does not move; the next document performs the sole slide.
   try{sessionStorage.setItem('quizku-route-motion',JSON.stringify({from,to,at:Date.now()}))}catch{}
  });
 }
 // Only for explicit operations that do not have an in-place button, never a timer masquerading as loading.
 const progress=(message)=>{const node=document.createElement('div');node.className='qz-operation-progress';node.setAttribute('role','status');const sp=document.createElement('span');sp.className='qz-btn-spinner';sp.setAttribute('aria-hidden','true');node.append(sp,document.createTextNode(message));document.body.append(node);return ()=>node.remove()};
 window.QuizKuPolish=Object.freeze({progress});
})();
