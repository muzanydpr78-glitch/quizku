'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

// Native dialog: one reusable, adaptive action sheet. It never changes card height.
// Actions are supplied by Builder's existing listActions (desktop and mobile share handlers).
(() => {
 const $=id=>document.getElementById(id),sheet=$('builder-actions-sheet'),title=$('builder-actions-title'),list=$('builder-actions-list'),closeButton=$('builder-actions-close'),grip=sheet.querySelector('.qz-sheet-grip');
 let trigger=null,gesture=null;
 const narrow=()=>matchMedia('(max-width: 639px)').matches;
 function releaseTrigger(){
  if(trigger){trigger.setAttribute('aria-expanded','false');trigger=null}
 }
 function close(handoff=false){
  if(!sheet.open)return;
  // When an action opens a confirmation/share dialog, finish dismissal immediately
  // so that two native top layers cannot overlap and focus stays with the next dialog.
  sheet.classList.toggle('qz-sheet-handoff',handoff);
  const returnFocus=trigger;releaseTrigger();gesture=null;sheet.close();
  if(!handoff&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
 }
 function open(row,actions,source,makeIcon){
  if(sheet.open||!narrow())return;
  sheet.classList.remove('qz-sheet-handoff');title.textContent=row.title;list.replaceChildren();
  for(const action of actions){
   const b=document.createElement('button');b.type='button';b.className='qz-sheet-action tone-'+action.tone;
   const icon=document.createElement('span');icon.className='qz-sheet-action-icon';icon.append(makeIcon(action.icon));
   const label=document.createElement('span');label.className='qz-sheet-action-label';label.textContent=action.label===qzT('Tutup')?qzT('Tutup form'):action.label;
   const arrow=document.createElement('span');arrow.className='qz-sheet-chevron';arrow.setAttribute('aria-hidden','true');arrow.textContent='›';
   b.append(icon,label,arrow);
   b.addEventListener('click',()=>{if(!sheet.open)return;close(true);action.run()});
   list.append(b);
  }
  source.focus({preventScroll:true});sheet.showModal();trigger=source;trigger.setAttribute('aria-expanded','true');closeButton.focus({preventScroll:true});
 }
 closeButton.addEventListener('click',()=>close());
 sheet.addEventListener('cancel',e=>{e.preventDefault();close()});
 sheet.addEventListener('close',()=>{if(!sheet.open)releaseTrigger()});
 sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 });
 // Deliberately limit swipe-dismiss to the grip: scrolling a long action list must
 // never accidentally dismiss the sheet. Pointer capture also supports a mouse drag.
 grip.addEventListener('pointerdown',e=>{if(!sheet.open||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};grip.setPointerCapture?.(e.pointerId)});
 grip.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;if(e.clientY-g.y>=48&&Math.abs(e.clientX-g.x)<Math.max(40,(e.clientY-g.y)*.6))close()});
 grip.addEventListener('pointercancel',()=>{gesture=null});
 window.addEventListener('resize',()=>{if(sheet.open&&!narrow())close(true)});
 window.QuizKuBuilderActionSheet=Object.freeze({open});
})();
