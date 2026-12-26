'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
 const C=window.QuizKuCert,A=window.QuizKuCertClient,$=id=>document.getElementById(id);
 const id=new URLSearchParams(location.search).get('id');
 let db,token,data,busy=false;
 window.QuizKuI18n?.setGuard(()=>busy?'Bahasa belum diubah. Simpan draft atau selesaikan proses terlebih dahulu.':null);
 const show=(n,v=true)=>$(n).hidden=!v;
 const text=(n,v)=>$(n).textContent=v;
 const views=n=>['cert-loading','cert-error','cert-ready'].forEach(k=>show(k,k===n));
 const states={unavailable:[qzT('Sesi tidak ditemukan'),qzT('Buka hasil kuis dari perangkat dan browser awal. Kode verifikasi tidak memberikan akses unduh pribadi.')],ineligible:[qzT('Belum memenuhi syarat'),qzT('Sertifikat hanya untuk kuis dengan nilai akhir yang lulus.')],pending_review:[qzT('Menunggu review'),qzT('Nilai uraian belum final. Tunggu penilaian kreator.')],revoked:[qzT('Sertifikat dicabut'),qzT('Penerbit telah mencabut sertifikat ini. Hubungi kreator.')],no_template:[qzT('Template belum tersedia'),qzT('Hubungi kreator untuk mengaktifkan template sertifikat.')]};
 if(id&&/^[0-9a-f-]{36}$/i.test(id))$('back-result').href='quiz.html?id='+encodeURIComponent(id);else text('back-result',qzT('← Beranda'));
 function fail(state,message){const d=states[state]||[qzT('Tidak dapat memuat sertifikat'),message||qzT('Coba lagi.')];text('cert-error-title',d[0]);text('cert-error-message',d[1]);show('cert-retry',!['ineligible','revoked'].includes(state));views('cert-error')}
 async function call(action){return A.rpc(db,'quizku_certificate',{p_action:action,p_form_id:id,p_token:token})}
 async function render(r){
  if(!['eligible','issued'].includes(r.state)){fail(r.state);return false}
  data=r.certificate;
  if(!data||!C.templates[data.template_id])throw Error(qzT('Data sertifikat tidak valid.'));
  const issued=r.state==='issued';
  text('cert-status',issued?qzT('Terbit'):qzT('Lulus'));text('cert-lead',issued?qzT('Sertifikat sudah terbit. Unduh kembali jika diperlukan.'):qzT('Periksa ejaan nama sebelum menerbitkan sertifikat.'));
  text('template-label',data.template_name||C.templates[data.template_id].name);
  text('cert-name',data.name);text('cert-quiz',data.title);text('cert-score',C.formatFinalScore(data.percentage)+' · '+qzT(C.scoreScale));
  text('cert-date',C.date(data.issued_at));text('cert-code',data.code||'');show('code-panel',issued);
  if(issued)$('verify-link').href='verify.html?code='+encodeURIComponent(data.code);
  text('cert-download',issued?qzT('Unduh PNG'):qzT('Terbitkan & unduh PNG'));text('cert-note',issued?qzT('Gunakan kode verifikasi untuk mengecek keaslian data sertifikat.'):qzT('Nama dan skor berasal dari hasil yang tersimpan. Hubungi kreator jika ada kesalahan nama.'));
  await C.draw($('certificate-canvas'),data);views('cert-ready');return true;
 }
 async function load(){if(busy)return;busy=true;views('cert-loading');try{
  const x=A.client();db=x.db;token=A.token(x.host,id);
  if(!token){fail('unavailable');return}await render(await call('preview'));
 }catch(e){fail('error',(globalThis.QuizKuI18n?.error(e.message)??e.message))}finally{busy=false}}
 $('cert-retry').onclick=load;
 $('cert-download').onclick=()=>{if(busy||!data)return;text('confirm-name',data.name);$('name-dialog').showModal()};
 $('name-close').onclick=$('name-no').onclick=()=>$('name-dialog').close();
 $('name-yes').onclick=async()=>{
  if(busy)return;$('name-dialog').close();busy=true;$('cert-download').disabled=true;$('cert-download').setAttribute?.('aria-busy','true');text('cert-feedback',qzT('Memeriksa dan menyiapkan PNG…'));
  try{const r=await call('issue');if(!await render(r))return;
   const blob=await C.png($('certificate-canvas'));C.download(blob,'QuizKu-'+data.code+'.png');text('cert-feedback',qzT('PNG siap. Jika unduhan tidak muncul, coba unduh kembali.'));
  }catch(e){text('cert-feedback',(globalThis.QuizKuI18n?.error(e.message)??e.message)+qzT(' Jika sudah terbit, kode yang sama akan digunakan saat mencoba lagi.'))}
  finally{busy=false;$('cert-download').disabled=false;$('cert-download').setAttribute?.('aria-busy','false')}
 };
 $('copy-code').onclick=async()=>{if(!data?.code)return;try{await navigator.clipboard.writeText(data.code);text('cert-feedback',qzT('Kode disalin.'))}catch{text('cert-feedback',qzT('Salin kode secara manual dari detail sertifikat.'))}};
 load();
})();
