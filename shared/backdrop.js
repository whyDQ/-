'use strict';
// 整站共用一张固定底景。仅在文档初始化时绘制一次，无滚动、指针或路由监听。
// 两侧建筑用各自的坐标系定位，窄屏也能保留两侧轮廓。
function siteBackdrop(){
 const id='horizon-';
 const fill=name=>'url(#'+id+name+')';
 const defs=[];
 const grad=(name,colors,x=0,y=1)=>{
   defs.push(`<linearGradient id="${id+name}" x2="${x}" y2="${y}">${colors.map((s,n)=>`<stop offset="${n/(colors.length-1)}" stop-color="${s}"/>`).join('')}</linearGradient>`);
 };
 grad('white',['#ffffff','#ffffff','#e7eaef'],.18);
 grad('salt',['#fff','#f0f2f5','#c2c8d0'],.35);
 grad('zinc',['#f5f6f9','#cdd3db','#a5aebc'],.3);
 grad('mica',['#dce0e6','#b6bfcc','#7f8b9d'],.2);
 grad('titanium',['#bec5d1','#8d99aa','#637083'],.28);
 grad('steel',['#a7b0bf','#7d899e','#535f72'],.25);
 grad('dark',['#667389','#49566a','#313d50'],.4);
 grad('orange',['#ff983e','#ff620a','#fa4700'],.42);
 grad('copper',['#fa6108','#ea4600','#bd3100'],.16);

 defs.push(`<pattern id="${id}fins" width="5.5" height="4" patternUnits="userSpaceOnUse"><path d="M1 0V4" stroke="#727e92" stroke-width=".95" opacity=".38"/><path d="M2.4 0V4" stroke="white" stroke-width="1.8" opacity=".7"/></pattern>
 <pattern id="${id}slats" width="6" height="7" patternUnits="userSpaceOnUse"><path d="M0 1H6" stroke="#6d7788" stroke-width="2" opacity=".28"/><path d="M0 3H6" stroke="white" stroke-width="2" opacity=".64"/></pattern>
 <pattern id="${id}panels" width="7" height="12" patternUnits="userSpaceOnUse"><path d="M2 2v7" stroke="#f9fbff" stroke-width="2.3" opacity=".66"/></pattern>`);

 const palette=[['white','salt'],['white','zinc'],['salt','mica'],['zinc','titanium'],['mica','steel'],['titanium','dark'],['orange','copper']];
 function block([x,y,w,top='flat',texture='',tone=1,flip=false]){
   const [light,dark]=palette[tone];
   const seam=Math.round(w*.61), ridge=top==='cut'?-w*.36:top==='fold'?w*.31:top==='flat'?0:-w*.18;
   const h=570-y;
   const bright=`M0 0L${seam} ${ridge}V${h}H0Z`;
   const shade=`M${seam} ${ridge}L${w} ${top==='fold'?-w*.1:top==='cut'?-w*.15:0}V${h}H${seam}Z`;
   let roof='';
   if(top==='spire'||top==='step'){
    const a=w*.16,b=w*.34;
    roof=`<g fill="${fill(dark)}"><path d="M${a} 0v-30H${b}v-17H${w-b}v17H${w-a}V1Z"/><path fill="${fill(light)}" d="M${a} 0v-30H${b}v-17H${seam}V0Z"/>
    ${top==='spire'?`<path d="M${w/2-2.5} -47l2.5 -54 2.5 54Z"/>`:''}</g>`
   }
   return `<g transform="translate(${flip?x+w:x} ${y}) scale(${flip?-1:1} 1)">${roof}
    <path d="${bright}" fill="${fill(light)}"/><path d="${shade}" fill="${fill(dark)}"/>
    ${top==='fold'?`<path d="M0 0L${seam} ${ridge}L${w} ${-w*.1}L${w*.45} ${-w*.28}Z" fill="#fdfdff"/>
    <path d="M0 ${h}L${seam} ${ridge}V${h}Z" fill="#65718a" opacity=".12"/>`:''}
    ${texture?`<path d="${texture==='panels'?shade:bright}" fill="${fill(texture)}"/>`:''}
    <path d="M${seam} ${ridge+.6}V${h}" stroke="white" opacity=".66" stroke-width="1.2"/>
    <path d="M0 .7L${seam} ${ridge+.7}L${w} ${top==='fold'?-w*.1+.7:top==='cut'?-w*.15+.7:.7}" fill="none" stroke="#fff" stroke-width="1.35" opacity=".92"/></g>`;
 }

 // 左、右各三排。[左边距, 屋顶位置, 楼宽, 形状, 表面纹理, 色阶, 方向]
 const west=[
  [[-10,89,44,'point'],[34,166,32],[68,147,48,'cut','',1],[112,203,40],[147,192,46,'point'],[181,257,60],[232,239,45,'step'],[271,292,58],[320,338,51],[367,377,43,'cut'],[410,399,43],[449,422,60]],
  [[-14,189,61,'point','slats',2],[46,141,50,'spire','fins',2],[96,251,52,'cut','',2,true],[141,276,54,'flat','fins',1],[194,304,63,'point','',2],[257,347,54,'fold','',1],[311,382,48,'flat','slats',1],[359,407,64,'point','',1],[421,445,70]],
  [[-20,232,63,'cut','',3,true],[42,312,46,'flat','slats',4],[88,284,59,'fold','',3],[145,367,53,'point','fins',2],[198,352,54,'flat','panels',3],[251,411,90,'cut','',2],[332,436,56,'flat','',1],[381,462,84],[460,478,58]]
 ];
 const east=[
  [[-19,141,71,'point'],[42,203,39],[81,90,31,'point'],[108,174,47,'cut'],[151,212,44,'step'],[194,243,45,'point'],[239,248,33],[268,273,32,'cut'],[300,319,58,'flat'],[354,370,46,'step'],[400,374,46,'flat'],[442,425,56],[494,442,25]],
  [[-12,152,45,'step','slats',2],[29,116,56,'fold','',2],[86,226,55,'point','fins',1],[141,257,46,'flat','slats',2],[184,275,52,'cut','',2],[236,321,58,'point','panels',2],[292,382,54,'flat','',1],[340,360,64,'point','',1],[403,411,68],[467,450,52]],
  [[-6,271,55,'point','panels',4],[45,343,36,'flat','',2],[80,258,68,'cut','fins',3],[148,347,48,'flat','slats',4],[196,388,46,'point','',2],[241,369,68,'fold','',3],[309,424,72,'flat','fins',2],[380,440,62],[440,471,80]]
 ];
 const city=(side,rows)=>`<svg class="city city-${side}" viewBox="0 0 520 500" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
  ${rows.map((r,i)=>`<g class="buildings row-${i}">${r.map(block).join('')}</g>`).join('')}
 </svg>`;
 return `<svg width="0" height="0" class="horizon-defs" focusable="false"><defs>${defs.join('')}</defs></svg>
 <div class="sky"></div>
 ${city('west',west)}${city('east',east)}
 <div class="edge"></div>`;
}
document.getElementById('site-backdrop').innerHTML=siteBackdrop();
