'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(function(global){
 const BUCKET='quizku-question-media',MAX_INPUT=10*1048576,MAX_OUTPUT=5242880;
 const allowed=['image/jpeg','image/png','image/webp'];
 const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
 const btn=(label,fn,cls='btn')=>{const e=el('button',cls,label);e.type='button';e.addEventListener('click',fn);return e};
 function dimensions(w,h,maxSide){
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||w*h>40000000)throw Error(qzT('Resolusi tidak valid atau melebihi 40 megapiksel.'));
  const k=Math.min(1,maxSide/Math.max(w,h));return [Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))];
 }
 async function optimize(file,option=false){
  if(!file||!allowed.includes(file.type)||file.size<=0||file.size>MAX_INPUT)throw Error(qzT('Gunakan JPG, PNG, atau WebP maksimal 10 MiB.'));
  const url=URL.createObjectURL(file),img=new Image();
  try{
   await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(Error(qzT('Gambar tidak dapat dibaca.')));img.src=url});
   const [w,h]=dimensions(img.naturalWidth,img.naturalHeight,option?800:1600);
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error(qzT('Browser tidak dapat memproses gambar.'));
   // PNG encoder preserves transparency and avoids extra lossy compression on diagrams.
   // If original JPEG, re-encode only when resize/optimization is necessary.
   const mime=file.type==='image/jpeg'?'image/jpeg':'image/png';
   if(mime==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)}
   ctx.drawImage(img,0,0,w,h);
   let blob=await new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error(qzT('Gagal mengoptimalkan gambar.'))),mime,.90));
   // Keep original if already fits and optimized would be larger; preserves small graphic details.
   if(w===img.naturalWidth&&h===img.naturalHeight&&file.size<=MAX_OUTPUT&&file.size<blob.size)blob=file;
   if(blob.size>MAX_OUTPUT)throw Error(qzT('Gambar hasil optimasi masih melebihi 5 MiB. Gunakan gambar yang lebih ringan.'));
   return {blob,w,h};
  }finally{URL.revokeObjectURL(url)}
 }
 async function upload(db,owner,file,option=false){
  if(!/^[0-9a-f-]{36}$/i.test(owner))throw Error(qzT('Pemilik form tidak valid.'));
  const {blob,w,h}=await optimize(file,option);
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[blob.type];if(!ext)throw Error(qzT('Format tidak didukung.'));
  if(typeof crypto==='undefined'||typeof crypto.randomUUID!=='function')throw Error(qzT('Unggah media memerlukan HTTPS atau localhost.'));
  const id=crypto.randomUUID(),path=owner.toLowerCase()+'/'+id+'.'+ext;
  if(!global.QuizKuBuilderModel.mediaPath(path))throw Error(qzT('Path media tidak valid.'));
  const {error}=await db.storage.from(BUCKET).upload(path,blob,{upsert:false,contentType:blob.type,cacheControl:'0'});
  if(error)throw Error((globalThis.QuizKuI18n?.error(error.message)??error.message)||qzT('Unggah gambar gagal.'));
  return {asset:{path,alt:''},w,h,bytes:blob.size};
 }
 // Private authenticated downloads: temporary object URLs revoked after load/error.
 function image(db,asset,cls='media-img',fallback=qzT('Gambar pertanyaan')){
  const wrap=el('div','media-image-wrap'),img=el('img',cls),status=el('span','quiet',qzT('Memuat gambar…'));
  img.alt=asset.alt||fallback;img.hidden=true;img.loading='lazy';wrap.append(img,status);
  // Delay until connected, then download. Never put a Storage public URL in DOM.
  Promise.resolve().then(async()=>{
   if(!wrap.isConnected)return;
   try{
    const {data,error}=await db.storage.from(BUCKET).download(asset.path);
    if(error||!data)throw Error(qzT('Gagal memuat gambar.'));
    if(!wrap.isConnected)return;
    const url=URL.createObjectURL(data);
    let released=false;const release=()=>{if(!released){URL.revokeObjectURL(url);released=true}};
    img.addEventListener('load',()=>{status.hidden=true;img.hidden=false;release()},{once:true});
    img.addEventListener('error',()=>{status.textContent=qzT('Gambar tidak dapat dibaca.');release()},{once:true});
    // Eager because image begins hidden; prevents hidden lazy-load from stalling.
    img.loading='eager';img.src=url;setTimeout(release,60000);
   }catch(e){if(wrap.isConnected)status.textContent=(globalThis.QuizKuI18n?.error(e.message)??e.message)||qzT('Gambar tidak tersedia.');}
  });
  return wrap;
 }
 function zoom(db,asset,fallback){
  if(document.getElementById('media-zoom-dialog')?.open)return;
  const d=el('dialog','builder-dialog media-zoom'),head=el('div','dialog-head'),title=el('h2','',qzT('Pratinjau gambar'));
  d.id='media-zoom-dialog';title.id='media-zoom-title';d.setAttribute('aria-labelledby',title.id);
  head.append(title,btn(qzT('Tutup'),()=>d.close(),'btn'));
  d.append(head,image(db,asset,'media-zoom-img',fallback));document.body.append(d);
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 function thumbnail(db,asset,fallback){
  const b=btn('',()=>zoom(db,asset,fallback),'media-thumb');b.setAttribute('aria-label',qzT('Perbesar ')+(asset.alt||fallback));
  b.append(image(db,asset,'media-img',fallback));return b;
 }
 function grid(db,items,layout='auto'){
  const wrapper=el('div','media-preview-grid layout-'+layout+' count-'+items.length);
  items.forEach((asset,i)=>{const item=el('div','media-preview-item');item.append(thumbnail(db,asset,qzT('Gambar ')+(i+1)),el('span','quiet media-caption',asset.alt||qzT('Gambar ')+(i+1)));wrapper.append(item)});
  return wrapper;
 }
 function move(items,from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length||from===to)return false;
  const [x]=items.splice(from,1);items.splice(to,0,x);return true;
 }
 global.QuizKuBuilderMedia={BUCKET,dimensions,optimize,upload,grid,thumbnail,move};
})(window);
