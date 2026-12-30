'use strict';
const ui = {
 page:'home',slide:0,homeOrder:'latest',chart:'retail',metric:'value',
 events:{category:'全部',status:'all',mode:'all',q:'',order:'recommended',view:'grid',month:''},
 guides:{category:'全部',q:''}, data:{category:'全部',q:''}, saved:{category:'全部',q:''}
};
const headerLinks=()=>['home','events','guides','data','about'].map(k=>`<a href="#${k}" ${ui.page===k?'aria-current="page"':''}>${LABELS[k]}</a>`).join('');
function frame(){
 $('#mast').innerHTML=ui.page==='admin'?studioHeader():`<div class="container topbar">${logo()}<nav aria-label="主导航">${headerLinks()}</nav>
 <div class="tools">
  <button class="round search-btn" aria-label="全站搜索" title="搜索 ⌘ K" data-act="search">${icon('search',23,1.9)}</button>
  <a class="favorite pill dark" href="#saved" aria-label="我的收藏">${icon('bookmark',17,1.9)}<span>我的收藏</span><i class="save-count"></i></a>
  <button class="round menu-button" data-act="menu" aria-label="打开菜单">${icon('menu',24,2)}</button>
 </div></div>`;
 setCount();
 $('#footer').hidden=ui.page==='admin';
 $('#footer').innerHTML=`<div class="foot-primary">${logo()}<div class="footlinks">${headerLinks()}${preview?'<a href="#admin">内容管理</a>':''}</div>
 <button class="round back-top" data-act="top" title="回到顶部" aria-label="回到顶部">${icon('top')}</button></div>
 <div class="foot-secondary"><span>© ${chinaDay().slice(0,4)} 帛盛商赛 <b>BOOSBIZ</b></span><span>本站提供赛事资讯，报名安排请以主办方通知为准。</span></div>`;
}
function setCount(){const n=collect().length;$$('.save-count').forEach(el=>{el.textContent=n||'';el.hidden=!n})}
function features(){
 return Object.keys(TYPES).map(k=>{
 const opts=live(k),f=opts.find(i=>i.featured);
 if(k==='event'&&(!f||daysLeft(f.deadline)<0))return opts.find(i=>daysLeft(i.deadline)>=0)||f||opts[0];
 return f||opts[0];
 }).filter(Boolean);
}
const headline=i=>{
 if(i.headline)return i.headline;
 const s=i.short||i.title,l=Array.from(s).length;
 if(l<8)return s;
 const mark=s.indexOf('大学生');
 let n=mark>=0&&mark<6?mark+3:Math.ceil(l/2);
 return s.slice(0,n)+'\n'+s.slice(n)
};
function itemMeta(i){
 const pieces=i.type==='event'?
 [['calendar',i.deadline?fmt(i.deadline)+(daysLeft(i.deadline)<0?' 已截止':' 截止'):'时间待定'],['users',i.teamSize?(/^(个人|单人|不限|待定)|组队/.test(i.teamSize)?i.teamSize:i.teamSize.replace(/\s*人/,' 人')+'组队'):'组队待定'],['pin',i.mode]]:
 i.type==='guide'?[['book',i.category],['clock',lengthOf(i)+' 分钟阅读']]:
 [['chart',i.sourceName],['calendar',fmt(i.date)+' 发布']];
 return pieces.filter(([,v])=>v).map(([key,value])=>`<span>${icon(key,18)}${esc(value)}</span>`).join('');
}
function heroSlide(i,n,current=ui.slide){
 const userArt=safeURL(i.heroImage,true);
 const art={event:'pass',guide:'guide',data:'data'}[i.type];
 const text=headline(i), longest=Math.max(...text.split('\n').map(s=>Array.from(s.replace(/[A-Za-z 0-9]{2}/g,'x')).length));
 return `<article class="story story-${i.type}" data-story="${n}" aria-hidden="${n!==current}" ${n!==current?'inert':''}>
  <div class="story-art ${userArt?'custom-art':''}"><img src="${userArt?esc(userArt):asset(art)}" data-fallback="${art}" ${n===current?'fetchpriority="high"':'fetchpriority="low"'} draggable="false" alt=""></div>
  <div class="story-text">
   <div class="eyebrow"><span class="spot"></span>${({event:'焦点赛事',guide:'精选攻略',data:'数据看点'})[i.type]}</div>
   <h1 class="hero-title" style="--ratio:${Math.max(.62,Math.min(1,7.7/Math.max(longest,1)))}"><a href="${articleHref(i)}">${esc(text).replaceAll('\n','<br>')}</a></h1>
   <div class="hero-meta">${itemMeta(i)}</div>
   <div class="cta-row"><a class="pill primary" href="${articleHref(i)}">${({event:'查看赛事',guide:'阅读攻略',data:'查看数据'})[i.type]} ${icon('ne',20,2)}</a>${bookmark(i,'hero-save')}</div>
  </div>
 </article>`;
}
function hero(draft=null){
 const picks=features();
 const slides=draft?Object.keys(TYPES).map(k=>draft.type===k?draft:picks.find(i=>i.type===k)).filter(Boolean):picks;
 if(!slides.length)return '';
 const current=draft?slides.indexOf(draft):Math.min(ui.slide,slides.length-1);
 if(!draft)ui.slide=current;
 return `<section class="hero" aria-roledescription="轮播" aria-label="本期推荐" ${draft?'inert':'tabindex="0"'}>
  <div class="slides">${slides.map((i,n)=>heroSlide(i,n,current)).join('')}</div>
  ${slides.length>1?`<div class="page-track" aria-label="推荐内容"><span data-current>${pad(current+1)}</span><div class="story-steps" style="--n:${slides.length};--active:${current}">${slides.map((v,n)=>`<button aria-label="第 ${n+1} 屏 · ${TYPES[v.type]}" aria-pressed="${n===current}" data-slide="${n}"></button>`).join('')}<i></i></div><span>${pad(slides.length)}</span></div>
  <div class="hero-nav"><button aria-label="上一屏" class="round" data-act="prev">${icon('prev',21)}</button><button aria-label="下一屏" class="round" data-act="next">${icon('arrow',21)}</button></div>`:''}
  <div class="sr-only" aria-live="polite" id="slide-title"></div>
 </section>`;
}
const cardTitle=i=>i.short||i.title;
function eventCard(i,idx){
 const due=daysLeft(i.deadline),label=phase(i),kind=due<0?'closed':due<=7?'urgent':'';
 return `<article class="event-card">
 <a class="card-target" href="${articleHref(i)}"><div class="event-art">${picture(i,ui.page==='home'&&idx<3)}
  <span class="phase ${kind}"><i></i>${label}</span></div>
  <h3>${esc(cardTitle(i))}</h3>
  <div class="event-meta"><span>${i.deadline?fmt(i.deadline)+' 截止':'时间待定'}</span>${[i.teamSize,i.mode].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join('')}</div>
 </a>${bookmark(i,'art-save')}</article>`;
}
function orderSoon(a,b){
 const t=daysLeft(a.deadline),v=daysLeft(b.deadline);
 return (t<0)-(v<0)||(t<0?v-t:t-v);
}
const recommend=(a,b)=>(daysLeft(a.deadline)<0)-(daysLeft(b.deadline)<0)||Number(!!b.featured)-Number(!!a.featured)||(a.order??99)-(b.order??99);
function homeEvents(){
 const all=live('event').sort(recommend);
 const active=all.filter(i=>daysLeft(i.deadline)>=0);
 if(ui.homeOrder==='soon')return (active.length?active:all).sort(orderSoon).slice(0,3);
 const first=features().find(x=>x.type==='event');
 // The CMS can set a display rank to break ties on the same publication day.
 const ranked=(active.length?active:all).filter(x=>x!==first).sort((a,b)=>b.date.localeCompare(a.date)||(a.homeRank??99)-(b.homeRank??99));
 if(ranked.length<3&&first)ranked.push(first);
 return ranked.slice(0,3);
}
const allLink=(key,label)=>`<a href="#${key}" class="all-link">${label} ${icon('ne',17,1.95)}</a>`;
function home(){
 const guides=live('guide').sort((a,b)=>Number(!!b.featured)-Number(!!a.featured)||b.date.localeCompare(a.date)),events=homeEvents(),data=live('data');
 return `<div class="container home">
  ${hero()}
  ${events.length?`<section class="home-section home-events">
    <div class="section-top"><h2>赛事通知</h2>
    ${choice('homeOrder',[['latest','最新发布'],['soon','即将截止']],ui.homeOrder,'links')}
    ${allLink('events','全部赛事')}</div>
    <div class="event-grid" id="home-events">${events.map(eventCard).join('')}</div>
  </section>`:''}
  ${guides.length?`<section class="home-section home-guides">
    <div class="section-top"><h2>备赛攻略</h2>${allLink('guides','全部攻略')}</div>
    <div class="guide-feature ${guides.length===1?'solo':''}">
     <a href="${articleHref(guides[0])}" class="lead-story">
       <div>${picture(guides[0])}</div>
       <div class="lead-caption"><span>${esc(guides[0].category)}<i></i>${lengthOf(guides[0])} 分钟阅读</span><h3>${esc(guides[0].title)} ${icon('ne',23)}</h3></div>
     </a>
     <div>${guides.slice(1,4).map((i,n)=>`<a class="story-row" href="${articleHref(i)}"><span class="index">${pad(n+2)}</span><div><small>${esc(i.category)} <i></i> ${lengthOf(i)} 分钟阅读</small><h3>${esc(i.title)}</h3></div>${icon('ne',22)}</a>`).join('')}</div>
    </div>
  </section>`:''}
  ${data.length?`<section class="home-section home-data">
   <div class="section-top"><h2>行业数据</h2>${allLink('data','全部数据')}</div>
   <div id="chart-area">${overview(data.slice(0,3))}</div></section>`:''}
  ${!events.length&&!guides.length&&!data.length?empty('暂无已发布的内容','请稍后再来看看。'):''}
 </div>`;
}
const toolSearch=(key,placeholder)=>`<label class="query">${icon('search',19)}
<input type="search" aria-label="${placeholder}" autocomplete="off" placeholder="${placeholder}" data-query="${key}" value="${esc(ui[key].q)}"></label>`;
function pageTitle(title,n,q='',control=''){
 return `<div class="page-title"><div><h1>${esc(title)}</h1>${Number.isInteger(n)?`<sup>${pad(n)}</sup>`:''}</div>${q||control?`<div class="title-tools">${q}${control}</div>`:''}</div>`;
}
function categories(k,arr,selected='全部'){
 let cats=only(arr.flatMap(x=>[x.category,...x.categories||[]]));
 if(k==='saved')cats=only(arr.map(x=>TYPES[x.type]));
 if(!cats.includes(selected)){selected='全部';ui[k].category='全部'}
 return choice(k+'.category',['全部',...cats].map(v=>[v,esc(v)]),selected,'categories');
}
function selectControl(k,value,opts,title,symbol='down'){
 return `<label class="select-control">${icon(symbol,17)}<select data-set="${k}" aria-label="${title}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
}
function filtered(k){
 const f=ui[k],type={events:'event',guides:'guide',data:'data'}[k];
 let arr=(k==='saved'?collect():live(type)).filter(i=>matches(i,f.q)&&(f.category==='全部'||(k==='saved'?TYPES[i.type]===f.category:i.category===f.category||i.categories?.includes(f.category))));
 if(k!=='events')return arr;
 arr=arr.filter(i=>{
  const days=daysLeft(i.deadline);
  return (f.mode==='all'||i.mode===f.mode)&&(f.status==='all'||(f.status==='open'&&days>=0&&days!==Infinity)||(f.status==='soon'&&days>=0&&days<=7)||(f.status==='closed'&&days<0));
 });
 return arr.sort(f.order==='soon'?orderSoon:f.order==='date'?(a,b)=>b.date.localeCompare(a.date):recommend);
}
function library(k){
 const list=k==='saved'?collect():live(({events:'event',guides:'guide',data:'data'})[k]);
 const calToggle=choice('events.view',[['grid',icon('grid',17)+'<span>卡片</span>'],['calendar',icon('calendar',18)+'<span>日历</span>']],ui.events.view,'view-switch');
 const filters=categories(k,list,ui[k].category);
 return `<section class="container library ${k}-lib">
  ${pageTitle(LABELS[k],filtered(k).length,toolSearch(k,{events:'搜索赛事、主办方',guides:'搜索攻略',data:'搜索行业或指标',saved:'搜索收藏'}[k]),k==='events'?calToggle:(k==='guides'?`<a class="pill dark" href="/guide-editor.html">写攻略</a>`:''))}
  ${k==='data'&&list.length?`<div id="chart-area">${overview(list)}</div><div class="section-top"><h2>数据目录</h2></div>`:''}
  <div class="filter-bar">${filters}
   ${k==='events'?`<div class="filter-options">
    ${selectControl('events.status',ui.events.status,[['all','全部状态'],['open','报名中'],['soon','7 天内截止'],['closed','已截止']],'报名状态','filter')}
    ${selectControl('events.mode',ui.events.mode,[['all','全部形式'],...only(list.map(x=>x.mode)).map(t=>[t,t])],'参赛形式','pin')}
    ${ui.events.view!=='calendar'?selectControl('events.order',ui.events.order,[['recommended','综合排序'],['soon','截止优先'],['date','最新发布']],'赛事排序','sort'):''}
   </div>`:''}
  </div>
  <div id="results">${results(k)}</div>
 </section>`;
}
function results(k){
 const arr=filtered(k);
 if(!arr.length){
  if(k==='saved'&&!collect().length)return empty('还没有收藏','点击赛事、攻略或数据上的书签，即可保存在这台设备上。','<a class="pill dark" href="#events">浏览赛事</a>');
  return empty('没找到匹配的内容','可以换个关键词，或清除已选条件。','<button class="pill dark" data-act="clear-filters">清除筛选</button>');
 }
 if(k==='events'&&ui.events.view==='calendar')return calendarView(arr);
 if(k==='events')return `<div class="event-grid">${arr.map(eventCard).join('')}</div>`;
 if(k==='guides')return `<div class="guide-list">${arr.map(guideRow).join('')}</div>`;
 if(k==='data')return dataList(arr);
 return `<div class="simple-list">${arr.map(simpleRow).join('')}</div>`;
}
function calendarView(arr){
 const f=ui.events;
 if(!f.month)f.month=arr.filter(x=>validDate(x.deadline)).sort(orderSoon)[0]?.deadline.slice(0,7)||chinaDay().slice(0,7);
 const [year,m]=f.month.split('-').map(Number);
 let start=(new Date(year,m-1,1).getDay()+6)%7;
 const days=new Date(year,m,0).getDate(),now=chinaDay();
 const current=arr.filter(i=>i.deadline?.startsWith(f.month)).sort((a,b)=>a.deadline.localeCompare(b.deadline));
 return `<div class="calendar-wrap">
 <div class="month-controls"><button class="round" data-month="-1" aria-label="上月">${icon('back',17)}</button><h2>${year} 年 ${m} 月</h2><button class="round" data-month="1" aria-label="下月">${icon('next',17)}</button><button class="tiny-btn" data-month="0">本月</button><small>${current.length} 场截止</small></div>
 <div class="calendar-grid">${[...'一二三四五六日'].map(d=>`<b>周${d}</b>`).join('')}
 ${Array.from({length:Math.ceil((days+start)/7)*7},(_,j)=>{
 const n=j-start+1,date=f.month+'-'+pad(n),match=current.filter(i=>i.deadline===date);
 return n<1||n>days?'<div class="outside"></div>':`<div class="${date===now?'today':''} ${match.length?'due-day':''}"><span>${n}</span>${match.map(i=>`<a class="${date<now?'ended':''}" href="${articleHref(i)}" title="${esc(i.title)}" aria-label="${esc(i.title)} ${date} 截止"><em>${esc(cardTitle(i).replace(/^全国大学生|^中国大学生/,''))}</em></a>`).join('')}</div>`;
 }).join('')}</div>
 <div class="calendar-agenda">${current.length?current.map(simpleRow).join(''):empty('本月没有匹配的截止日期','可切换月份或调整筛选条件。')}</div>
 ${arr.some(x=>!validDate(x.deadline))?`<h3>日期待定</h3>${arr.filter(x=>!validDate(x.deadline)).map(simpleRow).join('')}`:''}</div>`;
}
function simpleRow(i){
 return `<article class="simple-row"><a href="${articleHref(i)}">
 <div class="small-pic">${picture(i)}</div>
 <div><small>${TYPES[i.type]} <i></i> ${i.type==='event'?fmt(i.deadline)+(i.deadline?' 截止':''):i.type==='guide'?esc(i.category):esc(i.year+' 年 · '+i.points.at(-1).label)}</small>
 <h3>${esc(i.title)}</h3></div></a>${bookmark(i)}</article>`;
}
function guideRow(i){
 return `<article class="guide-row"><a href="${articleHref(i)}">
  <div class="guide-img">${picture(i)}</div><div class="guide-summary">
   <small>${esc(i.category)}<i></i>${lengthOf(i)} 分钟阅读</small><h2>${esc(i.title)}</h2>
   <p>${esc(i.summary)}</p>
  </div></a>${bookmark(i)}</article>`;
}
