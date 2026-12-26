
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;
(function(g){
'use strict';
const LIMIT=10000;
async function all(query,cap=LIMIT){let out=[];for(let i=0;;i+=500){const {data,error}=await query().range(i,i+499);if(error)throw error;out.push(...data);if(out.length>cap)throw Error(qzT('Data melebihi batas ')+cap+qzT(' baris. Persempit filter tanggal atau form.'));if(data.length<500)return out}}
async function byIds(db,table,field,ids,cols='*'){const out=[];for(let i=0;i<ids.length;i+=50){out.push(...await all(()=>db.from(table).select(cols).in(field,ids.slice(i,i+50)).order('id')));if(out.length>LIMIT)throw Error(qzT('Persempit filter.'))}return out}
async function load(db,forms,from,to){
 let rows=[];const ids=forms.map(f=>f.id);
 for(let i=0;i<ids.length;i+=50){const batch=ids.slice(i,i+50);rows.push(...await all(()=>{let q=db.from('submissions').select('*').in('form_id',batch).order('id');if(from)q=q.gte('submitted_at',from+'T00:00:00+07:00');if(to)q=q.lte('submitted_at',to+'T23:59:59.999999+07:00');return q}));if(rows.length>LIMIT)throw Error(qzT('Lebih dari 10.000 respons; persempit periode/form.'))}
 const [people,certs]=await Promise.all([byIds(db,'participants','id',[...new Set(rows.map(r=>r.participant_id))]),byIds(db,'certificates','submission_id',rows.map(r=>r.id),'id,submission_id,code,revoked_at')]);const pm=new Map(people.map(x=>[x.id,x])),cm=new Map(certs.map(x=>[x.submission_id,x]));return rows.map(r=>({...r,participant:pm.get(r.participant_id),certificate:cm.get(r.id)})).sort((a,b)=>new Date(b.submitted_at)-new Date(a.submitted_at));
}
g.QZData={all,byIds,load};
})(globalThis);
