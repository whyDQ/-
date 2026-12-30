'use strict';
// Read-only interface for the public site. Plain text, approved public fields and same-origin JSON.
const originalCovers={
 'business-elite':'business', 'math-modeling':'math', innovation:'innovation', acm:'acm',
 ad:'ad','market-research':'market', 'challenge-cup':'challenge', practice:'practice',
 ecommerce:'ecommerce',fintech:'fintech','stat-modeling':'stat','digital-art':'digitalart','comp-design':'compdesign'
};
const defaults={
 'business-elite':{headline:'全国大学生\n商业精英挑战赛',whenTitle:'全国大学生商业精英挑战赛'},
 'challenge-cup':{short:'“挑战杯”大学生课外学术科技作品竞赛',whenTitle:'“挑战杯”全国大学生课外学术科技作品竞赛'},
 innovation:{homeRank:1},
 ecommerce:{homeRank:2,short:'全国大学生电子商务“三创赛”',whenTitle:'全国大学生电子商务“创新、创意及创业”挑战赛'},
 fintech:{homeRank:3}
};
function portalEvent(e){
 if(!e||!safeId(e.slug))return null;
 const id=e.slug,def=Object.hasOwn(defaults,id)?defaults[id]:{};
 const currentTitle=def.whenTitle===e.title;
 const stock=Object.hasOwn(originalCovers,id)&&(!e.cover||e.cover==='/assets/img/cover-'+originalCovers[id]+'.webp');
 return {...e,type:'event',id,
  summary:e.summary||e.description||'',
  headline:e.headline||(currentTitle?def.headline:'')||'',
  short:e.short||(currentTitle?def.short:'')||'',
  homeRank:e.homeRank??def.homeRank,
  date:String(e.date||e.updatedAt||'').slice(0,10),
  cover:stock?id:e.cover||'pass',
  source:safeURL(e.source)||new URL('/s/'+id+'/',safeURL(cfg.portalBase)||location.origin).href
 };
}
function publicItem(raw){
 if(!raw||!safeId(raw.id)||!isLive(raw)||!Object.hasOwn(TYPES,raw.type)||typeof raw.title!=='string'||!raw.title.trim())return null;
 const i={id:raw.id,type:raw.type,title:raw.title.trim(),status:'published',featured:raw.featured===true};
 for(const k of ['summary','body','short','headline','category','teamSize','mode','related','organizer','audience','unit','sourceName','year']){
  i[k]=typeof raw[k]==='string'?raw[k].trim():'';
 }
 if(typeof raw.year==='number')i.year=String(raw.year);
 for(const k of ['tags','categories'])i[k]=Array.isArray(raw[k])?raw[k].filter(t=>typeof t==='string'):[];
 i.events=Array.isArray(raw.events)?raw.events.filter(t=>typeof t==='string'&&safeId(t)):[];
 i.cover=typeof raw.cover==='string'&&(/^[a-z0-9-]+$/.test(raw.cover)||safeURL(raw.cover,true))?raw.cover:({event:'pass',guide:'guide',data:'data'})[i.type];
 i.heroImage=safeURL(raw.heroImage,true);
 i.source=safeURL(raw.source);
 i.date=validDate(raw.date)?raw.date:'';
 if(i.type==='event'){
  i.deadline=validDate(raw.deadline)?raw.deadline:'';
  i.order=Number.isFinite(raw.order)?raw.order:99;
  i.homeRank=Number.isFinite(raw.homeRank)?raw.homeRank:99;
  i.fee=Number.isFinite(raw.fee)&&raw.fee>=0?raw.fee:null;
  i.provincial=Array.isArray(raw.provincial)?raw.provincial.filter(p=>p&&typeof p==='object'&&((typeof p.province==='string'&&p.province.trim())||(typeof p.region==='string'&&p.region.trim()))).map(p=>({province:typeof p.province==='string'?p.province.trim():'',region:typeof p.region==='string'?p.region.trim():'',name:typeof p.name==='string'?p.name.trim():''})).slice(0,40):[];
 }
 if(i.type==='data'){
  if(!Array.isArray(raw.points)||!raw.points.length||raw.points.length>500)return null;
  let labels=new Set();i.points=[];
  for(const p of raw.points){
   if(!p||typeof p.label!=='string'||!p.label.trim()||labels.has(p.label)||!Number.isFinite(p.value)||(p.yoy!=null&&!Number.isFinite(p.yoy)))return null;
   labels.add(p.label);
   i.points.push({label:p.label,value:p.value,yoy:p.yoy??null,source:safeURL(p.source)});
  }
  if(!i.source)i.source=i.points.at(-1).source;
 }
 return i;
}
async function loadFeed(){
 async function get(path){
  if(!path)return [];
  const url=new URL(path,document.baseURI);
  if(url.origin!==location.origin)throw Error('仅接受同源内容');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
   const r=await fetch(url,{cache:'no-store',mode:'same-origin',credentials:'omit',signal:controller.signal});
   if(!r.ok)throw Error(String(r.status));
   const rows=await r.json();
   if(!Array.isArray(rows))throw Error('内容必须为数组');
   return rows.filter(isLive);
  }finally{clearTimeout(timer)}
 }
 const result=await Promise.allSettled([get(cfg.events),get(cfg.articles)]);
 const [events,articles]=result.map((r,n)=>{
  if(r.status==='fulfilled')return r.value;
  feedErrors.push(n===0?'赛事清单':(cfg.events?'攻略与数据':'网站内容'));return [];
 });
 const seen=new Set(),filtered=[];
 for(const raw of [...events.map(portalEvent),...articles]){
  const i=publicItem(raw);if(!i||seen.has(i.id))continue;
  seen.add(i.id);filtered.push(i);
 }
 return filtered;
}
