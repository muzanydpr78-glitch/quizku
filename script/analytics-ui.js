
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;
(function(){
'use strict';
const M=QZAnalytics,D=QZData,X=QZExport,$=id=>document.getElementById(id),isDash=document.body.dataset.page==='dashboard';
const E=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el};
const btn=(text,fn,primary=false)=>{const b=E('button','btn'+(primary?' btn-primary':''),text);b.type='button';b.onclick=fn;return b};
const svgIcon=(kind)=>{const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','a-btn-icon');const paths={spline:['M3 3v18h18','M5 16c4 0 4-8 8-8s3 3 6-3'],user:['M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM5 21v-2a7 7 0 0 1 14 0v2'],forms:['M5 3h14v18H5Z','m8 8 2 2 4-4M8 14h8m-8 3h5'],responses:['M3 3v18h18M7 16v-5m5 5V6m5 10V9'],people:['M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM2 21v-3a7 7 0 0 1 14 0v3M17 4a4 4 0 0 1 0 8m2 3a6 6 0 0 1 3 6'],coverage:['M4 12h4l3-7 3 14 3-7h3'],award:['M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z','m8 14-2 7 6-3 6 3-2-7'],grade:['M3 3v18h18M7 15l5-5 4 3 5-8'],outlet:['M3 9 5 3h14l2 6M4 9v12h16V9M9 21v-7h6v7M3 9h18'],geo:['M12 22s7-7 7-13a7 7 0 1 0-14 0c0 6 7 13 7 13Z','M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],clock:['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z','M12 6v6l4 2'],eye:['M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],review:['M6 4h12v17H6Z','M9 4V2h6v2m-6 7 2 2 4-4m-6 7h6'],csv:['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z','M14 2v6h6','M8 12h8M8 15h8M8 18h5'],xlsx:['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z','M14 2v6h6','M8 12l4 6m0-6-4 6M15 12h2m-2 3h2m-2 3h2'],refresh:['M20 11a8 8 0 1 0-2 6M20 4v7h-7'],filter:['M4 7h16M7 12h10m-7 5h4'],audit:['M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6Z','m9 12 2 2 4-4'],left:['m14 7-5 5 5 5'],right:['m10 7 5 5-5 5']};for(const d of paths[kind]||[]){const path=document.createElementNS(ns,'path');path.setAttribute('d',d);svg.append(path)}return svg};
const iconBtn=(text,fn,kind,cls='')=>{const b=btn(text,fn);if(cls)b.classList.add(cls);b.prepend(svgIcon(kind));return b};
const exportBtn=(format,fn)=>iconBtn(format==='csv'?'CSV':'Excel',fn,format==='csv'?'csv':'xlsx','a-export-'+format);
const link=(text,url)=>{const a=E('a','btn',text);a.href=url;return a};
const opt=(val,text)=>{const o=E('option','',text);o.value=val;return o};
const select=(items,val)=>{const s=E('select');s.append(...items.map(x=>opt(...x)));s.value=val||'';return s};
const COLORS=['#2563eb','#06b6d4','#8b5cf6','#10b981','#f59e0b','#ec4899','#64748b','#0e7490'];
let db,profile,forms=[],owners=[],scope=[],rows=[],questions=[],keys={},config={},cross={},metric='responses',page=0,formPage=0,creatorPage=0,search='',reviewFilter='',map=null,mapLoaded=false,latest=false,mapMode='cluster',busy=false,selected=null;
const getForm=()=>scope.find(f=>f.id===$('a-form').value),name=r=>r.participant?.canonical_name||r.raw_name_input||'—',formName=id=>forms.find(f=>f.id===id)?.title||'—',ownerName=id=>owners.find(x=>x.id===id)?.full_name||'—';
const err=e=>(globalThis.QuizKuI18n?.error(e?.message||String(e))??(e?.message||String(e)));
function state(text,error=false){const n=$('a-state');n.textContent=text;n.classList.toggle('a-error',error);n.dataset.state=error?'error':'loading';n.removeAttribute('title');n.removeAttribute('aria-label');}
function synced(){const n=$('a-state');const date=new Date();n.dataset.state='ready';n.classList.remove('a-error');n.textContent=qzT('Diperbarui ')+date.toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})+' WIB';n.title=M.dateTime(date)+' WIB · '+scope.length+qzT(' form · ')+rows.length.toLocaleString('id-ID')+qzT(' respons');n.setAttribute('aria-label',n.title)}
const toast=(s,t='success')=>window.QuizKuUI?.toast(s,t);
const showDialog=(title,content)=>{const note=$('a-dialog-notice');note.hidden=true;note.replaceChildren();$('a-dialog-title').textContent=title;const footer=$('a-dialog-footer');let body=content;if(footer){footer.replaceChildren();footer.hidden=true;const last=content[content.length-1];if(last?.tagName==='BUTTON'&&last.classList.contains('btn-primary')){footer.append(last);footer.hidden=false;body=content.slice(0,-1)}}$('a-dialog-body').replaceChildren(...body);$('a-dialog').showModal()};
$('a-close').onclick=()=>$('a-dialog').close();
function setOptions(el,opts,defaultText){const old=el.value;el.replaceChildren(opt('',defaultText),...opts.map(x=>opt(...x)));if(opts.some(x=>x[0]===old))el.value=old}
function cascade(){const owner=$('a-owner').value;const fs=forms.filter(f=>!owner||f.owner_id===owner);setOptions($('a-category'),[...new Set(fs.map(f=>f.category))].sort().map(x=>[x,x]),qzT('Semua kategori'));const cat=$('a-category').value,st=$('a-status').value;setOptions($('a-form'),fs.filter(f=>(!cat||f.category===cat)&&(!st||f.status===st)).map(f=>[f.id,f.title+(profile.role==='super_admin'?' · '+ownerName(f.owner_id):'')]),qzT('Semua form'))}
function urls(page,form,submission){const p=new URLSearchParams();if(form)p.set('form',form);if(submission)p.set('submission',submission);for(const id of ['owner','category','status','from','to'])if($('a-'+id).value)p.set(id,$('a-'+id).value);return page+'.html?'+p}
function loadingPanel(){const root=E('div','qz-skeleton-wrap'),status=E('div','qz-skeleton-status');status.setAttribute('role','status');const sp=E('div','spinner qz-spinner-small');sp.setAttribute('aria-hidden','true');status.append(sp,E('span','',qzT('Memuat ')+(isDash?'dashboard':'hasil')+'…'));root.append(status);
 const bars=(node,count)=>{for(let i=0;i<count;i++)node.append(E('span','qz-skeleton-bar '+(i===1?'large':i%2?'short':'')));node.setAttribute('aria-hidden','true')};
 if(isDash){const grid=E('div','qz-skeleton-grid');for(let i=0;i<4;i++){const card=E('div','card qz-skeleton-card');bars(card,3);grid.append(card)}root.append(grid)}
 const panel=E('div','card qz-skeleton-panel qz-skeleton-bars');bars(panel,isDash?4:6);root.append(panel);return root}
function workspaceEmpty(kind){const p=E('section','card a-workspace-state'),icon=E('span','a-workspace-icon');icon.append(svgIcon(kind==='filtered'?'filter':'forms'));p.append(icon);
 if(kind==='filtered'){p.append(E('h2','',qzT('Tidak ada form sesuai filter')),E('p','',qzT('Coba ubah kategori, kreator, atau status form.')),btn(qzT('Reset filter'),()=>$('a-reset').click(),true))}
 else if(kind==='error'){icon.replaceChildren(svgIcon('refresh'));p.append(E('h2','',qzT('Data belum dapat dimuat')),E('p','',qzT('Periksa koneksi dan coba muat ulang.')),btn(qzT('Coba lagi'),()=>refresh(true),true))}
 else{p.append(E('h2','',qzT('Belum ada form')),E('p','',qzT('Buat kuis atau survei pertama. Analitik respons akan muncul ketika peserta mulai mengisi.')));const a=link(qzT('Buka Builder'),'builder.html');a.classList.add('btn-primary');p.append(a)}return p}
const filterIds=['owner','category','form','status','from','to','apply','reset','refresh'];
function setLoading(active){for(const id of filterIds)$('a-'+id).disabled=active;$('a-content').setAttribute('aria-busy',String(active));if(active){stopOverviewFit();$('a-content').replaceChildren(loadingPanel())}}
let initialParams=new URLSearchParams(location.search),firstLoad=true,initialApplied=false;
async function refresh(reloadMeta=false){if(busy||!db)return false;busy=true;cross={};page=0;formPage=0;creatorPage=0;mapLoaded=false;latest=false;metric='responses';if(map){map.remove();map=null}state(qzT('Memuat data Supabase…'));setLoading(true);
 try{
 if(reloadMeta||firstLoad){[forms,owners]=await Promise.all([D.all(()=>db.from('forms').select('id,owner_id,title,category,status,mode,created_at,passing_grade').order('title').order('id')),D.all(()=>db.from('profiles').select('id,full_name,role,active').order('full_name').order('id'))]);setOptions($('a-owner'),owners.map(x=>[x.id,x.full_name+(x.active===false?qzT(' · Nonaktif'):'')]),qzT('Semua kreator'));cascade()}
 if(firstLoad&&!initialApplied){initialApplied=true;const params=initialParams;if(!isDash&&['graded','pending_review','not_scored'].includes(params.get('review')))reviewFilter=params.get('review');for(const id of ['owner','category','status','from','to','form']){if(params.has(id))$('a-'+id).value=params.get(id);if(['owner','category','status'].includes(id))cascade()}}
 const o=$('a-owner').value,c=$('a-category').value,f=$('a-form').value,s=$('a-status').value,from=$('a-from').value,to=$('a-to').value;if(from&&to&&from>to)throw Error(qzT('Tanggal awal harus sebelum tanggal akhir.'));
 scope=forms.filter(x=>(!o||x.owner_id===o)&&(!c||x.category===c)&&(!f||x.id===f)&&(!s||x.status===s));selected=getForm();
 rows=await D.load(db,scope,from,to);questions=[];keys={};config={};
 if(selected){questions=await D.all(()=>db.from('questions').select('id,form_id,prompt,type,points,position,options,required').eq('form_id',selected.id).order('position').order('id'));
 if(selected.mode==='survey'){const {data,error}=await db.from('survey_analytics_configs').select('config').eq('form_id',selected.id).maybeSingle();if(error)throw error;config=data?.config!=null?M.normalizeConfig(questions,data.config):M.defaults(questions);}
 else{for(let i=0;i<questions.length;i+=50){const {data,error}=await db.from('question_answer_keys').select('question_id,answer_key').in('question_id',questions.slice(i,i+50).map(q=>q.id));if(error)throw error;for(const k of data)keys[k.question_id]=k.answer_key}}
 }
 render();synced();const target=firstLoad?rows.find(r=>r.id===initialParams.get('submission')):null;firstLoad=false;if(target)detail(target);return true;
 }catch(e){state(qzT('Gagal memuat: ')+err(e),true);$('a-content').replaceChildren(workspaceEmpty('error'));return false;}finally{busy=false;setLoading(false)}
}
function panel(title,sub){const p=E('section','card a-panel'),h=E('div','a-head'),l=E('div');l.append(E('h2','',title));if(sub)l.append(E('p','quiet',sub));h.append(l);p.append(h);return p}
function empty(p,msg=qzT('Belum ada data pada filter ini.'),title=qzT('Belum ada data'),kind='responses'){
 const box=E('div','a-empty a-panel-empty'),icon=E('span','a-panel-empty-icon');
 icon.append(svgIcon(kind));box.append(icon,E('strong','a-panel-empty-title',title),E('p','a-panel-empty-caption',msg));p.append(box)
}
function formMix(fs){return fs.reduce((a,f)=>{a.total++;if(f.mode==='quiz')a.quiz++;else if(f.mode==='survey')a.survey++;return a},{total:0,quiz:0,survey:0})}
function surveySales(rr,id){if(!id)return null;if(id==='participant')return M.metrics(rr).unique;return new Set(rr.flatMap(r=>{const v=r.answers?.[id];return (Array.isArray(v)?v:[v]).map(M.norm).filter(Boolean)})).size}
function completeness(rr){const required=questions.filter(q=>q.required);if(!rr.length||!required.length)return null;let complete=0;for(const r of rr){if(required.every(q=>{const v=r.answers?.[q.id];return v!=null&&v!==''&&(!Array.isArray(v)||v.length>0)}))complete++}return complete/rr.length*100}
function lastResponse(rr){let date=null;for(const r of rr){const x=new Date(r.submitted_at);if(!Number.isNaN(Number(x))&&(!date||x>date))date=x}return date?{value:date.toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short'}),meta:date.toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})+' WIB'}:{value:'—',meta:qzT('Belum ada respons')}}
function kpiItems(rr){
 const mix=formMix(scope),m=M.metrics(rr),formModes=new Map(scope.map(f=>[f.id,f.mode])),responseMix=rr.reduce((a,r)=>{const mode=formModes.get(r.form_id);if(mode==='quiz')a.quiz++;if(mode==='survey')a.survey++;return a},{quiz:0,survey:0});
 if(selected?.mode==='quiz')return [
 {label:qzT('Total peserta'),value:m.unique,meta:M.fmt(m.responses)+qzT(' respons · ID tercatat'),icon:'people'},
 {label:qzT('Rata-rata kuis'),value:m.avg==null?'—':M.fmt(m.avg)+'%',meta:qzT('Nilai final · ')+m.graded+qzT(' respons'),icon:'grade'},
 {label:qzT('Tingkat kelulusan'),value:m.pass==null?'—':M.fmt(m.pass)+'%',meta:m.pending+qzT(' respons menunggu review'),icon:'coverage'},
 {label:qzT('Sertifikat aktif'),value:m.cert,meta:qzT('Tidak termasuk dicabut'),icon:'award'}];
 if(selected?.mode==='survey'){
 const outlet=!!config.outlet,sales=surveySales(rr,config.salesman),geo=!!config.geo,complete=completeness(rr),last=lastResponse(rr),identity={label:qzT('Jangkauan peserta'),value:m.unique,meta:qzT('Identitas peserta tercatat'),icon:'people'},com={label:qzT('Kelengkapan respons'),value:complete==null?'—':M.fmt(complete)+'%',meta:qzT('Seluruh pertanyaan wajib terisi'),icon:'review'};
 const result=[{label:outlet?qzT('Total kunjungan'):qzT('Total respons'),value:m.responses,meta:outlet?qzT('Seluruh kunjungan'):qzT('Seluruh respons survei'),icon:'responses'},outlet?{label:qzT('Outlet unik'),value:M.count(rr,config,'outlet'),meta:qzT('Berdasarkan kode outlet'),icon:'outlet'}:identity,sales!=null?{label:outlet?qzT('Salesman aktif'):qzT('Identitas unik'),value:sales,meta:outlet?(config.salesman==='participant'?qzT('ID peserta dalam peran salesman'):qzT('Identitas dari field salesman')):(config.salesman==='participant'?qzT('Identitas peserta tercatat'):questions.find(q=>q.id===config.salesman)?.prompt||qzT('Identitas unik')),icon:'people'}:outlet?identity:com,geo?{label:qzT('Lokasi valid'),value:M.geo(rr,config,false).total,meta:m.responses?M.fmt(M.geo(rr,config,false).total/m.responses*100)+qzT('% dari respons'):qzT('Belum ada respons'),icon:'geo'}:sales!=null&&!outlet?com:{label:qzT('Respons terbaru'),value:last.value,meta:last.meta,icon:'clock'}];return result
 }
 const active=new Set(rr.map(r=>r.form_id).filter(id=>formModes.has(id))).size;
 return [{label:qzT('Total form'),value:mix.total,meta:'Draft: '+scope.filter(x=>x.status==='draft').length,breakdown:[[qzT('Kuis'),mix.quiz],[qzT('Survei'),mix.survey]],icon:'forms'},
 {label:qzT('Total respons'),value:m.responses,meta:M.fmt(responseMix.quiz)+qzT(' kuis · ')+M.fmt(responseMix.survey)+qzT(' survei'),icon:'responses'},
 {label:qzT('Jangkauan peserta'),value:m.unique,meta:qzT('Identitas peserta tercatat'),icon:'people'},
 {label:qzT('Form berrespons'),value:M.fmt(active)+' / '+M.fmt(mix.total),meta:mix.total?M.fmt(active/mix.total*100)+qzT('% dari form dalam filter'):qzT('Belum ada form'),progress:mix.total?active/mix.total*100:0,icon:'coverage'}];
}
function kpis(rr){const g=E('section','a-kpis');kpiItems(rr).forEach((item,i)=>{const p=E('article','kpi '+['kpi-blue kpi-adaptive-glass','kpi-glass kpi-adaptive-soft','kpi-obsidian kpi-adaptive-obsidian','kpi-plain kpi-adaptive-clean'][i]),head=E('div','kpi-head'),icon=E('span','a-kpi-icon'),details=E('div','kpi-meta',item.meta);icon.append(svgIcon(item.icon));head.append(E('span','',item.label),icon);if(item.breakdown){const mixRow=E('div','a-kpi-breakdown');for(const [label,n] of item.breakdown){const tag=E('span','a-kpi-mix-chip');tag.append(E('strong','',M.fmt(n)),E('span','',label));mixRow.append(tag)}details.replaceChildren(mixRow,E('span','a-kpi-draft',item.meta))}if(item.progress!=null){const track=E('div','a-kpi-coverage-track'),fill=E('span');fill.style.width=item.progress+'%';track.append(fill);track.setAttribute('role','meter');track.setAttribute('aria-label',qzT('Form berrespons'));track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(Math.round(item.progress)));details.prepend(track)}
 p.append(head,E('div','kpi-number',typeof item.value==='number'?M.fmt(item.value):item.value??'—'),details);g.append(p)});return g}
function days(rr,n){const end=$('a-to').value||M.day(new Date()),start=$('a-from').value;const dates=new Map();const t=new Date(end+'T12:00:00+07:00');for(let i=n-1;i>=0;i--){const d=M.day(new Date(t.getTime()-i*864e5));if(!start||d>=start)dates.set(d,0)}for(const r of rr){const d=M.day(r.submitted_at);if(dates.has(d))dates.set(d,dates.get(d)+1)}return [...dates].map(([label,value])=>({label,value}))}
function trend(rr){const p=panel(qzT('Tren respons'),qzT('30 hari hingga tanggal akhir filter · WIB')),ds=days(rr,30);if(!ds.length||!ds.some(x=>x.value)){empty(p,qzT('Belum ada respons pada periode tren ini.'),qzT('Belum ada tren'),'responses');return p}const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 180');svg.setAttribute('class','a-trend');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','img');svg.setAttribute('aria-label',qzT('Tren respons harian: ')+ds.map(d=>d.label+': '+d.value).join(', '));const max=Math.max(1,...ds.map(x=>x.value));const xy=ds.map((x,i)=>[14+i*612/Math.max(1,ds.length-1),165-x.value/max*145]);for(let i=0;i<=4;i++){const l=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:14,x2:626,y1:20+i*36.25,y2:20+i*36.25,stroke:'#94a3b8','stroke-opacity':.25,'stroke-dasharray':'4 5'}))l.setAttribute(k,v);l.setAttribute('vector-effect','non-scaling-stroke');svg.append(l)}const path=document.createElementNS(ns,'path');let d='M'+xy[0].join(',');for(let i=1;i<xy.length;i++){let x=(xy[i-1][0]+xy[i][0])/2;d+=' C'+x+','+xy[i-1][1]+' '+x+','+xy[i][1]+' '+xy[i].join(',')}const fill=document.createElementNS(ns,'path');fill.setAttribute('d',d+' L'+xy.at(-1)[0]+',165 L14,165 Z');fill.setAttribute('fill','#2563eb');fill.setAttribute('opacity','.09');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke','#2563eb');path.setAttribute('stroke-width','2.5');path.setAttribute('vector-effect','non-scaling-stroke');svg.append(fill,path);for(let i=0;i<xy.length;i++){const dot=document.createElementNS(ns,'circle');dot.setAttribute('cx',xy[i][0]);dot.setAttribute('cy',xy[i][1]);dot.setAttribute('r',3);dot.setAttribute('fill','#2563eb');const title=document.createElementNS(ns,'title');title.textContent=ds[i].label+': '+ds[i].value;dot.append(title);svg.append(dot)}const labels=E('div','a-trend-labels');labels.append(E('span','',ds[0].label),E('span','',ds.at(-1).label+qzT(' · puncak ')+max));p.append(svg,labels);return p}
// Every donut shares the same compact legend. A synthetic "Other" row
// has no category key, and must never be submitted as a cross-filter.
function donutPartition(items){
 const total=items.reduce((a,x)=>a+Number(x.value),0);
 if(items.length<=6)return {visible:items.slice(),rest:[],total};
 const sorted=items.slice().sort((a,b)=>Number(b.value)-Number(a.value)||String(a.label).localeCompare(String(b.label),'id'));
 const rest=sorted.slice(5),other={isOther:true,label:qzT('Lainnya (')+rest.length+')',value:rest.reduce((a,x)=>a+Number(x.value),0)};
 return {visible:[...sorted.slice(0,5),other],rest,total}
}
function applyChartFilter(id,key){if(cross[id]===key)delete cross[id];else cross[id]=key;page=0;render()}
function otherDonutDialog(title,rest,total,id){
 const intro=E('p','quiet',M.fmt(rest.length)+qzT(' kategori lainnya · Jumlah gabungan: ')+M.fmt(rest.reduce((a,x)=>a+Number(x.value),0))+'. Persentase dihitung dari seluruh nilai kategori.'+(id?qzT(' Pilih kategori untuk memfilter dashboard.'):''));
 const searchLabel=E('label','a-other-label',qzT('Cari kategori')),input=E('input','a-search a-other-search');input.type='search';input.placeholder=qzT('Cari nama kategori...');searchLabel.append(input);
 const head=E('div','a-other-columns a-other-head');head.append(E('span','',qzT('Kategori')),E('span','',qzT('Jumlah')),E('span','',qzT('Persentase')));
 const list=E('div','a-other-list'),pager=E('div','a-pager a-other-pager');let index=0;const size=10;
 function update(){const matches=rest.filter(x=>M.norm(x.label).includes(M.norm(input.value))),pages=Math.max(1,Math.ceil(matches.length/size));index=Math.max(0,Math.min(index,pages-1));list.replaceChildren();pager.replaceChildren();const first=index*size;
  if(!matches.length)empty(list,qzT('Coba kata pencarian lain.'),qzT('Kategori tidak ditemukan'),'filter');
  for(const x of matches.slice(first,first+size)){const row=E(id?'button':'div','a-other-columns a-other-row');if(id){row.type='button';row.setAttribute('aria-label','Filter '+x.label);row.setAttribute('aria-pressed',String(cross[id]===x.key));row.onclick=()=>{$('a-dialog').close();applyChartFilter(id,x.key)}}row.append(E('span','a-other-name',x.label),E('strong','a-other-num',M.fmt(x.value)),E('span','a-other-pct',M.fmt(total?Number(x.value)/total*100:0)+'%'));list.append(row)}
  const result=E('span','quiet',matches.length?M.fmt(first+1)+'–'+M.fmt(Math.min(first+size,matches.length))+' / '+M.fmt(matches.length):qzT('0 kategori'));result.setAttribute('aria-live','polite');pager.append(result);
  if(pages>1){const nav=E('div','a-actions'),prev=iconBtn(qzT('Sebelumnya'),()=>{index--;update()},'left'),next=iconBtn(qzT('Berikutnya'),()=>{index++;update()},'right');prev.disabled=index===0;next.disabled=index>=pages-1;nav.append(prev,next);pager.append(nav)}
 }
 input.oninput=()=>{index=0;update()};update();showDialog(title+qzT(' — Lainnya'),[intro,searchLabel,head,list,pager]);input.focus();
}
function chart(title,sub,items,kind='bar',id=null,distinctTotal=null){
 const p=panel(title,sub);if(!items.length||!items.some(x=>Number(x.value)>0)){if(title===qzT('Distribusi nilai'))empty(p,qzT('Distribusi muncul setelah tersedia nilai final pada filter ini.'),qzT('Belum ada nilai final'),'grade');else if(title===qzT('Distribusi kelulusan'))empty(p,qzT('Status kelulusan muncul saat ada respons kuis pada filter ini.'),qzT('Belum ada respons kuis'),'review');else empty(p);return p}
 if(kind==='donut'){
  const {visible,rest,total}=donutPartition(items),wrap=E('div','a-donut-wrap'),donut=E('div','a-donut'),list=E('div','a-legend a-adaptive-legend');p.classList.add('a-donut-panel');
  let offset=0;const color=(x,i)=>x.isOther?'#94a3b8':COLORS[i%COLORS.length];donut.style.background='conic-gradient('+visible.map((x,i)=>{const start=offset;offset+=Number(x.value)/total*100;return color(x,i)+' '+start+'% '+offset+'%'}).join(',')+')';
  donut.setAttribute('role','img');donut.setAttribute('aria-label',title+': '+visible.map(x=>x.label+' '+M.fmt(x.value)).join(', '));donut.append(E('div','a-donut-center',M.fmt(total)));
  for(const [i,x] of visible.entries()){const b=E(x.isOther||id?'button':'div','a-chart-row'+(x.isOther?' a-donut-other':''));if(x.isOther){b.type='button';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',qzT('Lihat ')+rest.length+qzT(' kategori lainnya'));b.onclick=()=>otherDonutDialog(title,rest,total,id)}else if(id){b.type='button';b.setAttribute('aria-pressed',String(cross[id]===x.key));b.onclick=()=>applyChartFilter(id,x.key)}
   const dot=E('span','a-dot'),label=E('span','a-donut-label',x.label);dot.style.background=color(x,i);if(x.isOther){label.append(svgIcon('right'))}b.append(dot,label,E('span','a-value',M.fmt(x.value)));list.append(b)
  }
  wrap.append(donut,list);p.append(wrap);if(distinctTotal!==null&&total>distinctTotal)p.append(E('p','quiet a-donut-overlap',qzT('Kategori tumpang tindih; total diagram adalah jumlah nilai per kategori.')));return p
 }
 // Different renderers: vertical comparison bars, horizontal competition ranking.
 const ranking=kind==='ranking',ordered=ranking?M.rankedCategories(items):id?M.orderedCategories(items):items.slice();
 const max=Math.max(1,...ordered.map(x=>Number(x.value))),ticks=Math.min(4,Math.ceil(max)),step=Math.max(1,Math.ceil(max/ticks)),axisMax=step*ticks;
 const list=E('div',ranking?'a-ranking-list':'a-vertical-chart');
 p.classList.add(ranking?'a-ranking-panel':'a-vertical-panel');
 if(id)p.classList.add('a-dimension-bar-panel'); // keep shared bento flex layout
 p.append(list);
 const size=id?6:ordered.length;let index=0;
 const pager=E('div','a-pager a-dimension-pager');
 function categoryControl(x,cls){
  const b=E(id?'button':'div',cls);
  b.title=x.label+' · '+M.fmt(x.value);
  if(id){b.type='button';b.setAttribute('aria-label',x.label+' · '+M.fmt(x.value));b.setAttribute('aria-pressed',String(cross[id]===x.key));b.onclick=()=>applyChartFilter(id,x.key)}
  return b
 }
 function drawRank(pageItems){
  for(const x of pageItems){
   const row=categoryControl(x,'a-ranking-row'),badge=E('span','a-ranking-badge',String(x.rank)),body=E('span','a-ranking-body'),head=E('span','a-ranking-head'),track=E('span','a-ranking-track'),fill=E('span','a-ranking-fill');
   if(x.rank===1)badge.classList.add('a-ranking-first');
   badge.setAttribute('aria-hidden','true');
   if(id)row.setAttribute('aria-label','#'+x.rank+' · '+x.label+' · '+M.fmt(x.value));
   head.append(E('span','a-ranking-label',x.label),E('strong','a-ranking-value',M.fmt(x.value)));
   fill.style.width=Number(x.value)/max*100+'%';track.append(fill);track.setAttribute('aria-hidden','true');
   body.append(head,track);row.append(badge,body);list.append(row)
  }
 }
 function drawBars(pageItems){
  const scroll=E('div','a-vertical-scroll'),inner=E('div','a-vertical-inner'),axis=E('div','a-vertical-axis'),grid=E('div','a-vertical-grid');
  axis.setAttribute('aria-hidden','true');
  for(let k=ticks;k>=0;k--)axis.append(E('span','',M.fmt(k*step)));
  grid.style.setProperty('--a-bar-count',String(pageItems.length));grid.style.setProperty('--a-axis-interval',100/ticks+'%');
  for(const x of pageItems){
   const col=categoryControl(x,'a-bar-column'),plot=E('span','a-bar-plot'),fill=E('span','a-bar-fill'),value=E('span','a-bar-value',M.fmt(x.value));
   const height=Number(x.value)/axisMax*100+'%';
   fill.style.height=height;value.style.bottom=height;
   plot.append(fill,value);
   col.append(plot,E('span','a-bar-label',x.label));grid.append(col)
  }
  inner.append(axis,grid);scroll.append(inner);list.append(scroll)
 }
 function updateItems(){
  list.replaceChildren();pager.replaceChildren();
  const first=index*size,pageItems=ordered.slice(first,first+size);
  if(ranking)drawRank(pageItems);else drawBars(pageItems);
  if(id&&ordered.length>size){
   const pages=Math.ceil(ordered.length/size),prev=btn('',()=>{index--;updateItems()}),next=btn('',()=>{index++;updateItems()});
   prev.append(svgIcon('left'));next.append(svgIcon('right'));
   prev.title=qzT('Sebelumnya');next.title=qzT('Berikutnya');
   prev.setAttribute('aria-label',title+' · '+qzT('Sebelumnya'));next.setAttribute('aria-label',title+' · '+qzT('Berikutnya'));
   prev.disabled=index===0;next.disabled=index===pages-1;
   pager.append(prev,E('span','quiet',(first+1)+'–'+Math.min(first+size,ordered.length)+' / '+ordered.length),next)
  }
 }
 p.append(pager);updateItems();return p
}
function rank(rr){const p=panel(qzT('Peringkat peserta'),qzT('Nilai final tertinggi per ID peserta · top 3'));const list=M.leaderboard(rr);if(!list.length)empty(p,qzT('Peringkat muncul setelah tersedia nilai final pada filter ini.'),qzT('Belum ada peringkat'),'award');list.slice(0,3).forEach((r,i)=>{const line=E('div','a-rank');line.append(E('b','',String(i+1).padStart(2,'0')),E('span','',name(r)),E('span','',M.fmt(r.percentage)+'% · '+M.fmt(r.score)+qzT(' poin')));p.append(line)});return p}
function configure(){
 const cats=questions.filter(q=>['single','dropdown','checkbox','rating','short_text'].includes(q.type)),choices=cats.map(q=>[q.id,q.prompt]),text=questions.filter(q=>['single','dropdown','short_text'].includes(q.type)).map(q=>[q.id,q.prompt]),locations=questions.filter(q=>q.type==='location').map(q=>[q.id,q.prompt]);
 function field(label,list,value){const l=E('label','',label),s=select([['',qzT('Tidak dipilih')],...list],value);l.append(s);return [l,s]}
 const fields=[E('p','quiet',qzT('Pilih hingga 3 pertanyaan untuk grafik. Judul mengikuti pertanyaan; jenis grafik dapat disesuaikan.'))],dims=[];
 for(let i=0;i<3;i++){
  const l=E('label','',qzT('Dimensi ')+(i+1)),d=E('div','a-dimension'),s=select([['',qzT('Tidak dipilih')],['participant',qzT('Nama peserta')],...choices],config.dimensions?.[i]?.id),t=select([['bar','Bar'],['donut','Donut'],['ranking','Ranking']],config.dimensions?.[i]?.chart||['bar','donut','ranking'][i]);
  s.setAttribute('aria-label',qzT('Dimensi ')+(i+1));t.setAttribute('aria-label',qzT('Jenis grafik')+' '+(i+1));d.append(s,t);l.append(d);fields.push(l);dims.push([s,t])
 }
 fields.push(E('p','quiet',qzT('Gunakan pilihan terstruktur untuk kategori. Pilih nama peserta atau teks bebas hanya jika relevan.')));
 const [geoLabel,geo]=field(qzT('Pertanyaan lokasi'),locations,config.geo);
 if(locations.length){fields.push(geoLabel,E('p','quiet',qzT('Pilih lokasi untuk menampilkan Geo Analytics; kosongkan jika tidak diperlukan.')))}
 const advanced=E('details','a-survey-advanced'),body=E('div','a-survey-advanced-body');
 advanced.append(E('summary','',qzT('Pengaturan metrik lanjutan (opsional)')),body);
 const [outletLabel,outlet]=field(qzT('Kode outlet unik (bukan nama bebas)'),text,config.outlet),[outletNameLabel,outletName]=field(qzT('Nama outlet (opsional)'),text,config.outlet_name),[salesLabel,salesman]=field(qzT('Identitas salesman (opsional)'),[['participant',qzT('Identitas peserta terdaftar')],...text],config.salesman);
 body.append(E('p','quiet',qzT('Khusus survei berbasis outlet atau kunjungan. Kosongkan untuk survei umum. Gunakan kode yang konsisten agar hitungan unik akurat.')),outletLabel,outletNameLabel,salesLabel);
 advanced.open=!!(config.outlet||config.outlet_name||config.salesman);fields.push(advanced);
 const b=btn(qzT('Simpan konfigurasi'),async()=>{
  const selectedDims=dims.filter(([s])=>s.value).map(([s,t])=>({id:s.value,chart:t.value}));
  if(new Set(selectedDims.map(d=>d.id)).size!==selectedDims.length){toast(qzT('Dimensi ganda'),'error');return}
  b.disabled=true;
  try{
   const next=M.normalizeConfig(questions,{outlet:outlet.value,outlet_name:outletName.value,geo:locations.length?geo.value:'',salesman:salesman.value,dimensions:selectedDims});
   const {error}=await db.rpc('quizku_save_analytics',{p_form:selected.id,p_config:next});if(error)throw error;
   config=next;cross={};metric='responses';latest=false;mapLoaded=false;$('a-dialog').close();render();toast(qzT('Konfigurasi tersimpan'))
  }catch(e){toast(err(e),'error')}finally{b.disabled=false}
 },true);
 showDialog('Smart Survey Analytics',[...fields,b])
}
function titleFor(id){return config.outlet&&id===config.salesman?qzT('Survei per salesman'):id==='participant'?qzT('Survei per nama peserta'):questions.find(q=>q.id===id)?.prompt||qzT('Dimensi')}
// Pair ordinary panels; promote the unmatched final card in each run to full width.
// Explicit full-width sections stay in their original reading order.
function arrangeGrid(grid){let segment=[];const finish=()=>{if(segment.length%2)segment.at(-1).classList.add('a-auto-span');segment=[]};for(const panel of grid.children){panel.classList.remove('a-auto-span');if(panel.classList.contains('a-span'))finish();else segment.push(panel)}finish()}
function formList(rr){
 const list=panel(qzT('Daftar form'),qzT('Status, jumlah respons, dan akses analitik per form.'));list.classList.add('a-span');
 const ft=E('div','a-table a-form-table'),pager=E('div','a-pager a-form-pager a-response-pager'),size=5,counts=new Map();
 for(const r of rr)counts.set(r.form_id,(counts.get(r.form_id)||0)+1);
 const columns=['title','owner','category','count','status','action'];
 function cell(key,value){const td=E('td','a-form-col-'+key);td.setAttribute('role','cell');td.append(E('span','a-form-cell-value',value));return td}
 function titleCell(f,owner){
  const td=cell('title',f.title),creator=E('span','a-form-creator-inline'),label=E('span','a-form-creator-label',qzT('Kreator: ')),value=E('span','a-form-creator-name',owner);
  creator.append(svgIcon('user'),label,value);td.append(creator);return td
 }
 function update(){
  ft.replaceChildren();pager.replaceChildren();const pages=Math.ceil(scope.length/size);formPage=Math.max(0,Math.min(formPage,pages-1));
  if(!scope.length){empty(ft,qzT('Coba ubah filter untuk melihat form lain.'),qzT('Belum ada form'),'forms');return}
  const tt=E('table'),th=E('thead'),hr=E('tr');tt.setAttribute('role','table');th.setAttribute('role','rowgroup');hr.setAttribute('role','row');
  ['Form',qzT('Kreator'),qzT('Kategori'),qzT('Respons'),'Status',qzT('Aksi')].forEach((x,i)=>{const h=E('th','a-form-col-'+columns[i],x);h.setAttribute('scope','col');h.setAttribute('role','columnheader');hr.append(h)});th.append(hr);
  const tb=E('tbody');tb.setAttribute('role','rowgroup');
  for(const f of scope.slice(formPage*size,(formPage+1)*size)){
   const tr=E('tr');tr.setAttribute('role','row');
   const owner=ownerName(f.owner_id);tr.append(titleCell(f,owner),cell('owner',owner),cell('category',f.category),cell('count',M.fmt(counts.get(f.id)||0)));
   const status=E('td','a-form-col-status');status.setAttribute('role','cell');const full=({draft:'Draft',published:qzT('Dipublikasikan'),closed:qzT('Ditutup')})[f.status]||f.status;
   const pill=E('span','a-form-status a-status-'+f.status),fullText=E('span','a-form-status-full',full),shortText=E('span','a-form-status-short',f.status==='published'?qzT('Aktif'):full);
   shortText.setAttribute('aria-hidden','true');pill.title=full;pill.append(fullText,shortText);status.append(pill);tr.append(status);
   const td=E('td','a-form-col-action'),action=btn('',()=>{$('a-form').value=f.id;refresh()});td.setAttribute('role','cell');action.classList.add('a-form-analytics-action');action.setAttribute('aria-label',qzT('Analitik ')+f.title);action.title=qzT('Analitik');action.append(svgIcon('spline'));td.append(action);tr.append(td);tb.append(tr)
  }
  tt.append(th,tb);ft.append(tt);
  if(pages>1){const prev=btn('',()=>{formPage--;update()}),next=btn('',()=>{formPage++;update()});prev.append(svgIcon('left'));next.append(svgIcon('right'));prev.disabled=formPage===0;next.disabled=formPage>=pages-1;prev.title=qzT('Sebelumnya');next.title=qzT('Berikutnya');prev.setAttribute('aria-label',qzT('Daftar form: halaman sebelumnya'));next.setAttribute('aria-label',qzT('Daftar form: halaman berikutnya'));const count=E('div','a-response-page-info');count.append(E('strong','',M.fmt(scope.length)+' form'),E('span','quiet',qzT('Halaman ')+(formPage+1)+' / '+pages));count.setAttribute('aria-live','polite');pager.append(prev,count,next)}
 }
 list.append(ft,pager);update();return list
}
function creatorPanel(rr){const p=panel(qzT('Akun & kontribusi'),qzT('Total akun terdaftar. Kontribusi mengikuti filter aktif.'));p.classList.add('a-creator-panel');const audit=link(qzT('Admin & audit'),'super-admin.html#audit-log');audit.prepend(svgIcon('audit'));p.querySelector('.a-head').append(audit);const formCounts=new Map(),responseCounts=new Map();for(const f of scope){const m=formCounts.get(f.owner_id)||{total:0,quiz:0,survey:0};m.total++;if(f.mode==='quiz')m.quiz++;else if(f.mode==='survey')m.survey++;formCounts.set(f.owner_id,m)}for(const r of rr)responseCounts.set(r.owner_id,(responseCounts.get(r.owner_id)||0)+1);const ownerFilter=$('a-owner').value;const creators=owners.filter(o=>!ownerFilter||o.id===ownerFilter).map(o=>{const count=formCounts.get(o.id)||{total:0,quiz:0,survey:0};return {...o,forms:count.total,quiz:count.quiz,survey:count.survey,responses:responseCounts.get(o.id)||0}}).sort((a,b)=>b.responses-a.responses||b.forms-a.forms||String(a.full_name).localeCompare(String(b.full_name)));
 if(!creators.length){empty(p,qzT('Coba ubah filter untuk melihat akun lain.'),qzT('Belum ada akun'),'people');return p}const overview=E('div','a-creator-summary');const summary=(label,value)=>{const d=E('div');d.append(E('span','',label),E('strong','',M.fmt(value)));return d};const allMix=formMix(scope),formSummary=summary('Form',allMix.total);formSummary.append(E('span','a-creator-summary-mix',M.fmt(allMix.quiz)+qzT(' kuis · ')+M.fmt(allMix.survey)+qzT(' survei')));overview.append(summary(qzT('Total akun'),owners.length),formSummary,summary(qzT('Respons'),rr.length));p.append(overview);const list=E('div','a-creator-list'),pager=E('div','a-pager a-creator-pager'),size=3;
 function update(){const pages=Math.ceil(creators.length/size);creatorPage=Math.max(0,Math.min(creatorPage,pages-1));const first=creatorPage*size;list.replaceChildren();pager.replaceChildren();for(const [i,o] of creators.slice(first,first+size).entries()){const item=E('article','a-creator-item'),avatar=E('span','a-creator-avatar',String(o.full_name||qzT('Kreator')).trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase());avatar.dataset.tone=String((first+i)%4);avatar.setAttribute('aria-hidden','true');const main=E('div','a-creator-main'),heading=E('div','a-creator-name');heading.append(E('strong','',o.full_name||qzT('Kreator')),E('span','a-creator-role',o.role==='super_admin'?'Super Admin':qzT('Kreator')));heading.append(E('span','status-pill '+(o.active?'success':'neutral'),o.active?qzT('Aktif'):qzT('Nonaktif')));const pct=rr.length?o.responses/rr.length*100:0,track=E('div','a-creator-progress'),bar=E('span');bar.style.width=pct+'%';track.append(bar);track.setAttribute('role','meter');track.setAttribute('aria-label',qzT('Kontribusi respons ')+o.full_name);track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(Math.round(pct)));const breakdown=E('div','a-creator-mode-counts');breakdown.append(E('span','a-creator-mode-quiz',M.fmt(o.quiz)+qzT(' kuis')),E('span','a-creator-mode-survey',M.fmt(o.survey)+qzT(' survei')));main.append(heading,E('span','a-creator-meta',M.fmt(o.forms)+qzT(' form · ')+M.fmt(o.responses)+qzT(' respons')),breakdown,track);const share=E('div','a-creator-share');share.append(E('strong','',M.fmt(pct)+'%'),E('span','',qzT('respons')));item.append(avatar,main,share);list.append(item)}if(pages>1){const actions=E('div','a-actions'),prev=iconBtn(qzT('Sebelumnya'),()=>{creatorPage--;update()},'left'),next=iconBtn(qzT('Berikutnya'),()=>{creatorPage++;update()},'right');prev.disabled=creatorPage===0;next.disabled=creatorPage===pages-1;const label=E('span','a-page-index',(creatorPage+1)+' / '+pages);label.setAttribute('aria-live','polite');actions.append(prev,label,next);pager.append(E('span','quiet',(first+1)+'–'+Math.min(first+size,creators.length)+qzT(' dari ')+creators.length+qzT(' akun')),actions)}}
 p.append(list,pager);update();return p}
// Greedy pages using measured row heights, including grid gaps and pager space.
// A single unusually tall title gets its own page rather than being clipped.
function fitOverviewPages(heights,available,gap,pagerHeight){
 if(!heights.length)return [];
 const total=heights.reduce((a,h)=>a+h,0)+gap*Math.max(0,heights.length-1);
 if(total<=available)return [[0,heights.length]];
 const budget=Math.max(0,available-pagerHeight),pages=[];let first=0,used=0;
 for(let i=0;i<heights.length;i++){
  const next=used+(i>first?gap:0)+heights[i];
  if(i>first&&next>budget){pages.push([first,i]);first=i;used=heights[i]}else used=next;
 }
 pages.push([first,heights.length]);return pages;
}
let overviewFitCleanup=null;
function stopOverviewFit(){overviewFitCleanup?.();overviewFitCleanup=null}
function overviewResponsePanel(items,creator=null){
 const p=panel(qzT('Respons per form'),qzT('Urut jumlah respons'));p.classList.add('a-overview-responses');
 const list=E('div','a-overview-form-bars'),pager=E('div','a-pager a-overview-chart-pager'),maximum=items.reduce((max,x)=>Math.max(max,x.value),1);
 const fallback=()=>Array.from({length:Math.ceil(items.length/5)},(_,i)=>[i*5,Math.min(items.length,(i+1)*5)]);
 let ranges=fallback(),current=0;
 function makeRow(x){
  const item=E('div','a-overview-form-bar'),head=E('div','a-overview-form-label'),track=E('div','a-track'),fill=E('div','a-fill');
  head.append(E('span','',x.label),E('strong','',M.fmt(x.value)));fill.style.width=x.value/maximum*100+'%';track.append(fill);item.append(head,track);return item;
 }
 function drawPager(target,index,count,prevPage,nextPage){
  target.replaceChildren();if(count<=1)return;
  const prev=btn('',prevPage),next=btn('',nextPage);prev.classList.add('a-chart-page-button');next.classList.add('a-chart-page-button');
  prev.append(svgIcon('left'));next.append(svgIcon('right'));prev.title=qzT('Sebelumnya');next.title=qzT('Berikutnya');
  prev.setAttribute('aria-label',qzT('Respons per form: sebelumnya'));next.setAttribute('aria-label',qzT('Respons per form: berikutnya'));prev.disabled=index===0;next.disabled=index===count-1;
  const label=E('span','quiet',(index+1)+' / '+count);label.setAttribute('aria-live','polite');target.append(prev,label,next);
 }
 function update(){
  current=Math.max(0,Math.min(current,ranges.length-1));list.replaceChildren();pager.replaceChildren();
  if(!items.length){empty(list,qzT('Coba ubah filter untuk melihat form lain.'),qzT('Belum ada form'),'forms');return}
  const [first,end]=ranges[current];for(const x of items.slice(first,end))list.append(makeRow(x));
  drawPager(pager,current,ranges.length,()=>{current--;update()},()=>{current++;update()});
 }
 function applyRanges(next){
  if(JSON.stringify(next)===JSON.stringify(ranges))return;
  const anchor=ranges[current]?.[0]||0;ranges=next;current=Math.max(0,ranges.findIndex(([first,end])=>first<=anchor&&anchor<end));update();
 }
 p.append(list,pager);update();
 // Only measure when the account panel shares the desktop grid row.
 // The account panel itself is stretched by CSS, so measure the natural
 // end of its visible content instead of its stretched border box.
 if(!creator||!items.length||typeof window.requestAnimationFrame!=='function'||typeof window.getComputedStyle!=='function')return p;
 let disposed=false,frame=null,observer=null,lastKey='';
 const number=v=>parseFloat(v)||0;
 const bottomSpace=node=>{const css=window.getComputedStyle(node);return number(css.paddingBottom)+number(css.borderBottomWidth)};
 function fit(){
  frame=null;if(disposed||!p.isConnected||!creator.isConnected)return;
  const pr=p.getBoundingClientRect(),cr=creator.getBoundingClientRect(),lr=list.getBoundingClientRect();
  if(Math.abs(pr.top-cr.top)>3||cr.left<=pr.left||!lr.width){lastKey='';applyRanges(fallback());return}
  const visible=Array.from(creator.children).map(n=>n.getBoundingClientRect()).filter(r=>r.height>0);
  if(!visible.length){lastKey='';applyRanges(fallback());return}
  const naturalHeight=Math.max(...visible.map(r=>r.bottom))-cr.top+bottomSpace(creator);
  const available=Math.floor(naturalHeight-(lr.top-pr.top)-bottomSpace(p));
  const width=lr.width,key=available+'|'+width.toFixed(2);
  if(key===lastKey)return;lastKey=key;
  // The off-flow, zero-height probe cannot enlarge the grid or scroll area.
  const probe=E('div');probe.setAttribute('aria-hidden','true');probe.inert=true;
  Object.assign(probe.style,{position:'absolute',left:'0',top:'0',width:width+'px',height:'0',overflow:'hidden',visibility:'hidden',pointerEvents:'none'});
  const probeList=E('div','a-overview-form-bars'),probePager=E('div','a-pager a-overview-chart-pager');
  for(const item of items)probeList.append(makeRow(item));
  drawPager(probePager,0,Math.max(2,items.length),()=>{},()=>{});
  probe.append(probeList,probePager);p.append(probe);
  let next;
  try{
   const heights=Array.from(probeList.children).map(n=>n.getBoundingClientRect().height);
   const gap=number(window.getComputedStyle(probeList).rowGap);
   const ps=window.getComputedStyle(probePager),pagerHeight=probePager.getBoundingClientRect().height+number(ps.marginTop)+number(ps.marginBottom);
   if(heights.every(h=>h>0))next=fitOverviewPages(heights,available,gap,pagerHeight);
  }finally{probe.remove()}
  if(next)applyRanges(next);
 }
 function schedule(){if(!disposed&&frame===null)frame=window.requestAnimationFrame(fit)}
 if(typeof window.ResizeObserver==='function'){
  observer=new window.ResizeObserver(schedule);observer.observe(p);observer.observe(p.querySelector('.a-head'));
  observer.observe(creator);for(const child of creator.children)observer.observe(child);
 }
 window.addEventListener('resize',schedule);
 document.fonts?.ready?.then(()=>{lastKey='';schedule()});
 overviewFitCleanup=()=>{disposed=true;if(frame!==null)window.cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',schedule)};
 schedule();return p;
}
function overviewPanels(rr){
 const byForm=new Map(),byCategory=new Map(),categoryByForm=new Map(scope.map(f=>[f.id,f.category]));for(const r of rr){byForm.set(r.form_id,(byForm.get(r.form_id)||0)+1);const cat=categoryByForm.get(r.form_id);if(cat)byCategory.set(cat,(byCategory.get(cat)||0)+1)}
 const trio=E('div','a-overview-trio a-span');if(profile.role!=='super_admin')trio.classList.add('a-overview-pair');
 const forms=scope.map(f=>({label:f.title,value:byForm.get(f.id)||0})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label)),cats=[...new Set(scope.map(f=>f.category))].map(c=>({label:c,value:byCategory.get(c)||0}));
 const donut=chart(qzT('Kategori form'),qzT('Jumlah respons'),cats,'donut');donut.classList.add('a-overview-category');const creator=profile.role==='super_admin'?creatorPanel(rr):null;trio.append(donut,overviewResponsePanel(forms,creator));if(creator)trio.append(creator);return trio
}
function bentoRow(panels,weights){const row=E('div','a-bento-row a-span a-bento-'+panels.length);row.style.setProperty('--a-bento-columns',weights.map(w=>'minmax(0,'+w+'fr)').join(' '));row.append(...panels);return row}
function attentionPanel(rr){const m=M.metrics(rr);if(!m.pending&&!m.cert)return null;const p=panel(qzT('Perlu perhatian'),qzT('Review dan sertifikat'));p.classList.add('a-attention-panel');const list=E('div','a-attention-list');if(m.pending){const a=E('div','a-attention-item'),i=E('span','a-attention-icon a-attention-review'),d=E('div','a-attention-text');i.append(svgIcon('review'));d.append(E('strong','',qzT('Review uraian')),E('span','quiet',M.fmt(m.pending)+qzT(' respons menunggu penilaian')));const href=new URL(urls('results',selected?.id),location.href);href.searchParams.set('review','pending_review');a.append(i,d,link('Review',href.href));list.append(a)}if(m.cert){const a=E('div','a-attention-item'),i=E('span','a-attention-icon a-attention-cert'),d=E('div','a-attention-text');i.append(svgIcon('award'));d.append(E('strong','',qzT('Sertifikat aktif')),E('span','quiet',qzT('Tidak termasuk dicabut')));a.append(i,d,E('strong','a-attention-number',M.fmt(m.cert)));list.append(a)}p.append(list);return p}
function surveyControls(){
 const controls=E('div','a-actions a-survey-controls');
 if(config.outlet){
  const s=select([['responses',qzT('Jumlah respons')],['outlet',qzT('Outlet unik')]],metric);s.setAttribute('aria-label',qzT('Metrik survei'));s.onchange=()=>{metric=s.value;render()};controls.append(s)
 }else{
  controls.append(E('p','quiet a-survey-metric',qzT('Metrik: Jumlah respons')))
 }
 const actions=E('div','a-survey-actions');actions.append(btn(qzT('Buka hasil'),()=>location.href=urls('results',selected.id),true),btn(qzT('Atur dimensi'),configure));controls.append(actions);return controls
}
function surveyPanels(rr){
 const dims=config.dimensions||[],p=panel('Smart Survey Analytics',dims.length?qzT('Klik grafik untuk memfilter seluruh dashboard.'):qzT('Pilih dimensi untuk menampilkan grafik sesuai kebutuhan survei.'));
 p.append(surveyControls());
 if(dims.some(d=>questions.find(q=>q.id===d.id)?.type==='checkbox'))p.append(E('p','quiet',qzT('Kategori multi-jawaban dapat tumpang tindih.')));
 const panels=[bentoRow([trend(rr),p],[2,1])];
 if(dims.length)panels.push(bentoRow(dims.map(d=>chart(titleFor(d.id),metric==='outlet'?qzT('Outlet unik per kategori'):qzT('Jumlah respons'),M.group(rr,d.id,config,metric),d.chart,d.id,M.count(rr,config,metric))),dims.map(d=>d.chart==='donut'?1:2)));
 if(config.geo)panels.push(mapPanel(rr));return panels
}
function render(){stopOverviewFit();if(map){map.remove();map=null}const root=$('a-content');root.replaceChildren();if(!scope.length){root.append(workspaceEmpty(forms.length?'filtered':'new'));if(isDash&&profile?.role==='super_admin')root.append(creatorPanel([]));return}const rr=M.filtered(rows,cross);if(isDash){root.append(kpis(rr));const grid=E('div','a-grid a-bento-grid');if(selected?.mode==='survey'){grid.append(...surveyPanels(rr))} else if(selected?.mode==='quiz'){const attention=attentionPanel(rr);grid.append(bentoRow(attention?[trend(rr),attention]:[trend(rr)],attention?[2,1]:[1]));const m=M.metrics(rr),passed=rr.filter(r=>r.passed===true&&r.review_status==='graded').length;grid.append(bentoRow([chart(qzT('Distribusi kelulusan'),qzT('Status respons kuis'),[{label:qzT('Lulus'),value:passed},{label:qzT('Tidak lulus'),value:m.graded-passed},{label:qzT('Menunggu review'),value:m.pending}],'donut'),chart(qzT('Distribusi nilai'),qzT('Persentase nilai final'),Array.from({length:5},(_,i)=>({label:i===4?'80–100':(i*20)+'–'+(i*20+19.99),value:rr.filter(r=>r.review_status==='graded'&&Math.min(4,Math.floor(Number(r.percentage)/20))===i).length}))),rank(rr)],[1,2,1]));const qa=panel(qzT('Analisis soal'),qzT('Jawaban benar otomatis; uraian menggunakan poin review.'));const scoredQuestions=questions.filter(x=>Number(x.points)>0);if(!scoredQuestions.length)empty(qa,qzT('Form ini belum memiliki soal berpoin.'),qzT('Belum ada soal bernilai'),'forms');else if(!m.graded)empty(qa,qzT('Analisis soal muncul setelah tersedia nilai final pada filter ini.'),qzT('Belum ada nilai final'),'grade');else for(const q of scoredQuestions){const n=rr.filter(r=>r.review_status==='graded').length;const val=q.type==='essay'?rr.filter(r=>r.review_status==='graded').reduce((a,r)=>a+Number(r.manual_scores?.[q.id]||0),0)/(n*Number(q.points)||1)*100:rr.filter(r=>r.review_status==='graded'&&M.correct(q,r,keys[q.id])).length/(n||1)*100;const row=E('div','a-chart-row');const tr=E('div','a-track'),fill=E('div','a-fill');fill.style.width=val+'%';tr.append(fill);row.append(E('span','',q.prompt),tr,E('span','a-value',n?M.fmt(val)+'%':'—'));qa.append(row)}qa.classList.add('a-span');grid.append(qa)}
 else {const attention=attentionPanel(rr);grid.append(bentoRow(attention?[trend(rr),attention]:[trend(rr)],attention?[2,1]:[1]),overviewPanels(rr),formList(rr))}
 root.append(grid)}else if(selected?.mode==='quiz'){root.append(kpis(rr),rank(rr))}
 if(Object.keys(cross).length){const chips=E('div','a-chips');for(const [id,v] of Object.entries(cross)){const b=E('button','a-chip',titleFor(id)+': '+v+' ×');b.onclick=()=>{delete cross[id];render()};chips.append(b)}chips.append(btn(qzT('Hapus filter grafik'),()=>{cross={};render()}));root.append(chips)}
 root.append(tablePanel(rr));
}
function responseAction(r){
 const pending=r.review_status==='pending_review',label=pending?(isDash?qzT('Review di Hasil'):qzT('Review respons')):qzT('Detail respons');
 const a=pending&&isDash?link('',urls('results',r.form_id,r.id)):btn('',()=>detail(r));
 a.classList.add('a-response-action-btn',pending?'a-response-review':'a-response-detail');
 a.title=label;a.setAttribute('aria-label',label+' – '+name(r));a.append(svgIcon(pending?'review':'eye'));return a
}
function isSurveyResponseScope(){return selected?.mode==='survey'||(scope.length>0&&scope.every(f=>f.mode==='survey'))}
const responseColumns=['person','form','time','score','status','action'];
function tablePanel(rr){const surveyOnly=isSurveyResponseScope();if(surveyOnly)reviewFilter='';const columns=responseColumns.filter(c=>!surveyOnly||c!=='score');const p=panel(isDash?qzT('Respons terbaru'):qzT('Daftar respons'),qzT('Tanggal dan jam dalam WIB.'));const actions=E('div','a-actions a-response-actions'+(isDash?' a-response-actions-dashboard':'')+(surveyOnly?' a-survey-response-actions':'')),inp=E('input','a-search');inp.placeholder=qzT('Cari nama, form, ID…');inp.value=search;inp.setAttribute('aria-label',qzT('Cari nama, form atau ID'));const s=select([['',qzT('Semua penilaian')],['graded',qzT('Dinilai')],['pending_review',qzT('Menunggu review')],['not_scored',qzT('Survei')]],reviewFilter);s.setAttribute('aria-label',qzT('Filter penilaian'));const subset=()=>rr.filter(r=>(surveyOnly||!reviewFilter||r.review_status===reviewFilter)&&(!search||M.norm([name(r),r.raw_name_input,r.participant?.external_id,formName(r.form_id),JSON.stringify(r.answers)].join(' ')).includes(M.norm(search))));
 const tbl=E('div','a-table a-response-table'+(surveyOnly?' a-survey-response-table':'')),pager=E('div','a-pager a-response-pager');function update(){const matches=subset(),size=isDash?6:10;page=Math.max(0,Math.min(page,Math.ceil(matches.length/size)-1));tbl.replaceChildren();pager.replaceChildren();if(!matches.length){empty(tbl,qzT('Coba ubah filter atau kata pencarian.'),qzT('Belum ada respons'),'forms');return}const t=E('table'),head=E('thead'),tr=E('tr');const labels={person:qzT('Peserta'),form:'Form',time:qzT('Diterima (WIB)'),score:qzT('Nilai'),status:'Status',action:qzT('Aksi')};columns.forEach(c=>{const th=E('th','a-response-'+c,labels[c]);th.setAttribute('scope','col');tr.append(th)});head.append(tr);const body=E('tbody');for(const r of matches.slice(page*size,(page+1)*size)){const tr=E('tr');const values={person:name(r),form:formName(r.form_id),time:M.dateTime(r.submitted_at),score:r.review_status==='graded'?M.fmt(r.score)+' / '+M.fmt(r.max_score):'—',status:r.review_status==='pending_review'?qzT('Menunggu review'):r.review_status==='not_scored'?qzT('Survei'):r.passed?qzT('Lulus'):qzT('Tidak lulus')};columns.filter(c=>c!=='action').forEach(c=>tr.append(E('td','a-response-'+c,values[c])));const td=E('td','a-response-action');td.append(responseAction(r));tr.append(td);body.append(tr)}t.append(head,body);tbl.append(t);const count=E('div','a-response-page-info');count.append(E('strong','',M.fmt(matches.length)+qzT(' respons')),E('span','quiet',qzT('Halaman ')+(page+1)+' / '+Math.ceil(matches.length/size)));if(matches.length>size){const prev=btn('',()=>{page--;update()}),next=btn('',()=>{page++;update()});prev.append(svgIcon('left'));next.append(svgIcon('right'));prev.title=qzT('Sebelumnya');next.title=qzT('Berikutnya');prev.setAttribute('aria-label',qzT('Halaman sebelumnya'));next.setAttribute('aria-label',qzT('Halaman berikutnya'));prev.disabled=page===0;next.disabled=(page+1)*size>=matches.length;pager.append(prev,count,next)}else pager.append(count)}
 inp.oninput=()=>{search=inp.value;page=0;update()};s.onchange=()=>{reviewFilter=s.value;page=0;update()};actions.append(inp);if(!surveyOnly)actions.append(s);if(!isDash)actions.append(exportBtn('csv',()=>exportRows(subset(),'csv')),exportBtn('xlsx',()=>exportRows(subset(),'xlsx')),btn(qzT('Gabung peserta'),()=>merge(rr)));if(isDash)actions.append(link(qzT('Halaman Hasil'),urls('results',selected?.id)));p.append(actions,tbl,pager);update();return p}
async function detail(r){const content=[E('p','quiet',name(r)+' · '+formName(r.form_id)+' · '+M.dateTime(r.submitted_at)+' WIB')];try{const qs=selected?.id===r.form_id?questions:await D.all(()=>db.from('questions').select('id,prompt,type,points,position').eq('form_id',r.form_id).order('position').order('id'));const scores={};let media=[];if(qs.some(q=>['photo','file'].includes(q.type))){const {data,error}=await db.rpc('quizku_result_media',{p_submission:r.id});if(error)throw error;media=data||[]}
 for(const q of qs){const area=E('div','a-answer');area.append(E('strong','',q.prompt),E('p','',q.type==='photo'||q.type==='file'?qzT('Lampiran: ')+(media.filter(m=>m.question_id===q.id).length):M.answer(r.answers?.[q.id])));for(const m of (isDash?[]:media.filter(m=>m.question_id===q.id))){area.append(btn(qzT('Unduh ')+m.filename,async()=>{try{const {data,error}=await db.storage.from(m.bucket).download(m.object_name);if(error)throw error;X.download(data,m.filename==='Foto'?'foto-'+m.id+'.'+(data.type.split('/')[1]||'jpg'):m.filename)}catch(e){toast(err(e),'error')}}))}if(q.type==='essay'&&Number(q.points)>0){if(!isDash&&r.review_status==='pending_review'){const label=E('label','',qzT('Poin (0–')+q.points+')'),input=E('input');input.type='number';input.min='0';input.max=q.points;input.step='.01';input.required=true;input.placeholder='0 – '+q.points;input.addEventListener('input',()=>{input.removeAttribute('aria-invalid');const note=$('a-dialog-notice');if(note.dataset.type==='error'){note.hidden=true;note.replaceChildren()}});label.append(input);area.append(label);scores[q.id]=input}else if(r.manual_scores?.[q.id]!=null)area.append(E('p','quiet',qzT('Poin review: ')+r.manual_scores[q.id]+' / '+q.points))}content.push(area)}
 if(isDash&&media.length)content.push(link(qzT('Akses lampiran di Hasil'),urls('results',r.form_id,r.id)));
 if(isDash&&r.review_status==='pending_review')content.push(link(qzT('Review di Hasil'),urls('results',r.form_id,r.id)));
 if(!isDash&&r.review_status==='pending_review'){const b=btn(qzT('Finalisasi nilai'),async()=>{const obj={};for(const [id,input] of Object.entries(scores)){if(input.value===''||!input.checkValidity()){input.setAttribute('aria-invalid','true');input.focus();toast(qzT('Isi nilai uraian antara ')+input.min+' dan '+input.max+' poin.','error');return}obj[id]=Number(input.value)}b.disabled=true;try{const {error}=await db.rpc('quizku_review_submission',{p_submission:r.id,p_scores:obj});if(error)throw error;$('a-dialog').close();toast(qzT('Nilai final tersimpan'));await refresh()}catch(e){toast(err(e),'error')}finally{b.disabled=false}},true);content.push(E('p','quiet',qzT('Finalisasi tidak dapat diulang. Nilai sertifikat mengikuti hasil final.')),b)}
 if(r.certificate?.code)content.push(link(qzT('Verifikasi sertifikat'),'verify.html?code='+encodeURIComponent(r.certificate.code)));showDialog(qzT('Detail respons'),content)
 }catch(e){toast(err(e),'error')}}
function merge(rr){const people=[...new Map(rr.map(r=>[r.participant_id,{id:r.participant_id,owner:r.owner_id,label:name(r)+' · '+(r.participant?.external_id||r.participant?.email||r.participant_id.slice(0,8))}])).values()];const a=select([['',qzT('Pilih sumber')],...people.map(p=>[p.id,p.label])]),b=select([['',qzT('Pilih target')],...people.map(p=>[p.id,p.label])]);const l1=E('label','',qzT('Peserta sumber (dipindahkan)')),l2=E('label','',qzT('Peserta target (dipertahankan)'));l1.append(a);l2.append(b);const check=E('input');check.type='checkbox';const confirm=E('label','',qzT('Saya yakin kedua identitas adalah orang yang sama.'));confirm.prepend(check);const action=btn(qzT('Gabungkan'),async()=>{if(!a.value||!b.value||a.value===b.value||!check.checked){toast(qzT('Pilih identitas berbeda dan konfirmasi.'),'error');return}action.disabled=true;try{const {error}=await db.rpc('quizku_merge_participants',{p_source:a.value,p_target:b.value});if(error)throw error;$('a-dialog').close();toast(qzT('Peserta digabung'));await refresh()}catch(e){toast(err(e),'error')}finally{action.disabled=false}},true);showDialog(qzT('Gabung peserta'),[E('p','quiet',qzT('Semua respons sumber dipindahkan ke target. Nama asli respons dan sertifikat terbit tetap dipertahankan. Konflik email/ID dan sesi aktif ditolak.')),l1,l2,confirm,action])}
function exportRows(rr,format){if(isDash)return;if(!rr.length){toast(qzT('Tidak ada respons untuk diekspor.'),'error');return}const header=['ID respons','Form','Kreator','Nama asli','Nama peserta','ID peserta','Email','ID eksternal','Mulai (WIB)','Dikirim (WIB)','Skor','Maksimal','Persentase','Lulus','Status','Kode sertifikat'];const qs=selected?questions:[];const cols=qs.flatMap(q=>q.type==='location'?[q.prompt+' Latitude',q.prompt+' Longitude',q.prompt+' Akurasi (m)',q.prompt+' Waktu tangkap (WIB)']:[q.prompt,...(q.type==='essay'&&Number(q.points)>0?[q.prompt+' Poin review']:[])]);const data=[header.concat(selected?cols:['Jawaban JSON']),...rr.map(r=>[r.id,formName(r.form_id),ownerName(r.owner_id),r.raw_name_input,name(r),r.participant_id,r.participant?.email||'',r.participant?.external_id||'',M.dateTime(r.started_at),M.dateTime(r.submitted_at),r.score==null?'':Number(r.score),r.max_score==null?'':Number(r.max_score),r.percentage==null?'':Number(r.percentage),r.passed==null?'':r.passed?'Ya':'Tidak',r.review_status,r.certificate?.code||'',...(selected?qs.flatMap(q=>{const v=r.answers?.[q.id];return q.type==='location'?[v?.latitude??'',v?.longitude??'',v?.accuracy_m??'',v?.captured_at?M.dateTime(v.captured_at):'']:[M.answer(v),...(q.type==='essay'&&Number(q.points)>0?[r.manual_scores?.[q.id]??'']:[])]}):[JSON.stringify(r.answers)])])];const blob=format==='csv'?new Blob([X.csv(data)],{type:'text/csv;charset=utf-8'}):X.xlsx(data);X.download(blob,'QuizKu-respons-'+M.day(new Date())+'.'+format)}
const libs={};function loadScript(url){if(!libs[url])libs[url]=new Promise((resolve,reject)=>{const s=E('script');s.src=url;s.onload=resolve;s.onerror=()=>{delete libs[url];reject(Error(qzT('CDN peta tidak dapat dimuat')))};document.head.append(s)});return libs[url]}
async function loadMap(div,points){try{await loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');if(!div.isConnected)return;const L=window.L;div.replaceChildren();map=L.map(div,{scrollWheelZoom:false});L.tileLayer(window.QUIZKU_CONFIG?.analyticsTileUrl||'https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:window.QUIZKU_CONFIG?.analyticsTileAttribution||'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);const coords=points.map(r=>{const v=r.answers[config.geo];return [v.latitude,v.longitude]});if(!coords.length){map.setView([0,0],2);return}map.fitBounds(coords,{padding:[25,25],maxZoom:16});let layer=map;
 if(mapMode==='cluster'){try{await loadScript('https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js');if(!div.isConnected)return;layer=L.markerClusterGroup({iconCreateFunction:c=>L.divIcon({className:'a-cluster',html:'<span>'+c.getChildCount()+'</span>',iconSize:[42,42]})});map.addLayer(layer)}catch(e){toast(qzT('Cluster tidak tersedia; menampilkan titik.'),'error')}}
 if(mapMode==='heat'){try{await loadScript('https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js');if(!div.isConnected)return;L.heatLayer(coords,{radius:25,blur:18,maxZoom:16}).addTo(map);return}catch(e){toast(qzT('Heatmap tidak tersedia; menampilkan titik.'),'error')}}
 points.forEach((r,i)=>{const v=r.answers[config.geo],d=config.dimensions?.[0]?.id,key=d?M.values(r,d)[0]:'',color=COLORS[[...key].reduce((a,c)=>a+c.charCodeAt(0),0)%COLORS.length];const marker=mapMode==='cluster'&&layer!==map?L.marker(coords[i],{icon:L.divIcon({className:'a-pin',html:'<span style="background:'+color+'"></span>',iconSize:[18,18]})}):L.circleMarker(coords[i],{radius:7,color,fillColor:color,fillOpacity:.8,weight:2});const pop=E('div');pop.append(E('strong','',config.outlet&&config.outlet_name?M.answer(r.answers[config.outlet_name]):name(r)),E('p','',M.dateTime(r.submitted_at)+' WIB · ±'+M.fmt(v.accuracy_m)+' m'),E('p','',v.latitude.toFixed(6)+', '+v.longitude.toFixed(6)),link(qzT('Lihat respons'),urls('results',r.form_id,r.id)));marker.bindPopup(pop);layer.addLayer(marker)})
 }catch(e){if(div.isConnected){div.replaceChildren(E('div','a-map-start',qzT('Peta gagal dimuat: ')+err(e)+'. Koordinat tetap tersedia pada daftar di bawah.'))}}}
function mapPanel(rr){const p=panel('Geo Analytics',qzT('Titik lokasi survei · koordinat dari perangkat peserta')),g=M.geo(rr,config,latest);p.classList.add('a-span');const ctrl=E('div','a-map-controls'),s=select([['cluster','Cluster'],['marker',qzT('Titik individual')],['heat','Heatmap']],mapMode);s.setAttribute('aria-label',qzT('Mode peta'));s.onchange=()=>{mapMode=s.value;render()};ctrl.append(s);if(config.outlet){const l=E('label'),c=E('input');c.type='checkbox';c.checked=latest;c.onchange=()=>{latest=c.checked;render()};l.append(c,E('span','',qzT('Lokasi valid terbaru per outlet')));ctrl.append(l)}ctrl.append(E('span','quiet',g.rows.length+qzT(' titik · ')+g.missing+qzT(' respons tanpa lokasi valid')));const mapDiv=E('div','a-map');p.append(ctrl,mapDiv);if(!g.rows.length)mapDiv.append(E('div','a-map-start',qzT('Belum ada koordinat valid.')));else if(!mapLoaded){const start=E('div','a-map-start');start.append(E('p','',qzT('Penyedia basemap eksternal menerima permintaan tile untuk area yang ditampilkan.')),btn(qzT('Muat peta'),()=>{mapLoaded=true;render()},true));mapDiv.append(start)}else setTimeout(()=>loadMap(mapDiv,g.rows),0);
 const details=E('details');details.append(E('summary','',qzT('Daftar koordinat (')+g.rows.length+')'));for(const r of g.rows.slice(0,100)){const v=r.answers[config.geo],line=E('p','quiet',name(r)+' · '+v.latitude+', '+v.longitude+' · ±'+M.fmt(v.accuracy_m)+' m · '+M.dateTime(r.submitted_at));line.append(' ',link(qzT('Detail'),urls('results',r.form_id,r.id)));details.append(line)}if(g.rows.length>100)details.append(E('p','quiet',qzT('100 titik pertama; ekspor seluruh data tersedia di halaman Hasil.')));p.append(details);return p}
$('a-refresh').prepend(svgIcon('refresh'));$('a-apply').onclick=()=>refresh();$('a-refresh').onclick=()=>refresh(true);$('a-reset').onclick=()=>{for(const id of ['owner','category','form','status','from','to'])$('a-'+id).value='';search='';reviewFilter='';initialApplied=true;initialParams=new URLSearchParams();cascade();refresh()};
for(const id of ['owner','category','status'])$('a-'+id).onchange=cascade;
setLoading(true);
document.addEventListener('quizku:ready',e=>{db=e.detail.db;profile=e.detail.profile;firstLoad=true;initialApplied=false;refresh(true)});
})();
