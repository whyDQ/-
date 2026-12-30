'use strict';
// Shared primitives. Stored content is treated as plain text, including imported titles and URLs.
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
const cfg = window.BOOS_CONFIG;
const preview = cfg.mode === 'preview';
const TYPES = {event:'赛事通知',guide:'备赛攻略',data:'行业数据'};
const PAGE = {event:'events',guide:'guides',data:'data'};
const LABELS = {home:'首页', events:'赛事通知',guides:'备赛攻略',about:'关于帛盛',saved:'我的收藏',admin:'内容管理'};
const ART = window.BOOS_ART || {};
const CONTENT_KEY = 'boosbiz.ui.v1.content';
const SAVED_KEY = 'boosbiz.ui.v1.saved';
const EASE = 'cubic-bezier(.19,1,.22,1)';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const compact = window.matchMedia('(max-width: 740px)');
const ICONS = {
  arrow:'M4 12h16m-7-7 7 7-7 7',
  prev:'M20 12H4m7 7-7-7 7-7',
  ne:'M5.5 18.5 18 6M6 6h12v12',
  back:'M15 5 8 12l7 7',
  next:'M9 5l7 7-7 7',
  down:'m5 9 7 7 7-7',
  top:'M12 20V4m-7 7 7-7 7 7',
  close:'M5.5 5.5l13 13m0-13-13 13',
  menu:'M3 8h18M3 16h18',
  search:'M18.1 10.6a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
  bookmark:'M6.5 3h11A1.5 1.5 0 0 1 19 4.5V21l-7-4.5L5 21V4.5A1.5 1.5 0 0 1 6.5 3Z',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2.5-2.5V7m9-4.5V7M3 10.5h18M7 15h2.5',
  addDate:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5',
  users:'M14.5 7.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 20v-1c0-3 2.9-5 7.5-5s7.5 2 7.5 5v1M18 4q5 3.5 0 7M20 14q2 1.4 2 5',
  pin:'M20 10c0 5.8-8 12-8 12S4 15.8 4 10a8 8 0 1 1 16 0Zm-5.2 0a2.8 2.8 0 1 0-5.6 0 2.8 2.8 0 0 0 5.6 0Z',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3.4 2',
  book:'M12 6c-2.5-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7.5-1-10 1v14',
  chart:'M3 3v17h18M8 15v-4m5 4V6m5 9V9',
  filter:'M3 6h7m4 0h7M3 17h2m5 0h11M14 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-4 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  check:'m4.5 12.5 5 5 10-11',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.7M3 12h.7M3 19h.7',
  copy:'M10 7h9q2 0 2 2v11q0 2-2 2h-9q-2 0-2-2V9q0-2 2-2ZM15 7V4a2 2 0 0 0-2-2H5q-2 0-2 2v11a2 2 0 0 0 2 2h3',
  link:'M10 13.5a5 5 0 0 0 7 .5l3.2-3.2a5 5 0 0 0-7-7L11 6M14 10.5a5 5 0 0 0-7-.5l-3.2 3.2a5 5 0 0 0 7 7L13 18',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload:'M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  trash:'M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  edit:'M15 5l4 4M4 20l4.5-1L21 6.5 17.5 3 5 15.5 4 20Z',
  plus:'M4 12h16M12 4v16',
  undo:'M3 5v6h6m-6 0a9 9 0 1 1 2 7',
  eye:'M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  flag:'M5 22V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  sort:'M3 5h13M3 11h9M3 17h5M17 10v11m-4-4 4 4 4-4',
  panels:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2Zm6-2v18',
  more:'M5 12h.1m6.8 0h.1m6.8 0h.1'
};
const icon=(key,size=20,weight=1.75)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[key]}"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number(x).toLocaleString('zh-CN',{maximumFractionDigits:4});
const rate=x=>x==null?'—':(x>0?'+':'')+Number(x).toFixed(1)+'%';
const pad=n=>String(n).padStart(2,'0');
const fmt=(s,year=true)=>s?String(s).slice(year?0:5,10).replace(/-/g,'.'):'待公布';
const chinaDay=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);
const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const daysLeft=s=>validDate(s)?Math.round((Date.parse(s)-Date.parse(chinaDay()))/86400000):Infinity;
const phase=e=>{let d=daysLeft(e.deadline);return d<0?'已截止':d===0?'今日截止':d<=7?'即将截止':d===Infinity?'待公布':'报名中'};
const lengthOf=s=>Math.max(1,Math.ceil(((s.body||'')+(s.summary||'')).length/290));
const only=(a)=>Array.from(new Set(a.filter(Boolean)));
const asset=id=>Object.hasOwn(ART,id)?ART[id]:cfg.assetBase+encodeURIComponent(id)+'.webp';
const safeURL=(s,local=false)=>{
  if(!s||typeof s!=='string')return '';
  if(local&&/^data:image\/(?:webp|jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(s))return s;
  if(local&&/^\/(?!\/)/.test(s)&&!s.includes('\\'))return s;
  try {let u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}
};
const cover=(item)=>safeURL(item.cover,true)||asset(/^[a-z0-9-]+$/.test(item.cover)?item.cover:'pass');
function picture(item,priority=false){
 return `<img src="${esc(cover(item))}" draggable="false" alt="" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async" data-fallback="${item.type==='event'?'pass':item.type==='guide'?'guide':'data'}">`;
}
document.addEventListener('error',e=>{
 const el=e.target;
 if(el instanceof HTMLImageElement&&el.dataset.fallback){const key=el.dataset.fallback; delete el.dataset.fallback; el.src=asset(key)}
},true);
const logo=(label='帛盛商赛')=>`<a class="brand" href="#home" aria-label="帛盛商赛首页"><svg viewBox="0 0 100 70" aria-hidden="true"><path fill="currentColor" d="M35 2H83C96 2 102 9 98 20Q94 30 80 33C99 37 90 68 58 68H23L36 53H58C70 53 75 41 62 41H41L52 28H69C81 28 85 17 74 17H22ZM1 68L40 22H59L20 68Z"/></svg><strong>${label}</strong></a>`;
function loadLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function saveLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const baseline=window.BOOS_CONTENT||[];
let items=preview?loadLocal(CONTENT_KEY,baseline):[];
let saved=loadLocal(SAVED_KEY,[]);
if(!Array.isArray(saved))saved=[];
if(!Array.isArray(items))items=baseline;
const byId=id=>items.find(i=>i.id===id);
const isLive=i=>i&&i.status==='published';
const live=type=>items.filter(i=>isLive(i)&&i.type!=='data'&&(!type||type===i.type));
const collect=()=>saved.map(byId).filter(i=>isLive(i)&&i.type!=='data');
const clean=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s，。、“”‘’"'-]/g,'');
const matches=(x,q)=> {
 const words=clean([x.title,x.short,x.summary,x.category,x.tags,x.categories,x.organizer,x.id,x.sourceName,x.deadline,x.body].join(' '));
 return q.trim().split(/\s+/).every(term=>words.includes(clean(term)));
};
const safeId=id=>typeof id==='string'&&/^[a-z0-9][-a-z0-9_]{0,72}$/.test(id);
const linkedEvents=i=>{const out=[];const add=v=>{if(typeof v==='string')v.split(/[,，\s]+/).forEach(x=>{if(safeId(x)&&!out.includes(x))out.push(x)});else if(Array.isArray(v))v.forEach(add)};if(i){add(i.events);add(i.related)}return out};
const articleHref=(i)=>'#read/'+i.id;
function bookmark(i,cls=''){
 const on=saved.includes(i.id),label=(on?'取消收藏':'收藏')+'《'+i.title+'》';
 return `<button class="round bookmark ${cls}" data-save="${i.id}" title="${on?'取消收藏':'收藏'}" aria-pressed="${on}" aria-label="${esc(label)}">${icon('bookmark',19)}</button>`;
}
function choice(k,opts,val,cls='seg'){
 return `<div class="${cls}" data-choice="${k}">${opts.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<button type="button" data-value="${esc(v)}" aria-pressed="${val===v}">${l}</button>`}).join('')}</div>`;
}
function ext(url,label,cls='jump'){
 const to=safeURL(url);return to?`<a href="${esc(to)}" target="_blank" rel="noopener noreferrer" class="${cls}">${esc(label)} ${icon('ne',16)}</a>`:'';
}
function feedback(msg,undo){
 const holder=$('#notice'), box=document.createElement('div');
 box.className='message';box.textContent=msg;
 if(undo){let b=document.createElement('button');b.innerText='撤销';b.onclick=()=>{box.remove();undo()};box.append(b)}
 holder.replaceChildren(box);
 const active=$('#confirm[open], #reader[open], #quick[open], #editor[open]');
 if(active)active.append(holder);
 else if(holder.parentElement!==document.body)document.body.append(holder);
 setTimeout(()=>{box.classList.add('fadeout');setTimeout(()=>box.remove(),230)},undo?5500:2400);
}
function saveFile(name,content,type){
 const uri=URL.createObjectURL(new Blob([content],{type}));
 const a=document.createElement('a');a.download=name.replace(/[\\/:*?"<>|]/g,'-');a.href=uri;
 ($('#reader[open]')||document.body).append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(uri),30000);
}
function calendarFile(i){
 if(!validDate(i.deadline)||daysLeft(i.deadline)<0)return;
 const date=i.deadline.replaceAll('-','');
 const txt=s=>String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[;,]/g,c=>'\\'+c);
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BOOSBIZ//Events//ZH','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+i.id+'-'+date+'@boosbiz.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+date,'DTEND;VALUE=DATE:'+new Date(Date.parse(i.deadline)+86400000).toISOString().slice(0,10).replaceAll('-',''),'SUMMARY:'+txt('报名截止 · '+i.title),'DESCRIPTION:'+txt('截止时间请以主办方通知为准。 '+(safeURL(i.source)||'')),'BEGIN:VALARM','TRIGGER:-PT15H','ACTION:DISPLAY','DESCRIPTION:赛事截止提醒','END:VALARM','END:VEVENT','END:VCALENDAR'];
 const fold=s=>{let out='',n=0;for(let c of s){let len=new TextEncoder().encode(c).length;if(n+len>73){out+='\r\n ';n=1}out+=c;n+=len}return out};
 saveFile(i.title+'.ics',lines.map(fold).join('\r\n')+'\r\n','text/calendar;charset=utf-8');
}
function csvFile(i){
 const quote=v=>typeof v==='number'?String(v):'"'+(/^[\s]*[=+@\-]/.test(v)?"'":'')+String(v??'').replaceAll('"','""')+'"';
 const rows=[['指标','年份','统计期','数值','单位','同比（%）','机构','来源'],...i.points.map(o=>[i.title,i.year,o.label,o.value,i.unit,o.yoy,i.sourceName,safeURL(o.source||i.source)])];
 saveFile(i.year+'-'+i.title+'.csv','\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
async function copyText(value,success){
 try{await navigator.clipboard.writeText(value);feedback(success)}
 catch{
  const target=$$('dialog[open]').at(-1)||document.body;
  const box=document.createElement('textarea');box.className='clip';box.value=value;target.append(box);box.select();
  const done=document.execCommand('copy');box.remove();
  if(done)feedback(success);else window.prompt('请手动复制',value);
 }
}
function animateIn(el,distance=10,ms=360){
 if(!el||reduceMotion.matches||!el.animate)return;
 el.animate([{opacity:.35,transform:`translate3d(0,${distance}px,0)`},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:ms,easing:EASE});
}
function openSheet(d){
 d.classList.remove('leave');
 if(d.open)return;
 document.documentElement.classList.add('locked');
 d.showModal();d.scrollTop=0;
}
function hideSheet(d,instant=false){
 if(!d.open||d.classList.contains('leave'))return;
 const end=()=>{
  if($('#notice',d))document.body.append($('#notice',d));
  d.close();d.classList.remove('leave','hero-sample');
  d.replaceChildren();
  if(!$('dialog[open]')) document.documentElement.classList.remove('locked');
 };
 if(instant||reduceMotion.matches){end();return}
 d.classList.add('leave');setTimeout(()=>{if(d.classList.contains('leave'))end()},185);
}
function empty(title,text='',action=''){
 return `<div class="empty"><h3>${esc(title)}</h3>${text?`<p>${esc(text)}</p>`:''}${action}</div>`;
}
