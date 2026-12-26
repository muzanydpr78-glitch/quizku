'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(function(global){
 const TYPES={single:qzT('Pilihan ganda'),checkbox:qzT('Multi-jawaban'),short_text:qzT('Jawaban singkat'),rating:qzT('Skala linear'),essay:qzT('Uraian'),photo:qzT('Jawaban foto'),dropdown:'Dropdown',location:qzT('Lokasi (LongLat)'),file:qzT('Unggah berkas')};
 const isUUID=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
 const isToken=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
 const locationValid=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Number.isFinite(v.latitude)&&Math.abs(v.latitude)<=90&&Number.isFinite(v.longitude)&&Math.abs(v.longitude)<=180&&Number.isFinite(v.accuracy_m)&&v.accuracy_m>=0&&v.accuracy_m<=100000&&typeof v.captured_at==='string'&&Number.isFinite(Date.parse(v.captured_at));
 const answered=v=>Array.isArray(v)?v.length>0:typeof v==='string'?v.trim().length>0:Number.isFinite(v)||!!locationValid(v);
 function photoConfig(q){const c=q.options?.[0];if(!c||!Number.isInteger(c.max_photos)||c.max_photos<1||c.max_photos>5||typeof c.allow_gallery!=='boolean'||typeof c.compress!=='boolean'||c.max_bytes!==5242880)throw Error(qzT('Konfigurasi foto tidak valid.'));return c}
 function locationConfig(q){const c=q.options?.[0];if(!c||![5,10,20,30,50,100].includes(c.target_accuracy_m)||typeof c.require_accuracy!=='boolean')throw Error(qzT('Konfigurasi lokasi tidak valid.'));return c}
 const FILE_MIME={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',txt:'text/plain',jpg:'image/jpeg',png:'image/png'};
 function fileConfig(q){const c=q.options?.[0];if(!c||!Array.isArray(c.allowed_formats)||!c.allowed_formats.length||new Set(c.allowed_formats).size!==c.allowed_formats.length||c.allowed_formats.some(x=>!Object.hasOwn(FILE_MIME,x))||!Number.isInteger(c.max_files)||c.max_files<1||c.max_files>5||![1,5,10,20].map(n=>n*1048576).includes(c.max_bytes))throw Error(qzT('Konfigurasi berkas tidak valid.'));return c}
 function fileFormat(name){const s=String(name||'').toLowerCase().split('.').pop();return s==='jpeg'?'jpg':s}
 function mediaRef(v){return !!v&&typeof v.path==='string'&&/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(v.path)&&typeof v.alt==='string'&&v.alt.length<=250}
 function setAnswer(answers,id,v){if(!answered(v))delete answers[id];else answers[id]=v;return answers}
 function counts(questions,answers){return {answered:questions.filter(q=>answered(answers[q.id])).length,missing:questions.filter(q=>q.required&&!answered(answers[q.id]))}}
 function countdown(deadline,serverNow,elapsed=0){return Math.max(0,Math.ceil((Date.parse(deadline)-Date.parse(serverNow)-Math.max(0,elapsed))/1000))}
 function timeText(s){const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60;return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')}
 function makeToken(crypto){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')}
 function readLocal(raw){try{const v=JSON.parse(raw);if(!v||!isToken(v.token))return null;return {token:v.token,version:Number.isSafeInteger(v.version)&&v.version>=0?v.version:0,answers:v.answers&&typeof v.answers==='object'&&!Array.isArray(v.answers)?v.answers:{},dirty:v.dirty===true,complete:v.complete===true}}catch{return null}}
 function restore(server,local){const version=Number(server.version);const prefer=local?.dirty&&local.version===version;
  // A stale tab can never silently overwrite a newer server snapshot.
  return {version,answers:prefer?{...local.answers}:{...(server.answers||{})},dirty:!!prefer,conflict:!!(local?.dirty&&!prefer)};
 }
 function validateIdentity(mode,name,email,id){name=name.trim();email=email.trim().toLowerCase();id=id.trim();if(!name||name.length>150)throw Error(qzT('Isi nama lengkap (maksimal 150 karakter).'));
  if(mode==='free')return {name,email:'',external_id:''};
  if(email.length>254||id.length>100||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error(qzT('Periksa format email atau ID.'));
  if(mode==='email_or_id'&&!email&&!id)throw Error(qzT('Isi salah satu: email atau ID peserta.'));
  return {name,email,external_id:id};
 }
 global.QuizKuRunnerModel={TYPES,photoConfig,locationConfig,locationValid,fileConfig,fileFormat,FILE_MIME,mediaRef,isUUID,isToken,answered,setAnswer,counts,countdown,timeText,makeToken,readLocal,restore,validateIdentity};
})(typeof window==='object'?window:globalThis);
