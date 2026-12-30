// Retain each series' period between the overview chart, the detail panel and its source.
const chosenPeriod=new Map();
function periodFor(i,idx){
 const n=Number.isInteger(idx)?idx:i.points.findIndex(p=>p.label===chosenPeriod.get(i.id));
 return n>=0&&n<i.points.length?n:i.points.length-1;
}
function periodSource(i,n){
 const href=safeURL(i.points[n]?.source)||safeURL(i.source);
 return ext(href,i.sourceName)||esc(i.sourceName);
}
function hasGrowth(i){return i.points.some(p=>p.yoy!=null)}
function metricSwitch(i,k,v){
 return hasGrowth(i)?choice(k,[['value','数值'],['yoy','同比']],v):'';
}
function chart(i,metric='value',where='overview',selection=i.points.length-1){
 const Y=metric==='yoy',data=i.points,all=data.map(x=>x[metric]).filter(a=>a!=null);
 if(!all.length)return empty('暂无该指标');
 const unit=Y?'%':i.unit;
 let max=Math.max(0,...all),min=Math.min(0,...all),span=max-min||1;
 const step=Math.pow(10,Math.floor(Math.log10(span)))/2;
 max=Math.ceil(max/step)*step||step; min=Math.floor(min/step)*step;
 const pos=v=>100*(max-v)/(max-min);
 let w=1000,h=228;
 const xy=(v,n)=>[w*(n+.5)/data.length,h*pos(v)/100].join(',');
 const ticks=Array.from({length:5},(_,idx)=>max-(max-min)*idx/4);
 const tLabel=v=>num(v);
 const makeLine=()=>{
  let d='',on=false;
  data.forEach((o,n)=>{if(o[metric]==null)on=false;else{d+=(on?' L':' M')+xy(o[metric],n);on=true}});
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="line-svg" aria-hidden="true"><path d="${d}" vector-effect="non-scaling-stroke" stroke-width="3" fill="none" stroke="currentColor" stroke-linejoin="round"/></svg>`;
 };
 return `<div class="chart" data-chart="${i.id}" data-metric="${metric}" data-where="${where}" data-picked="${selection}">
 <div class="plot"><div class="plot-inner">
  ${ticks.map((t,n)=>`<div class="tick" style="top:${n*25}%"><span>${tLabel(t)}${Y?'%':''}</span></div>`).join('')}
  ${min<0?`<div class="tick zero" style="top:${pos(0)}%"></div>`:''}
  ${Y?makeLine():''}
  <div class="columns ${data.length>10?'dense':''}">
  ${data.map((o,n)=>{
   const val=o[metric],display=val==null?'—':Y?rate(val):num(val)+' '+unit;
   return `<button class="point ${n===selection?'selected':''}" data-point="${n}" aria-pressed="${n===selection}" aria-label="${esc(o.label+' '+display)}">
   ${val==null?'':Y?`<i class="dot" style="top:${pos(val)}%"></i>`:`<i class="bar" style="top:${Math.min(pos(0),pos(val))}%;height:${Math.abs(pos(val)-pos(0))}%"></i>`}
   <span>${esc(o.label.replace(/^1[–—-]/,'').replace(/月$/,''))}</span></button>`;
  }).join('')}</div></div></div>
  <div class="axis-caption"><span>${esc(i.year)} 年 · ${i.points.every(o=>/^1[–—-]\d+月$/.test(o.label))?'自 1 月累计至各月':'统计期'}</span><span>单位 · ${esc(unit)}</span></div></div>`;
}
function readout(i,n){
 const o=i.points[n];
 return `<p class="stat-time">${esc(i.year)} 年 ${esc(o.label.replace(/月$/,' 月'))}</p>
 <div class="stat-number"><strong>${num(o.value)}</strong> <span>${esc(i.unit)}</span></div>
 <p class="stat-rate">同比 <strong>${rate(o.yoy)}</strong></p>`;
}
function overview(arr,idx){
 if(!arr.length)return '';
 let i=arr.find(x=>x.id===ui.chart)||arr[0];
 ui.chart=i.id;
 const n=periodFor(i,idx);
 if(!hasGrowth(i))ui.metric='value';
 const opts=arr.map(x=>[x.id,esc(x.title)]);
 return `<div class="viz" data-viz>
 <div class="viz-head">
 ${choice('chart',opts,i.id,'viz-tabs')}
 ${metricSwitch(i,'metric',ui.metric)}
 </div>
 <div class="viz-body"><div class="figures"><h3>${esc(i.title)}</h3><div data-readout>${readout(i,n)}</div><a class="jump" href="${articleHref(i)}">查看明细 ${icon('arrow',16)}</a></div>
 ${chart(i,ui.metric,'overview',n)}</div>
 <div class="viz-foot"><span>来源 · <span data-point-source>${periodSource(i,n)}</span></span>
 <button class="jump" data-csv="${i.id}">${icon('download',16)}下载 CSV</button></div>
 </div>`;
}
function dataList(arr){
 return `<div class="data-items"><div class="data-row data-heading"><span>指标</span><span>统计期</span><span>数值</span><span>同比</span><span>操作</span></div>
 ${arr.map(i=>{
 const o=i.points.at(-1);
 return `<article class="data-row"><a href="${articleHref(i)}"><b>${esc(i.title)}</b> ${icon('ne',17)}</a><span>${esc(i.year)} 年 ${esc(o.label.replace(/月$/,' 月'))}</span><span><b>${num(o.value)}</b> ${esc(i.unit)}</span><span>${rate(o.yoy)}</span><div><button class="round" data-csv="${i.id}" title="下载 CSV" aria-label="下载 ${esc(i.title)}">${icon('download',19)}</button>${bookmark(i)}</div></article>`}).join('')}</div>`;
}
function articleHeading(i){
 // Keep a quoted competition title together when it fits the line.
 const parts=i.type==='event'&&i.title.match(/^(.{4,})([“「《][^”」》]{2,14}[”」》].{0,5})$/u);
 if(!parts)return esc(i.title);
 return '<span class="title-run">'+esc(parts[1])+'</span><wbr><span class="title-run">'+esc(parts[2])+'</span>';
}
function articleMarkup(i,draft=false){
 const shareLabel=preview?i.source?"复制标题和来源":"复制标题":"复制链接";
 const body=i.type==='event'?eventBody(i):i.type==='guide'?guideBody(i):dataBody(i,draft);
 const also=i.type==='event'?live('guide').filter(x=>linkedEvents(x).includes(i.id)):i.type==='guide'?linkedEvents(i).map(byId).filter(x=>x&&isLive(x)&&x.type==='event'):[];
 return `<div class="sheet-top">
   <button class="sheet-return" aria-label="返回" data-act="close-reader">${icon('back',17)} ${draft?'返回编辑':TYPES[i.type]}</button>
   <div>${draft?'':bookmark(i)+`<button class="round" data-act="share" aria-label="${shareLabel}" title="${shareLabel}">${icon('link',19)}</button>`}
   <button class="round x-bg" aria-label="关闭" data-act="close-reader" autofocus>${icon('close',18)}</button></div>
   <i class="progress"></i>
  </div>
  <article class="document ${i.type}-doc">
   <div class="article-kicker"><span class="spot"></span>${esc(i.category)} ${i.type==='event'?`<i></i>${phase(i)}`:''}</div>
   <h1 id="article-title">${articleHeading(i)}</h1>
   ${body}
   ${!draft&&also.length?`<aside class="related"><h2>${i.type==='event'?'引用该赛事的攻略':'关联赛事'}</h2>${also.map(simpleRow).join('')}</aside>`:''}
  </article>`;
}
function eventBody(i){
 const prov=Array.isArray(i.provincial)?i.provincial:[];
 const provBase=new URL('/s/'+encodeURIComponent(i.id)+'/',safeURL(cfg.portalBase)||location.origin).href;
 const provHtml=prov.length?`<div class="prov-box"><h2>省赛通知</h2><p class="prov-tip">选择你所在的省份，查看该省省赛通知：</p><div class="prov-list">${prov.map(p=>`<a class="prov-btn" href="${esc(provBase+'#prov-'+encodeURIComponent(p.province))}">${esc(p.name||(p.province+'省赛通知'))}</a>`).join('')}</div></div>`:'';
 const facts=[['截止时间',fmt(i.deadline)],['组队人数',i.teamSize],['参赛形式',i.mode],['参赛费用',i.fee===0?'免费':Number(i.fee)>0?'¥ '+num(i.fee):'见原文']];
 const rows=String(i.body||'').trim().split(/\n+/).map(s=>s.split(/[|｜]/).map(t=>t.trim())).filter(([title])=>title);
 const start=rows.filter(([,date])=>date==='即日起');
 if(i.deadline)start.push(['报名截止',fmt(i.deadline)]);
 const schedule=[...start,...rows.filter(([,date])=>date!=='即日起')];
 return `<div class="byline">${i.organizer?'主办方 · '+esc(i.organizer):'帛盛商赛'} </div>
  <div class="facts">${facts.map(([label,v])=>`<div><small>${label}</small><b>${esc(v||'见原文')}</b></div>`).join('')}</div>
  <div class="article-actions">${ext(i.source,'查看通知原文','pill primary')}
  ${i.deadline&&daysLeft(i.deadline)>=0?`<button class="pill outline" data-ics="${i.id}">${icon('addDate',18)}加入日历</button>`:''}</div>
  <p class="small-print">本站仅提供赛事资讯。具体时间、报名方式与参赛要求以主办方通知为准。</p>
  ${provHtml}
  <h2>赛事介绍</h2><p>${esc(i.summary)}</p>
  ${i.audience?`<p><b>参赛对象</b>　${esc(i.audience)}</p>`:''}
  ${i.tags?.length?`<p><b>赛事关键词</b>　${esc(i.tags.join(' · '))}</p>`:''}
  ${schedule.length?`<h2>赛程安排</h2><ol class="timeline">${schedule.map(([k,date])=>`<li><b>${esc(k)}</b><span>${esc(date||'时间待定')}</span></li>`).join('')}</ol>`:''}
  <div class="doc-source">${esc(i.date?'更新于 '+fmt(i.date):'')}　${ext(i.source,'原始赛事页面')}</div>`;
}
function guideBody(i){
 const para=s=>{const m=s.match(/^##\s+([\s\S]+)/)||s.match(/^\/(?!\/)\s*([\s\S]+)/);return m&&m[1].trim()?`<h2>${esc(m[1].trim())}</h2>`:s.startsWith('> ')?`<blockquote>${esc(s.slice(2))}</blockquote>`:`<p>${esc(s).replaceAll('\n','<br>')}</p>`};
 return `<div class="byline">帛盛商赛 <i></i> 约 ${lengthOf(i)} 分钟 <i></i> ${fmt(i.date)}</div>
 <p class="standfirst">${esc(i.summary)}</p>
 <div class="article-photo">${picture(i,true)}</div>
 ${String(i.body||'').split(/\n\s*\n/).map(s=>para(s.trim())).join('')}
 ${i.source?`<div class="doc-source">${ext(i.source,'查看参考资料')}</div>`:''}`;
}
function dataBody(i,draft=false){
 const n=draft?i.points.length-1:periodFor(i),metric=!draft&&ui.chart===i.id&&hasGrowth(i)?ui.metric:'value';
 return `<div class="byline">${esc(i.sourceName)} <i></i> 更新于 ${fmt(i.date)}</div>
 <p>${esc(i.summary)}</p>
 <div class="article-viz" data-viz><div class="article-viz-top"><div data-readout>${readout(i,n)}</div>${metricSwitch(i,'readMetric',metric)}</div>
 <div data-chart-slot>${chart(i,metric,'detail',n)}</div></div>
 <div class="article-actions"> <button class="pill dark" data-csv="${i.id}">${icon('download',17)}下载 CSV</button>
 <button class="pill outline" data-cite="${i.id}">${icon('copy',17)}复制引用</button></div>
 <h2>数据明细</h2>
 <table><thead><tr><th>${esc(i.year)} 年</th><th>数值（${esc(i.unit)}）</th><th>同比</th><th>来源</th></tr></thead>
 <tbody>${[...i.points].reverse().map(o=>`<tr><td>${esc(o.label)}</td><td>${num(o.value)}</td><td>${rate(o.yoy)}</td><td>${ext(o.source||i.source,'原文')||'—'}</td></tr>`).join('')}</tbody></table>
 <div class="doc-source">数据来源　${ext(i.source,i.sourceName)||esc(i.sourceName)}</div>`;
}
function about(){
 return `<div class="container about-page"><div class="about-hero">
 <div><h1>帛盛商赛</h1><p>我们为大学生整理比赛通知和备赛方法。你可以在这里挑选一场比赛，和队友讨论选题，找到靠谱的备赛经验。</p>
 <a class="pill primary" href="#events">浏览赛事 ${icon('ne',19)}</a></div>
 <img src="${asset('guide')}" alt="帛盛商赛备赛手册"></div>
 <div class="about-body"><h2>使用说明</h2><div>
 <h3>如何报名？</h3><p>打开赛事通知，查看截止日期、参赛对象和报名原文。帛盛商赛不收集报名材料，具体流程请按主办方要求办理。</p>
 <h3>怎样收藏和设置提醒？</h3><p>点书签就能收藏赛事和攻略，收藏保存在当前浏览器。点击「加入日历」下载日历文件，导入常用日历即可查看截止日。</p>
 </div></div></div>`;
}
