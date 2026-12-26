(function(g){
'use strict';
const norm=v=>String(v??'').trim().replace(/\s+/g,' ').toLocaleLowerCase('id-ID');
const day=v=>new Date(v).toLocaleDateString('sv-SE',{timeZone:'Asia/Jakarta'});
const dateTime=v=>v?new Date(v).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}):'—';
const fmt=v=>v==null?'—':Number(v).toLocaleString('id-ID',{maximumFractionDigits:2});
const key=(r,c)=>c.outlet?norm(r.answers?.[c.outlet]):'';
const count=(rows,c,metric)=>metric==='outlet'?new Set(rows.map(r=>key(r,c)).filter(Boolean)).size:rows.length;
const values=(r,id)=>id==='participant'?[r.participant?.canonical_name||r.raw_name_input||'Tanpa nama']:Array.isArray(r.answers?.[id])?r.answers[id].map(String):[String(r.answers?.[id]??'').trim()||'Tidak diisi'];
function group(rows,id,c,metric){const m=new Map();for(const r of rows)for(const v of new Set(values(r,id).map(norm))){const label=values(r,id).find(x=>norm(x)===v)||'Tidak diisi';if(!m.has(v))m.set(v,{key:v,label,rows:[]});m.get(v).rows.push(r)}return [...m.values()].map(x=>({key:x.key,label:x.label,value:count(x.rows,c,metric)})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label));}
const filtered=(rows,filters)=>rows.filter(r=>Object.entries(filters).every(([id,v])=>values(r,id).some(x=>norm(x)===v)));
function metrics(rows){const graded=rows.filter(r=>r.review_status==='graded'&&r.percentage!=null);return {responses:rows.length,unique:new Set(rows.map(r=>r.participant_id)).size,avg:graded.length?graded.reduce((a,r)=>a+Number(r.percentage),0)/graded.length:null,pass:graded.length?graded.filter(r=>r.passed).length/graded.length*100:null,graded:graded.length,pending:rows.filter(r=>r.review_status==='pending_review').length,cert:rows.filter(r=>r.certificate&&!r.certificate.revoked_at).length}}
function leaderboard(rows){const seen=new Set();return rows.filter(r=>r.review_status==='graded'&&r.percentage!=null).sort((a,b)=>Number(b.percentage)-Number(a.percentage)||Number(b.score)-Number(a.score)||new Date(a.submitted_at)-new Date(b.submitted_at)||a.id.localeCompare(b.id)).filter(r=>{if(seen.has(r.participant_id))return false;seen.add(r.participant_id);return true})}
function geo(rows,c,latest){let valid=rows.filter(r=>{const v=r.answers?.[c.geo];return v&&typeof v.latitude==='number'&&typeof v.longitude==='number'&&Math.abs(v.latitude)<=90&&Math.abs(v.longitude)<=180&&Number.isFinite(v.accuracy_m)&&v.accuracy_m>=0});const total=valid.length;if(latest&&c.outlet){const seen=new Set();valid=valid.sort((a,b)=>new Date(b.submitted_at)-new Date(a.submitted_at)).filter(r=>{const k=key(r,c);if(!k||seen.has(k))return false;seen.add(k);return true})}return {rows:valid,total,missing:rows.length-total}}
function answer(v){return v==null?'—':Array.isArray(v)?v.join('; '):typeof v==='object'?JSON.stringify(v):String(v)}
function correct(q,r,k){const a=r.answers?.[q.id];if(a==null||k==null)return false;if(q.type==='checkbox')return Array.isArray(a)&&Array.isArray(k)&&a.length===k.length&&a.every(x=>k.includes(x));if(q.type==='short_text')return (Array.isArray(k)?k:[k]).some(x=>String(x).trim().toLowerCase()===String(a).trim().toLowerCase());return a===k}
// Same persisted RPC shape as Tahap 7. Only valid question IDs/types may render.
const dimensionTypes=['single','dropdown','checkbox','rating','short_text'],identityTypes=['single','dropdown','short_text'],chartTypes=['bar','donut','ranking'];
function normalizeConfig(q,raw){
 const fields=new Map(q.map(x=>[x.id,x]));
 const valid=(id,types)=>typeof id==='string'&&types.includes(fields.get(id)?.type);
 const safe=raw&&typeof raw==='object'?raw:{},seen=new Set(),dimensions=[];
 for(const d of Array.isArray(safe.dimensions)?safe.dimensions:[]){
  if(!d||!(d.id==='participant'||valid(d.id,dimensionTypes))||!chartTypes.includes(d.chart)||seen.has(d.id))continue;
  seen.add(d.id);dimensions.push({id:d.id,chart:d.chart});if(dimensions.length===3)break;
 }
 return {outlet:valid(safe.outlet,identityTypes)?safe.outlet:'',outlet_name:valid(safe.outlet_name,identityTypes)?safe.outlet_name:'',geo:valid(safe.geo,['location'])?safe.geo:'',salesman:safe.salesman==='participant'||valid(safe.salesman,identityTypes)?safe.salesman:'',dimensions};
}
function defaults(q){
 const cats=q.filter(x=>dimensionTypes.includes(x.type)),identity=q.filter(x=>identityTypes.includes(x.type));
 const find=(list,re)=>list.find(x=>re.test(String(x.prompt)))?.id;
 // A real outlet-ID mapping is the opt-in signal for legacy RTM defaults, not
 // broad words such as "cabang" or "sales" in a general assessment.
 const outlet=find(identity,/(?:kode|id|nomor)\s+outlet\b/i)||'';
 const geo=q.find(x=>x.type==='location')?.id||'';
 if(outlet){
  const ids=[find(cats,/depo|cabang/i),find(cats,/channel|chanel|kanal/i),find(cats,/salesman|sales\b/i)||'participant'].filter(Boolean);
  for(const x of cats)if(ids.length<3&&!ids.includes(x.id))ids.push(x.id);
  return normalizeConfig(q,{outlet,outlet_name:find(identity,/nama outlet/i)||'',geo,dimensions:[...new Set(ids)].slice(0,3).map((id,i)=>({id,chart:chartTypes[i]}))});
 }
 // Prefer structured questions. Never automatically chart free-text or names.
 const structured=cats.filter(x=>x.type!=='short_text');
 return normalizeConfig(q,{geo,dimensions:structured.slice(0,3).map((x,i)=>({id:x.id,chart:chartTypes[i]}))});
}
// Bar charts use natural category order (e.g. 1, 2, 10), independent of volume.
const natural=new Intl.Collator('id',{numeric:true,sensitivity:'base'});
function orderedCategories(items){return items.slice().sort((a,b)=>natural.compare(String(a.label),String(b.label))||String(a.label).localeCompare(String(b.label),'id'))}
// Competition ranking: tied values share a rank; subsequent positions skip ties.
// Rank the entire dataset before slicing pages, without mutating group results.
function rankedCategories(items){const sorted=orderedCategories(items).sort((a,b)=>Number(b.value)-Number(a.value));let rank=0;return sorted.map((x,i)=>{if(i===0||Number(x.value)!==Number(sorted[i-1].value))rank=i+1;return {...x,rank}})}
const api={norm,day,dateTime,fmt,key,count,values,group,filtered,metrics,leaderboard,geo,answer,correct,defaults,normalizeConfig,orderedCategories,rankedCategories};if(typeof module!=='undefined')module.exports=api;else g.QZAnalytics=api;
})(globalThis);
