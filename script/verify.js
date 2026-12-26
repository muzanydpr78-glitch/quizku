'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
 const C=window.QuizKuCert,A=window.QuizKuCertClient,$=id=>document.getElementById(id);
 let busy=false,api;
 window.QuizKuI18n?.setGuard(()=>busy?'Tunggu proses verifikasi selesai sebelum mengubah bahasa.':null);
 function result(state,msg,c){
  $('verify-result').hidden=false;$('verify-facts').hidden=state!=='valid';
  const status=$('verify-status');status.className='status-pill '+(state==='valid'?'success':'neutral');
  status.textContent=state==='valid'?qzT('Terverifikasi'):state==='revoked'?qzT('Dicabut'):state==='error'?qzT('Gagal memeriksa'):qzT('Tidak ditemukan');
  $('verify-title').textContent=state==='valid'?qzT('Sertifikat valid'):state==='revoked'?qzT('Sertifikat telah dicabut'):state==='error'?qzT('Verifikasi belum selesai'):qzT('Kode tidak ditemukan');
  $('verify-message').textContent=msg;
  for(const [k,v] of Object.entries({name:c?.name,quiz:c?.title,score:c?C.formatFinalScore(c.percentage)+' · '+qzT(C.scoreScale):'',issuer:c?.issuer,date:c?C.date(c.issued_at):'',value:c?.code}))$('verify-'+k).textContent=v||'';
 }
 async function check(){
  if(busy)return;const v=C.code($('verify-code').value);$('verify-code').value=v;
  if(!C.validCode(v)){result('not_found',qzT('Periksa format dan ejaan kode.'));return}
  busy=true;$('verify-submit').disabled=true;$('verify-submit').setAttribute?.('aria-busy','true');$('verify-result').hidden=true;$('verify-loading').hidden=false;
  try{api=api||A.client().db;const x=await A.rpc(api,'quizku_verify_certificate',{p_code:v});
   if(x.state==='valid')result('valid',qzT('Bandingkan nama, judul, nilai, dan tanggal dengan sertifikat yang Anda terima.'),x.certificate);
   else if(x.state==='revoked')result('revoked',qzT('Kode pernah diterbitkan, tetapi tidak lagi berlaku.'));
   else result('not_found',qzT('Tidak ada sertifikat yang sesuai dengan kode tersebut.'));
  }catch(e){result('error',(globalThis.QuizKuI18n?.error(e.message)??e.message))}
  finally{busy=false;$('verify-submit').disabled=false;$('verify-submit').setAttribute?.('aria-busy','false');$('verify-loading').hidden=true}
 }
 $('verify-form').addEventListener('submit',e=>{e.preventDefault();check()});
 const initial=new URLSearchParams(location.search).get('code');if(initial){$('verify-code').value=initial.slice(0,64);check()}
})();
