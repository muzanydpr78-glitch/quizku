'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
 function client(){
  const c=window.QUIZKU_CONFIG;
  if(!c||!window.supabase?.createClient)throw Error(qzT('Konfigurasi atau SDK Supabase belum tersedia.'));
  const u=new URL(c.url);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash||u.username||u.password||u.hostname.includes('project_ref'))throw Error(qzT('Isi Project URL pada config.js.'));
  const k=c.publishableKey||'';let ok=k.startsWith('sb_publishable_');
  if(!ok){try{ok=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{}}
  if(!ok||k.includes('PASTE_'))throw Error(qzT('Gunakan publishable key atau legacy anon.'));
  return {db:window.supabase.createClient(u.origin,k,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'quizku-cert-anon'}}),host:u.hostname};
 }
 function token(host,id){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||''))return null;
  try{const v=JSON.parse(localStorage.getItem('quizku-runner:v1:'+host+':'+id.toLowerCase()));
    return v?.complete===true&&/^[0-9a-f]{64}$/.test(v.token)?v.token:null;
  }catch{return null}
 }
 async function rpc(db,name,args){const {data,error}=await db.rpc(name,args);
  if(error)throw Error(error.code==='PGRST202'?qzT('RPC belum tersedia. Jalankan migration Tahap 5.'):error.code==='42501'?qzT('Akses ditolak.'):qzT('Layanan belum tersedia. Coba lagi.'));
  if(!data||typeof data.state!=='string')throw Error(qzT('Respons server tidak valid.'));return data;
 }
 window.QuizKuCertClient={client,token,rpc};
})();
