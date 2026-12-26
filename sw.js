'use strict';
// QuizKu Stage 9: online-first. The only cached resource is the public offline page.
const ROOT=new URL(self.registration.scope);
const PREFIX='quizku-pwa-offline:'+encodeURIComponent(ROOT.pathname)+':';
const CACHE=PREFIX+'v1';
const OFFLINE=new URL('offline.html',ROOT).href;
const NAV_PATHS=new Set(['','index.html','login.html','page/dashboard.html','page/builder.html','page/results.html','page/super-admin.html','page/quiz.html','page/certificate.html','page/verify.html'].map(p=>new URL(p,ROOT).pathname));
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const response=await fetch(OFFLINE,{cache:'reload',credentials:'omit',redirect:'error'});
  if(response.status!==200||!/^text\/html(?:;|$)/i.test(response.headers.get('content-type')||''))throw Error('Offline fallback unavailable');
  const cache=await caches.open(CACHE);
  await cache.put(OFFLINE,response);
 })());
 // No skipWaiting(): do not force a worker change during an active attempt or draft.
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 })());
 // No clients.claim(): normal navigation controls subsequent documents.
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.mode!=='navigate')return;
 const url=new URL(request.url);
 if(url.origin!==ROOT.origin||!NAV_PATHS.has(url.pathname))return;
 event.respondWith((async()=>{
  try{return await fetch(request,{cache:'no-store'})}
  catch{
   try{
    const cache=await caches.open(CACHE),fallback=await cache.match(OFFLINE);
    if(fallback)return new Response(await fallback.text(),{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
   }catch{}
   return new Response('QuizKu membutuhkan koneksi internet. / QuizKu needs an internet connection.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  }
 })());
});
