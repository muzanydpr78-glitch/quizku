'use strict';
// UI-only, per-tab hint. Never used to authorize a route, render data, or start a query.
(() => {
 const key='quizku-nav-layout-v4',root=document.documentElement,ttl=30*60*1000;
 const validRole=role=>role==='admin'||role==='super_admin';
 const motionKey='quizku-route-motion',routes=['dashboard.html','builder.html','results.html','super-admin.html'];
 // Applied in the head, before the navbar can first paint. Keep the previous pill in place.
 function prepareMotion(){
  try{
   const m=JSON.parse(sessionStorage.getItem(motionKey)||'null'),age=Date.now()-m?.at,here=location.pathname.split('/').pop();
   if(m&&routes.includes(m.from)&&routes.includes(m.to)&&m.from!==m.to&&m.to===here&&Number.isFinite(age)&&age>=0&&age<=15000){
    // The previous Admin slot is only visible with a valid UI hint.
    if(m.from==='super-admin.html'&&root.dataset.qzRouteRole!=='super_admin')return;
    root.dataset.qzMotionFrom=m.from;root.dataset.qzMotionDirection=routes.indexOf(m.to)>routes.indexOf(m.from)?'forward':'back';
   }
  }catch{}
 }
 function read(){
  try{
   const value=JSON.parse(sessionStorage.getItem(key)||'null'),age=Date.now()-value?.at;
   if(value&&validRole(value.role)&&Number.isFinite(age)&&age>=0&&age<ttl)return value.role;
   sessionStorage.removeItem(key);
  }catch{}
  return null;
 }
 function clear(){
  try{sessionStorage.removeItem(key)}catch{}
  delete root.dataset.qzRouteRole;root.dataset.qzRoutePhase='fresh';
 }
 function pending(){
  const role=read();
  if(role){root.dataset.qzRouteRole=role;root.dataset.qzRoutePhase='cached'}
  else{delete root.dataset.qzRouteRole;root.dataset.qzRoutePhase='fresh'}
 }
 function verified(role){
  // Only called by shell AFTER successful server-side profile verification.
  if(!validRole(role)){clear();return}
  try{sessionStorage.setItem(key,JSON.stringify({role,at:Date.now()}))}catch{}
  root.dataset.qzRouteRole=role;root.dataset.qzRoutePhase='ready';
 }
 function error(){root.dataset.qzRoutePhase='error';delete root.dataset.qzRouteRole}
 window.QuizKuRouteUI=Object.freeze({pending,verified,clear,error});
 if(root.hasAttribute('data-qz-login')){clear();try{sessionStorage.removeItem(motionKey)}catch{}}else{pending();prepareMotion()}
})();
