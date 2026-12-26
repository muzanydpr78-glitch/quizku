'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
  const root = document.body.dataset.root || './';
  const url = path => new URL(root + path, location.href).href;
  let instance;
  const cfg = window.QUIZKU_CONFIG;
  class AuthError extends Error {
    constructor(message, kind='generic') { super(message); this.kind = kind; }
  }
  function client() {
    if (instance) return instance;
    if (!window.supabase?.createClient) throw new AuthError(qzT('SDK Supabase gagal dimuat. Periksa koneksi internet lalu muat ulang.'), 'config');
    if (!cfg?.url || !cfg?.publishableKey || cfg.url.includes('PROJECT_REF') || cfg.publishableKey.includes('PASTE_'))
      throw new AuthError(qzT('Isi Project URL dan Publishable Key di script/config.js terlebih dahulu.'), 'config');
    let host;
    try { host = new URL(cfg.url); } catch { throw new AuthError(qzT('Project URL tidak valid.'), 'config'); }
    if (host.protocol !== 'https:' || host.pathname !== '/' || host.search || host.hash || host.username || host.password)
      throw new AuthError(qzT('Project URL harus menggunakan HTTPS dan tanpa path tambahan.'), 'config');
    const key = cfg.publishableKey;
    if (!key.startsWith('sb_publishable_')) {
      let role;
      try { const p = key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'); role=JSON.parse(atob(p)).role; } catch {}
      if (role !== 'anon') throw new AuthError(qzT('Gunakan publishable key atau legacy anon. Jangan gunakan secret/service_role.'), 'config');
    }
    instance = window.supabase.createClient(cfg.url, key, {
      auth: { persistSession:true, autoRefreshToken:true, detectSessionInUrl:false }
    });
    return instance;
  }
  function message(error) {
    if (error instanceof AuthError) return error.message;
    const code = error?.code || '';
    if (code === 'invalid_credentials' || error?.message?.toLowerCase().includes('invalid login credentials')) return qzT('Email atau password tidak sesuai.');
    if (code === 'email_not_confirmed') return qzT('Email belum dikonfirmasi. Hubungi Super Admin.');
    if (code === 'over_request_rate_limit' || error?.status === 429) return qzT('Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.');
    return qzT('Koneksi atau sesi tidak dapat diverifikasi. Periksa internet dan coba lagi.');
  }
  async function current() {
    const db = client();
    const s = await db.auth.getSession();
    if (s.error) throw s.error;
    if (!s.data.session) throw new AuthError(qzT('Silakan masuk untuk melanjutkan.'), 'no-session');
    // getUser verifies the session against Supabase, rather than trusting local role data.
    const u = await db.auth.getUser();
    if (u.error) {
      if (u.error.status === 401 || u.error.status === 403 || u.error.name === 'AuthSessionMissingError') {
        await db.auth.signOut({scope:'local'}).catch(() => {});
        throw new AuthError(qzT('Sesi berakhir. Silakan masuk kembali.'), 'no-session');
      }
      throw u.error;
    }
    if (!u.data.user) throw new AuthError(qzT('Sesi berakhir. Silakan masuk kembali.'), 'no-session');
    const p = await db.from('profiles').select('id,full_name,role,active').eq('id',u.data.user.id).maybeSingle();
    if (p.error) throw p.error;
    if (!p.data || p.data.active !== true || !['admin','super_admin'].includes(p.data.role)) {
      await db.auth.signOut({scope:'local'}).catch(() => {});
      throw new AuthError(qzT('Akun tidak aktif atau profil belum terdaftar. Hubungi Super Admin.'), 'denied');
    }
    return {db,user:u.data.user,profile:p.data};
  }
  async function login(email,password) {
    const response = await client().auth.signInWithPassword({email,password});
    if (response.error) throw response.error;
    return current();
  }
  // Self-service only. No arbitrary target, no admin service key, no password storage.
  async function changeOwnPassword(oldPassword,newPassword) {
    if(typeof oldPassword!=='string'||!oldPassword||oldPassword.length>1024||
       typeof newPassword!=='string'||[...newPassword].length<12||
       new TextEncoder().encode(newPassword).length>72||/[\x00-\x1f\x7f]/.test(newPassword))
      throw new AuthError(qzT('Password baru minimal 12 karakter, maksimal 72 byte, tanpa karakter kontrol.'));
    if(oldPassword===newPassword)throw new AuthError(qzT('Password baru harus berbeda dari password saat ini.'));
    const original=await current();
    if(!original.user.email)throw new AuthError(qzT('Email akun tidak tersedia. Hubungi Super Admin.'));
    // Fresh, isolated session proves the current password even if the project setting is disabled.
    // Do not replace the primary browser session or persist the temporary session.
    const key='quizku-password-check-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    const verifier=window.supabase.createClient(cfg.url,cfg.publishableKey,{
      auth:{storageKey:key,persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
    });
    let verified=false,changed=false,globalSignedOut=false;
    try {
      const login=await verifier.auth.signInWithPassword({email:original.user.email,password:oldPassword});
      if(login.error){
        if(login.error.code==='invalid_credentials')throw new AuthError(qzT('Password saat ini tidak sesuai.'));
        if(login.error.status===429)throw new AuthError(qzT('Terlalu banyak percobaan. Tunggu dan coba lagi.'));
        throw new AuthError(qzT('Password saat ini belum dapat diverifikasi. Periksa koneksi atau hubungi Super Admin.'));
      }
      verified=Boolean(login.data?.session);
      if(!verified||login.data?.user?.id!==original.user.id)throw new AuthError(qzT('Sesi verifikasi tidak sesuai.'));
      const latest=await current();
      if(latest.user.id!==original.user.id)throw new AuthError(qzT('Akun berubah. Masuk kembali sebelum mengubah password.'));
      const result=await verifier.auth.updateUser({password:newPassword,current_password:oldPassword});
      if(result.error){
        if(result.error.code==='weak_password')throw new AuthError(qzT('Password baru ditolak oleh aturan keamanan Supabase.'));
        if(result.error.code==='same_password')throw new AuthError(qzT('Password baru harus berbeda dari password lama.'));
        if(result.error.code==='reauthentication_needed'||result.error.code==='reauthentication_not_valid')throw new AuthError(qzT('Supabase meminta verifikasi tambahan. Hubungi Super Admin.'));
        throw new AuthError(qzT('Perubahan password belum dapat dipastikan. Periksa dengan login ulang sebelum mencoba lagi.'));
      }
      changed=true;
      // Best-effort revoke refresh sessions; existing access JWTs may remain until expiry.
      try{const r=await verifier.auth.signOut({scope:'global'});globalSignedOut=!r.error}catch{}
      return {changed:true,globalSignedOut};
    } finally {
      if(verified&&(!changed||!globalSignedOut))try{await verifier.auth.signOut({scope:'local'})}catch{}
    }
  }
  async function logout() {
    const r = await client().auth.signOut({scope:'local'});
    if (r.error) throw r.error;
  }
  function redirect(path) { location.replace(url(path)); }
  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'QK';
    return (parts.length === 1 ? [...parts[0]].slice(0,2).join('') : [...parts[0]][0]+[...parts.at(-1)][0]).toUpperCase();
  }
  window.QuizKuAuth = Object.freeze({ client,current,login,logout,changeOwnPassword,redirect,url,initials,message,AuthError });
})();
