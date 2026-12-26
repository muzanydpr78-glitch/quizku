'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
  const A=window.QuizKuAuth, U=window.QuizKuUI, R=window.QuizKuRouteUI;
  const gate=document.getElementById('auth-gate');
  const content=document.getElementById('protected-app');
  const gateTitle=document.getElementById('gate-title');
  const gateMessage=document.getElementById('gate-message');
  const retry=document.getElementById('gate-retry');
  const gateLogout=document.getElementById('gate-logout');
  let checking=false, signedOut=false, loggingOut=false, state=null, lastCheck=0, subscribed=false, revision=0;
  const navAccount=()=>document.querySelector(".bottom-nav [data-account]");
  const show=()=>{gate.hidden=true; content.hidden=false;const b=navAccount();if(b)b.disabled=false;};
  const hide=(title,message,retryable=false,checkingRoute=false)=>{
    if(checkingRoute)R?.pending();else if(retryable)R?.error();else R?.clear();
    content.hidden=true;gate.hidden=false;const b=navAccount();if(b)b.disabled=true;document.querySelectorAll(".bottom-nav [data-super-only]").forEach(el=>el.hidden=true);gateTitle.textContent=title;gateMessage.textContent=message;const spinner=gate.querySelector?.('.spinner');if(spinner)spinner.hidden=retryable;retry.hidden=!retryable;gateLogout.hidden=!retryable;
  };
  function renderProfile(profile,user) {
    document.querySelectorAll('[data-person-name]').forEach(el=>el.textContent=profile.full_name);
    document.querySelectorAll('[data-avatar]').forEach(el=>el.textContent=A.initials(profile.full_name));
    document.querySelectorAll('[data-person-role]').forEach(el=>el.textContent=profile.role==='super_admin'?'Super Admin':qzT('Admin Kreator'));
    document.querySelectorAll('[data-person-email]').forEach(el=>el.textContent=user.email || '—');
    document.querySelectorAll('[data-super-only]').forEach(el=>el.hidden=profile.role!=='super_admin');
  }
  function subscribe(db) {
    if(subscribed) return; subscribed=true;
    db.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT' || (event==='INITIAL_SESSION' && !session && state)) {
        signedOut=true; revision++; hide(qzT('Sesi berakhir'),qzT('Silakan masuk kembali.'));
        if(!loggingOut) setTimeout(()=>A.redirect('login.html?reason=expired'),0);
      } else if(event==='SIGNED_IN' && state && session?.user?.id !== state.user.id) {
        // Cross-tab account change: clear protected view before reloading.
        hide(qzT('Memeriksa akun'),qzT('Sesi berubah. Memuat ulang…')); location.reload();
      }
    });
  }
  async function validate(force=false) {
    if(checking || signedOut) return;
    if(!force && Date.now()-lastCheck<15000) return;
    checking=true; const generation=++revision;
    try {
      if(!state) hide(qzT('Memeriksa sesi'),qzT('Menyiapkan akses QuizKu…'),false,true);
      const next=await A.current();
      if(signedOut || generation!==revision) return;
      if(document.body.dataset.requiredRole==='super_admin' && next.profile.role!=='super_admin') {
        R?.clear();A.redirect('page/dashboard.html?notice=forbidden');return;
      }
      const changed=!state;
      if(state && (state.user.id!==next.user.id || state.profile.role!==next.profile.role)) {
        hide(qzT('Akses berubah'),qzT('Memuat ulang izin akun…')); location.reload(); return;
      }
      state=next; lastCheck=Date.now(); renderProfile(next.profile,next.user); subscribe(next.db);
      R?.verified(next.profile.role);show();
      if(changed) document.dispatchEvent(new CustomEvent('quizku:ready',{detail:next}));
    } catch(err) {
      if(signedOut || generation!==revision) return;
      state=null;
      if(err.kind==='no-session' || err.kind==='denied'){hide(qzT('Sesi tidak tersedia'),qzT('Mengalihkan ke halaman login…'));A.redirect('login.html?reason='+ (err.kind==='denied'?'denied':'expired'));}
      else hide(qzT('Akses belum terverifikasi'),A.message(err),true);
    } finally { checking=false; }
  }
  retry.addEventListener('click',()=>validate(true));
  async function performLogout(btn) {
    if(loggingOut)return; loggingOut=true; U.busy(btn,true,qzT('Keluar…'));
    try {
      await A.logout(); signedOut=true; revision++;
      hide(qzT('Berhasil keluar'),qzT('Mengalihkan ke halaman login…')); A.redirect('login.html');
    } catch(err) { loggingOut=false; U.toast(A.message(err),'error');U.busy(btn,false); }
  }
  gateLogout.addEventListener('click',()=>performLogout(gateLogout));
  document.querySelectorAll('[data-logout]').forEach(btn=>btn.addEventListener('click',()=>performLogout(btn)));
  const dialog=document.getElementById('account-dialog');
  document.querySelectorAll('[data-account]').forEach(btn=>btn.addEventListener('click',()=>{if(state && !signedOut && !content.hidden && dialog && !dialog.open)dialog.showModal();}));
  document.querySelectorAll('[data-close-account]').forEach(btn=>btn.addEventListener('click',()=>dialog.close()));
  dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  // Password changes are for the authenticated user's own account only.
  const pwDialog=document.getElementById('own-password-dialog');
  if(pwDialog){
    const form=document.getElementById('own-password-form'),submit=document.getElementById('own-password-submit'),notice=document.getElementById('own-password-message');
    const old=document.getElementById('own-current'),next=document.getElementById('own-new'),confirm=document.getElementById('own-confirm');
    let saving=false,completed=false;
    function clearSecrets(){old.value=next.value=confirm.value='';window.QuizKuPassword?.reset(form)}
    function feedback(text,success=false){notice.textContent=text;notice.classList.toggle('alert-error',!success);notice.classList.toggle('alert-success',success);notice.hidden=false}
    document.querySelectorAll('[data-change-password]').forEach(b=>b.addEventListener('click',()=>{
      if(!state||signedOut||saving)return;
      dialog?.close();form.reset();clearSecrets();notice.hidden=true;completed=false;submit.disabled=false;pwDialog.showModal();old.focus();
    }));
    pwDialog.querySelectorAll('[data-close-password]').forEach(b=>b.addEventListener('click',()=>{if(!saving)pwDialog.close()}));
    pwDialog.addEventListener('cancel',e=>{if(saving)e.preventDefault()});
    pwDialog.addEventListener('close',()=>{clearSecrets();form.reset();notice.hidden=true});
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(saving||completed||!state||signedOut)return;
      if(next.value!==confirm.value){feedback(qzT('Konfirmasi password baru tidak sama.'));return}
      if([...next.value].length<12||new TextEncoder().encode(next.value).length>72){feedback(qzT('Password baru minimal 12 karakter dan maksimal 72 byte.'));return}
      saving=true;notice.hidden=true;U.busy(submit,true,qzT('Memverifikasi…'));
      pwDialog.querySelectorAll('[data-close-password]').forEach(b=>b.disabled=true);
      [old,next,confirm].forEach(input=>input.readOnly=true);
      try{
        const result=await A.changeOwnPassword(old.value,next.value);
        completed=true;clearSecrets();loggingOut=true;
        feedback(qzT('Password berhasil diubah. Mengakhiri sesi…'),true);
        try{
          await A.logout();signedOut=true;revision++;
          hide(qzT('Password diubah'),qzT('Silakan masuk kembali dengan password baru.'));
          A.redirect('login.html?reason='+ (result.globalSignedOut?'password_changed':'password_changed_partial'));
        }catch{
          loggingOut=false;feedback(qzT('Password berhasil diubah. Sesi belum berhasil ditutup; pilih Batal, lalu Keluar dari akun dan masuk kembali.'),true);
        }
      }catch(err){feedback(A.message(err));clearSecrets()}
      finally{
        saving=false;U.busy(submit,false);submit.disabled=completed;
        [old,next,confirm].forEach(input=>input.readOnly=false);
        pwDialog.querySelectorAll('[data-close-password]').forEach(b=>b.disabled=false);
      }
    });
  }
  addEventListener('pageshow',e=>{if(e.persisted){state=null; hide(qzT('Memeriksa sesi'),qzT('Memverifikasi ulang akses…'),false,true);validate(true);}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)validate();});
  setInterval(()=>{if(!document.hidden)validate();},60000);
  if(new URLSearchParams(location.search).get('notice')==='forbidden') {
    U.toast(qzT('Halaman tersebut khusus Super Admin.'),'error');
    history.replaceState(null,'',location.pathname);
  }
  validate(true);
})();
