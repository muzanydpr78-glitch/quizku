'use strict';
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;

(() => {
 const W=2400,H=1697;
 const templates={
  minimalist_clean:{name:'Aurora Glass',ink:'#122238',accent:'#2563eb',soft:'#e8effb',paper:'#ffffff'},
  executive_blue:{name:'Executive Blue',ink:'#112344',accent:'#1d4ed8',soft:'#dce9ff',paper:'#f8fbff'},
  modern_badge:{name:'Modern Badge',ink:'#103044',accent:'#087e9f',soft:'#dff4f7',paper:'#ffffff'}
 };
 const formatPercent=n=>Number(n).toLocaleString('id-ID',{maximumFractionDigits:2})+'%'; // Legacy V1 only
 const formatFinalScore=n=>n==null||n===''||!Number.isFinite(Number(n))?'—':Number(n).toLocaleString('id-ID',{maximumFractionDigits:2});
 const scoreScale='Skala 0–100';
 const date=v=>v?new Date(v).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}):'Setelah penerbitan';
 const code=v=>String(v||'').trim().toUpperCase();
 const validCode=v=>/^QZ-2026-[A-Z0-9]{4}(?:-[A-Z0-9]{4}){3}$/.test(code(v));
 const font=(n,w=500,display=false)=>Math.round(w/100)*100+' '+n+'px '+(display?'"Plus Jakarta Sans",':'')+'Inter, Arial, sans-serif';
 function line(ctx,x1,y1,x2,y2,color,width=3){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 function rect(ctx,x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
 function path(ctx,points,color){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();ctx.fillStyle=color;ctx.fill()}
 function ring(ctx,x,y,r,color,width){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
 function text(ctx,s,x,y,size,color,weight=500,align='center',display=false){ctx.font=font(size,weight,display);ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(s),x,y)}
 // Measure and wrap; break very long unspaced names rather than clip. Gracefully fit up to 150 chars.
 function wrap(ctx,s,width){
  const words=String(s).trim().split(/\s+/u),lines=[];let current='';
  for(const word of words){
   if(ctx.measureText(current?current+' '+word:word).width<=width){current=current?current+' '+word:word;continue}
   if(current){lines.push(current);current=''}
   for(const ch of Array.from(word)){if(current&&ctx.measureText(current+ch).width>width){lines.push(current);current=''}current+=ch}
  }
  if(current)lines.push(current);return lines;
 }
 function fit(ctx,s,width,maxSize,minSize,maxLines,weight=700,display=true){
  let size=maxSize,lines=[];
  for(;size>=minSize;size-=2){ctx.font=font(size,weight,display);lines=wrap(ctx,s,width);if(lines.length<=maxLines)return {size,lines}}
  // Extremely long input: fit all lines within the caller's fixed text area, not ellipsis.
  size=minSize;
  while(size>16){ctx.font=font(size,weight,display);lines=wrap(ctx,s,width);if(lines.length<=maxLines)break;size-=2}
  return {size,lines:lines.slice(0,maxLines)};
 }
 function block(ctx,s,y,width,max,min,maxLines,color,weight=700,display=true){
  let b=fit(ctx,s,width,max,min,maxLines,weight,display);const limit=y===700?205:145;while(b.size*b.lines.length*1.15>limit&&b.size>18)b=fit(ctx,s,width,b.size-2,Math.min(min,b.size-2),maxLines,weight,display);const lh=b.size*1.15;
  b.lines.forEach((v,i)=>text(ctx,v,W/2,y+(i-(b.lines.length-1)/2)*lh,b.size,color,weight,'center',display));
 }
 function seal(ctx,x,y,r,accent,paper){
  ctx.fillStyle=accent;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  ring(ctx,x,y,r-12,paper,3);line(ctx,x-r*.38,y,x-r*.08,y+r*.27,paper,12);line(ctx,x-r*.08,y+r*.27,x+r*.42,y-r*.3,paper,12);
 }
 function rounded(c,x,y,w,h,r,fill,stroke=null,sw=2){
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}
 }
 function gradient(c,x,y,x2,y2,stops){const g=c.createLinearGradient(x,y,x2,y2);for(const [p,v] of stops)g.addColorStop(p,v);return g}
 function glow(c,x,y,r,center){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,center);g.addColorStop(1,'rgba(255,255,255,0)');rect(c,0,0,W,H,g)}
 function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function fitted(c,s,x,y,width,height,max,min,lines,color,weight=700,align='center'){
  let size=max,rows=[];
  for(;size>=min;size-=2){c.font=font(size,weight,true);rows=wrap(c,s,width);if(rows.length<=lines&&rows.length*size*1.14<=height)break}
  if(size<min){size=min;while(size>8){c.font=font(size,weight,true);rows=wrap(c,s,width);if(rows.length*size*1.14<=height)break;size-=2}}
  rows.forEach((v,i)=>text(c,v,x,y+(i-(rows.length-1)/2)*size*1.14,size,color,weight,align,true));
 }
 function emblem(c,x,y,r,base,ink,outline){
  // Original faceted medal artwork. Check mark is decoration, not a cryptographic seal.
  c.save();c.translate(x,y);
  for(let i=0;i<24;i++){const a=i*Math.PI/12,rr=r+18;line(c,Math.cos(a)*rr,Math.sin(a)*rr,Math.cos(a)*(rr+9),Math.sin(a)*(rr+9),outline,3)}
  dot(c,0,0,r,base);ring(c,0,0,r-7,outline,3);ring(c,0,0,r-21,outline,1.5);
  c.lineCap='round';line(c,-r*.36,0,-r*.08,r*.27,ink,10);line(c,-r*.08,r*.27,r*.42,-r*.36,ink,10);
  c.restore()
 }
 function scoreCard(c,x,y,w,h,data,t){
  rounded(c,x,y,w,h,25,t.tile,t.border,2);
  text(c,'NILAI AKHIR',x+32,y+37,24,t.muted,650,'left',true);
  text(c,formatFinalScore(data.percentage),x+32,y+92,64,t.accent,800,'left',true);
  fitted(c,scoreScale,x+32,y+h-29,w-62,42,28,18,1,t.ink,600,'left');
 }
 function meta(c,x,y,w,label,value,t){
  text(c,label,x,y,27,t.muted,600,'left',true);
  fitted(c,value,x,y+66,w,92,43,20,2,t.ink,700,'left');
 }
 function footer(c,x,y,w,data,t){
  line(c,x,y,x+w,y,t.border,2);
  text(c,'KODE VERIFIKASI',x,y+44,24,t.muted,700,'left',true);
  fitted(c,data.code||'Kode tersedia setelah konfirmasi',x,y+91,w*.66,55,37,22,1,t.accent,750,'left');
  text(c,'© 2026 QuizKu',x+w,y+51,26,t.muted,600,'right');
  text(c,'Verifikasi melalui QuizKu',x+w,y+89,26,t.muted,500,'right');
 }
 function watermark(c,data,sample,ink){
  if(sample||!data.code){
   // Clearly mark a sample without covering the participant name.
   c.save();c.translate(W/2,H/2);c.rotate(-.16);c.globalAlpha=.12;text(c,'PRATINJAU',0,0,205,ink,800,'center',true);c.restore();
   rounded(c,W/2-225,1597,450,52,22,'rgba(15,23,42,.88)');
   text(c,'PRATINJAU · BUKAN SERTIFIKAT TERBIT',W/2,1623,21,'#ffffff',700,'center',true);
  }
 }
 function glassV2(c,d,sample){
  const t={ink:'#102b50',muted:'#3d5579',accent:'#195ad5',border:'#92b2df',tile:'rgba(255,255,255,.57)'};
  rect(c,0,0,W,H,gradient(c,0,0,W,H,[[0,'#193abb'],[.38,'#648cf3'],[.72,'#92dbea'],[1,'#4456c7']]));
  glow(c,330,230,1060,'rgba(140,208,255,.95)');glow(c,1990,280,1030,'rgba(208,173,255,.88)');
  glow(c,2060,1490,950,'rgba(88,244,232,.92)');glow(c,350,1500,900,'rgba(33,58,184,.93)');
  // Translucent overlapping glass orbits outside the main panel create depth.
  c.save();c.translate(210,400);c.rotate(-.40);
  rounded(c,-440,-240,850,480,210,gradient(c,-440,-240,410,240,[[0,'rgba(255,255,255,.33)'],[1,'rgba(255,255,255,.03)']]),'rgba(255,255,255,.55)',4);c.restore();
  c.save();c.translate(2200,1300);c.rotate(-.40);
  rounded(c,-500,-240,900,480,220,gradient(c,-500,-240,400,240,[[0,'rgba(255,255,255,.35)'],[1,'rgba(255,255,255,.06)']]),'rgba(255,255,255,.55)',4);c.restore();
  c.shadowColor='rgba(17,42,108,.22)';c.shadowBlur=65;c.shadowOffsetY=20;
  rounded(c,132,104,2136,1489,65,gradient(c,130,104,2268,1593,[[0,'rgba(255,255,255,.88)'],[.48,'rgba(248,251,255,.76)'],[1,'rgba(236,248,255,.84)']]),'rgba(255,255,255,.94)',5);
  c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  rounded(c,157,129,2086,1439,47,null,'rgba(255,255,255,.66)',2);
  text(c,'QuizKu',225,220,53,t.ink,800,'left',true);
  text(c,'SERTIFIKAT DIGITAL',2170,220,27,t.muted,700,'right',true);
  line(c,225,271,2170,271,'rgba(104,142,199,.42)',2);
  emblem(c,1200,388,77,gradient(c,1120,310,1280,470,[[0,'#f8fbff'],[1,'#b0c6ff']]),'#2563eb','#7098e0');
  text(c,'Sertifikat Kelulusan',1200,533,94,t.ink,800,'center',true);
  text(c,'Diberikan kepada',1200,639,34,t.muted,500);
  fitted(c,d.name,1200,770,1815,199,119,30,3,t.ink,800);
  text(c,'Atas keberhasilan menyelesaikan kuis',1200,908,34,t.muted,500);
  fitted(c,d.title,1200,1002,1740,135,76,28,3,t.ink,650);
  scoreCard(c,225,1110,440,170,d,t);
  meta(c,755,1143,600,'TANGGAL TERBIT (WIB)',date(d.issued_at),t);
  meta(c,1515,1143,650,'PENERBIT',d.issuer||'QuizKu',t);
  text(c,'Diterbitkan secara digital melalui QuizKu',1200,1360,32,t.muted,550);
  footer(c,225,1410,1945,d,t);
  watermark(c,d,sample,t.ink)
 }
 function executiveV2(c,d,sample){
  const t={ink:'#142744',muted:'#536377',accent:'#214D87',border:'#c6cbd0',tile:'#f1f4f8'};
  rect(c,0,0,W,H,'#f9f8f3');
  rect(c,0,0,580,H,gradient(c,0,0,580,H,[[0,'#0a1e3c'],[.55,'#173e6e'],[1,'#102b50']]));
  rect(c,580,0,11,H,'#ad8e55');
  // Fine guilloche-inspired lines are decorative; no official seal or fake signature.
  c.save();c.beginPath();c.rect(0,0,580,H);c.clip();
  for(let i=0;i<18;i++){ring(c,55,1440,100+i*38,'rgba(228,234,243,.12)',2);ring(c,570,125,60+i*34,'rgba(228,234,243,.1)',2)}
  c.restore();
  text(c,'QuizKu',78,150,51,'#ffffff',800,'left',true);
  line(c,78,215,500,215,'rgba(218,194,146,.63)',3);
  emblem(c,290,500,115,gradient(c,175,385,405,615,[[0,'#f4dd9f'],[.55,'#b68b45'],[1,'#ead5a0']]),'#142744','#f4dfb1');
  text(c,'NILAI AKHIR',290,684,32,'#e7d9b8',750,'center',true);
  text(c,formatFinalScore(d.percentage),290,815,104,'#ffffff',800,'center',true);
  fitted(c,scoreScale,290,907,420,58,33,22,1,'#cbd7ed',600);
  line(c,90,1005,490,1005,'rgba(218,194,146,.44)',2);
  text(c,'PENERBIT',80,1110,24,'#cdd8e9',600,'left',true);
  fitted(c,d.issuer||'QuizKu',80,1190,420,111,44,22,3,'#ffffff',650,'left');
  text(c,'TANGGAL TERBIT (WIB)',80,1340,25,'#cdd8e9',600,'left',true);
  fitted(c,date(d.issued_at),80,1404,420,82,37,22,2,'#ffffff',650,'left');
  text(c,'Executive Blue',2235,155,31,t.muted,600,'right',true);
  line(c,740,206,2235,206,'#bda16b',3);
  text(c,'Sertifikat',740,405,110,t.ink,800,'left',true);
  text(c,'Kelulusan',740,532,110,t.ink,800,'left',true);
  text(c,'Diberikan kepada',740,666,36,t.muted,500,'left');
  fitted(c,d.name,740,826,1460,235,116,27,3,t.ink,800,'left');
  line(c,740,958,2235,958,'#c7ad7c',3);
  text(c,'Atas keberhasilan menyelesaikan kuis',740,1030,33,t.muted,500,'left');
  fitted(c,d.title,740,1156,1460,180,72,29,3,t.ink,650,'left');
  text(c,'Diterbitkan secara digital melalui QuizKu',740,1338,29,t.muted,550,'left');
  footer(c,740,1400,1495,d,t);
  watermark(c,d,sample,t.ink)
 }
 function modernV2(c,d,sample){
  const t={ink:'#113c42',muted:'#36606a',accent:'#087c8b',border:'#b2d6d3',tile:'#f0fbf8'};
  rect(c,0,0,W,H,gradient(c,0,0,W,H,[[0,'#e9fff9'],[.52,'#f5fdf9'],[1,'#b5e9ec']]));
  // Strong graphic ribbon; geometric badge, angular color field, and spacious text.
  path(c,[[1560,0],[2400,0],[2400,1697],[1940,1697],[1560,1080],[1805,680]],gradient(c,1560,0,2400,1697,[[0,'#115b6a'],[.55,'#0c8090'],[1,'#123c59']]));
  path(c,[[1960,0],[2400,0],[2400,450]],'rgba(136,241,216,.23)');
  path(c,[[2400,1280],[2400,1697],[1960,1697]],'rgba(136,241,216,.23)');
  c.save();c.beginPath();c.rect(1810,0,590,H);c.clip();
  for(let i=0;i<8;i++)ring(c,2390,430,195+i*60,'rgba(255,255,255,.10)',3);
  c.restore();
  rounded(c,84,86,1705,1528,42,'rgba(255,255,255,.86)','#ffffff',4);
  text(c,'QuizKu',154,182,51,t.ink,800,'left',true);
  line(c,154,235,1715,235,t.border,3);
  text(c,'Sertifikat kelulusan',154,378,105,t.ink,800,'left',true);
  text(c,'Diberikan kepada',154,516,38,t.muted,500,'left');
  fitted(c,d.name,154,700,1510,235,116,30,3,t.ink,800,'left');
  text(c,'Atas keberhasilan menyelesaikan kuis',154,852,36,t.muted,500,'left');
  fitted(c,d.title,154,969,1510,170,75,29,3,t.ink,650,'left');
  meta(c,154,1114,710,'TANGGAL TERBIT (WIB)',date(d.issued_at),t);
  meta(c,947,1114,720,'PENERBIT',d.issuer||'QuizKu',t);
  text(c,'Diterbitkan secara digital melalui QuizKu',154,1330,30,t.muted,550,'left');
  footer(c,154,1405,1560,d,t);
  // Right badge: metallic-like gradient, original icon, and clear score.
  path(c,[[1990,660],[1990,875],[2090,822],[2190,875],[2190,660]],'#85d8cc');
  emblem(c,2090,652,160,gradient(c,1930,492,2250,812,[[0,'#fafffd'],[.55,'#b9f0e2'],[1,'#74cbc7']]),'#087c8b','#d7fff4');
  text(c,'NILAI AKHIR',2090,966,42,'#e5fff9',750,'center',true);
  text(c,formatFinalScore(d.percentage),2090,1100,93,'#ffffff',800,'center',true);
  fitted(c,scoreScale,2090,1191,425,60,32,20,1,'#ddfbf6',600);
  watermark(c,d,sample,t.ink)
 }

 async function draw(canvas,data,{sample=false}={}){
  if(document.fonts){try{await Promise.allSettled([document.fonts.load('700 64px "Plus Jakarta Sans"'),document.fonts.load('500 40px Inter'),document.fonts.ready])}catch{}}
  const p=templates[data.template_id];if(!p)throw Error(qzT('Template tidak tersedia.'));
  canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');if(!c)throw Error(qzT('Canvas tidak tersedia.'));
  // Version 1 is the original renderer for previously issued certificates.
  // Missing version on an issued payload is legacy-safe; previews use V2.
  const version=data.design_version==null?(data.code?1:2):Number(data.design_version);
  if(version===2){
   if(data.template_id==='minimalist_clean')glassV2(c,data,sample);
   else if(data.template_id==='executive_blue')executiveV2(c,data,sample);
   else modernV2(c,data,sample);
   return;
  }
  if(version!==1)throw Error(qzT('Versi desain sertifikat tidak tersedia.'));
  rect(c,0,0,W,H,p.paper);
  if(data.template_id==='minimalist_clean'){
   rect(c,64,64,W-128,8,p.accent);rect(c,64,H-72,W-128,8,p.accent);
   for(const x of [64,W-72])rect(c,x,64,8,H-128,p.soft);
   ring(c,W/2,252,61,p.soft,5);seal(c,W/2,252,49,p.accent,p.paper);
  }else if(data.template_id==='executive_blue'){
   rect(c,0,0,155,H,p.ink);rect(c,W-155,0,155,H,p.ink);
   path(c,[[0,0],[620,0],[0,475]],p.accent);path(c,[[W,H],[W-620,H],[W,H-475]],p.accent);
   rect(c,190,92,W-380,5,p.accent);rect(c,190,H-45,W-380,5,p.accent);
   seal(c,W/2,252,58,p.accent,p.paper);
  }else{
   rect(c,0,0,W,22,p.accent);rect(c,0,H-22,W,22,p.accent);
   for(const [x,y] of [[54,54],[W-54,H-54]]){ring(c,x,y,350,p.soft,32);ring(c,x,y,280,p.soft,5)}
   path(c,[[W/2-49,242],[W/2-49,338],[W/2,310],[W/2+49,338],[W/2+49,242]],p.accent);
   seal(c,W/2,252,58,p.accent,p.paper);
  }
  text(c,'QuizKu',W/2,147,44,p.ink,700,'center',true);
  text(c,'SERTIFIKAT KELULUSAN',W/2,410,77,p.ink,800,'center',true);
  text(c,'Diberikan kepada',W/2,535,42,p.ink,500);
  block(c,data.name,700,1900,114,44,3,p.ink);
  line(c,590,817,W-590,817,p.soft,5);
  text(c,'Atas keberhasilan menyelesaikan kuis',W/2,883,41,p.ink);
  block(c,data.title,1010,1780,73,34,3,p.ink,700);
  rect(c,910,1100,580,126,p.soft);text(c,formatPercent(data.percentage),W/2,1144,75,p.accent,800,'center',true);
  text(c,data.score!=null&&data.max_score!=null?data.score+' / '+data.max_score+' poin · LULUS':'LULUS',W/2,1201,31,p.ink,600);
  text(c,'Tanggal terbit',575,1322,32,p.ink,500);
  text(c,date(data.issued_at),575,1375,39,p.ink,700);
  text(c,'Penerbit',W-575,1322,32,p.ink,500);
  const issuer=fit(c,data.issuer||'QuizKu',650,43,24,2,700,true);
  issuer.lines.forEach((v,i)=>text(c,v,W-575,1370+i*issuer.size*1.1,issuer.size,p.ink,700,'center',true));
  line(c,405,1442,745,1442,p.soft,4);line(c,W-745,1442,W-405,1442,p.soft,4);
  text(c,'Diterbitkan secara digital melalui QuizKu',W/2,1489,30,p.ink,500);
  text(c,data.code||'Kode tersedia setelah konfirmasi',W/2,1553,38,p.accent,700);
  text(c,'© 2026 QuizKu · Verifikasi kode pada halaman verifikasi QuizKu',W/2,1609,25,p.ink,500);
  if(sample||!data.code){c.save();c.translate(W/2,H/2);c.rotate(-.16);c.globalAlpha=.14;text(c,'PRATINJAU',0,0,220,p.ink,800,'center',true);c.restore()}
 }
 function png(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error(qzT('Gagal membuat PNG.'))),'image/png'))}
 function download(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 window.QuizKuCert={templates,formatPercent,formatFinalScore,scoreScale,date,code,validCode,draw,png,download,fit,W,H};
})();
