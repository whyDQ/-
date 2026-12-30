'use strict';
const main=$('#content'), reader=$('#reader'), quick=$('#quick'), editor=$('#editor');
let reading=null, staged=null, slideAnimations=[], scrollMap=new Map(),restoreFocus=null;
let heroPointer=null,queryFocus=-1;
let pageKey='',rendered=false,feedErrors=[];
const scrollToTop=()=>window.scrollTo({top:0,behavior:reduceMotion.matches?'instant':'smooth'});

const currentRoute=()=>location.hash.slice(1).split('/')[0]||'home';
function markScroll(){ $('#mast').classList.toggle('scrolled',scrollY>12) }
function focusQuietly(el){if(el&&el.isConnected)el.focus({preventScroll:true})}
function drawPage(k,animate=true){
 const previous=$('.topbar [aria-current=page]')?.getBoundingClientRect();
 if(!Object.hasOwn(LABELS,k)||(k==='admin'&&!preview))k='home';
 ui.page=k;rendered=true;pageKey=k;
 frame();
 const active=$('.topbar [aria-current=page]');
 if(previous?.width&&active&&animate&&!reduceMotion.matches){
  const rect=active.getBoundingClientRect();
  const distance=previous.x+previous.width/2-rect.x-rect.width/2;
  if(Math.abs(distance)>1&&'KeyframeEffect' in window&&'pseudoElement' in KeyframeEffect.prototype){
   try{active.animate([{transform:`translateX(calc(-50% + ${distance}px))`},{transform:'translateX(-50%)'}],{duration:420,easing:EASE,pseudoElement:'::after'})}catch{/* older engines simply keep the active underline */}
  }
 }
 const body=k==='home'?home():k==='admin'?studio():k==='about'?about():library(k);
 main.innerHTML=(feedErrors.length?`<div class="container feed-alert" role="alert">${esc(feedErrors.join('、'))}暂时无法加载。<button data-act="retry">重试</button></div>`:'')+body;
 document.title=(k==='home'?'帛盛商赛 · 大学生商赛资讯':LABELS[k]+' · 帛盛商赛');
 document.body.classList.toggle('studio',k==='admin');
 if(animate)animateIn(main,10,380);
 if(k==='home')mountHero();
 if(k==='admin')studioAfterRender();
}
function go(k,replace=false){
 if(!safeId(k)||!Object.hasOwn(LABELS,k))return;
 if(quick.open)hideSheet(quick,true);
 if(reader.open)hideSheet(reader,true);
 if(editor?.open)hideSheet(editor,true);
 staged=reading=null;
 scrollMap.set(pageKey,scrollY);
 if(currentRoute()===k&&pageKey===k){scrollToTop();return}
 history[replace?'replaceState':'pushState']({page:k},'', '#'+k);
 drawPage(k);window.scrollTo({top:0,behavior:'instant'});focusQuietly(main);markScroll();
}
function openArticle(id,fromHistory=false){
 const i=byId(id);
 if(!isLive(i)){
  if(fromHistory){history.replaceState({page:pageKey},'','#'+(pageKey||'home'));if(reader.open)hideSheet(reader,true)}
  feedback('这条内容已下架或不存在');return;
 }
 if(quick.open)hideSheet(quick,true);
 if(!reader.open)restoreFocus=document.activeElement;
 if(!fromHistory){
  const inner=reader.open;
  history[inner?'replaceState':'pushState']({page:pageKey,dialog:true},'',articleHref(i));
 }
 reading=i;staged=null;
 showArticle(i,false);
 document.title=i.title+' · 帛盛商赛';
}
function showArticle(i,asDraft){
 const open=reader.open;
 resetPull();
 reader.classList.remove('leave','hero-sample');
 if($('#notice',reader))document.body.append($('#notice'));
 reader.innerHTML=articleMarkup(i,asDraft);
 reader.scrollTop=0;
 if(!open)openSheet(reader);else animateIn($('.document',reader),14);
 focusQuietly($('[data-act=close-reader]',reader));
}
function closeArticle(){
 if(reader.classList.contains('leave'))return;
 if(staged){staged=null;hideSheet(reader);return}
 if(history.state?.dialog){history.back();return}
 history.replaceState({page:pageKey},'','#'+pageKey);finishArticle();
}
function finishArticle(){
 if(reading?.type==='data'){
  const chartOnPage=$('[data-chart="'+reading.id+'"]',main);
  if(chartOnPage)pointInfo($('[data-point="'+periodFor(reading)+'"]',chartOnPage));
 }
 reading=staged=null;hideSheet(reader);
 document.title=pageKey==='home'?'帛盛商赛 · 大学生商赛资讯':LABELS[pageKey]+' · 帛盛商赛';
 setTimeout(()=>focusQuietly(restoreFocus),205);
}
function route(first=false){
 if(quick.open)hideSheet(quick,true);
 if(preview&&editor?.open&&edited){
  history.pushState({page:'admin'},'', '#admin');
  if(!$('#confirm')?.open){
   if(staged){closeArticle();return}
   closeEditor();
  }
  return;
 }
 if(editor?.open)hideSheet(editor,true);
 let key=currentRoute(),id=location.hash.split('/')[1];
 if(key==='read'){
  if(!rendered)drawPage(history.state?.page||PAGE[byId(id)?.type]||'home',false);
  openArticle(id,true);return;
 }
 if(!Object.hasOwn(LABELS,key)||(!preview&&key==='admin'))key='home';
 if(reader.open){finishArticle();if(key===pageKey)return}
 if(key!==pageKey||first){
  if(rendered)scrollMap.set(pageKey,scrollY);
  drawPage(key,!first);
  window.scrollTo({top:first?0:scrollMap.get(key)||0,behavior:'instant'});
 }
 if(!history.state?.page)history.replaceState({page:key},'',location.href);
 markScroll();
}
function refreshLibrary(clear=false){
 const k=ui.page;
 if(clear){Object.assign(ui[k],{q:'',category:'全部'});if(k==='events')Object.assign(ui[k],{mode:'all',status:'all',month:'',order:'recommended'})}
 const old=window.scrollY;
 drawPage(k,false);window.scrollTo(0,old);animateIn($('#results'),8,300);
}
function redrawResults(k){
 const resultsBox=$('#results');if(!resultsBox)return;
 resultsBox.innerHTML=results(k);
 animateIn(resultsBox,6,270);
 const sup=$('.page-title sup');if(sup)sup.textContent=pad(filtered(k).length);
}
function toggleSave(id){
 const item=byId(id);if(!isLive(item))return;
 const before=saved.includes(id);
 saved=before?saved.filter(v=>v!==id):[id,...saved];let ok=saveLocal(SAVED_KEY,saved);
 updateStars();setCount();
 if(!before&&!reduceMotion.matches)$$('[data-save="'+id+'"] svg').forEach(el=>el.animate([{transform:'scale(.85)'},{transform:'scale(1.19)',offset:.4},{transform:'scale(1)'}],{duration:320,easing:'ease-out'}));
 if(ui.page==='saved')drawPage('saved',false);
 feedback(ok?(before?'已取消收藏':'已加入我的收藏'):'已在本次浏览中更新，浏览器未允许保存',before?()=>toggleSave(id):null);
}
function updateStars(){
 $$('[data-save]').forEach(b=>{
  const id=b.dataset.save,i=byId(id),on=saved.includes(id);
  if(!i)return;
  b.setAttribute('aria-pressed',String(on));b.title=on?'取消收藏':'收藏';
  b.setAttribute('aria-label',b.title+'《'+i.title+'》');
 });
}
function mountHero(){
 const area=$('.hero');if(!area||$$('[data-story]',area).length<2)return;
 const lane=$('.slides',area);
 area.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();slideTo(ui.slide+(e.key==='ArrowRight'?1:-1))}
 });
 area.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('a,button'))return;
  heroPointer={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,drag:false};
 });
 area.addEventListener('pointermove',e=>{
  if(!heroPointer||heroPointer.id!==e.pointerId)return;
  const dx=e.clientX-heroPointer.x,dy=e.clientY-heroPointer.y;
  if(!heroPointer.drag&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){heroPointer=null;return}
  if(!heroPointer.drag&&Math.abs(dx)>8){heroPointer.drag=true;area.setPointerCapture(e.pointerId);area.classList.add('dragging')}
  if(!heroPointer.drag||reduceMotion.matches)return;
  lane.style.transform=`translate3d(${Math.tanh(dx/220)*50}px,0,0)`;
 });
 const release=e=>{
  if(!heroPointer||heroPointer.id!==e.pointerId)return;
  const {drag,x,t}=heroPointer;heroPointer=null;
  area.classList.remove('dragging');lane.style.transform='';
  if(!drag)return;
  const dx=e.clientX-x,duration=performance.now()-t;
  if(!reduceMotion.matches)lane.animate([{transform:`translateX(${Math.tanh(dx/220)*50}px)`},{transform:'translateX(0)'}],{duration:340,easing:EASE});
  if(e.type==='pointerup'&&(Math.abs(dx)>52||Math.abs(dx)>22&&duration<380))slideTo(ui.slide+(dx>0?-1:1));
 };
 area.addEventListener('pointercancel',release);
 area.addEventListener('pointerup',release);
 area.addEventListener('pointerleave',e=>{if(heroPointer&&!heroPointer.drag)release(e)});
}
function slideTo(target){
 const arr=$$('[data-story]'),count=arr.length;
 if(!count)return;
 const idx=(target%count+count)%count;
 if(idx===ui.slide)return;
 const old=arr[ui.slide],now=arr[idx],sign=target>ui.slide?1:-1;
 for(let a of slideAnimations)a.cancel();
 slideAnimations=[];
 arr.forEach((el,j)=>{el.style.removeProperty('visibility');el.style.removeProperty('z-index');el.setAttribute('aria-hidden',j!==idx);el.inert=j!==idx});
 ui.slide=idx;
 $('.story-steps').style.setProperty('--active',idx);$('[data-current]').textContent=pad(idx+1);
 $$('[data-slide]').forEach((el,j)=>el.setAttribute('aria-pressed',idx===j));
 $('#slide-title').textContent=$('.hero-title',now).textContent;
 if(!reduceMotion.matches){
  const motion=(el,keys,time,delay=0,easing=EASE)=>{
   const a=el.animate(keys,{duration:time,delay,easing,fill:'both'});slideAnimations.push(a);
   a.onfinish=()=>a.cancel();return a;
  };
  old.style.visibility='visible';old.style.zIndex='1';now.style.zIndex='2';
  const f=motion(now,[{opacity:0},{opacity:1}],380,0,'cubic-bezier(.3,.08,.1,1)');
  f.onfinish=()=>{old.style.removeProperty('visibility');old.style.removeProperty('z-index');now.style.removeProperty('z-index');f.cancel()};
  motion($('.story-art',old),[{transform:'none'},{transform:`translateX(${-sign*4}%)`}],380);
  motion($('.story-art',now),[{transform:`translate3d(${sign*6}%,0,0)`},{transform:'none'}],670);
  motion($('.story-text',old),[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-13px)'}],215,0,'ease-out');
  $$('.story-text>*',now).forEach((x,n)=>motion(x,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],445,45+n*38));
 }
}
function editSelection(el){
 const box=el.closest('[data-choice]'),key=box.dataset.choice,value=el.dataset.value;
 if(el.getAttribute('aria-pressed')==='true')return;
 $$('[data-value]',box).forEach(x=>x.setAttribute('aria-pressed',x===el));
 if(key==='homeOrder'){
  ui.homeOrder=value;$('#home-events').innerHTML=homeEvents().map(eventCard).join('');animateIn($('#home-events'),10);
 }else if(key==='chart'||key==='metric'){
  const currentIndex=key==='metric'?Number($('#chart-area [data-chart]')?.dataset.picked):NaN;
  ui[key]=value;
  const arr=live('data'),n=ui.page==='home'?3:arr.length;
  const area=$('#chart-area'),prev=$('.viz-tabs',area).scrollLeft;
  area.innerHTML=overview(arr.slice(0,n),currentIndex);
  $('.viz-tabs',area).scrollLeft=prev;
  animateIn($('.viz-body',area),7,260);keepTabVisible($('.viz-tabs [aria-pressed=true]',area));
  focusQuietly($('[data-choice="'+key+'"] [aria-pressed=true]',area));
 }else if(key==='readMetric'){
  const entry=staged||reading, n=Number($('[data-chart]',reader)?.dataset.picked??entry.points.length-1);
  $('[data-chart-slot]',reader).innerHTML=chart(entry,value,'detail',n);
  $('[data-readout]',reader).innerHTML=readout(entry,n);
 }else if(preview&&key.startsWith('studio.'))studioSelect(key.slice(7),value);
 else{
  const [k,field]=key.split('.');ui[k][field]=value;
  if(field==='view'){refreshLibrary();focusQuietly($('.view-switch [aria-pressed=true]'))}
  else{keepTabVisible(el);redrawResults(k)}
 }
}
function keepTabVisible(el){
 if(!el)return;
 const parent=el.parentElement;
 if(parent.scrollWidth<=parent.clientWidth)return;
 const a=el.getBoundingClientRect(),b=parent.getBoundingClientRect();
 if(a.left<b.left+10||a.right>b.right-10)parent.scrollBy({left:a.left-b.left-b.width/2+a.width/2,behavior:reduceMotion.matches?'instant':'smooth'});
}
function pointInfo(p,commit=true){
 if(!p||!p.isConnected)return;
 const box=p.closest('[data-viz]'),plot=p.closest('[data-chart]');
 if(!plot||!box)return;
 const i=plot.dataset.where==='detail'?(staged||reading):byId(plot.dataset.chart);
 const idx=Number(p.dataset.point);
 if(!i?.points?.[idx])return;
 if(commit){
  plot.dataset.picked=String(idx);
  if(!staged)chosenPeriod.set(i.id,i.points[idx].label);
 }
 if(p.getAttribute('aria-pressed')==='true')return;
 $$('.point',plot).forEach(x=>{x.classList.toggle('selected',x===p);x.setAttribute('aria-pressed',x===p)});
 $('[data-readout]',box).innerHTML=readout(i,idx);
 const link=$('[data-point-source]',box);
 if(link)link.innerHTML=periodSource(i,idx);
}
function searchPanel(){
 if(reader.open||editor?.open||$('#confirm')?.open||ui.page==='admin')return;
 quick.setAttribute('aria-label','全站搜索');
 quick.innerHTML=`<div class="quick-bar">${icon('search',23)}<input id="global-query" type="search" autocomplete="off" placeholder="搜索赛事、攻略和行业数据" aria-label="搜索赛事、攻略和行业数据" autofocus><button class="round x-bg" aria-label="关闭搜索" data-act="hide-quick">${icon('close',18)}</button></div><div id="quick-results" class="quick-body"></div>`;
 searchResults('');openSheet(quick);$('#global-query').focus();
}
function searchResults(term){
 const arr=term.trim()?live().filter(i=>matches(i,term)).sort((a,b)=>Number(clean(b.title).includes(clean(term)))-Number(clean(a.title).includes(clean(term)))):only([...features(),...homeEvents(),...live('guide').slice(1,3)]);
 queryFocus=-1;
 $('#quick-results').innerHTML=`<h3 aria-live="polite">${term.trim()?'共找到 '+arr.length+' 条内容':'推荐阅读'}</h3>
 ${arr.map(i=>`<a class="quick-option" href="${articleHref(i)}"><span>${TYPES[i.type]}</span><b>${esc(cardTitle(i))}</b>${icon('ne',16)}</a>`).join('')||empty('没有找到相符的内容','试试“三创赛”“答辩”或“餐饮”。')}`;
}
function menuPanel(){
 quick.setAttribute('aria-label','网站菜单');
 quick.innerHTML=`<div class="quick-bar">${logo()}<button style="margin-left:auto" class="round x-bg" aria-label="关闭菜单" data-act="hide-quick">${icon('close',18)}</button></div>
 <nav class="nav-body">${headerLinks()}<a href="#saved">我的收藏 ${icon('bookmark',20)}</a></nav>`;openSheet(quick);
}
const actions={
 search:searchPanel,menu:menuPanel,top:scrollToTop,'hide-quick':()=>hideSheet(quick),
 prev:()=>slideTo(ui.slide-1),next:()=>slideTo(ui.slide+1),'close-reader':closeArticle,
 'clear-filters':()=>refreshLibrary(true),
 share:()=>{if(reading){const local=preview||location.protocol==='file:';
 copyText(local?(reading.title+(safeURL(reading.source)?'\n'+reading.source:'')):location.href,local?'已复制标题和可用的来源':'已复制链接')}},
 retry:()=>location.reload()
};
document.addEventListener('click',e=>{
 const t=e.target.closest('a,button'); if(!t)return;
 const d=t.dataset;
 if(t.matches('a[href^="#"]')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
  e.preventDefault();
  const [path,id]=t.getAttribute('href').slice(1).split('/');
  if(path==='content'){main.focus();return}
  if(path==='read')openArticle(id);
  else if(path==='admin'&&!preview)return;
  else go(path);
 }else if(d.save)toggleSave(d.save);
 else if(d.slide!=null)slideTo(Number(d.slide));
 else if(d.value!=null&&t.closest('[data-choice]'))editSelection(t);
 else if(d.act&&Object.hasOwn(actions,d.act))actions[d.act]();
 else if(d.csv)csvFile(staged?.id===d.csv?staged:byId(d.csv));
 else if(d.ics)calendarFile(staged?.id===d.ics?staged:byId(d.ics));
 else if(d.cite){
   const i=staged?.id===d.cite?staged:byId(d.cite),o=i.points[Number($('[data-chart]',reader)?.dataset.picked)]||i.points.at(-1);
   copyText(`${i.sourceName}，${i.year} 年 ${o.label}${i.title} ${num(o.value)} ${i.unit}${o.yoy==null?'':'（同比 '+rate(o.yoy)+'）'}。${safeURL(o.source||i.source)}`,'已复制所选统计期的数据和来源');
 }else if(d.point!=null)pointInfo(t);
 else if(d.month!=null){
  const [y,m]=ui.events.month.split('-').map(Number);
  const next=new Date(Date.UTC(y,m-1+Number(d.month),1));
  ui.events.month=Number(d.month)===0?chinaDay().slice(0,7):next.toISOString().slice(0,7);
  redrawResults('events');focusQuietly($('[data-month="'+d.month+'"]'));
 }else if(d.studio&&preview)studioAction(d.studio,t);
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='global-query'&&!e.isComposing)searchResults(t.value);
 if(t.dataset.query){ui[t.dataset.query].q=t.value;redrawResults(t.dataset.query)}
});
document.addEventListener('compositionend',e=>{if(e.target.id==='global-query')searchResults(e.target.value)});
document.addEventListener('change',e=>{
 const key=e.target.dataset.set;if(!key)return;
 const [k,field]=key.split('.');
 ui[k][field]=e.target.value;redrawResults(k);
});
// Hover is temporary. Move away to restore the last period explicitly clicked or chosen with a key.
document.addEventListener('pointerover',e=>{const p=e.target.closest('[data-point]');if(p&&e.pointerType==='mouse')pointInfo(p,false)});
document.addEventListener('pointerout',e=>{
 const columns=e.target.closest('.columns');
 if(!columns||e.pointerType!=='mouse'||columns.contains(e.relatedTarget))return;
 const picked=columns.closest('[data-chart]')?.dataset.picked;
 pointInfo($('[data-point="'+picked+'"]',columns),false);
});
document.addEventListener('focusin',e=>{if(e.target.matches('[data-point]'))pointInfo(e.target)});
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229)return;
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!reader.open&&!editor?.open&&ui.page!=='admin'){e.preventDefault();if(!quick.open)searchPanel();else if($('#global-query'))$('#global-query').focus();return}
 if(e.target.id==='global-query'){
  const rows=$$('.quick-option',quick);if(!rows.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();queryFocus=(queryFocus<0?(e.key==='ArrowDown'?0:rows.length-1):(queryFocus+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length);
   rows.forEach((r,j)=>r.classList.toggle('active',j===queryFocus));
   const node=rows[queryFocus],top=node.offsetTop;
   if(top<quick.scrollTop+80)quick.scrollTop=top-82;else if(top+node.offsetHeight>quick.scrollTop+quick.clientHeight)quick.scrollTop=top+node.offsetHeight-quick.clientHeight+10;
  }
  if(e.key==='Enter'){e.preventDefault();rows[Math.max(0,queryFocus)].click()}
 }
 if(e.target.matches('.point')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();focusQuietly(e.key==='ArrowRight'?e.target.nextElementSibling:e.target.previousElementSibling)}
});
function cancelSheet(d){
 if(d===reader)closeArticle();
 if(d===quick)hideSheet(quick);
 if(preview&&d===editor)closeEditor();
 if(preview&&d.id==='confirm')resolveAsk(false);
}
$$('dialog').forEach(d=>{
 d.addEventListener('cancel',e=>{e.preventDefault();cancelSheet(d)});
 d.addEventListener('click',e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancelSheet(d);
 });
});
// A short pull on the top handle dismisses a phone detail sheet. The body keeps native scrolling.
let pull=null, pullMotion=null;
function resetPull(){
 pull=null;pullMotion?.cancel();pullMotion=null;
 reader.classList.remove('drag-on');reader.style.removeProperty('translate');
}
reader.addEventListener('pointerdown',e=>{
 if(!compact.matches||e.button!==0||!e.isPrimary||!e.target.closest('.sheet-top')||e.target.closest('button,a')||reader.classList.contains('leave'))return;
 resetPull();reader.setPointerCapture(e.pointerId);
 pull={pointer:e.pointerId,y:e.clientY,time:performance.now(),distance:0};
 reader.classList.add('drag-on');
});
reader.addEventListener('pointermove',e=>{
 if(!pull||pull.pointer!==e.pointerId)return;
 pull.distance=Math.max(0,e.clientY-pull.y);
 if(!reduceMotion.matches)reader.style.translate='0 '+Math.min(pull.distance*.78,innerHeight*.48)+'px';
});
function settlePull(e){
 if(!pull||pull.pointer!==e.pointerId)return;
 const {distance,time}=pull,done=e.type==='pointerup'&&(distance>=84||distance>35&&performance.now()-time<210);
 const from=reader.style.translate||'0 0';
 pull=null;reader.classList.remove('drag-on');
 if(!reduceMotion.matches&&distance>0){
  pullMotion=reader.animate([{translate:from},{translate:done?'0 '+Math.max(190,distance+70)+'px':'0 0'}],{duration:done?200:345,easing:done?'ease-in':EASE,fill:'both'});
  pullMotion.onfinish=resetPull;
 }
 reader.style.removeProperty('translate');
 if(done)closeArticle();
}
reader.addEventListener('pointerup',settlePull);
reader.addEventListener('pointercancel',settlePull);
reader.addEventListener('scroll',()=>{
 const p=$('.progress',reader);if(p)p.style.transform=`scaleX(${reader.scrollTop/Math.max(1,reader.scrollHeight-reader.clientHeight)})`;
},{passive:true});
window.addEventListener('scroll',markScroll,{passive:true});
window.addEventListener('popstate',()=>route());
window.addEventListener('pageshow',()=>document.documentElement.classList.toggle('locked',!!$('dialog[open]')));
window.addEventListener('storage',e=>{
 if(e.key===SAVED_KEY){saved=loadLocal(SAVED_KEY,[]);updateStars();setCount();if(ui.page==='saved')drawPage('saved',false)}
 if(preview&&e.key===CONTENT_KEY&&!editor?.open){items=loadLocal(CONTENT_KEY,baseline);drawPage(ui.page,false);if(reading&&!isLive(byId(reading.id)))closeArticle()}
});
history.scrollRestoration='manual';
async function init(){
 if(!preview){main.innerHTML='<div class="container empty">正在读取帛盛商赛内容…</div>';items=await loadFeed()}
 route(true);
}
init();
