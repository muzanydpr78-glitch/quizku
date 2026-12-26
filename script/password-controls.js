'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
 const eye='<svg class="icon eye-on" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><svg class="icon eye-off" aria-hidden="true" viewBox="0 0 24 24"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9 5.4a10 10 0 0 1 3-.4c6.5 0 10 7 10 7a18 18 0 0 1-3 3.8M6.3 6.3C3.6 8.2 2 12 2 12s3.5 7 10 7a11 11 0 0 0 4.4-1"/></svg>';
 function set(input,button,visible){input.type=visible?'text':'password';button.setAttribute('aria-pressed',String(visible));const label=visible?qzT('Sembunyikan password'):qzT('Tampilkan password');button.setAttribute('aria-label',label);button.title=label}
 function setup(root=document){root.querySelectorAll('button[data-password-toggle]').forEach(button=>{if(button.dataset.bound)return;const input=document.getElementById(button.dataset.passwordToggle);if(!input)return;button.dataset.bound='1';button.innerHTML=eye;set(input,button,false);button.addEventListener('click',()=>{if(!input.disabled)set(input,button,input.type==='password')})})}
 function reset(root=document){root.querySelectorAll('button[data-password-toggle]').forEach(button=>{const input=document.getElementById(button.dataset.passwordToggle);if(input)set(input,button,false)})}
 window.QuizKuPassword=Object.freeze({setup,reset});setup();
})();
