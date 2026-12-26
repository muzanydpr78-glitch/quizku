'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
  const A=window.QuizKuAuth, U=window.QuizKuUI;
  const form=document.getElementById('login-form');
  const error=document.getElementById('login-error');
  const button=document.getElementById('login-button');
  const password=document.getElementById('password');
  const toggle=document.getElementById('toggle-password');
  const email=document.getElementById('email');
  function showError(msg) { error.classList.remove('alert-success');error.classList.add('alert-error');error.textContent=msg; error.hidden=false; }
  function showSuccess(msg){error.classList.remove('alert-error');error.classList.add('alert-success');error.textContent=msg;error.hidden=false;}
  const reason=new URLSearchParams(location.search).get('reason');
  if(reason==='password_changed') showSuccess(qzT('Password berhasil diubah. Masuk kembali dengan password baru.'));
  if(reason==='password_changed_partial') showSuccess(qzT('Password berhasil diubah. Masuk kembali. Sesi lain mungkin masih aktif.'));
  if(reason==='expired') showError(qzT('Sesi berakhir. Silakan masuk kembali.'));
  if(reason==='denied') showError(qzT('Akun tidak aktif atau profil belum terdaftar.'));
  let checking=true;
  window.QuizKuI18n?.setGuard(()=>checking||button.disabled?'Tunggu proses verifikasi selesai sebelum mengubah bahasa.':password.value?'Kosongkan password sebelum mengubah bahasa.':null);
  form.addEventListener('submit',async e=>{
    e.preventDefault(); if(checking || button.disabled) return;
    error.hidden=true;
    U.busy(button,true,qzT('Memverifikasi akun…'));
    try {
      await A.login(email.value.trim(),password.value);
      A.redirect('page/dashboard.html');
    } catch(err) {
      showError(A.message(err)); password.value=''; window.QuizKuPassword?.reset(form); password.focus(); U.busy(button,false);
    }
  });
  async function initialize() {
    U.busy(button,true,qzT('Memeriksa sesi…'));
    try {
      await A.current(); A.redirect('page/dashboard.html');
    } catch(err) {
      if(err.kind !== 'no-session') showError(A.message(err));
      checking=false; U.busy(button,false);
    }
  }
  initialize();
})();
