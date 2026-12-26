'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
const M=window.QuizKuRunnerModel,$=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const show=(id,yes=true)=>$(id).hidden=!yes;
const message=(id,s='')=>{$(id).textContent=s;show(id,!!s)};
const view=id=>{for(const n of ['loading-view','error-view','start-view','work-view','result-view'])show(n,n===id)};
const formId=new URLSearchParams(location.search).get('id');
let api,storageKey,local=null,form=null,questions=[],answers={},version=0,dirty=false,generation=0,idx=0;
let deadline,serverNow,anchor=0,active=false,expired=false,submitting=false,pending=null,autosaveTimer,storageOK=true,lastAttempt=0,dialogAction=null,loading=false,conflictSerial=0,remoteFailure=false;
let token=null,photoBusy=false,photoDispose=null,mediaDispose=null;
let identityEdited=false; for(const id of ['participant-name','participant-email','participant-id'])$(id).addEventListener('input',()=>identityEdited=true);
window.QuizKuI18n?.setGuard(()=>active||pending||submitting||photoBusy||loading?'Bahasa belum diubah. Selesaikan pengerjaan terlebih dahulu agar jawaban tetap aman.':identityEdited&&!$('start-view').hidden&&['participant-name','participant-email','participant-id'].some(id=>$(id).value.trim())?'Bahasa belum diubah. Selesaikan atau kosongkan identitas peserta terlebih dahulu.':null);
function disposePhoto(){const close=photoDispose,media=mediaDispose;photoDispose=null;mediaDispose=null;if(close)close();if(media)media();photoBusy=false;}
function client(){
 const config=window.QUIZKU_CONFIG;if(!config||!window.supabase?.createClient)throw Error(qzT('Konfigurasi atau SDK Supabase belum tersedia.'));
 const url=new URL(config.url);if(url.protocol!=='https:'||url.pathname!=='/'||url.search||url.hash||url.username||url.password||url.hostname.includes('project_ref'))throw Error(qzT('Isi Project URL HTTPS yang benar pada config.js.'));
 const key=config.publishableKey||'';let valid=key.startsWith('sb_publishable_');
 if(!valid){try{valid=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{}}
 if(!valid||key.includes('PASTE_'))throw Error(qzT('Gunakan publishable key atau legacy anon pada config.js; jangan gunakan secret key.'));
 storageKey='quizku-runner:v1:'+url.hostname+':'+formId.toLowerCase();
 // Dedicated non-persistent anon client: never reuse the staff access token.
 return window.supabase.createClient(url.origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'quizku-runner-anon'}});
}
function rpcError(e){return e?.code==='P0001'?qzT(String((globalThis.QuizKuI18n?.error(e.message)??e.message)).slice(0,300)):e?.code==='PGRST202'?qzT('Fungsi runner belum tersedia. Jalankan migration Tahap 4.'):qzT('Koneksi atau layanan belum tersedia. Coba lagi.')}
async function rpc(action,identity=null,snapshot=null){
 const {data,error}=await api.rpc('quizku_runner',{p_action:action,p_form_id:formId,p_token:token,p_revision:form?.revision??null,p_identity:identity,p_answers:snapshot,p_version:version});
 if(error)throw Error(rpcError(error));if(!data||typeof data.state!=='string')throw Error(qzT('Respons server tidak valid.'));return data;
}
function read(){try{return M.readLocal(localStorage.getItem(storageKey))}catch{storageOK=false;return null}}
function persist(complete=false){
 if(!token)return;
 const saved={token,version,answers:complete?{}:answers,dirty:complete?false:dirty,complete};
 local=saved;try{localStorage.setItem(storageKey,JSON.stringify(saved));storageOK=true}catch{storageOK=false}
}
function clearLocal(){try{localStorage.removeItem(storageKey)}catch{storageOK=false}token=null;local=null;answers={};dirty=false;version=0}
function forgetIdentity(){try{localStorage.removeItem(storageKey+':identity')}catch{}$('remember-device').checked=false;for(const id of ['participant-name','participant-email','participant-id'])$(id).value='';show('forget-identity',false)}
function prefillIdentity(){
 $('remember-device').checked=false;show('remember-row',form.remember_identity===true);show('forget-identity',false);
 for(const id of ['participant-name','participant-email','participant-id'])$(id).value='';
 if(!form.remember_identity){try{localStorage.removeItem(storageKey+':identity')}catch{}return;}
 try{const d=JSON.parse(localStorage.getItem(storageKey+':identity'));if(!d||d.mode!==form.identity_mode)return;const v=M.validateIdentity(form.identity_mode,String(d.name||''),String(d.email||''),String(d.external_id||''));$('participant-name').value=v.name;$('participant-email').value=v.email;$('participant-id').value=v.external_id;$('remember-device').checked=true;show('forget-identity',true)}catch{}
}
function saveIdentity(identity){try{if(form.remember_identity&&$('remember-device').checked)localStorage.setItem(storageKey+':identity',JSON.stringify({...identity,mode:form.identity_mode}));else localStorage.removeItem(storageKey+':identity')}catch{message('start-error',qzT('Perangkat tidak dapat mengingat identitas. Sesi tetap berjalan.'))}}
function sync(s,kind=''){ $('sync-status').textContent=s;$('sync-status').className='runner-sync quiet '+kind; }
function stopActive(){active=false;disposePhoto();expired=false;submitting=false;clearTimeout(autosaveTimer);if($('confirm-dialog').open)$('confirm-dialog').close()}
function failure(title,detail,canReset=false,canRetry=true){
 stopActive();$('error-title').textContent=title;$('error-detail').textContent=detail;show('reset-session',canReset);show('retry-load',canRetry);view('error-view');
}
function terminal(data){
 if(data.state==='complete'){result(data.result);return true}
 if(data.state==='unavailable'){failure(qzT('Form tidak tersedia'),qzT('Tautan belum dipublikasikan, ditutup, atau tidak lagi tersedia. Hubungi kreator. Sesi lama tidak bisa mengirim jawaban.'),!!token);return true}
 if(data.state==='changed'){failure(qzT('Form telah berubah'),qzT('Versi form berbeda atau telah dibuka ulang oleh kreator. Hapus sesi lama lalu mulai dari awal. Jawaban sebelumnya tidak dapat dikirim.'),!!token);return true}
 if(data.state==='already_used'){clearLocal();failure(qzT('Identitas sudah digunakan'),qzT('Form ini membatasi satu attempt per identitas. Lanjutkan melalui perangkat/sesi awal jika masih ada. Hubungi kreator jika sesi hilang.'),false,true);return true}
 if(data.state==='missing'){failure(qzT('Sesi tidak ditemukan'),qzT('Sesi pada perangkat tidak ditemukan. Hapus sesi perangkat untuk memulai kembali.'),!!token);return true}
 return false;
}
function info(data){
 form=data.form;stopActive();$('start-title').textContent=form.title;document.title=form.title+' — QuizKu';$('start-category').textContent=form.category;$('start-mode').textContent=form.mode==='quiz'?qzT('Kuis bernilai'):qzT('Survei');
 $('start-description').textContent=form.description||'';show('start-description',!!form.description);
 $('start-count').textContent=form.question_count+qzT(' soal');$('start-time').textContent=form.time_limit_seconds?Math.round(form.time_limit_seconds/60)+qzT(' menit'):qzT('Tanpa timer*');
 show('identity-extra',form.identity_mode!=='free');$('identity-hint').textContent=form.identity_mode==='free'?qzT('Isi nama untuk mulai.'):form.identity_mode==='registered'?qzT('Isi email atau ID yang terdaftar. Jika kreator mendaftarkan nama saja, isi nama yang sama persis (huruf besar/kecil diabaikan).'):qzT('Isi nama dan minimal satu email atau ID.');
 $('identity-form').querySelector('.runner-note').textContent=(form.time_limit_seconds?qzT('Timer dimulai setelah sesi dibuat di server.'):qzT('Tidak ada timer kuis; sesi berlaku maksimal 24 jam.'))+qzT(' Jawaban disimpan pada perangkat dan disinkronkan ke server. Foto dan berkas harus berhasil diunggah secara online; binary tidak disimpan sebagai draft offline. Gunakan perangkat pribadi. Hanya jawaban yang diterima server sebelum batas sesi yang dapat dinilai.');
 prefillIdentity();message('start-error');view('start-view');
}
async function load(){
 if(loading)return;loading=true;view('loading-view');
 try{
 if(!M.isUUID(formId)){failure(qzT('Tautan tidak valid'),qzT('Minta link form yang benar dari kreator.'),false,false);return}
 api=api||client();local=read();token=local?.token||null;
 if(token){const d=await rpc('resume');if(d.state==='active'){activate(d,local);return}
   if(d.state==='missing'&&!local?.complete){clearLocal()}
   else if(terminal(d))return;
 }
 const d=await rpc('info');if(d.state==='info')info(d);else if(!terminal(d))throw Error(qzT('Form tidak dapat dimuat.'));
 }catch(e){failure(qzT('Gagal memuat form'),(globalThis.QuizKuI18n?.error(e.message)??e.message),!!token)}
 finally{loading=false}
}
function validSession(data){
 if(!data.form||!M.isUUID(data.form.id)||!Array.isArray(data.questions)||data.questions.length===0||data.questions.length>100||!Number.isSafeInteger(Number(data.version))||!Number.isFinite(Date.parse(data.deadline))||!Number.isFinite(Date.parse(data.server_now)))throw Error(qzT('Data sesi tidak lengkap.'));
 for(const q of data.questions){if(!M.isUUID(q.id)||!M.TYPES[q.type]||!Array.isArray(q.options))throw Error(qzT('Data pertanyaan tidak valid.'));if(['photo','location','file'].includes(q.type)){if(data.form.mode!=='survey')throw Error(qzT('Tipe ini hanya untuk survei.'));if(q.type==='photo')M.photoConfig(q);if(q.type==='location')M.locationConfig(q);if(q.type==='file')M.fileConfig(q);}
  if(q.question_media!=null&&(!Array.isArray(q.question_media)||q.question_media.length>4||q.question_media.some(v=>!M.mediaRef(v))))throw Error(qzT('Gambar soal tidak valid.'));
  if(q.option_media!=null&&(!Array.isArray(q.option_media)||(q.option_media.length&&(!['single','checkbox'].includes(q.type)||q.option_media.length!==q.options.length||q.option_media.some(v=>v!==null&&!M.mediaRef(v))))))throw Error(qzT('Gambar opsi tidak valid.'));}
}
function calibrate(d){deadline=d.deadline;serverNow=d.server_now;anchor=performance.now()}
function remaining(){return M.countdown(deadline,serverNow,performance.now()-anchor)}
function activate(data,previous,notice=''){
 validSession(data);const restored=M.restore(data,previous),same=form?.id===data.form.id&&active;
 form=data.form;questions=data.questions;version=restored.version;answers=restored.answers;dirty=restored.dirty;generation++;
 if(!same)idx=0;idx=Math.min(idx,questions.length-1);
 calibrate(data);active=true;expired=false;submitting=false;remoteFailure=false;
 $('work-title').textContent=form.title;$('work-mode').textContent=form.mode==='quiz'?qzT('Kuis bernilai'):qzT('Survei');document.title=form.title+' — QuizKu';
 $('timer-label').textContent=form.time_limit_seconds?qzT('Sisa waktu'):qzT('Batas sesi');
 message('work-error',notice||(restored.conflict?qzT('Sesi lain telah menyimpan perubahan. Jawaban server digunakan; periksa sebelum mengirim.'):''));
 show('recovery-panel',false);view('work-view');persist();renderQuestion();renderProgress();tick();
 if(dirty){sync(storageOK?qzT('Draft lokal dipulihkan; menunggu sinkronisasi.'):qzT('Draft belum disimpan pada perangkat.'));schedule()}
 else sync(storageOK?qzT('Tersinkron dengan server.'):qzT('Server siap; penyimpanan lokal tidak tersedia.'),'synced');
}
function renderQuestion(focus=false){
 if(!active)return;disposePhoto();const q=questions[idx],root=$('question-card');root.replaceChildren();
 const meta=el('div','question-meta');meta.append(el('span','status-pill neutral',qzT('Soal ')+(idx+1)+' dari '+questions.length),el('span','status-pill neutral',M.TYPES[q.type]));
 if(form.mode==='quiz'&&Number(q.points)>0)meta.append(el('span','status-pill success',q.points+qzT(' poin')));
 if(q.required)meta.append(el('span','status-pill neutral',qzT('Wajib')));root.append(meta);
 const heading=el('h2','',q.prompt);heading.tabIndex=-1;root.append(heading);
 const set=el('fieldset','runner-answer-set');set.disabled=expired||submitting;set.append(el('legend','runner-sr-only',q.prompt));
 let media=null;if(q.question_media?.length||q.option_media?.some(Boolean)){if(!window.QuizKuExtra)throw Error(qzT('Modul media belum tersedia.'));media=window.QuizKuExtra.media({q,formId,token});mediaDispose=media.dispose;if(q.question_media?.length)root.append(media.grid(q.question_media,['auto','horizontal','vertical'].includes(q.media_layout)?q.media_layout:'auto'));}
 const val=answers[q.id];
 const change=v=>{if(!active||expired||submitting)return;M.setAnswer(answers,q.id,v);generation++;dirty=true;persist();renderProgress();sync(storageOK?qzT('Tersimpan di perangkat; menunggu server.'):qzT('Penyimpanan perangkat gagal; menunggu server.'),'');schedule()};
 if(q.type==='single'||q.type==='checkbox'){
   const box=el('div','runner-choices'+(q.option_media?.some(Boolean)?' runner-media-choices':''));
   for(const [j,v] of q.options.entries()){const label=el('label','runner-choice'),n=el('input');n.type=q.type==='single'?'radio':'checkbox';n.name='answer-'+q.id;n.value=v;n.checked=q.type==='single'?val===v:Array.isArray(val)&&val.includes(v);
    n.addEventListener('change',()=>{if(q.type==='single'){if(n.checked)change(v)}else{const choices=Array.isArray(answers[q.id])?[...answers[q.id]]:[];change(n.checked?[...new Set([...choices,v])]:choices.filter(x=>x!==v))}});label.append(n,el('span','',v));if(q.option_media?.some(Boolean)){const card=el('div','runner-choice-card');card.append(label);if(q.option_media[j])card.append(media.tile(q.option_media[j],qzT('Gambar opsi ')+(j+1)));box.append(card)}else box.append(label)}
   set.append(box);
 }else if(q.type==='dropdown'){
   const n=el('select','runner-dropdown');n.setAttribute('aria-label',qzT('Pilih jawaban'));const empty=el('option','',qzT('Pilih jawaban'));empty.value='';n.append(empty);for(const v of q.options){const o=el('option','',v);o.value=v;n.append(o)}n.value=typeof val==='string'?val:'';n.addEventListener('change',()=>change(n.value));set.append(n);
 }else if(q.type==='rating'){
   const wrap=el('div','runner-rating-wrap'),box=el('div','runner-rating');
   for(const v of q.options){const label=el('label'),n=el('input');n.type='radio';n.name='rating-'+q.id;n.value=String(v);n.checked=val===v;n.setAttribute('aria-label',qzT('Nilai ')+v+' dari '+q.options.length);n.addEventListener('change',()=>{if(n.checked)change(v)});label.append(n,el('span','',v));box.append(label)}
   const ends=el('div','rating-ends');ends.append(el('span','',qzT('Terendah')),el('span','',qzT('Tertinggi')));wrap.append(box,ends);set.append(wrap);
 }else if(q.type==='photo'){
   if(!window.QuizKuPhoto)throw Error(qzT('Modul foto belum tersedia.'));
   photoDispose=window.QuizKuPhoto.mount({root:set,q,value:val,onChange:change,formId,token,
    canUse:()=>active&&!expired&&!submitting&&remaining()>0&&questions[idx]?.id===q.id,
    setBusy:v=>{photoBusy=v;updateButtons()}});
 }else if(q.type==='location'||q.type==='file'){
   if(!window.QuizKuExtra)throw Error(qzT('Modul jawaban belum tersedia.'));
   photoDispose=window.QuizKuExtra[q.type==='location'?'location':'files']({root:set,q,value:val,onChange:change,formId,token,canUse:()=>active&&!expired&&!submitting&&remaining()>0&&questions[idx]?.id===q.id,setBusy:v=>{photoBusy=v;updateButtons()}});
 }else{
   const n=el(q.type==='essay'?'textarea':'input');if(q.type!=='essay')n.type='text';else n.rows=4;
   n.maxLength=q.type==='essay'?4000:250;n.placeholder=q.type==='essay'?qzT('Tulis jawaban uraian…'):qzT('Tulis jawaban…');n.setAttribute('aria-label',qzT('Jawaban'));n.value=typeof val==='string'?val:'';n.addEventListener('input',()=>change(n.value));set.append(n);
 }
 root.append(set);if(focus){heading.focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'smooth'})}
 updateButtons();
}
function jump(i){if(!active||expired||submitting||photoBusy)return;idx=Math.max(0,Math.min(i,questions.length-1));renderQuestion(true);renderProgress()}
function renderProgress(){
 const n=M.counts(questions,answers),pct=Math.round(n.answered*100/questions.length);
 $('answered-count').textContent=n.answered+' / '+questions.length+' dijawab';$('progress-percent').textContent=pct+'%';$('progress-bar').value=pct;
 const nav=$('question-nav');nav.replaceChildren();questions.forEach((q,i)=>{const b=el('button','nav-number'+(M.answered(answers[q.id])?' answered':''),i+1);b.type='button';b.setAttribute('aria-current',String(i===idx));b.setAttribute('aria-label',qzT('Soal ')+(i+1)+(M.answered(answers[q.id])?qzT(', dijawab'):qzT(', belum dijawab')));b.disabled=expired||submitting;b.addEventListener('click',()=>jump(i));nav.append(b)});
 updateButtons();
}
function updateButtons(){
 const lock=expired||submitting||photoBusy;
 $('prev-question').disabled=lock||idx===0;$('next-question').disabled=lock;$('submit-button').disabled=lock;$('review-button').disabled=lock;$('submit-button').setAttribute?.('aria-busy',String(submitting));$('review-button').setAttribute?.('aria-busy',String(submitting));
 show('next-question',idx<questions.length-1);show('submit-button',idx===questions.length-1);
 const set=$('question-card').querySelector('fieldset');if(set)set.disabled=expired||submitting;
 document.querySelectorAll('#question-nav button').forEach(b=>b.disabled=lock);
}
function schedule(){clearTimeout(autosaveTimer);if(active&&!expired&&!submitting)autosaveTimer=setTimeout(()=>save(),450)}
function consumeConflict(d){
 conflictSerial++;activate(d,null,qzT('Sesi lain telah menyimpan perubahan. Jawaban server digunakan agar tidak tertimpa. Periksa kembali jawaban.'));
}
function save(){
 if(!active||expired||submitting||!dirty||pending)return pending;
 const sentGen=generation,snapshot=JSON.parse(JSON.stringify(answers));
 sync(qzT('Menyimpan ke server…'));lastAttempt=Date.now();
 pending=(async()=>{
 try{
 const d=await rpc('save',null,snapshot);
 if(terminal(d))return;
 if(d.state==='conflict'){consumeConflict(d);return}
 if(d.state!=='saved')throw Error(qzT('Respons simpan tidak valid.'));
 version=Number(d.version);calibrate(d);dirty=generation!==sentGen;remoteFailure=false;persist();
 sync(dirty?qzT('Menunggu perubahan berikutnya…'):storageOK?qzT('Tersinkron dengan server.'):qzT('Server tersinkron; penyimpanan lokal tidak tersedia.'),dirty?'':'synced');
 show('recovery-panel',false);
 }catch(e){if(active){remoteFailure=true;sync(storageOK?qzT('Belum tersinkron. Jawaban tersimpan lokal.'):qzT('Gagal menyimpan. Jangan tutup halaman.'),'offline');show('recovery-panel');message('work-error',(globalThis.QuizKuI18n?.error(e.message)??e.message))}}
 finally{pending=null;if(active&&dirty&&!expired&&!submitting&&!remoteFailure)schedule()}
 })();return pending;
}
async function refreshSession(){
 if(!active||pending||submitting||photoBusy)return;lastAttempt=Date.now();
 pending=(async()=>{try{
 const d=await rpc('resume');if(terminal(d))return;
 if(d.state!=='active')throw Error(qzT('Sesi tidak dapat diperiksa.'));
 // Preserve only local changes based on the exact server version.
 activate(d,{token,version,answers,dirty},'');
 }catch(e){if(active){remoteFailure=true;sync(expired?qzT('Waktu habis. Menunggu koneksi untuk menyelesaikan respons.'):qzT('Belum tersinkron. Coba sambungkan kembali.'),'offline');show('recovery-panel');message('work-error',(globalThis.QuizKuI18n?.error(e.message)??e.message))}}
 finally{pending=null;if(active&&dirty&&!expired&&!remoteFailure)schedule()}})();return pending;
}
function tick(){
 if(!active)return;
 const s=remaining();$('timer-value').textContent=M.timeText(Number.isFinite(s)?s:0);$('timer-block').classList.toggle('danger',s<=60);
 if(s<=0){
   if(!expired){expired=true;disposePhoto();clearTimeout(autosaveTimer);if($('confirm-dialog').open)$('confirm-dialog').close();updateButtons();sync(qzT('Waktu habis. Mengirim jawaban terakhir yang sudah diterima server.'));message('work-error',qzT('Batas waktu habis. Jawaban yang belum sempat diterima server tidak dihitung.'))}
   if(!pending&&!submitting&&Date.now()-lastAttempt>=1500)refreshSession();
 }
}
function confirm(title,text,label,fn){
 if($('confirm-dialog').open)return;dialogAction=fn;$('confirm-title').textContent=title;$('confirm-text').textContent=text;$('confirm-submit').textContent=label;$('confirm-dialog').showModal();$('confirm-cancel').focus();
}
function review(){
 if(!active||expired||submitting||photoBusy)return;const {missing,answered}=M.counts(questions,answers);
 if(missing.length){message('work-error',qzT('Masih ada ')+missing.length+qzT(' pertanyaan wajib yang belum dijawab.'));jump(questions.findIndex(q=>q.id===missing[0].id));return}
 confirm(qzT('Kirim jawaban?'),answered+' dari '+questions.length+qzT(' soal dijawab. Respons tidak dapat diubah setelah dikirim.'),qzT('Ya, kirim'),submit);
}
async function submit(){
 if(!active||expired||submitting||photoBusy)return;
 const serial=conflictSerial;submitting=true;clearTimeout(autosaveTimer);updateButtons();message('work-error');sync(qzT('Mengirim jawaban…'));
 if(pending)await pending;
 if(!active||conflictSerial!==serial){submitting=false;updateButtons();return}
 if(remaining()<=0){submitting=false;tick();return}
 try{
 const missing=M.counts(questions,answers).missing;if(missing.length)throw Error(qzT('Jawab semua pertanyaan wajib.'));
 const d=await rpc('submit',null,JSON.parse(JSON.stringify(answers)));
 if(terminal(d))return;if(d.state==='conflict'){consumeConflict(d);return}throw Error(qzT('Respons submit tidak valid.'));
 }catch(e){if(active){message('work-error',(globalThis.QuizKuI18n?.error(e.message)??e.message));sync(qzT('Pengiriman belum dikonfirmasi. Gunakan tombol coba sambungkan kembali.'),'offline');show('recovery-panel');remoteFailure=true}}
 finally{submitting=false;if(active){updateButtons();tick()}}
}
function result(r){
 if(!r||!['graded','pending_review','not_scored'].includes(r.review_status))throw Error(qzT('Hasil tidak valid.'));
 stopActive();version=0;answers={};dirty=false;persist(true);$('result-title').textContent=r.title;$('result-label').textContent=r.review_status==='pending_review'?qzT('Menunggu review'):r.review_status==='graded'?(r.passed?qzT('Lulus'):qzT('Belum lulus')):qzT('Respons terkirim');
 $('result-detail').textContent=qzT('Terima kasih, ')+r.name+'. Jawaban Anda sudah diterima.';
 show('score-panel',r.review_status!=='not_scored');
 if(r.review_status==='graded'){$('score-caption').textContent=qzT('Nilai akhir');$('score-value').textContent=Number(r.percentage).toLocaleString('id-ID')+'%';$('score-detail').textContent=r.score+' / '+r.max_score+qzT(' poin · Passing grade ')+r.passing_grade+'%'}
 else if(r.review_status==='pending_review'){$('score-caption').textContent=qzT('Skor otomatis sementara');$('score-value').textContent=Number(r.auto_max_score)>0?r.score+' / '+r.auto_max_score:'—';$('score-detail').textContent=qzT('Total maksimal ')+r.max_score+qzT(' poin. Nilai akhir menunggu penilaian uraian.')}
 const info=$('result-info');info.replaceChildren();
 const row=(k,v)=>{const x=el('div');x.append(el('span','muted',k),el('strong','',v));info.append(x)};
 row(qzT('Status pengiriman'),r.expired?qzT('Batas waktu habis'):qzT('Terkirim'));row(qzT('Diterima (WIB)'),new Date(r.submitted_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}));
 $('result-note').textContent=r.review_status==='not_scored'?qzT('Survei tidak menghasilkan nilai.'):r.review_status==='pending_review'?qzT('Predikat kelulusan belum ditetapkan. Sertifikat tersedia setelah penilaian akhir dan lulus.'):r.passed?qzT('Anda lulus. Periksa nama sebelum menerbitkan sertifikat digital.'):qzT('Sertifikat tersedia untuk peserta yang memenuhi passing grade.');
 if(r.expired)$('result-note').textContent=qzT('Waktu habis. Hanya jawaban yang sudah diterima server sebelum batas sesi dihitung. ')+$('result-note').textContent;
 show('open-certificate',r.mode==='quiz'&&r.review_status==='graded'&&r.passed===true&&!!token);$('open-certificate').href='certificate.html?id='+encodeURIComponent(formId);$('clear-result').disabled=false;$('forget-result').disabled=false;show('repeat-survey',r.mode==='survey'&&r.allow_repeat===true);show('forget-result',true);view('result-view');
}
$('identity-form').addEventListener('submit',async e=>{
 e.preventDefault();if(loading)return;message('start-error');let identity;
 try{identity=M.validateIdentity(form.identity_mode,$('participant-name').value,$('participant-email').value,$('participant-id').value)}
 catch(e){message('start-error',(globalThis.QuizKuI18n?.error(e.message)??e.message));return}
 loading=true;$('start-button').disabled=true;$('start-button').setAttribute?.('aria-busy','true');
 try{if(!token){token=M.makeToken(crypto);answers={};version=0;dirty=false;persist()}
 const d=await rpc('start',identity);if(d.state==='active'){saveIdentity(identity);activate(d,local);for(const id of ['participant-name','participant-email','participant-id'])$(id).value='';return}
 if(!terminal(d))throw Error(qzT('Sesi tidak dapat dimulai.'));
 }catch(e){message('start-error',(globalThis.QuizKuI18n?.error(e.message)??e.message)+qzT(' Jika koneksi terputus, coba lagi dengan sesi yang sama.'))}
 finally{loading=false;$('start-button').disabled=false;$('start-button').setAttribute?.('aria-busy','false')}
});
$('retry-load').onclick=load;$('reset-session').onclick=()=>confirm(qzT('Hapus sesi perangkat?'),qzT('Anda akan kehilangan akses ke sesi dan jawaban lokal ini. Respons yang sudah diterima server tidak dihapus.'),qzT('Ya, hapus'),()=>{clearLocal();load()});
$('prev-question').onclick=()=>jump(idx-1);$('next-question').onclick=()=>jump(idx+1);$('submit-button').onclick=$('review-button').onclick=review;
$('retry-sync').onclick=()=>{if(active&&!pending&&!submitting){if(expired||remoteFailure)refreshSession();else if(dirty)save();else refreshSession()}};
$('forget-identity').onclick=forgetIdentity;$('forget-result').onclick=()=>{forgetIdentity();$('forget-result').disabled=true};
$('repeat-survey').onclick=()=>confirm(qzT('Isi survei berikutnya?'),qzT('Respons sebelumnya tetap tersimpan. Sesi baru dibuat saat Mulai ditekan.'),qzT('Ya, lanjut'),()=>{clearLocal();load()});
$('clear-result').onclick=()=>{clearLocal();forgetIdentity();$('clear-result').disabled=true;show('open-certificate',false);$('result-note').textContent=qzT('Sesi di perangkat telah dihapus sejauh penyimpanan browser tersedia. Respons server tetap tersimpan.')};
$('confirm-close').onclick=$('confirm-cancel').onclick=()=>$('confirm-dialog').close();
$('confirm-submit').onclick=()=>{const fn=dialogAction;dialogAction=null;$('confirm-dialog').close();if(fn)fn()};
$('confirm-dialog').addEventListener('close',()=>{if(!$('confirm-dialog').open)dialogAction=null});
window.addEventListener('online',()=>{if(active&&!pending&&!submitting)refreshSession()});
window.addEventListener('offline',()=>{if(active){sync(qzT('Offline. Jawaban lokal belum diterima server.'),'offline');show('recovery-panel')}});
document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden&&!pending&&!submitting)refreshSession()});
window.addEventListener('beforeunload',e=>{if(active&&(dirty||submitting||photoBusy||!storageOK)){e.preventDefault();e.returnValue=''}});
setInterval(()=>{tick();if(active&&!expired&&dirty&&!pending&&!submitting&&Date.now()-lastAttempt>8000)save()},1000);
load();
})();
