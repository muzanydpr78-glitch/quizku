'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
 const $=s=>document.querySelector(s),states=new WeakMap();
 function toast(message,type='info'){
  const kind=['success','error','warning','info'].includes(type)?type:'info';
  let wrap=$('#toast-region');const open=Array.from(document.querySelectorAll('dialog[open]')).at(-1);
  if(open){wrap=open.querySelector(':scope > .qz-toast-local');if(!wrap){wrap=document.createElement('div');wrap.className='qz-toast-local';open.append(wrap);open.addEventListener('close',()=>wrap.replaceChildren())}}
  if(!wrap)return;
  const node=document.createElement('div');node.className='toast toast-'+kind;node.setAttribute('role',kind==='error'?'alert':'status');
  const text=document.createElement('span');text.textContent=String(message);
  const close=document.createElement('button');close.className='toast-dismiss';close.type='button';close.textContent='×';close.setAttribute('aria-label',qzT('Tutup notifikasi'));
  close.addEventListener('click',()=>node.remove());node.append(text,close);wrap.replaceChildren(node);setTimeout(()=>node.remove(),kind==='error'?8500:5200);
 }
 function busy(btn,active,label){
  if(!btn)return;
  if(active){
   if(!states.has(btn))states.set(btn,{nodes:Array.from(btn.childNodes)});
   const sp=document.createElement('span');sp.className='qz-btn-spinner';sp.setAttribute('aria-hidden','true');btn.replaceChildren(sp,document.createTextNode(label||qzT('Memuat…')));
  }else if(states.has(btn)){btn.replaceChildren(...states.get(btn).nodes);states.delete(btn)}
  btn.disabled=active;btn.setAttribute('aria-busy',String(active));
 }
 function text(selector,value){const n=$(selector);if(n)n.textContent=value}
 window.QuizKuUI={toast,busy,text};
})();
