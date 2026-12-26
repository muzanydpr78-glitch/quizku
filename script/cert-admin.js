'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
 const C=window.QuizKuCert,A=window.QuizKuCertClient,UI=window.QuizKuUI,$=id=>document.getElementById(id);
 let db,busy=false,action=null;
 const e=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
 const sample=id=>({name:'Nama Peserta',title:'Evaluasi Pelatihan Dasar',percentage:92,score:92,max_score:100,issuer:'QuizKu',template_id:id,issued_at:null,code:null});
 function confirm(title,body,fn){$('cert-admin-confirm-title').textContent=title;$('cert-admin-confirm-text').textContent=body;action=fn;$('cert-admin-confirm').showModal()}
 $('cert-admin-dismiss').onclick=$('cert-admin-no').onclick=()=>{$('cert-admin-confirm').close()};
 $('cert-admin-confirm').addEventListener('close',()=>{action=null});
 $('cert-admin-yes').onclick=()=>{const fn=action;action=null;$('cert-admin-confirm').close();fn?.()};
 $('preview-close').onclick=()=>$('template-preview').close();
 async function request(a,id,active=null){return A.rpc(db,'quizku_certificate_admin',{p_action:a,p_id:id,p_active:active})}
 async function load(){
  if(!db||busy)return;busy=true;$('refresh-templates').disabled=true;$('template-message').textContent=qzT('Memuat template…');$('template-message').setAttribute('data-loading','true');$('template-list').setAttribute('aria-busy','true');$('template-list').replaceChildren();for(let i=0;i<3;i++){const card=e('div','cert-template qz-template-skeleton');card.setAttribute('aria-hidden','true');card.append(e('div','qz-skeleton-bar large'),e('div','qz-skeleton-bar short'));$('template-list').append(card)}
  try{
   const {data,error}=await db.from('certificate_templates').select('id,name,active').order('name');if(error)throw Error(qzT('Gagal memuat template.'));
   $('template-list').replaceChildren();for(const t of data||[]){
    if(!C.templates[t.id])continue;
    const card=e('article','cert-template'),canvas=e('canvas','template-canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',qzT('Pratinjau ')+t.name);
    const h=e('h3','',t.name),badge=e('span','status-pill '+(t.active?'success':'neutral'),t.active?qzT('Aktif'):qzT('Nonaktif'));
    const controls=e('div','cert-template-controls'),label=e('label','cert-toggle'),input=e('input');input.type='checkbox';input.checked=t.active;input.setAttribute('role','switch');input.setAttribute('aria-label',qzT('Aktifkan ')+t.name);
    const track=e('span','cert-toggle-track');track.setAttribute('aria-hidden','true');label.append(input,track,e('span','', qzT('Aktif')));
    const preview=e('button','btn',qzT('Pratinjau'));preview.type='button';
    preview.onclick=async()=>{try{$('template-preview-title').textContent=t.name;await C.draw($('admin-preview-canvas'),sample(t.id),{sample:true});$('template-preview').showModal()}catch{UI.toast(qzT('Gagal membuat pratinjau.'),'error')}};
    input.onchange=()=>{const next=input.checked;input.checked=t.active;
     confirm(next?qzT('Aktifkan template?'):qzT('Nonaktifkan template?'),t.name+' · '+(next?qzT('Kreator dapat memilih template ini.'):qzT('Tidak dapat dipilih untuk pengaturan baru. Sertifikat lama tidak berubah.')),async()=>{
      input.disabled=true;try{const r=await request('template',t.id,next);if(r.state!=='ok')throw Error(qzT('Gagal menyimpan status.'));UI.toast(qzT('Status template diperbarui.'),'success');await load()}catch(err){UI.toast((globalThis.QuizKuI18n?.error(err.message)??err.message),'error');input.disabled=false}
     })
    };
    controls.append(label,preview);card.append(canvas,h,badge,controls);$('template-list').append(card);await C.draw(canvas,sample(t.id),{sample:true})
   }
   $('template-message').textContent=$('template-list').children.length?'':qzT('Template bawaan tidak tersedia.');
  }catch(err){$('template-list').replaceChildren();$('template-message').textContent=(globalThis.QuizKuI18n?.error(err.message)??err.message);UI.toast((globalThis.QuizKuI18n?.error(err.message)??err.message),'error')}
  finally{busy=false;$('refresh-templates').disabled=false;$('template-message').setAttribute('data-loading','false');$('template-list').setAttribute('aria-busy','false');}
 }
 $('refresh-templates').onclick=load;
 $('revoke-form').addEventListener('submit',ev=>{
  ev.preventDefault();const field=$('revoke-code'),v=C.code(field.value);field.value=v;
  if(!C.validCode(v)){$('revoke-message').textContent=qzT('Periksa format kode.');return}
  confirm(qzT('Cabut sertifikat?'),qzT('Kode ')+v+qzT(' akan dinyatakan tidak berlaku secara permanen.'),async()=>{
   const btn=$('revoke-form').querySelector('button');btn.disabled=true;$('revoke-message').textContent=qzT('Memproses…');
   try{const r=await request('revoke',v);$('revoke-message').textContent=r.state==='revoked'?qzT('Sertifikat telah dicabut.'):qzT('Kode tidak ditemukan.');if(r.state==='revoked')field.value=''}catch(err){$('revoke-message').textContent=(globalThis.QuizKuI18n?.error(err.message)??err.message)}finally{btn.disabled=false}
  })
 });
 document.addEventListener('quizku:ready',ev=>{db=ev.detail.db;load()});
})();
