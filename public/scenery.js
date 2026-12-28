// One canvas is shared by every mode. A lost or unsupported GPU leaves the
// existing Canvas renderer, controls and saves available without a page reload.
const scenery=(()=>{
 'use strict'
 const cpu=$('software'),surface=$('scenery'),roster=$('heroes'),open=$('openVista'),panel=$('vista')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const direct={'#vista=sunset':0,'#vista=lake':1,'#vista=snow':3}
 let requested=direct[location.hash],pref={}
 try{pref=JSON.parse(localStorage.getItem('emberwood-light'))||{}}catch{}
 let level=['auto','high','low','off'].includes(pref.level)?pref.level:'auto'
 let blur=pref.blur??!reduced.matches
 let renderer,raster,failed=false,noGL=false,lost=false,scene=0,drag=null,yaw=0,pitch=0,stamp=-1,first=true
 const levels={auto:'자동',high:'고화질',low:'절전',off:'2D'}
 addEventListener('hashchange',()=>{
  if(mode==='heroes'&&direct[location.hash]!=null)requested=direct[location.hash]
 })
 function clear(){
  cpu.hidden=surface.hidden=true;roster.classList.remove('lit');open.hidden=true
  if(!panel.hidden)view(false)
 }
 surface.addEventListener('webglcontextlost',event=>{
  event.preventDefault();lost=true;renderer=null;surface.hidden=true;stamp=-1
 })
 surface.addEventListener('webglcontextrestored',()=>{lost=failed=noGL=false;stamp=-1})
 function run(s){
  if(failed||level==='off')return false
  try{
   s.quality=level==='low'?.61:level==='high'?1:s.preview?(panel.hidden?.8:1):sceneQuality
   s.blur=blur
   if(!renderer&&!noGL&&!lost){
    const gl=surface.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false})
    if(!gl)noGL=true
    else renderer=window.emberLighting(gl)
   }
   if(renderer){
    renderer.draw(s);surface.hidden=false;cpu.hidden=true
    if(raster){raster=null;cpu.width=cpu.height=1}
   }else{
    if(!raster)raster=window.emberRaster.create(cpu)
    if(!raster.draw(s))return false
    surface.hidden=true;cpu.hidden=false
   }
   return true
  }catch(err){
   if(!noGL&&!lost){
    console.warn('실시간 조명 전환',err.message);noGL=true;renderer?.dispose();renderer=null
    return run(s)
   }
   console.warn('환경 조명을 사용할 수 없어 기본 배경으로 전환합니다.',err)
   failed=true;renderer=null;clear();return false
  }
 }
 function begin(s){
  c.setTransform(dpr,0,0,dpr,0,0)
  const lit=s.source&&run({...s,preview:false,props:s.field?land.props:null})
  if(lit){
   worldDrawCount++;c.clearRect(0,0,width,height)
  }else{
   cpu.hidden=surface.hidden=true;c.fillStyle='#0e0911';c.fillRect(0,0,width,height)
  }
  return !!lit
 }
 function title(ts){
  if(failed||document.hidden)return
  if(requested!=null){
   change(requested);requested=null
   if(level==='off')level='auto'
   view(true)
  }
  if(level==='off')return
  if(first){first=false;return}
  if(stamp>=0&&ts-stamp<(panel.hidden?(reduced.matches?1000:65):32))return
  stamp=ts
  if(run({zone:scene,area:-1,preview:true,W:2000,H:2000,x:0,y:0,w:2000,h:2000,t:ts*.001,yaw:yaw-(width/height<.64?.029:0),pitch})){
   roster.classList.add('lit');open.hidden=false
  }
 }
 const choices=[...panel.querySelectorAll('[data-land]')]
 function change(n){
  scene=n;yaw=pitch=0;stamp=-1
  for(const button of choices)button.setAttribute('aria-pressed',+button.dataset.land===n?'true':'false')
 }
 function view(show){
  panel.hidden=!show;roster.classList.toggle('viewing',show)
  drag=null;stamp=-1
  if(show){roster.scrollTop=0;$('leaveVista').focus()}
  else{
   yaw=pitch=0;open.focus({preventScroll:true})
   if(direct[location.hash]!=null&&location.protocol!=='file:')history.replaceState(null,'',location.pathname+location.search)
  }
 }
 function saveSettings(){
  try{localStorage.setItem('emberwood-light',JSON.stringify({level,blur}))}catch{}
  if(level==='off'){
   clear();renderer?.dispose();renderer=null;raster=null;cpu.width=cpu.height=1
  }
  stamp=-1
 }
 function controls(){
  if(failed)return '<small>그래픽　·　기본 2D 배경</small>'
  return row('환경 그래픽',level==='off'?'2D':noGL||lost?'호환 모드':level==='auto'?'3D · 자동 조절':'3D · '+levels[level])+
   '<div class="switch graphics">'+Object.entries(levels).map(([k,v])=>btn('visual:'+k,v,k===level?'picked':'')).join('')+'</div>'+
   (level==='off'?'':btn('motion','모션 블러　'+(blur?'켜짐':'꺼짐'),'subtle'))
 }
 function set(value){
  if(value==='motion')blur=!blur
  else if(Object.hasOwn(levels,value))level=value
  saveSettings()
 }
 function key(k){
  if(panel.hidden){
   if(document.activeElement!==open||!['Enter','Space','KeyJ'].includes(k))return false
   open.click();return true
  }
  if(k==='Escape')view(false)
  else if(['Enter','Space','KeyJ'].includes(k))document.activeElement?.click()
  else if(k==='ArrowLeft'||k==='ArrowRight'){
   const j=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true')
   const button=choices[(j+(k==='ArrowLeft'?2:1))%3]
   button.click();button.focus()
  }else if(k==='Tab'){
   const buttons=[$('leaveVista'),...choices]
   buttons[(buttons.indexOf(document.activeElement)+1)%buttons.length].focus()
  }
  return true
 }
 open.onclick=()=>view(true)
 $('leaveVista').onclick=()=>view(false)
 choices.forEach(b=>b.onclick=()=>change(+b.dataset.land))
 panel.onpointerdown=e=>{
  if(!e.isPrimary||e.target.closest('button'))return
  panel.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
 }
 panel.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  yaw=clamp(drag.yaw-(e.clientX-drag.x)/height*.68,-.42,.42)
  pitch=clamp(drag.pitch+(e.clientY-drag.y)/height*.46,-.21,.2)
 }
 panel.onlostpointercapture=()=>{drag=null}
 return {begin,title,controls,set,key,viewing:()=>!panel.hidden}
})()
