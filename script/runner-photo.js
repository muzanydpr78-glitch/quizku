'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(function(global){
 const M=global.QuizKuRunnerModel;
 const E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const B=(text,fn,cls='btn')=>{const e=E('button',cls,text);e.type='button';e.addEventListener('click',fn);return e};
 const mimeOK=t=>['image/jpeg','image/png','image/webp'].includes(t);
 const canvasBlob=(c,quality)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error(qzT('Foto tidak dapat diproses.'))),'image/jpeg',quality));
 function draw(src,w,h,limit){
   if(!w||!h||w*h>40000000)throw Error(qzT('Resolusi foto terlalu besar (maksimal 40 megapiksel).'));
   const ratio=Math.min(1,limit/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio));
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(src,0,0,c.width,c.height);return c;
 }
 async function prepare(blob,cfg){
   if(!blob||!mimeOK(blob.type)||blob.size<=0||blob.size>20*1024*1024)throw Error(qzT('Pilih JPEG, PNG, atau WebP yang valid (maks. 20 MiB sebelum kompresi).'));
   if(!cfg.compress&&blob.size>cfg.max_bytes)throw Error(qzT('Foto melebihi 5 MiB. Pilih foto lebih kecil.'));
   const url=URL.createObjectURL(blob),img=new Image();
   try{
     await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(Error(qzT('Foto tidak dapat dibaca.')));img.src=url});
     if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>40000000)throw Error(qzT('Resolusi foto terlalu besar.'));
     const out=cfg.compress?await canvasBlob(draw(img,img.naturalWidth,img.naturalHeight,1600),.82):blob;
     if(out.size>cfg.max_bytes)throw Error(qzT('Foto masih melebihi 5 MiB. Pilih atau ambil foto lebih kecil.'));
     return out;
   }finally{URL.revokeObjectURL(url)}
 }
 function mount({root,q,value,onChange,formId,token,setBusy,canUse}){
   const cfg=M.photoConfig(q),box=E('div','runner-photo'),list=E('div','runner-photo-grid'),hint=E('p','quiet'),status=E('p','photo-status');
   status.setAttribute('role','status');status.setAttribute('aria-live','polite');
   let ids=Array.isArray(value)?value.filter(M.isUUID):[],disposed=false,busy=false,uploading=false,modal=null,stream=null,shotUrl=null;
   const controller=new AbortController(),urls=new Set();
   function retitle(){hint.textContent=ids.length+' / '+cfg.max_photos+qzT(' foto · maks. 5 MiB/foto · ')+(cfg.allow_gallery?qzT('Kamera atau galeri'):qzT('Kamera langsung saja'));}
   function set(v){ids=v;onChange([...ids]);retitle();render();}
   function lock(v){busy=v;setBusy(v);camera.disabled=v||ids.length>=cfg.max_photos;if(gallery)gallery.disabled=camera.disabled;}
   function stopStream(){if(stream){for(const t of stream.getTracks())t.stop();stream=null;}}
   function closeModal(force=false){if(uploading&&!force)return;stopStream();if(shotUrl){URL.revokeObjectURL(shotUrl);shotUrl=null;}if(modal){const d=modal;modal=null;if(d.open)d.close();d.remove();}if(!disposed)lock(false);}
   function report(s,err=false){status.textContent=s;status.className='photo-status '+(err?'photo-error':'quiet');const modalState=modal?.querySelector('.camera-status');if(modalState)modalState.textContent=s;}
   async function request(action,id=null,blob=null,source=null){
     const config=global.QUIZKU_CONFIG,headers={'apikey':config.publishableKey,'x-qz-action':action,'x-qz-form':formId,'x-qz-token':token,'x-qz-question':q.id};
     if(id)headers['x-qz-photo']=id;if(blob){headers['Content-Type']=blob.type;headers['x-qz-source']=source;}
     const response=await fetch(new URL('/functions/v1/quizku-photo',config.url),{method:'POST',headers,body:blob,signal:controller.signal,cache:'no-store',referrerPolicy:'no-referrer'});
     if(!response.ok){let error=qzT('Layanan foto belum tersedia. Coba lagi.');try{const v=await response.json();if(typeof v.error==='string')error=v.error.slice(0,200)}catch{}throw Error(error);}
     return action==='preview'?response.blob():response.json();
   }
   function render(){
     if(disposed)return;for(const url of urls)URL.revokeObjectURL(url);urls.clear();list.replaceChildren();
     for(const id of ids){const card=E('div','runner-photo-card'),img=E('img','runner-photo-thumb');img.alt=qzT('Foto jawaban');const fallback=E('p','quiet',qzT('Memuat foto…'));
       const remove=B(qzT('Hapus foto'),()=>{if(!busy&&canUse()){set(ids.filter(x=>x!==id));report(qzT('Foto dihapus dari jawaban.'));}},'btn btn-ghost');
       card.append(img,fallback,remove);list.append(card);
       request('preview',id).then(blob=>{if(disposed||!card.isConnected)return;const url=URL.createObjectURL(blob);urls.add(url);img.src=url;fallback.hidden=true;}).catch(()=>{if(card.isConnected)fallback.textContent=qzT('Pratinjau tidak tersedia. Referensi foto tetap tersimpan.');});
     }
     retitle();camera.disabled=busy||ids.length>=cfg.max_photos;if(gallery)gallery.disabled=camera.disabled;
   }
   async function upload(blob,source){
     if(disposed||!canUse()||ids.length>=cfg.max_photos)return;
     report(qzT('Memproses foto…'));uploading=true;lock(true);
     try{
       const ready=await prepare(blob,cfg);if(disposed||!canUse())return;
       report(qzT('Mengunggah foto ke penyimpanan privat…'));
       const data=await request('upload',null,ready,source);
       if(!M.isUUID(data.id))throw Error(qzT('Respons unggahan tidak valid.'));
       if(disposed||!canUse())return;
       set([...ids,data.id]);report(qzT('Foto diterima server; menyinkronkan jawaban.'));
     }catch(e){if(!disposed)report((globalThis.QuizKuI18n?.error(e.message)??e.message)||qzT('Unggah foto gagal. Coba lagi.'),true)}
     finally{uploading=false;closeModal(true);if(!disposed)lock(false);}
   }
   async function openCamera(){
     if(busy||!canUse()||ids.length>=cfg.max_photos)return;
     if(!global.isSecureContext||!navigator.mediaDevices?.getUserMedia){report(qzT('Kamera memerlukan HTTPS atau localhost dan browser yang mendukung. ')+(cfg.allow_gallery?qzT('Galeri dapat digunakan jika tersedia.'):qzT('Galeri dinonaktifkan oleh kreator.')),true);return;}
     lock(true);report('');const d=E('dialog','runner-dialog camera-dialog');modal=d;
     const header=E('div','dialog-head'),title=E('h2','',qzT('Ambil foto'));title.id='camera-title';d.setAttribute('aria-labelledby',title.id);
     header.append(title,B('×',()=>closeModal(),'icon-btn'));
     const video=E('video','camera-view');video.autoplay=true;video.muted=true;video.playsInline=true;
     const preview=E('img','camera-view');preview.alt=qzT('Foto yang diambil');preview.hidden=true;
     const state=E('p','quiet camera-status',qzT('Meminta izin kamera…')),actions=E('div','dialog-actions');
     let captured=null;const take=B(qzT('Ambil foto'),async()=>{
       if(!canUse()||!video.videoWidth)return;
       try{take.disabled=true;captured=await canvasBlob(draw(video,video.videoWidth,video.videoHeight,cfg.compress?1600:Math.max(video.videoWidth,video.videoHeight)),cfg.compress ? .82 : .94);
         if(modal!==d||disposed)return;shotUrl=URL.createObjectURL(captured);preview.src=shotUrl;preview.hidden=false;video.hidden=true;take.hidden=true;retake.hidden=false;use.hidden=false;state.textContent=qzT('Periksa foto sebelum digunakan.');
       }catch(e){state.textContent=(globalThis.QuizKuI18n?.error(e.message)??e.message);take.disabled=false;}
     },'btn btn-primary');take.disabled=true;
     const retake=B(qzT('Ambil ulang'),()=>{if(shotUrl)URL.revokeObjectURL(shotUrl);shotUrl=null;captured=null;video.hidden=false;preview.hidden=true;take.hidden=false;take.disabled=!video.videoWidth;retake.hidden=true;use.hidden=true;state.textContent=qzT('Arahkan kamera ke objek.');});retake.hidden=true;
     const use=B(qzT('Gunakan foto'),()=>{if(captured&&!disposed&&canUse()){use.disabled=true;retake.disabled=true;stopStream();upload(captured,'camera');}},'btn btn-primary');use.hidden=true;
     actions.append(take,retake,use);d.append(header,video,preview,state,actions);document.body.append(d);
     d.addEventListener('cancel',e=>{e.preventDefault();closeModal()});d.addEventListener('close',()=>{if(modal===d)closeModal()});d.showModal();
     try{const incoming=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
       if(disposed||modal!==d||!canUse()){incoming.getTracks().forEach(t=>t.stop());return;}
       stream=incoming;video.srcObject=stream;await video.play();if(modal!==d)return;
       state.textContent=qzT('Arahkan kamera ke objek.');take.disabled=!video.videoWidth;video.onloadedmetadata=()=>{if(modal===d)take.disabled=!video.videoWidth;};
     }catch(e){if(modal===d){closeModal();report(qzT('Izin atau perangkat kamera tidak tersedia. ')+(cfg.allow_gallery?qzT('Gunakan galeri jika ingin.'):qzT('Galeri tidak diizinkan; hubungi kreator.')),true);}}
   }
   const camera=B(qzT('Buka kamera'),openCamera,'btn btn-primary');let gallery=null;
   const controls=E('div','runner-photo-actions');controls.append(camera);
   if(cfg.allow_gallery){const input=E('input','runner-sr-only');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.tabIndex=-1;input.setAttribute('aria-label',qzT('Pilih foto dari galeri'));
     input.addEventListener('change',()=>{const file=input.files?.[0];input.value='';if(file&&!busy&&canUse())upload(file,'gallery')});
     gallery=B(qzT('Pilih dari galeri'),()=>{if(!busy&&canUse()&&ids.length<cfg.max_photos)input.click()});controls.append(gallery,input);}
   box.append(hint,list,controls,status);root.append(box);render();
   return ()=>{disposed=true;controller.abort();closeModal(true);for(const url of urls)URL.revokeObjectURL(url);urls.clear();setBusy(false);};
 }
 global.QuizKuPhoto={mount,prepare,mimeOK};
})(window);
