'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(function(g){
 const M=g.QuizKuRunnerModel,E=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n},B=(txt,fn,cls='btn')=>{const n=E('button',cls,txt);n.type='button';n.addEventListener('click',fn);return n};
 function location({root,q,value,onChange,canUse,setBusy}){
  const cfg=M.locationConfig(q),box=E('div','runner-location'),status=E('p','quiet'),display=E('div','location-display'),loading=E('div','location-loading'),spinner=E('div','spinner'),loadingText=E('strong','',qzT('Mencari lokasi terbaik…')),accuracy=E('span','quiet',qzT('Menunggu sinyal GPS')),actions=E('div','runner-photo-actions');
  let current=M.locationValid(value)?value:null,best=null,id=null,timer=null,active=false,disposed=false,epoch=0;
  status.setAttribute('role','status');loading.setAttribute('role','status');spinner.setAttribute('aria-hidden','true');loading.append(spinner,loadingText,accuracy);loading.hidden=true;
  const start=B(qzT('Ambil lokasi saya'),()=>begin(),'btn btn-primary'),cancel=B(qzT('Batalkan pencarian'),()=>finish(false,qzT('Pencarian dibatalkan.'))),remove=B(qzT('Hapus lokasi'),()=>{if(!active&&canUse()){current=null;onChange(null);render();}}),useBest=B(qzT('Gunakan lokasi terbaik'),()=>{if(best&&!cfg.require_accuracy&&canUse())accept(best)});
  cancel.hidden=true;useBest.hidden=true;actions.append(start,cancel,useBest,remove);
  function render(){
   display.replaceChildren();if(current){display.append(E('strong','',qzT('Lokasi tersimpan')),E('span','location-coords',current.latitude.toFixed(6)+', '+current.longitude.toFixed(6)),E('span','quiet',qzT('Akurasi ± ')+current.accuracy_m.toFixed(1)+' m'));start.textContent=qzT('Ambil ulang lokasi');}
   else{display.append(E('strong','',qzT('Lokasi belum diambil')),E('span','quiet',qzT('Target ± ')+cfg.target_accuracy_m+' m'+(cfg.require_accuracy?qzT(' · wajib memenuhi target'):'')));start.textContent=qzT('Ambil lokasi saya')}
   remove.hidden=!current||active;
  }
  function stop(){epoch++;active=false;if(id!==null){navigator.geolocation.clearWatch(id);id=null}if(timer!==null){clearTimeout(timer);timer=null}loading.hidden=true;start.hidden=false;cancel.hidden=true;useBest.hidden=true;setBusy(false);render()}
  function finish(allowBest,msg){if(!active)return;const found=best;stop();if(allowBest&&found&&!cfg.require_accuracy&&canUse()){current=found;onChange(found);render();status.textContent=qzT('Lokasi terbaik diterima; akurasi ± ')+found.accuracy_m.toFixed(1)+qzT(' m (di luar target).')}else status.textContent=msg}
  function accept(v){if(!active||!canUse())return;stop();current=v;onChange(v);render();status.textContent=qzT('Lokasi diterima. Akurasi ± ')+v.accuracy_m.toFixed(1)+' m.'}
  function begin(){
   if(disposed||active||!canUse())return;
   if(!g.isSecureContext||!navigator.geolocation){status.textContent=qzT('Lokasi membutuhkan HTTPS atau localhost dan browser yang mendukung.');return}
   best=null;active=true;const run=++epoch;setBusy(true);start.hidden=true;remove.hidden=true;loading.hidden=false;cancel.hidden=false;status.textContent='';accuracy.textContent=qzT('Menunggu sinyal GPS');
   timer=setTimeout(()=>finish(true,best?qzT('Target akurasi belum terpenuhi. Coba lagi di area terbuka.'):qzT('Lokasi belum ditemukan. Coba lagi.')),30000);
   try{const handle=navigator.geolocation.watchPosition(p=>{
    if(disposed||!active||run!==epoch||!canUse())return;
    const v={latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy_m:p.coords.accuracy,captured_at:new Date(Number.isFinite(p.timestamp)&&p.timestamp>0?p.timestamp:Date.now()).toISOString()};
    if(!M.locationValid(v))return;if(!best||v.accuracy_m<best.accuracy_m)best=v;
    accuracy.textContent=qzT('Akurasi terbaik ± ')+best.accuracy_m.toFixed(1)+qzT(' m · target ')+cfg.target_accuracy_m+' m';
    if(best.accuracy_m<=cfg.target_accuracy_m)accept(best);else useBest.hidden=cfg.require_accuracy;
   },err=>{if(active&&run===epoch){if(err.code===1)finish(false,qzT('Izin lokasi ditolak. Aktifkan izin lokasi dan coba lagi.'));else accuracy.textContent=qzT('Sinyal belum tersedia. Masih mencari…')}},{enableHighAccuracy:true,maximumAge:0,timeout:20000});
   if(active&&run===epoch)id=handle;else navigator.geolocation.clearWatch(handle);
   }catch(e){finish(false,qzT('Lokasi tidak dapat diakses. Periksa izin perangkat.'))}
  }
  box.append(display,E('p','quiet',qzT('Lokasi hanya diminta saat tombol ditekan; koordinat dan akurasi disimpan bersama respons.')),loading,actions,status);root.append(box);render();
  return ()=>{disposed=true;if(active)stop()};
 }
 function request({formId,token,q,signal},action,extra={},body=null,binary=false){
  const c=g.QUIZKU_CONFIG,headers={'apikey':c.publishableKey,'x-qz-action':action,'x-qz-form':formId,'x-qz-token':token,'x-qz-question':q.id,...extra};
  return fetch(new URL('/functions/v1/quizku-photo',c.url),{method:'POST',headers,body,signal,cache:'no-store',referrerPolicy:'no-referrer'}).then(async r=>{if(!r.ok){let msg=qzT('Layanan media tidak tersedia. Coba lagi.');try{msg=(await r.json()).error||msg}catch{}throw Error(msg)}return binary?r.blob():r.json()})
 }
 function files({root,q,value,onChange,formId,token,setBusy,canUse}){
  const cfg=M.fileConfig(q),box=E('div','runner-file'),list=E('div','runner-file-list'),hint=E('p','quiet'),status=E('p','quiet'),drop=E('div','runner-file-drop'),controller=new AbortController(),meta=new Map();
  let ids=Array.isArray(value)?value.filter(M.isUUID):[],busy=false,disposed=false;
  const args={formId,token,q,signal:controller.signal};status.setAttribute('role','status');
  const input=E('input','runner-sr-only');input.type='file';input.multiple=cfg.max_files>1;input.accept=cfg.allowed_formats.flatMap(v=>v==='jpg'?['.jpg','.jpeg']:['.'+v]).join(',');input.tabIndex=-1;input.setAttribute('aria-label',qzT('Pilih berkas'));
  const pick=B(qzT('Pilih berkas'),()=>{if(!busy&&canUse()&&ids.length<cfg.max_files)input.click()},'btn btn-primary');
  drop.append(E('strong','',qzT('Pilih atau seret berkas ke sini')),E('span','quiet',cfg.allowed_formats.map(x=>x.toUpperCase()).join(', ')+qzT(' · maks. ')+cfg.max_bytes/1048576+qzT(' MiB/berkas')),pick,input);
  function render(){
   if(disposed)return;hint.textContent=ids.length+' / '+cfg.max_files+qzT(' berkas');list.replaceChildren();pick.disabled=busy||ids.length>=cfg.max_files;
   for(const id of ids){const item=E('div','runner-file-item'),details=E('div'),name=E('strong','',meta.get(id)?.name||qzT('Berkas tersimpan')),size=E('span','quiet',meta.has(id)?(meta.get(id).size/1048576).toFixed(2)+' MiB':qzT('Memuat informasi…')),remove=B(qzT('Hapus'),()=>{if(!busy&&canUse()){ids=ids.filter(x=>x!==id);onChange([...ids]);render()}},'btn btn-ghost');remove.disabled=busy;details.append(name,size);item.append(details,remove);list.append(item);
    if(!meta.has(id))request(args,'file-info',{'x-qz-photo':id}).then(v=>{if(!disposed&&ids.includes(id)&&v.id===id){meta.set(id,v);name.textContent=v.name;size.textContent=(v.size/1048576).toFixed(2)+' MiB'}}).catch(()=>{if(!disposed)size.textContent=qzT('Informasi tidak tersedia; referensi tetap tersimpan.')});
   }
  }
  async function upload(items){
   if(disposed||busy||!canUse())return;
   const selected=Array.from(items);if(!selected.length)return;if(selected.length>cfg.max_files-ids.length){status.textContent=qzT('Jumlah berkas melebihi batas.');return}
   for(const f of selected){const fmt=M.fileFormat(f.name);if(!cfg.allowed_formats.includes(fmt)||!f.size||f.size>cfg.max_bytes||f.name.length>180){status.textContent=qzT('Format, nama atau ukuran berkas tidak sesuai batas.');return}}
   busy=true;setBusy(true);render();
   try{for(const f of selected){if(disposed||!canUse())break;status.textContent=qzT('Mengunggah ')+f.name+'…';const fmt=M.fileFormat(f.name),data=await request(args,'file-upload',{'x-qz-format':fmt,'x-qz-name':encodeURIComponent(f.name),'x-qz-size':String(f.size),'Content-Type':'application/octet-stream'},f);
    if(!M.isUUID(data.id)||typeof data.name!=='string'||!Number.isFinite(data.size))throw Error(qzT('Respons upload tidak valid.'));if(disposed||!canUse())break;ids.push(data.id);meta.set(data.id,data);onChange([...ids]);render()}
    if(!disposed)status.textContent=qzT('Berkas diterima server; menyinkronkan jawaban.');
   }catch(e){if(!disposed)status.textContent=(globalThis.QuizKuI18n?.error(e.message)??e.message)||qzT('Gagal unggah berkas.')}finally{busy=false;if(!disposed){setBusy(false);render()}}
  }
  input.addEventListener('change',()=>{const items=Array.from(input.files||[]);input.value='';upload(items)});
  drop.addEventListener('dragover',e=>{e.preventDefault()});drop.addEventListener('drop',e=>{e.preventDefault();upload(e.dataTransfer?.files||[])});
  box.append(drop,hint,list,status);root.append(box);render();
  return ()=>{disposed=true;controller.abort();setBusy(false)};
 }
 function media({q,formId,token}){
  const controller=new AbortController(),urls=new Set();let disposed=false,dialog=null;
  const args={formId,token,q,signal:controller.signal};
  function tile(asset,fallback){
   const wrap=E('div','runner-media-tile'),button=B('',()=>{},'runner-media-button'),img=E('img','runner-media-img'),status=E('span','quiet',qzT('Memuat gambar…'));button.disabled=true;img.hidden=true;img.alt=asset.alt||fallback;button.setAttribute('aria-label',qzT('Perbesar ')+img.alt);button.append(img);wrap.append(button,status);
   if(asset.alt)wrap.append(E('span','quiet runner-media-caption',asset.alt));
   let url=null;
   button.addEventListener('click',()=>{if(!url||disposed||dialog?.open)return;const d=E('dialog','runner-dialog runner-media-dialog'),head=E('div','dialog-head'),title=E('h2','',qzT('Perbesar gambar')),large=E('img','runner-media-large');large.alt=img.alt;large.src=url;head.append(title,B(qzT('Tutup'),()=>d.close()));d.append(head,large);document.body.append(d);dialog=d;d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null},{once:true});d.showModal()});
   async function fetchImage(){status.textContent=qzT('Memuat gambar…');try{const blob=await request(args,'question-media',{'x-qz-media':asset.path},null,true);if(disposed)return;url=URL.createObjectURL(blob);urls.add(url);img.src=url;img.hidden=false;status.hidden=true;button.disabled=false}catch(e){if(disposed)return;status.textContent=qzT('Gambar tidak tersedia. ');const retry=B(qzT('Coba lagi'),()=>{status.replaceChildren();fetchImage()});status.append(retry)}}
   fetchImage();return wrap;
  }
  function grid(items,layout){const n=E('div','runner-media-grid layout-'+layout+' count-'+items.length);items.forEach((v,i)=>n.append(tile(v,qzT('Gambar soal ')+(i+1))));return n}
  return {tile,grid,dispose(){disposed=true;controller.abort();if(dialog){const d=dialog;dialog=null;d.close();d.remove()}for(const u of urls)URL.revokeObjectURL(u);urls.clear()}};
 }
 g.QuizKuExtra={location,files,media,request};
})(window);
