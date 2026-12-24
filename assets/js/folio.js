(() => {
'use strict';
const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const hero=$('.hero');
const header=$('header'),menu=$('#toggle');
function setMenu(open){header.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>setMenu(!header.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target)) setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
const stage=$('#stage'),canvas=$('#cloud'),tabs=all('.chooser button');
const entries=['mine','uav','gold','yuexiu','twin','agv'];
const modelIds=tabs.map(tab=>entries.indexOf(tab.dataset.project));
const yaw=[-.29,-.5,-.33,-.42,-.55,.39],elevation=[.18,.37,.22,.27,.31,.32];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let seed=7813;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
// Reuse the local geometry builders. Keep the propeller axes in model coordinates.
function sample(id){
 const rows=[];
 function dot(x,y,z,c,p=1,s=1,fx=0){
  const bright=(c>>16)>150;
  rows.push([x,y-.69,z,p*(.74+random()*.51),s,bright?2:(c&255)>240?1:0,random(),id===1&&Math.abs(y-1.319)<.003&&Math.abs(x)>.3?1:fx]);
 }
 function line(a,b,c,p,s){
  const d=b.map((v,i)=>v-a[i]),n=Math.ceil(Math.hypot(...d)/.006);
  for(let k=0;k<n;k++)dot(a[0]+d[0]*k/n,a[1]+d[1]*k/n,a[2]+d[2]*k/n,c,p,s);
 }
 (id===5?window.buildNavigation:id<2?window.buildTerrain:window.buildArchitecture)(id,{dot,line,random});
 for(let i=0;i<560;i++){
  const a=random()*Math.PI*2,r=.48+random()*.78;
  dot(Math.cos(a)*r,random()*1.75-.17,Math.sin(a)*r,0x498aff,.12+random()**3*.54,.75+random()**6*1.8);
 }
 return new Float32Array(rows.flat());
}
const models=entries.map((_,i)=>sample(i));
const maxCount=Math.max(...models.map(m=>m.length))/8;
const T=window.THREE;
let renderer,world,cam,points,geom;
const pos=new Float32Array(maxCount*3),inks=new Float32Array(maxCount*4);
if(T && (window.WebGL2RenderingContext||window.WebGLRenderingContext)){
 try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,powerPreference:'low-power'});
  world=new T.Scene();cam=new T.Camera();
  geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
  geom.setAttribute('ink',new T.BufferAttribute(inks,4).setUsage(T.DynamicDrawUsage));
  const mat=new T.ShaderMaterial({
   vertexShader:'attribute vec4 ink; varying vec4 rgba; void main(){gl_Position=vec4(position.xy,0.,1.);gl_PointSize=position.z;rgba=ink;}',
   fragmentShader:'varying vec4 rgba; void main(){vec2 d=gl_PointCoord*2.-1.; float a=max(0.,1.-dot(d,d)); gl_FragColor=vec4(rgba.rgb,rgba.a*a);}',
   transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending
  });
  points=new T.Points(geom,mat);points.frustumCulled=false;world.add(points);
 }catch{renderer=null}
}
let flat=renderer?null:canvas.getContext('2d');
let index=tabs.findIndex(tab=>tab.getAttribute('aria-pressed')==='true'),previous=index,progress=1,clock=0,spin=0,tilt=0,targetX=0,targetY=0;
let azimuth=0,wait=0;
let drag=null,paused=motion.matches,visible=true,frame=0,last=0;
const palette=[[.065,.19,.98],[.24,.47,1],[.79,.89,1]];
const swatches=['#163dff','#477eff','#cbddff'];
function draw(id,angle,pitch,amount=1,ctx=flat,mini=false){
 const w=ctx?ctx.canvas.width:canvas.width,h=ctx?ctx.canvas.height:canvas.height;
 const scale=Math.min(w*.452,h*(id===1?.48:.49))/(1+.14*Math.abs(pitch-elevation[id]));
 const ca=Math.cos(angle),sa=Math.sin(angle),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const spinCos=Math.cos(clock*8),spinSin=Math.sin(clock*8);
 const cloud=models[id],drift=1-amount,sweep=.93-(clock*.38%2);
 const base=mini?2.25:clamp(scale*.008,1.95,5.3);
 if(ctx){ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter'}
 let count=0;
 for(let k=0;k<cloud.length;k+=8){
  let x=cloud[k],y=cloud[k+1],z=cloud[k+2];
  const rand=cloud[k+6],tint=cloud[k+5];
  const fx=cloud[k+7];
  if(!mini&&fx===1){
   const a=Math.sign(x)*.62,b=Math.sign(z)*.315,s=spinSin*Math.sign(a*b);
   const u=x-a,v=z-b;x=a+u*spinCos-v*s;z=b+u*s+v*spinCos;
  }
  if(!mini&&id===1&&y>0)y+=Math.sin(clock*1.85)*.024;
  if(drift>0){x+=drift*(rand-.5)*1.45;y+=drift*((rand*153%1)-.5)*.85;z+=drift*(rand*37%1-.5)}
  const depth=z*ca-x*sa,px=x*ca+z*sa,py=y*cp-depth*sp;
  const front=depth*cp+y*sp;
  let scan=mini?0:Math.max(0,1-Math.abs(y-sweep)*14);
  if(fx>=2){
   // Travel time along the route or angular phase of the lidar return.
   const phase=fx>=4?fx-4:fx-2;
   const lag=(clock*(fx>=4?.33:.21)+1-phase)%1;
   scan=mini?0:Math.max(0,1-lag*(fx>=4?6:12))*2.4;
   if(fx>=4 && (mini||lag>.175))continue;
  }
  const energy=(id===5 && mini?.45:1)*cloud[k+3]*(.98+front*.48+scan*.9)*amount;
  const size=base*cloud[k+4]*(1+scan*.2);
  if(ctx){
   ctx.fillStyle=swatches[tint];ctx.globalAlpha=Math.min(1,energy*(mini?.34:.67));
   const r=size*.63;ctx.fillRect(w*.5+px*scale-r*.5,h*.51-py*scale-r*.5,r,r);
  }else{
   const j=count*3,m=count*4,c=palette[tint];
   pos[j]=px*scale*2/w;pos[j+1]=py*scale*2/h-.02;pos[j+2]=size;
   inks[m]=c[0]+scan*.31;inks[m+1]=c[1]+scan*.27;inks[m+2]=1;inks[m+3]=energy;
   count++;
  }
 }
 if(!ctx){
  geom.setDrawRange(0,count);
  geom.attributes.position.needsUpdate=true;geom.attributes.ink.needsUpdate=true;
  renderer.render(world,cam);
 }
}
tabs.forEach((el,i)=>{
 const id=modelIds[i];
 draw(id,yaw[id],elevation[id],1,el.querySelector('canvas').getContext('2d'),true);
});
// Reuse the existing scan as a static illustration over the survey map.
const flightFigure = document.getElementById('flight-figure');
if (flightFigure) draw(1,-.48,.37,1,flightFigure.getContext('2d'),true);
function render(){
 const out=progress<.4,id=modelIds[out?previous:index];
 const u=out?1-progress/.4:(progress-.4)/.6;
 const amount=out?.08+.92*u*u:.08+.92*(1-(1-u)**3);
 draw(id,yaw[id]+spin+azimuth+(out?-1:1)*(1-amount)*.5,elevation[id]+tilt,amount);
}
function tick(now){
 frame=0;
 const dt=Math.min((now-last)*.001,.05);last=now;
 if(!paused){
  clock+=dt;
  if(!drag && progress===1 && now>wait) azimuth+=dt*.235;
 }
 progress=motion.matches?1:Math.min(1,progress+dt/1.05);
 const f=motion.matches?1:1-Math.exp(-dt*13);
 spin+=(targetX-spin)*f;tilt+=(targetY-tilt)*f;
 render();
 if(!paused||progress<1||Math.abs(spin-targetX)+Math.abs(tilt-targetY)>.001)request();
}
function request(){
 if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
}
function resize(){
 const dpr=Math.min(2,devicePixelRatio),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
 if(renderer)renderer.setSize(w,h,false);else{canvas.width=w;canvas.height=h}
 request();
}
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)request()}).observe(stage);
document.addEventListener('visibilitychange',request);
function reset(){
 targetX=targetY=0;
 spin=Math.atan2(Math.sin(spin+azimuth),Math.cos(spin+azimuth));
 azimuth=0;wait=performance.now()+800;request();
}
function show(n){
 const id=(n+tabs.length)%tabs.length;
 if(index===id){reset();return}
 if(progress>=.4)previous=index;
 index=id;progress=motion.matches||previous===index?1:0;
 reset();
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 $('.counter b').textContent='0'+(index+1);
 $('.caption span').textContent=tabs[index].dataset.title||tabs[index].textContent;
 $('.caption').href='work/'+tabs[index].dataset.project+'.html';
}
tabs.forEach((b,i)=>b.onclick=()=>show(i));
$('#prev').onclick=()=>show(index-1);$('#next').onclick=()=>show(index+1);
$('#reset').onclick=canvas.ondblclick=reset;
function pause(value){
 paused=value;
 const btn=$('#motion'),label=paused?'播放动画':'暂停动画';
 btn.title=label;btn.setAttribute('aria-label',label);
 btn.querySelector('path').setAttribute('d',paused?'M7 5L18 12 7 19Z':'M8 5v14M16 5v14');
 request();
}
$('#motion').onclick=()=>pause(!paused);
motion.addEventListener('change',()=>pause(motion.matches));
pause(paused);
function keyboard(e){
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));
  if(tabs.includes(e.target))tabs[index].focus({preventScroll:true});
 }
 if(e.target===canvas){
  if(e.key==='Enter')$('.caption').click();
  if(e.key===' '){e.preventDefault();pause(!paused)}
  if(e.key==='Home')reset();
 }
}
stage.onkeydown=$('.pager').onkeydown=keyboard;
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 drag={x:e.clientX,y:e.clientY,a:targetX,b:targetY};
 canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{
 if(!drag||!e.isPrimary)return;
 targetX=drag.a+(e.clientX-drag.x)*.009;
 targetY=clamp(drag.b+(e.clientY-drag.y)*.005,-.6,.64);request();
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;wait=performance.now()+1400};
function scroll(){header.classList.toggle('scrolled',scrollY>36)}
addEventListener('scroll',scroll,{passive:true});scroll();
resize();
const ease='cubic-bezier(.19,1,.22,1)';
function enter(el,delay=0){
 if(motion.matches||!el.animate)return;
 el.getAnimations().filter(a=>a.id==='reveal').forEach(a=>a.cancel());
 el.animate([{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'translateY(0)'}],{id:'reveal',duration:910,delay,easing:ease,fill:'backwards'});
}
all('.kicker,h1>span,.intro p,.actions,.dock .pager').forEach((el,i)=>enter(el,65*i));
if(window.IntersectionObserver){
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){enter(e.target);observer.unobserve(e.target)}}),{threshold:.06});
 all('.project,.bio,.timeline div,.mail').forEach(el=>observer.observe(el));
}
const cards=all('.project'),filters=all('.filters button');
function filter(kind){
 filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
 let count=0;
 cards.forEach(card=>{
  card.hidden=kind!=='all'&&!card.dataset.types.split(' ').includes(kind);
  if(!card.hidden) enter(card,count++*45);
 });
 $('sup').textContent=String(count).padStart(2,'0');
}
filters.forEach(b=>b.onclick=()=>filter(b.dataset.kind));
const initial=new URLSearchParams(location.search).get('focus');
if(filters.some(b=>b.dataset.kind===initial))filter(initial);
})();
