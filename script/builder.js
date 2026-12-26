'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
const $=id=>document.getElementById(id), M=window.QuizKuBuilderModel,U=window.QuizKuUI;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const button=(txt,fn,cls='btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
const opt=(value,label)=>{const o=el('option','',label);o.value=value;return o};
const field=(label,node)=>{const w=el('label','field');w.append(el('span','field-label',label),node);return w};
const input=(type,value,fn,props={})=>{const n=el('input');n.type=type;Object.assign(n,props);if(type==='checkbox'||type==='radio'){n.checked=!!value;n.addEventListener('change',()=>fn(n.checked,n))}else{n.value=value??'';n.addEventListener('input',()=>fn(n.value,n))}return n};
const select=(options,value,fn)=>{const n=el('select');options.forEach(([v,l])=>n.append(opt(v,l)));n.value=value;n.addEventListener('change',()=>fn(n.value));return n};
const alert=(id,msg='')=>{$(id).textContent=msg;$(id).hidden=!msg};
const error=e=>(globalThis.QuizKuI18n?.error(e?.message||String(e))??(e?.message||String(e)));
const checked=async p=>{const r=await p;if(r.error)throw r.error;return r};
const escapeLike=s=>s.replace(/[\\%_]/g,c=>'\\'+c);
const PAGE=10;
const media=window.QuizKuBuilderMedia;
let ctx,db,d,dirty=false,locked=false,stale=false,saving=false,mediaBusy=false,opening=false,page=0,seq=0,timer,owners=new Map(),templates=[],foundParticipants=new Map(),responses=0,pending=null;
window.QuizKuI18n?.setGuard(()=>dirty||saving||mediaBusy||opening?'Bahasa belum diubah. Simpan draft atau selesaikan proses terlebih dahulu.':null);
const toast=(s,t='info')=>U.toast(s,t);
const mark=()=>{dirty=true; $('editor-dirty').textContent=qzT('Perubahan belum disimpan')};
function toggleRow(label,value,onChange){
 const row=el('label','check-row muz-toggle-row'),sw=el('span','muz-switch');
 const n=input('checkbox',value,onChange);n.setAttribute('role','switch');
 const track=el('span','muz-switch-track');track.setAttribute('aria-hidden','true');
 sw.append(n,track);row.append(el('span','',label),sw);return row;
}
function photoPreview(q){
 const box=el('div','photo-preview'),area=el('div','photo-dropzone');
 const glyph=el('span','photo-glyph');glyph.setAttribute('aria-hidden','true');glyph.textContent='◉';
 area.append(glyph,el('strong','',qzT('Ambil foto')),el('p','quiet',q.allowGallery?qzT('Kamera langsung atau galeri perangkat'):qzT('Kamera langsung saja')));
 const actions=el('div','photo-actions');
 function photoButton(text){const b=el('button','btn',text);b.type='button';b.disabled=true;return b}
 actions.append(photoButton(qzT('Buka kamera')));if(q.allowGallery)actions.append(photoButton(qzT('Pilih dari galeri')));
 box.append(area,actions,el('p','quiet',qzT('Maks. ')+q.photoMax+qzT(' foto · 5 MB/foto · Pratinjau saja; gunakan tautan peserta untuk kamera.')));
 return box;
}
function mediaInput(label,fn){
 const input=el('input','builder-sr-only');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.tabIndex=-1;input.setAttribute('aria-label',label);
 input.addEventListener('change',()=>{const f=input.files?.[0];input.value='';if(f)fn(f)});
 const b=button(label,()=>input.click(),'btn');return [b,input];
}
async function addMedia(q,file,optionIndex=null,replaceIndex=null){
 if(!media||!d||locked||saving||stale||mediaBusy)return;
 if(optionIndex===null&&replaceIndex===null&&q.questionMedia.length>=4)return toast(qzT('Maksimal 4 gambar.'),'error');
 const doc=d,owner=doc.owner_id||ctx.user.id;
 mediaBusy=true;renderLock();$('editor-dirty').textContent=qzT('Mengunggah gambar…');
 try{
  const result=await media.upload(db,owner,file,optionIndex!==null);
  if(d!==doc||!doc.questions.includes(q))return;
  const old=optionIndex!==null?q.optionMedia[optionIndex]:replaceIndex!==null?q.questionMedia[replaceIndex]:null;
  const asset={...result.asset,alt:old?.alt||''};
  if(optionIndex!==null){q.optionMedia[optionIndex]=asset;if(!q.options[optionIndex].trim())q.options[optionIndex]='Opsi '+String.fromCharCode(65+optionIndex);}
  else if(replaceIndex!==null)q.questionMedia[replaceIndex]=asset;
  else q.questionMedia.push(asset);
  mark();toast(qzT('Gambar terunggah (')+result.w+' × '+result.h+qzT(' px). Simpan draft untuk menyimpan referensi.'),'success');
 }catch(e){toast(e.message||qzT('Gagal mengunggah gambar.'),'error')}
 finally{mediaBusy=false;if(d===doc){$('editor-dirty').textContent=dirty?qzT('Perubahan belum disimpan'):qzT('Tersimpan');renderQuestions();renderLock()}}
}
function questionMediaEditor(q,index){
 const wrap=el('div','media-editor'),items=q.questionMedia||[],head=el('div','media-editor-head');
 head.append(el('strong','',qzT('Gambar pertanyaan (')+items.length+'/4)'),el('span','quiet','16:9 · 1600 × 900 px'));
 wrap.append(head,el('p','quiet',qzT('JPG, PNG, WebP · maksimal 10 MiB input. Resize & optimasi otomatis, tanpa crop.')));
 if(items.length){
  wrap.append(field(qzT('Layout gambar'),select(Object.entries(M.LAYOUTS),q.mediaLayout,v=>{q.mediaLayout=v;mark();renderQuestions()})));
  const grid=el('div','media-preview-grid layout-'+q.mediaLayout+' count-'+items.length);let dragged=-1;
  items.forEach((asset,i)=>{
   const card=el('div','media-editor-tile');card.draggable=!locked&&!saving&&!stale&&!mediaBusy;
   card.addEventListener('dragstart',e=>{dragged=i;e.dataTransfer?.setData('text/plain',String(i));});
   card.addEventListener('dragover',e=>{if(dragged>=0)e.preventDefault()});
   card.addEventListener('drop',e=>{e.preventDefault();if(!locked&&!saving&&!mediaBusy&&media.move(items,dragged,i)){mark();renderQuestions()}dragged=-1});
   card.addEventListener('dragend',()=>{dragged=-1});
   const bar=el('div','media-tile-actions'),up=button('↑',()=>{if(media.move(items,i,i-1)){mark();renderQuestions()}},'mini-icon-btn'),down=button('↓',()=>{if(media.move(items,i,i+1)){mark();renderQuestions()}},'mini-icon-btn');
   up.disabled=i===0;down.disabled=i===items.length-1;up.setAttribute('aria-label',qzT('Pindah gambar ke awal'));down.setAttribute('aria-label',qzT('Pindah gambar ke akhir'));
   const remove=button(qzT('Hapus'),()=>{items.splice(i,1);mark();renderQuestions()},'btn btn-ghost');
   bar.append(up,down,remove);
   const alt=input('text',asset.alt,v=>{asset.alt=v;mark()},{maxLength:250,placeholder:qzT('Keterangan gambar (opsional)')});
   alt.setAttribute('aria-label',qzT('Keterangan gambar ')+(i+1));
   const replace=mediaInput(qzT('Ganti gambar'),f=>addMedia(q,f,null,i));
   card.append(el('span','quiet',qzT('Gambar ')+(i+1)),media.thumbnail(db,asset,qzT('Gambar ')+(i+1)),alt,bar,...replace);grid.append(card);
  });wrap.append(grid);
 }
 if(items.length<4)wrap.append(...mediaInput(qzT('+ Tambah gambar'),f=>addMedia(q,f)));
 return wrap;
}
function optionMediaEditor(q,j){
 const box=el('div','option-media'),asset=q.optionMedia?.[j];
 if(asset){const alt=input('text',asset.alt,v=>{asset.alt=v;mark()},{maxLength:250,placeholder:qzT('Keterangan gambar (opsional)')});alt.setAttribute('aria-label',qzT('Keterangan gambar opsi ')+(j+1));
  box.append(media.thumbnail(db,asset,qzT('Gambar opsi ')+(j+1)),alt,...mediaInput(qzT('Ganti gambar opsi'),f=>addMedia(q,f,j)),button(qzT('Hapus gambar'),()=>{q.optionMedia[j]=null;mark();renderQuestions()},'btn btn-ghost'));
 }else box.append(...mediaInput(qzT('+ Gambar opsi ')+(j+1),f=>addMedia(q,f,j)),el('span','quiet','1:1 · 800 × 800 px'));
 return box;
}
function surveyPreview(q){
 if(q.type==='photo')return photoPreview(q);
 const box=el('div','photo-preview'),area=el('div','photo-dropzone');
 const buttonPreview=el('button','btn btn-primary',q.type==='location'?qzT('Ambil lokasi saya'):qzT('Pilih berkas'));buttonPreview.type='button';buttonPreview.disabled=true;
 if(q.type==='location')area.append(el('strong','',qzT('Lokasi belum diambil')),el('p','quiet',qzT('Target ± ')+q.accuracyTarget+' m · '+(q.requireAccuracy?qzT('Wajib memenuhi target'):qzT('Target rekomendasi'))));
 else area.append(el('strong','',qzT('Pilih atau seret berkas ke sini')),el('p','quiet',q.fileFormats.map(x=>x.toUpperCase()).join(', ')+qzT(' · Maks. ')+q.fileMax+qzT(' berkas · ')+q.fileSize+qzT(' MB/berkas')));
 box.append(area,buttonPreview,el('p','quiet',qzT('Pratinjau internal. Gunakan tautan peserta untuk menjawab.')));
 return box;
}
function visibleHeading(tag,txt,cls='builder-card-title'){
 const h=el(tag,cls,txt);h.setAttribute('aria-hidden','true');return h;
}
function ratingScale(max,name,selected,onSelect,example=false){
 const scale=el('div','rating-scale'),choices=el('div','rating-options'),ends=el('div','rating-ends');
 const count=Math.max(2,Math.min(10,Number(max)||5));
 for(let v=1;v<=count;v++){
   if(example){choices.append(el('span','rating-value rating-example',String(v)));continue}
   const label=el('label','rating-choice');
   const n=input('radio',selected===v,yes=>{if(yes)onSelect(v)},{name,value:String(v)});
   n.setAttribute('aria-label',qzT('Nilai ')+v+' dari '+count);
   label.append(n,el('span','rating-value',String(v)));choices.append(label)
 }
 ends.append(el('span','',qzT('Terendah')),el('span','',qzT('Tertinggi')));
 scale.append(choices,ends);return scale;
}
const total=()=>{$('total-points').textContent=d.mode==='survey'?'0':String(Math.round(d.questions.reduce((s,q)=>s+(Number(q.points)||0),0)*100)/100)};
const categoryOptions=()=>{$('categories').replaceChildren(...(window.QUIZKU_CONFIG?.categories||['Umum']).map(x=>opt(x,x)))};
function shareForm(row){
 if(row.status!=='published'||!row.id)return;
 if(document.getElementById('share-form-dialog')?.open)return;
 const link=new URL('quiz.html',location.href);link.searchParams.set('id',row.id);
 const dialog=el('dialog','builder-dialog confirm-dialog');dialog.id='share-form-dialog';dialog.setAttribute('aria-labelledby','share-form-title');
 const head=el('div','dialog-head'),title=el('h2','',qzT('Bagikan form'));title.id='share-form-title';
 const close=button('×',()=>dialog.close(),'icon-btn');close.setAttribute('aria-label',qzT('Tutup'));head.append(title,close);
 const desc=el('p','muted',qzT('Bagikan tautan peserta berikut. Form harus tetap dipublikasikan.'));
 const text=el('input');text.type='url';text.readOnly=true;text.value=link.href;text.setAttribute('aria-label',qzT('Tautan publik peserta'));
 const hints=el('p','quiet',/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)?qzT('Link Live Server ini hanya untuk uji pada perangkat lokal. Untuk peserta lain, gunakan URL HTTPS deployment.'):qzT('Peserta tidak perlu login. Jangan sertakan token sesi pribadi.'));
 const actions=el('div','dialog-actions');const open=el('a','btn',qzT('Buka form'));open.href=link.href;open.target='_blank';open.rel='noopener noreferrer';
 const copy=button(qzT('Salin link'),async()=>{try{await navigator.clipboard.writeText(link.href);toast(qzT('Link disalin.'),'success')}catch{text.focus();text.select();toast(qzT('Pilih lalu salin tautan secara manual.'))}},'btn btn-primary');
 actions.append(open,copy);dialog.append(head,desc,field(qzT('Tautan peserta'),text),hints,actions);document.querySelector('main.builder-main').append(dialog);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();text.focus();text.select();
}
function statusNode(s){return el('span','status-pill '+(s==='published'?'success':s==='closed'?'neutral':'warning'),M.STATUSES[s]||s)}
function listIcon(kind){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','builder-list-icon');
 const paths={eye:['M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],edit:['m14 5 5 5M4 20l4-1 12-12-4-4L4 15Z'],copy:['M8 8h12v13H8Z','M16 8V3H3v13h5'],share:['M7 12l10-6M7 12l10 6','M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM19 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM19 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],lock:['M5 10h14v10H5Z','M8 10V7a4 4 0 0 1 8 0v3'],unlock:['M5 10h14v10H5Z','M8 10V7a4 4 0 0 1 7-2'],publish:['M3 11 21 3l-7 18-3-7Z','m11 14 10-11'],trash:['M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7'],quiz:['M5 3h14v18H5Z','m8 9 2 2 4-4m-6 9 2 2 4-4'],survey:['M5 3h14v18H5Z','M8 7h8M8 12h8M8 17h5'],more:['M12 5h.01M12 12h.01M12 19h.01'],filter:['M4 7h16M7 12h10m-7 5h4']};
 for(const d of paths[kind]||[]){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p)}return svg
}
function listActions(row){
 const published=row.status==='published',closed=row.status==='closed';
 // Maintain all existing actions and server-side lifecycle/permission checks.
 const open={label:published||closed?qzT('Lihat'):qzT('Buka'),icon:published||closed?'eye':'edit',tone:'blue',run:()=>openForm(row.id)};
 const more=[{label:qzT('Duplikat'),icon:'copy',tone:'slate',run:()=>confirmAction('duplicate',row)}];
 if(published)more.push({label:qzT('Bagikan'),icon:'share',tone:'cyan',run:()=>shareForm(row)},{label:qzT('Tutup'),icon:'lock',tone:'amber',run:()=>confirmAction('close',row)});
 else more.push({label:closed?qzT('Publikasikan kembali'):qzT('Publikasikan'),icon:closed?'unlock':'publish',tone:'green',run:()=>confirmAction('publish',row)},{label:qzT('Hapus'),icon:'trash',tone:'red',run:()=>confirmAction('delete',row)});
 return [open,...more];
}
function actionIcon(a){const b=button('',a.run,'builder-action-icon tone-'+a.tone);b.title=a.label;b.setAttribute('aria-label',a.label);b.append(listIcon(a.icon));return b}
function modeIcon(row){const n=el('span','builder-form-icon '+(row.mode==='survey'?'mode-survey':'mode-quiz'));n.append(listIcon(row.mode==='survey'?'survey':'quiz'));return n}
function tile(row){
 const t=el('article','card builder-compact-tile'),top=el('div','builder-compact-top'),main=el('div','builder-compact-main');
 main.append(el('h3','',row.title),el('p','quiet',row.category));
 top.append(modeIcon(row),main,statusNode(row.status));t.append(top);
 const meta=el('div','builder-compact-meta');meta.append(el('span','builder-mode-badge '+(row.mode==='survey'?'mode-survey':'mode-quiz'),M.MODES[row.mode]||row.mode));
 if(ctx.profile.role==='super_admin')meta.append(el('span','quiet',owners.get(row.owner_id)||qzT('Kreator')));
 t.append(meta);
 const a=el('div','builder-compact-actions'),[primary,...other]=listActions(row);
 const toggle=button('',()=>window.QuizKuBuilderActionSheet.open(row,other,toggle,listIcon),'builder-more-button');
 toggle.title=qzT('Aksi lainnya');toggle.setAttribute('aria-label',qzT('Aksi lainnya untuk ')+row.title);toggle.setAttribute('aria-controls','builder-actions-sheet');toggle.setAttribute('aria-haspopup','dialog');toggle.setAttribute('aria-expanded','false');toggle.append(listIcon('more'));
 const primaryButton=button(primary.label,primary.run,'btn btn-primary');primaryButton.prepend(listIcon(primary.icon));
 a.append(primaryButton,toggle);t.append(a);return t;
}
function listTable(rows){
 const wrap=el('div','card builder-table-card'),scroll=el('div','builder-table-scroll'),table=el('table','builder-list-table'),head=el('thead'),hr=el('tr'),isSuper=ctx.profile.role==='super_admin';
 for(const label of [qzT('Nama form'),qzT('Kategori'),'Mode',...(isSuper?[qzT('Kreator')]:[]),'Status',qzT('Aksi')]){const th=el('th','',label);th.scope='col';hr.append(th)}head.append(hr);const body=el('tbody');
 for(const row of rows){const tr=el('tr'),first=el('td'),name=el('div','builder-table-name'),text=el('div','builder-table-name-text');text.append(el('strong','',row.title));if(row.description)text.append(el('span','quiet builder-table-desc',row.description));name.append(modeIcon(row),text);first.append(name);tr.append(first,el('td','',row.category));
 const mode=el('td');mode.append(el('span','builder-mode-badge '+(row.mode==='survey'?'mode-survey':'mode-quiz'),M.MODES[row.mode]||row.mode));tr.append(mode);if(isSuper)tr.append(el('td','',owners.get(row.owner_id)||qzT('Kreator')));const status=el('td');status.append(statusNode(row.status));tr.append(status);const actions=el('td'),group=el('div','builder-icon-actions');group.append(...listActions(row).map(actionIcon));actions.append(group);tr.append(actions);body.append(tr)}
 table.append(head,body);scroll.append(table);wrap.append(scroll);return wrap;
}
function renderFormList(rows){const root=$('forms-grid');root.replaceChildren();if(!rows.length)return;const mobile=el('div','builder-mobile-list');mobile.append(...rows.map(tile));root.append(listTable(rows),mobile)}
function updateFilterCount(){const count=['filter-category','filter-mode','filter-status','filter-owner'].filter(id=>$(id).value).length;const b=$('toggle-list-filters');if(b)b.querySelector('span').textContent='Filter'+(count?' ('+count+')':'')}
async function loadList(){
 if(!db)return;const id=++seq;updateFilterCount();
 alert('list-error');$('list-empty').hidden=true;$('pagination').hidden=true;$('forms-grid').replaceChildren();$('list-loading').hidden=false;
 $('list-loading').replaceChildren(...Array.from({length:3},()=>el('div','card skeleton-tile')));
 $('list-count').textContent=qzT('Memuat form…');
 try{
 let q=db.from('forms').select('id,owner_id,title,description,category,mode,status,revision,updated_at',{count:'exact'});
 const title=$('search-title').value.trim(),cat=$('filter-category').value.trim(),mode=$('filter-mode').value,status=$('filter-status').value,owner=$('filter-owner').value;
 if(title)q=q.ilike('title','%'+escapeLike(title)+'%');if(cat)q=q.ilike('category',escapeLike(cat));if(mode)q=q.eq('mode',mode);if(status)q=q.eq('status',status);if(owner&&ctx.profile.role==='super_admin')q=q.eq('owner_id',owner);
 const r=await checked(q.order('updated_at',{ascending:false}).order('id',{ascending:false}).range(page*PAGE,page*PAGE+PAGE-1));if(id!==seq)return;
 const count=r.count||0;if(page>0&&page*PAGE>=count){page=Math.max(0,Math.ceil(count/PAGE)-1);return loadList()}
 renderFormList(r.data);$('list-count').textContent=count+' form';
 $('list-empty').hidden=count!==0;$('list-empty-text').textContent=title||cat||mode||status||owner?qzT('Tidak ada form yang cocok dengan filter.'):qzT('Buat form baru untuk memulai.');
 $('pagination').hidden=count<=PAGE;$('page-number').textContent=qzT('Halaman ')+(page+1)+' / '+Math.max(1,Math.ceil(count/PAGE));$('prev-page').disabled=page===0;$('next-page').disabled=(page+1)*PAGE>=count;
 }catch(e){if(id!==seq)return;alert('list-error',qzT('Gagal memuat form: ')+error(e)+(error(e).includes('revision')?qzT(' — Jalankan stage3_builder.sql terlebih dahulu.'):''));$('list-count').textContent=qzT('Daftar tidak tersedia')}
 finally{if(id===seq)$('list-loading').hidden=true}
}
function showList(){d=null;dirty=false;locked=false;stale=false;$('editor-view').hidden=true;$('list-view').hidden=false;loadList();window.scrollTo(0,0)}
function showEditor(doc,count=0){
 d=doc;responses=count;dirty=false;stale=false;locked=d.status==='published'||count>0;
 $('list-view').hidden=true;$('editor-view').hidden=false;alert('editor-error');populate();window.scrollTo(0,0);
}
async function openForm(id){
 if(opening)return;opening=true;const done=window.QuizKuPolish?.progress(qzT('Membuka form…'));
 try{
 const [f,q,r,c]=await Promise.all([
 checked(db.from('forms').select('*').eq('id',id).single()),
 checked(db.from('questions').select('*').eq('form_id',id).order('position')),
 checked(db.from('form_participants').select('participant_id').eq('form_id',id)),
 checked(db.from('submissions').select('id',{count:'exact',head:true}).eq('form_id',id))
 ]);
 const [keys,parts]=await Promise.all([
 q.data.length?checked(db.from('question_answer_keys').select('question_id,answer_key').in('question_id',q.data.map(x=>x.id))):{data:[]},
 r.data.length?checked(db.from('participants').select('id,canonical_name,email,external_id').in('id',r.data.map(x=>x.participant_id))):{data:[]}
 ]);
 const map=new Map(keys.data.map(x=>[x.question_id,x.answer_key]));
 showEditor({...f.data,questions:q.data.map(x=>M.hydrateQuestion(x,map.get(x.id))),roster:parts.data.map(x=>({id:x.id,name:x.canonical_name,email:x.email,external_id:x.external_id}))},c.count||0);
 return true;
 }catch(e){toast(qzT('Gagal membuka form: ')+error(e),'error');return false}finally{opening=false;done?.()}
}
function populate(){
 $('form-title').value=d.title;$('form-description').value=d.description||'';$('form-category').value=d.category;
 $('identity-mode').value=d.identity_mode;$('remember-identity').checked=d.remember_identity===true;$('allow-repeat').checked=d.allow_repeat!==false;$('shuffle').checked=d.shuffle_questions;$('timer-enabled').checked=d.time_limit_seconds!=null;$('timer-field').hidden=d.time_limit_seconds==null;$('minute-limit').value=d.time_limit_seconds==null?'':d.time_limit_seconds/60;$('passing-grade').value=d.passing_grade;
 $('template-id').replaceChildren(opt('',qzT('Default (template aktif)')),...templates.map(x=>opt(x.id,x.name)));if(d.template_id&&!templates.some(x=>x.id===d.template_id))$('template-id').append(opt(d.template_id,d.template_id+qzT(' (tidak aktif)')));$('template-id').value=d.template_id||'';
 $('editor-heading').textContent=d.id?qzT('Edit form'):qzT('Buat form');$('editor-status').replaceWith(Object.assign(statusNode(d.status),{id:'editor-status'}));
 $('editor-subtitle').textContent=d.id?(owners.get(d.owner_id)||qzT('Form tersimpan'))+qzT(' · Revisi ')+d.revision:qzT('Atur detail form dan susun pertanyaan.');
 $('editor-dirty').textContent=d.id?qzT('Tersimpan'):qzT('Belum disimpan');
 $('participant-select').replaceChildren(opt('',qzT('Pilih peserta')));foundParticipants.clear();
 for(const id of ['participant-search','participant-name','participant-email','participant-id'])$(id).value='';
 renderMode();renderQuestions();renderRoster();renderLifecycle();renderLock();
}
function renderMode(){
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===d.mode)));
 $('mode-hint').textContent=d.mode==='quiz'?qzT('Poin dan kunci jawaban tersedia.'):qzT('Survei tidak menggunakan poin, kunci, atau sertifikat.');
 $('repeat-hint').textContent=d.identity_mode==='free'?qzT('Mode bebas: pengisian berulang aktif.'):qzT('Nonaktifkan untuk membatasi satu respons per identitas di tautan peserta.');$('quiz-settings').hidden=d.mode!=='quiz';$('roster-panel').hidden=d.identity_mode!=='registered';total();
}
function renderLock(){
 const dis=locked||saving||stale||mediaBusy;
 $('details-fieldset').disabled=dis;$('settings-fieldset').disabled=dis;$('new-participant').disabled=dis;
 for(const id of ['add-question','add-question-bottom','save-form','participant-search','search-participants','participant-select','add-existing'])$(id).disabled=dis;
 $('back-list').disabled=saving||mediaBusy;$('preview-form').disabled=saving||mediaBusy;
 document.querySelectorAll('#question-list fieldset').forEach(n=>n.disabled=dis);
 document.querySelectorAll('#roster-list button,#lifecycle-actions button').forEach(n=>n.disabled=saving||stale||mediaBusy||(n.dataset.remove==='true'&&locked));
 alert('editor-locked',stale?qzT('Data telah disimpan, tetapi perlu dibuka ulang sebelum diedit.'):responses>0?qzT('Form memiliki respons. Isi dikunci; duplikat untuk versi baru.'):locked?qzT('Tutup publikasi sebelum mengubah isi form.'):'');
}
function changeQuestionType(q,type){
 if(q.optionMedia?.some(Boolean)&&!M.MEDIA_CHOICES.includes(type)){toast(qzT('Hapus gambar opsi terlebih dahulu sebelum mengganti tipe.'),'error');renderQuestions();return;}
 const next=M.newQuestion(type);
 Object.assign(next,{id:q.id,prompt:q.prompt,required:q.required,points:type==='rating'||M.SURVEY_ONLY.includes(type)?0:q.points,questionMedia:q.questionMedia,mediaLayout:q.mediaLayout});
 if(M.CHOICES.includes(type)&&M.CHOICES.includes(q.type)){next.options=[...q.options];next.selected=type==='checkbox'?[...q.selected]:q.selected.slice(0,1);if(M.MEDIA_CHOICES.includes(type)&&M.MEDIA_CHOICES.includes(q.type))next.optionMedia=[...q.optionMedia];}
 Object.assign(q,next);mark();renderQuestions();
}
function renderQuestions(){
 const list=$('question-list');list.replaceChildren();$('question-empty').hidden=d.questions.length>0;$('question-count').textContent=d.questions.length+qzT(' soal');total();
 for(const [i,q] of d.questions.entries()){
 const w=el('fieldset','card question-card');w.disabled=locked||saving||stale||mediaBusy;w.append(el('legend','builder-sr-only',qzT('Soal ')+(i+1)),visibleHeading('h3',qzT('Soal ')+(i+1),'question-title'));
 const bar=el('div','question-controls'),type=select(Object.entries(M.TYPES).filter(([t])=>!M.SURVEY_ONLY.includes(t)||d.mode==='survey'),q.type,v=>changeQuestionType(q,v));type.className='type-select';type.setAttribute('aria-label',qzT('Tipe soal ')+(i+1));
 const controls=el('div','button-group');
 const up=button('↑',()=>{[d.questions[i-1],d.questions[i]]=[d.questions[i],d.questions[i-1]];mark();renderQuestions()},'mini-icon-btn');up.disabled=i===0;up.setAttribute('aria-label',qzT('Pindahkan soal ke atas'));
 const down=button('↓',()=>{[d.questions[i+1],d.questions[i]]=[d.questions[i],d.questions[i+1]];mark();renderQuestions()},'mini-icon-btn');down.disabled=i===d.questions.length-1;down.setAttribute('aria-label',qzT('Pindahkan soal ke bawah'));
 const remove=button('×',()=>{confirmLocal(qzT('Hapus pertanyaan?'),qzT('Yakin ingin menghapus soal ')+(i+1)+qzT(' dari draft ini?'),()=>{d.questions.splice(i,1);mark();renderQuestions()},true)},'mini-icon-btn');remove.setAttribute('aria-label',qzT('Hapus soal'));
 controls.append(up,down,remove);bar.append(type,controls);w.append(bar);
 const prompt=el('textarea');prompt.rows=2;prompt.maxLength=1500;prompt.placeholder=qzT('Tulis pertanyaan di sini');prompt.value=q.prompt;prompt.addEventListener('input',()=>{q.prompt=prompt.value;mark()});w.append(field(qzT('Pertanyaan *'),prompt));if(media)w.append(questionMediaEditor(q,i));
 const graded=d.mode==='quiz'&&Number(q.points)>0;
 if(M.CHOICES.includes(q.type)){
 const choices=el('div','choice-list');q.options.forEach((v,j)=>{
 const line=el('div','choice-line');
 if(graded){const k=input(q.type==='checkbox'?'checkbox':'radio',q.selected.includes(j),yes=>{if(q.type!=='checkbox')q.selected=[j];else q.selected=yes?[...q.selected,j]:q.selected.filter(k=>k!==j);mark()});k.name='key-'+i;k.setAttribute('aria-label',qzT('Kunci opsi ')+(j+1));line.append(k)}
 else line.append(el('span','quiet',String(j+1)+'.'));
 const txt=input('text',v,x=>{q.options[j]=x;mark()},{maxLength:250,placeholder:qzT('Opsi ')+(j+1)});txt.setAttribute('aria-label',qzT('Opsi ')+(j+1));line.append(txt);
 const x=button('×',()=>{M.removeOption(q,j);mark();renderQuestions()},'choice-remove');x.disabled=q.options.length<=2;x.setAttribute('aria-label',qzT('Hapus opsi ')+(j+1));line.append(x);const block=el('div','choice-block');block.append(line);
 if(media&&M.MEDIA_CHOICES.includes(q.type))block.append(optionMediaEditor(q,j));
 choices.append(block);
 });w.append(choices);const add=button(qzT('+ Opsi'),()=>{q.options.push('');mark();renderQuestions()},'btn btn-ghost');add.disabled=q.options.length>=20;w.append(add);
 if(graded)w.append(el('p','quiet',qzT('Tandai opsi yang merupakan kunci jawaban.')));
 }else if(q.type==='short_text'){
 if(graded){const chips=el('div','chip-list');q.alternatives.forEach((v,j)=>{const c=el('span','chip',v);const x=button('×',()=>{q.alternatives.splice(j,1);mark();renderQuestions()},'mini-icon-btn');x.setAttribute('aria-label',qzT('Hapus alternatif'));c.append(x);chips.append(c)});w.append(el('p','quiet',qzT('Alternatif jawaban diterima tanpa membedakan huruf besar/kecil.')),chips);
 const row=el('div','inline-fields'),txt=input('text','',()=>{},{maxLength:250,placeholder:qzT('Alternatif jawaban')});const add=()=>{const v=txt.value.trim();if(v&&q.alternatives.length<20&&!q.alternatives.some(x=>x.toLowerCase()===v.toLowerCase())){q.alternatives.push(v);mark();renderQuestions()}else toast(qzT('Isi alternatif unik (maksimal 20).'),'error')};txt.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add()}});row.append(txt,button(qzT('Tambah'),add));w.append(row)}
 else w.append(el('p','quiet',qzT('Peserta mengisi jawaban singkat.')));
 }else if(q.type==='rating'){
 w.append(field(qzT('Skala maksimal'),select(Array.from({length:9},(_,n)=>[n+2,n+2]),q.ratingMax,v=>{q.ratingMax=Number(v);if(q.ratingKey>q.ratingMax)q.ratingKey=null;mark();renderQuestions()})));
 const ratingWrap=el('div','rating-editor');
 ratingWrap.append(el('p','field-label',graded?qzT('Pilih nilai yang benar'):qzT('Tampilan skala peserta')),ratingScale(q.ratingMax,'rating-key-'+i,Number(q.ratingKey),v=>{q.ratingKey=v;mark()},!graded));
 w.append(ratingWrap);
 }else if(q.type==='photo'){
 const box=el('div','photo-config'),hint=el('p','quiet',q.allowGallery?qzT('Peserta dapat mengambil foto langsung atau memilih dari galeri.'):qzT('Peserta wajib mengambil foto langsung dari kamera.'));
 box.append(el('h4','photo-config-title',qzT('Pengaturan jawaban foto')),
 field(qzT('Jumlah foto maksimal'),select(Array.from({length:5},(_,n)=>[n+1,(n+1)+qzT(' foto')]),q.photoMax,v=>{q.photoMax=Number(v);mark()})),
 toggleRow(qzT('Izinkan unggah dari galeri'),q.allowGallery,v=>{q.allowGallery=v;hint.textContent=v?qzT('Peserta dapat mengambil foto langsung atau memilih dari galeri.'):qzT('Peserta wajib mengambil foto langsung dari kamera.');mark()}),
 hint,
 toggleRow(qzT('Kompresi foto otomatis'),q.compressPhoto,v=>{q.compressPhoto=v;mark()}),
 el('p','quiet',qzT('Batas ukuran 5 MB per foto. Pengambilan dan unggah tersedia di tautan peserta.')));
 w.append(box);
 }else if(q.type==='location'){
 const box=el('div','photo-config'),hint=el('p','quiet',q.requireAccuracy?qzT('Lokasi diterima jika memenuhi target akurasi.'):qzT('Lokasi terbaik tetap dapat diterima meski di luar target.'));
 box.append(el('h4','photo-config-title',qzT('Pengaturan lokasi')),field(qzT('Target akurasi'),select(M.ACCURACIES.map(v=>[v,v+' meter']),q.accuracyTarget,v=>{q.accuracyTarget=Number(v);mark()})),
 toggleRow(qzT('Wajib memenuhi target akurasi'),q.requireAccuracy,v=>{q.requireAccuracy=v;hint.textContent=v?qzT('Lokasi diterima jika memenuhi target akurasi.'):qzT('Lokasi terbaik tetap dapat diterima meski di luar target.');mark()}),hint,
 el('p','quiet',qzT('Lokasi hanya diminta saat peserta menekan tombol. Pengambilan lokasi tersedia di tautan peserta.')));
 w.append(box);
 }else if(q.type==='file'){
 const box=el('div','photo-config'),formats=el('div','format-pills');box.append(el('h4','photo-config-title',qzT('Pengaturan unggah berkas')),el('span','field-label',qzT('Format yang diizinkan')));
 for(const f of M.FILE_FORMATS){const l=el('label','format-choice'),n=input('checkbox',q.fileFormats.includes(f),yes=>{q.fileFormats=yes?[...new Set([...q.fileFormats,f])]:q.fileFormats.filter(x=>x!==f);mark()});l.append(n,el('span','',f.toUpperCase()));formats.append(l)}
 box.append(formats,field(qzT('Jumlah berkas maksimal'),select([1,2,3,4,5].map(v=>[v,v+qzT(' berkas')]),q.fileMax,v=>{q.fileMax=Number(v);mark()})),
 field(qzT('Ukuran maksimal per berkas'),select(M.FILE_SIZES.map(v=>[v,v+' MB']),q.fileSize,v=>{q.fileSize=Number(v);mark()})),
 el('p','quiet',qzT('Unggah berkas tersedia di tautan peserta. Berkas disimpan privat.')));
 w.append(box);
 }else w.append(el('p','quiet',graded?qzT('Uraian dinilai manual pada tahap hasil.'):qzT('Peserta mengisi jawaban uraian.')));
 const foot=el('div','point-row');foot.append(toggleRow(qzT('Wajib'),q.required,v=>{q.required=v;mark()}));
 if(d.mode==='quiz'){const p=input('number',q.points,v=>{q.points=v;mark();total()},{min:0,max:1000,step:.01});p.addEventListener('change',()=>{if((Number(q.points)>0)!==graded)renderQuestions()});foot.append(field(qzT('Poin'),p))}w.append(foot);list.append(w);
 }
}
function addQuestion(){if(locked||saving||stale||mediaBusy)return;if(d.questions.length>=100)return toast(qzT('Maksimal 100 soal.'),'error');d.questions.push(M.newQuestion());mark();renderQuestions();$('question-list').lastElementChild?.querySelector('textarea')?.focus()}
function renderRoster(){
 $('roster-list').replaceChildren();for(const [i,p] of d.roster.entries()){const r=el('div','roster-row'),t=el('div');t.append(el('strong','',p.name),el('p','quiet',[p.email,p.external_id].filter(Boolean).join(' · ')||qzT('Tanpa email/ID')));const b=button('×',()=>{d.roster.splice(i,1);mark();renderRoster()},'mini-icon-btn');b.dataset.remove='true';b.setAttribute('aria-label',qzT('Hapus peserta'));b.disabled=locked||saving||stale;r.append(t,b);$('roster-list').append(r)}
}
async function searchParticipants(){
 if(locked||saving)return;const owner=d.owner_id||ctx.user.id,doc=d;
 try{let q=db.from('participants').select('id,canonical_name,email,external_id').eq('owner_id',owner);const term=$('participant-search').value.trim();if(term)q=q.ilike('canonical_name','%'+escapeLike(term)+'%');const r=await checked(q.order('canonical_name').limit(50));if(d!==doc)return;foundParticipants=new Map(r.data.map(x=>[x.id,x]));$('participant-select').replaceChildren(opt('',qzT('Pilih peserta')),...r.data.map(x=>opt(x.id,[x.canonical_name,x.email,x.external_id].filter(Boolean).join(' · '))));if(!r.data.length)toast(qzT('Peserta tidak ditemukan.'))}
 catch(e){toast(error(e),'error')}
}
function addRoster(p){if(d.roster.length>=250)return toast(qzT('Maksimal 250 peserta.'),'error');if(d.roster.some(x=>(p.id&&x.id===p.id)||(p.email&&x.email?.toLowerCase()===p.email.toLowerCase())||(p.external_id&&x.external_id?.toLowerCase()===p.external_id.toLowerCase())))return toast(qzT('Peserta sudah ada di daftar.'),'error');d.roster.push(p);mark();renderRoster()}
function renderLifecycle(){
 const a=$('lifecycle-actions');a.replaceChildren();$('lifecycle-note').textContent=!d.id?qzT('Simpan terlebih dahulu untuk mengatur publikasi.'):d.status==='published'?qzT('Form dipublikasikan. Bagikan tautan peserta.'):qzT('Publish setelah semua pengaturan siap.');
 if(!d.id)return;
 const action=(s,t,cls)=>a.append(button(t,()=>{if(dirty)return toast(qzT('Simpan perubahan dulu.'),'error');confirmAction(s,d)},cls));
 if(d.status==='published'){a.append(button(qzT('Bagikan'),()=>shareForm(d),'btn btn-primary'));action('close',qzT('Tutup form'),'btn')}else action('publish','Publish','btn btn-primary');
 action('duplicate',qzT('Duplikat'),'btn');if(d.status!=='published'&&!responses)action('delete',qzT('Hapus'),'btn btn-danger');
}
async function rpc(action,row,payload={}){
 return (await checked(db.rpc('quizku_builder_mutate',{p_action:action,p_form_id:row.id||null,p_expected_revision:row.revision??null,p_payload:payload}))).data;
}
async function save(e){
 e.preventDefault();if(!d||locked||saving||stale||mediaBusy)return;alert('editor-error');let payload;
 try{payload=M.serialize(d)}catch(e){alert('editor-error',error(e));$('editor-error').scrollIntoView({block:'center'});return}
 saving=true;renderLock();$('save-form').textContent=qzT('Menyimpan…');
 try{const result=await rpc('save',d,payload);d.id=result.id;d.revision=result.revision;dirty=false;toast(qzT('Form berhasil disimpan.'),'success');if(!await openForm(result.id)){stale=true;alert('editor-error',qzT('Tersimpan. Kembali ke daftar lalu buka ulang form.'));}}
 catch(e){alert('editor-error',error(e));$('editor-error').scrollIntoView({block:'center'});toast(qzT('Gagal menyimpan.'),'error')}
 finally{saving=false;$('save-form').textContent=qzT('Simpan draft');renderLock()}
}
const ACTIONS={publish:[qzT('Publish form'),qzT('Status menjadi dipublikasikan. Peserta dapat membuka tautan publik.'),'Publish'],close:[qzT('Tutup form'),qzT('Form akan ditutup. Isi dapat diedit kembali jika belum memiliki respons.'),qzT('Tutup form')],duplicate:[qzT('Duplikat form'),qzT('Salinan draft milik akun aktif dibuat tanpa daftar peserta, respons atau sertifikat.'),qzT('Duplikat')],delete:[qzT('Hapus form?'),qzT('Yakin ingin menghapus form ini? Penghapusan permanen tidak dapat dibatalkan.'),qzT('Ya')]};
function openConfirm(title,message,label,cancelLabel,danger){
 $('confirm-title').textContent=title;$('confirm-message').textContent=message;
 $('confirm-action').textContent=label;$('confirm-cancel').textContent=cancelLabel;
 $('confirm-action').className=danger?'btn btn-danger-solid':'btn btn-primary';
 $('confirm-action').disabled=false;alert('confirm-error');$('builder-confirm').showModal();$('confirm-cancel').focus();
}
function confirmAction(action,row){
 if(saving||mediaBusy||pending||$('builder-confirm').open)return;pending={action,row};const [title,msg,label]=ACTIONS[action];
 openConfirm(title,action==='delete'?qzT('Yakin ingin menghapus “')+row.title+qzT('”? Penghapusan permanen tidak dapat dibatalkan.'):row.title+' — '+msg,label,action==='delete'?qzT('Tidak'):qzT('Batal'),action==='delete');
}
function confirmLocal(title,message,callback,danger=false){
 if(saving||mediaBusy||pending||$('builder-confirm').open)return;
 pending={callback};openConfirm(title,message,qzT('Ya'),qzT('Tidak'),danger);
}
function cancelConfirm(){
 if(saving)return;pending=null;$('builder-confirm').close();
}
async function doAction(){
 if(!pending||saving)return;
 if(pending.callback){const callback=pending.callback;pending=null;$('builder-confirm').close();callback();return}
 const {action,row}=pending;
 saving=true;$('confirm-action').disabled=true;document.querySelectorAll('[data-confirm-cancel]').forEach(x=>x.disabled=true);alert('confirm-error');
 try{const result=await rpc(action,row);$('builder-confirm').close();pending=null;toast(qzT('Aksi berhasil.'),'success');
 if(action==='delete'){showList()}else if(action==='duplicate'||d?.id===row.id){if(!await openForm(result.id))showList()}else loadList();
 }catch(e){alert('confirm-error',error(e))}
 finally{saving=false;document.querySelectorAll('[data-confirm-cancel]').forEach(x=>x.disabled=false);$('confirm-action').disabled=false;if(d)renderLock()}
}
function preview(){
 const note=$('preview-dialog').querySelector('p.alert');if(note)note.textContent=qzT('Pratinjau internal. Jawaban tidak disimpan. Gunakan Bagikan untuk pengerjaan peserta.');const root=$('preview-content');root.replaceChildren();const h=el('div','preview-head');h.append(el('h2','',d.title||qzT('Form tanpa judul')),el('p','muted',d.description||''),el('p','quiet',M.MODES[d.mode]+' · '+d.questions.length+qzT(' soal')));root.append(h);
 d.questions.forEach((q,i)=>{const w=el('fieldset','preview-q');const title=(i+1)+'. '+(q.prompt||qzT('Pertanyaan belum diisi'))+(q.required?' *':'');w.append(el('legend','builder-sr-only',title),visibleHeading('h3',title,'preview-question-title'));
 if(media&&q.questionMedia?.length)w.append(media.grid(db,q.questionMedia,q.mediaLayout));
 if(q.type==='rating'){w.append(ratingScale(q.ratingMax,'preview-rating-'+i,null,()=>{}))}
 else if(q.type==='dropdown'){const n=select([['',qzT('Pilih jawaban')],...q.options.map(v=>[v,v])],'',()=>{});n.setAttribute('aria-label',qzT('Pilih jawaban'));w.append(n)}
 else if(M.MEDIA_CHOICES.includes(q.type)){const choices=el('div','preview-choices'+(q.optionMedia?.some(Boolean)?' preview-media-choices':''));q.options.forEach((v,j)=>{const item=el('div','preview-option'),l=el('label','preview-choice');const n=input(q.type==='checkbox'?'checkbox':'radio',false,()=>{});n.name='preview-'+i;n.value=v;l.append(n,el('span','',v.trim()||(q.optionMedia?.[j]?qzT('Opsi ')+String.fromCharCode(65+j):'')));item.append(l);if(media&&q.optionMedia?.[j])item.append(media.thumbnail(db,q.optionMedia[j],qzT('Gambar opsi ')+(j+1)));if(q.optionMedia?.some(Boolean))choices.append(item);else choices.append(l)});w.append(choices)}
 else if(M.SURVEY_ONLY.includes(q.type)){w.append(surveyPreview(q))}
 else if(q.type==='essay'){const n=el('textarea');n.rows=3;n.setAttribute('aria-label',qzT('Jawaban'));w.append(n)}else{const n=input('text','',()=>{});n.setAttribute('aria-label',qzT('Jawaban'));w.append(n)}root.append(w)});$('preview-dialog').showModal();
}
document.addEventListener('quizku:ready',async e=>{
 ctx=e.detail;db=ctx.db;categoryOptions();$('new-form').disabled=true;
 try{const r=await checked(db.from('certificate_templates').select('id,name').eq('active',true).order('name'));templates=r.data;
 if(ctx.profile.role==='super_admin'){const p=await checked(db.from('profiles').select('id,full_name').order('full_name'));owners=new Map(p.data.map(x=>[x.id,x.full_name]));$('filter-owner').append(...p.data.map(x=>opt(x.id,x.full_name)))}else owners.set(ctx.user.id,ctx.profile.full_name)
 }catch(e){toast(qzT('Sebagian referensi tidak dapat dimuat: ')+error(e),'error')}
 $('new-form').disabled=false;loadList();
});
$('new-form').onclick=()=>{if(!db)return;showEditor(M.draft());$('form-title').focus()};
$('back-list').onclick=()=>{if(mediaBusy)return toast(qzT('Tunggu unggahan media selesai.'));if(!dirty)showList();else confirmLocal(qzT('Kembali ke daftar?'),qzT('Perubahan belum disimpan. Yakin ingin kembali ke daftar dan membuang perubahan?'),showList)};
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');
 if(!a||!d||(!dirty&&!saving&&!mediaBusy)||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target==='_blank'||a.hasAttribute('download'))return;
 const raw=a.getAttribute('href');if(!raw||raw.startsWith('#'))return;
 const target=new URL(a.href,location.href);if(target.origin!==location.origin||target.href===location.href)return;
 e.preventDefault();if(saving||mediaBusy){toast(qzT('Tunggu sampai proses penyimpanan atau unggahan selesai.'));return}
 confirmLocal(qzT('Tinggalkan Builder?'),qzT('Perubahan belum disimpan. Yakin ingin meninggalkan halaman ini?'),()=>{dirty=false;location.assign(target.href)});
});
window.addEventListener('beforeunload',e=>{if(dirty||saving||mediaBusy){e.preventDefault();e.returnValue=''}});
for(const id of ['search-title','filter-category'])$(id).addEventListener('input',()=>{clearTimeout(timer);page=0;timer=setTimeout(loadList,300)});
for(const id of ['filter-mode','filter-status','filter-owner'])$(id).onchange=()=>{page=0;loadList()};
$('toggle-list-filters').onclick=()=>{const t=$('list-filter-toolbar'),b=$('toggle-list-filters'),open=t.classList.toggle('builder-filters-open');b.setAttribute('aria-expanded',String(open))};
$('clear-filters').onclick=()=>{for(const id of ['search-title','filter-category','filter-mode','filter-status','filter-owner'])$(id).value='';page=0;loadList()};
$('reload-list').onclick=loadList;$('prev-page').onclick=()=>{page=Math.max(0,page-1);loadList()};$('next-page').onclick=()=>{page++;loadList()};
for(const [id,k] of Object.entries({'form-title':'title','form-description':'description','form-category':'category','passing-grade':'passing_grade','template-id':'template_id'}))$(id).addEventListener('input',()=>{d[k]=$(id).value;mark()});
$('timer-enabled').onchange=()=>{
 const on=$('timer-enabled').checked;$('timer-field').hidden=!on;
 if(on){if(!$('minute-limit').value)$('minute-limit').value='10';d.time_limit_seconds=Number($('minute-limit').value)*60;}else d.time_limit_seconds=null;
 mark();
};
$('minute-limit').oninput=()=>{if($('timer-enabled').checked){d.time_limit_seconds=Number($('minute-limit').value)*60;mark()}};
$('shuffle').onchange=()=>{d.shuffle_questions=$('shuffle').checked;mark()};
$('identity-mode').onchange=()=>{d.identity_mode=$('identity-mode').value;if(d.identity_mode==='free'&&d.allow_repeat===false){d.allow_repeat=true;$('allow-repeat').checked=true;toast(qzT('Mode bebas memerlukan pengisian berulang karena identitas tidak dapat dicocokkan.'));}mark();renderMode()};
$('remember-identity').onchange=()=>{d.remember_identity=$('remember-identity').checked;mark()};
$('allow-repeat').onchange=()=>{if(!$('allow-repeat').checked&&d.identity_mode==='free'){$('allow-repeat').checked=true;return toast(qzT('Pilih identitas Email/ID atau Daftar terdaftar untuk membatasi pengisian ulang.'),'error')}d.allow_repeat=$('allow-repeat').checked;mark()};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(d.mode===b.dataset.mode)return;if(b.dataset.mode==='quiz'&&d.questions.some(q=>M.SURVEY_ONLY.includes(q.type)))return toast(qzT('Foto, lokasi, dan berkas hanya untuk survei. Hapus atau ubah tipe pertanyaan sebelum beralih ke kuis.'),'error');const change=()=>{d.mode=b.dataset.mode;mark();renderMode();renderQuestions()};if(b.dataset.mode==='survey')confirmLocal(qzT('Ubah ke mode survei?'),qzT('Mode survei tidak menyimpan poin, kunci jawaban, atau sertifikat. Lanjutkan?'),change);else change()});
$('add-question').onclick=$('add-question-bottom').onclick=addQuestion;$('builder-form').onsubmit=save;
$('builder-form').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='submit')e.preventDefault()});
$('search-participants').onclick=searchParticipants;$('add-existing').onclick=()=>{const p=foundParticipants.get($('participant-select').value);if(p)addRoster({id:p.id,name:p.canonical_name,email:p.email,external_id:p.external_id})};
$('add-participant').onclick=()=>{const name=$('participant-name').value.trim(),email=$('participant-email').value.trim(),external_id=$('participant-id').value.trim();if(!name)return toast(qzT('Nama wajib diisi.'),'error');addRoster({name,email,external_id})};
$('confirm-action').onclick=doAction;
document.querySelectorAll('[data-confirm-cancel]').forEach(x=>x.onclick=cancelConfirm);
$('builder-confirm').addEventListener('cancel',e=>{e.preventDefault();cancelConfirm()});$('builder-confirm').addEventListener('close',()=>{if(!$('builder-confirm').open)pending=null});
$('preview-form').onclick=preview;$('close-preview').onclick=$('close-preview-bottom').onclick=()=>$('preview-dialog').close();
})();
