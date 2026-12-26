'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(function(global) {
  const TYPES={single:qzT('Pilihan ganda'),checkbox:qzT('Multi-jawaban'),dropdown:'Dropdown',short_text:qzT('Jawaban singkat'),rating:qzT('Skala linear'),essay:qzT('Uraian'),photo:qzT('Jawaban foto'),location:qzT('Lokasi (LongLat)'),file:qzT('Unggah berkas')};
  const SURVEY_ONLY=['photo','location','file'],CHOICES=['single','checkbox','dropdown'],MEDIA_CHOICES=['single','checkbox'];
  const LAYOUTS={auto:qzT('Otomatis'),horizontal:'Horizontal',vertical:qzT('Vertikal')};
  const ACCURACIES=[5,10,20,30,50,100], FILE_FORMATS=['pdf','docx','xlsx','pptx','txt','jpg','png'], FILE_SIZES=[1,5,10,20];
  const mediaPath=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/.test(v);
  const MODES={quiz:qzT('Kuis bernilai'),survey:qzT('Survei/kuesioner')};
  const STATUSES={draft:'Draft',published:qzT('Dipublikasikan'),closed:qzT('Ditutup')};
  const clean=v=>String(v??'').trim();
  const arr=v=>Array.isArray(v)?v:[];
  const unique=v=>new Set(v.map(x=>clean(x).toLowerCase())).size===v.length;
  function newQuestion(type='single') {
    return {id:null,type,prompt:'',required:true,points:type==='rating'||SURVEY_ONLY.includes(type)?0:1,
      options:['Opsi 1','Opsi 2'],selected:[],alternatives:[],ratingMax:5,ratingKey:null,photoMax:3,allowGallery:false,compressPhoto:true,accuracyTarget:50,requireAccuracy:true,fileFormats:['pdf','docx'],fileMax:1,fileSize:10,mediaLayout:'auto',questionMedia:[],optionMedia:[]};
  }
  function hydrateQuestion(question,key) {
    const q=newQuestion(question.type);
    Object.assign(q,{id:question.id,prompt:question.prompt,required:question.required,points:Number(question.points)});
    if(CHOICES.includes(q.type)) {
      q.options=arr(question.options).map(String);
      const keys=Array.isArray(key)?key:key==null?[]:[key];
      q.selected=q.options.map((v,i)=>keys.includes(v)?i:-1).filter(i=>i>=0);
    } else if(q.type==='short_text')q.alternatives=Array.isArray(key)?key.map(String):key==null?[]:[String(key)];
    else if(q.type==='rating') {q.ratingMax=arr(question.options).length||5;q.ratingKey=key==null?null:Number(key);}
    else if(q.type==='photo') {const cfg=arr(question.options)[0]||{};q.photoMax=Number(cfg.max_photos??3);q.allowGallery=cfg.allow_gallery===true;q.compressPhoto=cfg.compress!==false;q.points=0;}
    else if(q.type==='location'){const cfg=arr(question.options)[0]||{};q.accuracyTarget=Number(cfg.target_accuracy_m??50);q.requireAccuracy=cfg.require_accuracy!==false;q.points=0;}
    else if(q.type==='file'){const cfg=arr(question.options)[0]||{};q.fileFormats=arr(cfg.allowed_formats).length?arr(cfg.allowed_formats):['pdf','docx'];q.fileMax=Number(cfg.max_files??1);q.fileSize=Number(cfg.max_bytes??10485760)/1048576;q.points=0;}
    q.mediaLayout=question.media_layout||'auto';q.questionMedia=arr(question.question_media);q.optionMedia=arr(question.option_media);
    return q;
  }
  function draft() {return {id:null,revision:null,title:'',description:'',category:'Umum',mode:'quiz',status:'draft',identity_mode:'free',remember_identity:false,allow_repeat:true,shuffle_questions:false,time_limit_seconds:null,passing_grade:70,template_id:null,questions:[],roster:[]};}
  function serialize(d, publish=false) {
    const title=clean(d.title),category=clean(d.category),description=String(d.description??'');
    const bad=m=>{throw Error(m)};
    if(!title||title.length>200)bad(qzT('Isi judul form (maksimal 200 karakter).'));
    if(!category||category.length>80)bad(qzT('Isi kategori (maksimal 80 karakter).'));
    if(description.length>4000)bad(qzT('Deskripsi maksimal 4.000 karakter.'));
    if(!MODES[d.mode]||!['free','email_or_id','registered'].includes(d.identity_mode))bad(qzT('Mode form atau identitas tidak valid.'));
    const remember=d.remember_identity===true,repeat=d.allow_repeat!==false;
    if(!repeat&&d.identity_mode==='free')bad(qzT('Untuk membatasi pengisian berulang, gunakan Wajib Email atau ID atau Daftar terdaftar.'));
    const grade=Number(d.passing_grade);
    if(d.mode==='quiz'&&(d.passing_grade===''||d.passing_grade==null||!Number.isFinite(grade)||grade<0||grade>100))bad(qzT('Passing grade harus 0–100%.'));
    const time=d.time_limit_seconds==null||d.time_limit_seconds===''?null:Number(d.time_limit_seconds);
    if(time!==null&&(!Number.isInteger(time)||time<60||time>43200||time%60))bad(qzT('Batas waktu harus 1–720 menit.'));
    if(d.questions.length>100)bad(qzT('Maksimal 100 soal.'));
    if(publish&&!d.questions.length)bad(qzT('Tambahkan minimal satu soal sebelum publish.'));
    const questions=d.questions.map((q,i)=>{
      const err=m=>bad(qzT('Soal ')+(i+1)+': '+m);
      const prompt=clean(q.prompt);if(!prompt||prompt.length>1500)err(qzT('Isi pertanyaan (maksimal 1.500 karakter).'));
      if(!TYPES[q.type])err(qzT('Tipe tidak valid.'));
      if(d.mode!=='survey'&&SURVEY_ONLY.includes(q.type))err(q.type==='photo'?qzT('Jawaban foto hanya tersedia pada survei.'):qzT('Tipe ini hanya tersedia pada survei.'));
      const points=d.mode==='survey'?0:Number(q.points);
      if(d.mode==='quiz'&&(q.points===''||q.points==null||!Number.isFinite(points)||points<0||points>1000||Math.abs(points*100-Math.round(points*100))>1e-7))err(qzT('Poin harus 0–1.000, maksimal 2 desimal.'));
      let options=[],answer_key=null;
      if(CHOICES.includes(q.type)) {
        options=q.options.map((v,i)=>clean(v)||(q.optionMedia?.[i]&&MEDIA_CHOICES.includes(q.type)?qzT('Opsi ')+String.fromCharCode(65+i):''));
        if(options.length<2||options.length>20||options.some(x=>!x||x.length>250)||!unique(options))err(qzT('Isi 2–20 opsi unik (maksimal 250 karakter per opsi).'));
        if(points>0){const selected=[...new Set(q.selected)].filter(x=>Number.isInteger(x)&&x>=0&&x<options.length);
          if(!selected.length||(q.type!=='checkbox'&&selected.length!==1))err(qzT('Tentukan kunci jawaban.'));
          answer_key=q.type!=='checkbox'?options[selected[0]]:selected.map(x=>options[x]);}
      } else if(q.type==='short_text'&&points>0) {
        answer_key=q.alternatives.map(clean);
        if(!answer_key.length||answer_key.length>20||answer_key.some(x=>!x||x.length>250)||!unique(answer_key))err(qzT('Isi 1–20 alternatif jawaban unik.'));
      } else if(q.type==='rating') {
        const max=Number(q.ratingMax);if(!Number.isInteger(max)||max<2||max>10)err(qzT('Skala maksimal 2–10.'));
        options=Array.from({length:max},(_,i)=>i+1);
        if(points>0){const k=Number(q.ratingKey);if(!options.includes(k))err(qzT('Pilih nilai rating yang benar.'));answer_key=k;}
      }
      if(q.type==='photo'){
        if(d.mode!=='survey')err(qzT('Jawaban foto hanya tersedia pada survei.'));
        const max=Number(q.photoMax);
        if(!Number.isInteger(max)||max<1||max>5)err(qzT('Jumlah foto harus 1–5.'));
        if(typeof q.allowGallery!=='boolean'||typeof q.compressPhoto!=='boolean')err(qzT('Pengaturan foto tidak valid.'));
        options=[{max_photos:max,allow_gallery:q.allowGallery,compress:q.compressPhoto,max_bytes:5242880}];
      }
      if(q.type==='location'){
        const target=Number(q.accuracyTarget);
        if(!ACCURACIES.includes(target)||typeof q.requireAccuracy!=='boolean')err(qzT('Pengaturan akurasi lokasi tidak valid.'));
        options=[{target_accuracy_m:target,require_accuracy:q.requireAccuracy}];
      }
      if(q.type==='file'){
        const formats=arr(q.fileFormats),max=Number(q.fileMax),size=Number(q.fileSize);
        if(!formats.length||new Set(formats).size!==formats.length||formats.some(v=>!FILE_FORMATS.includes(v)))err(qzT('Pilih minimal satu format berkas.'));
        if(!Number.isInteger(max)||max<1||max>5||!FILE_SIZES.includes(size))err(qzT('Batas jumlah atau ukuran berkas tidak valid.'));
        options=[{allowed_formats:formats,max_files:max,max_bytes:size*1048576}];
      }
      const media=v=>{
        if(!v||!mediaPath(v.path)||typeof v.alt!=='string'||v.alt.length>250)err(qzT('Media gambar tidak valid.'));
        return {path:v.path,alt:clean(v.alt)};
      };
      const qm=arr(q.questionMedia);if(qm.length>4||!Object.hasOwn(LAYOUTS,q.mediaLayout||'auto'))err(qzT('Maksimal 4 gambar dan layout harus valid.'));
      const question_media=qm.map(media);
      if(new Set(question_media.map(x=>x.path)).size!==question_media.length)err(qzT('Gambar pertanyaan duplikat.'));
      const om=arr(q.optionMedia);
      if(om.some(Boolean)&&!MEDIA_CHOICES.includes(q.type))err(qzT('Gambar opsi hanya untuk pilihan ganda dan multi-jawaban.'));
      if(om.length>options.length&&om.slice(options.length).some(Boolean))err(qzT('Media opsi tidak sesuai.'));
      const option_media=MEDIA_CHOICES.includes(q.type)&&om.some(Boolean)?options.map((_,i)=>om[i]?media(om[i]):null):[];
      return {id:q.id||null,prompt,type:q.type,options,required:!!q.required,points,answer_key,media_layout:q.mediaLayout||'auto',question_media,option_media};
    });
    if(publish&&d.mode==='quiz'&&!questions.some(q=>q.points>0))bad(qzT('Kuis bernilai memerlukan minimal satu soal berbobot.'));
    const roster=d.identity_mode==='registered'?d.roster.map(p=>p.id?{id:p.id}:{name:clean(p.name),email:clean(p.email),external_id:clean(p.external_id)}):[];
    if(roster.length>250)bad(qzT('Maksimal 250 peserta terdaftar.'));
    if(publish&&d.identity_mode==='registered'&&!roster.length)bad(qzT('Tambahkan minimal satu peserta terdaftar.'));
    roster.forEach((p,i)=>{if(!p.id&&(!p.name||p.name.length>150||p.email.length>254||p.external_id.length>100||(p.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))))bad(qzT('Peserta ')+(i+1)+qzT(': data tidak valid.'));});
    return {title,description,category,mode:d.mode,identity_mode:d.identity_mode,remember_identity:remember,allow_repeat:repeat,shuffle_questions:!!d.shuffle_questions,time_limit_seconds:time,passing_grade:d.mode==='survey'?70:grade,template_id:d.mode==='survey'?null:d.template_id||null,questions,roster};
  }
  function removeOption(q,i){q.options.splice(i,1);q.optionMedia?.splice(i,1);q.selected=q.selected.filter(x=>x!==i).map(x=>x>i?x-1:x);}
  global.QuizKuBuilderModel={TYPES,SURVEY_ONLY,CHOICES,MEDIA_CHOICES,LAYOUTS,ACCURACIES,FILE_FORMATS,FILE_SIZES,mediaPath,MODES,STATUSES,newQuestion,hydrateQuestion,draft,serialize,removeOption};
})(typeof window==='object'?window:globalThis);
