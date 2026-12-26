'use strict';
(() => {
  const U=window.QuizKuUI;
  const refresh=document.getElementById('refresh-dashboard');
  const rows=document.getElementById('recent-forms');
  const empty=document.getElementById('forms-empty');
  const panelError=document.getElementById('dashboard-error');
  const scope=document.getElementById('scope-label');
  let state, inFlight=false, runId=0;
  const fmt=new Intl.NumberFormat('id-ID');
  function make(tag,cls,text) { const el=document.createElement(tag); if(cls)el.className=cls; if(text!==undefined)el.textContent=text;return el; }
  function formRow(form) {
    const row=make('tr');
    const first=make('td'); const title=make('strong','table-title',form.title);
    const sub=make('span','table-sub',form.mode==='survey'?'Survei':'Kuis bernilai'); first.append(title,sub);row.append(first);
    row.append(make('td','',form.category));
    const td=make('td'); const states={draft:['Draft','neutral'],published:['Dipublikasikan','success'],closed:['Ditutup','neutral']};
    const [label,cls]=states[form.status] || ['Tidak diketahui','neutral']; td.append(make('span','status-pill '+cls,label));row.append(td);
    const d=new Date(form.created_at);row.append(make('td','table-date',Number.isFinite(d.getTime())?new Intl.DateTimeFormat('id-ID',{dateStyle:'medium'}).format(d):'—'));
    return row;
  }
  async function count(table, modifier) {
    let q=state.db.from(table).select('id',{head:true,count:'exact'});
    if (modifier) q=modifier(q);
    const response=await q;if(response.error) throw response.error;return response.count ?? 0;
  }
  async function load() {
    if(!state||inFlight)return;
    inFlight=true;const id=++runId;U.busy(refresh,true,'Memuat…');panelError.hidden=true;
    document.getElementById('dashboard-grid').setAttribute('aria-busy','true');
    try {
      const [forms,drafts,responses,certificates,list]=await Promise.all([
        count('forms'),count('forms',q=>q.eq('status','draft')),count('submissions'),count('certificates'),
        state.db.from('forms').select('id,title,category,mode,status,created_at').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(8)
      ]);
      if(list.error) throw list.error;if(id!==runId)return;
      U.text('#metric-forms',fmt.format(forms));U.text('#metric-drafts',fmt.format(drafts));U.text('#metric-responses',fmt.format(responses));U.text('#metric-certificates',fmt.format(certificates));
      rows.replaceChildren(...(list.data||[]).map(formRow));
      empty.hidden=!!list.data?.length;
      document.getElementById('forms-table').hidden=!list.data?.length;
      U.text('#last-sync',new Intl.DateTimeFormat('id-ID',{hour:'2-digit',minute:'2-digit'}).format(new Date()));
    } catch(err) {
      rows.replaceChildren(); empty.hidden=true; document.getElementById('forms-table').hidden=true;
      ['forms','drafts','responses','certificates'].forEach(x=>U.text('#metric-'+x,'—'));
      panelError.hidden=false;U.toast('Data belum dapat dimuat. Coba muat ulang.','error');
    } finally {inFlight=false;U.busy(refresh,false); document.getElementById('dashboard-grid').setAttribute('aria-busy','false');}
  }
  document.addEventListener('quizku:ready',e=>{
    state=e.detail;
    scope.textContent=state.profile.role==='super_admin'?'Seluruh kreator':'Form milik kamu';
    load();
  });
  refresh.addEventListener('click',load);
  document.getElementById('retry-dashboard').addEventListener('click',load);
})();
