'use strict';
// Field and campaign share a renderer. The room owns the map state and the
// positions of its obstacles. Frame the same party on every screen shape.
const fieldView=(()=>{
 const mapW=336,mapH=194
 let current=-1,epoch=0,photo=null,overview=null,cam=null
 let layer=null,button=null,mini=null,hint=null,lastMap=-1,expanded=false
 let attack=null,mapTitle=null,mapGrid=null,gridContent=''
 const pinColor={ally:'#70ffe1',self:'#ffdf80',goal:'#fff4c0',enemy:'#ff5d68',down:'#ff8ed4'}
 function releaseMap(){
  epoch++
  if(current>=0)land.release()
  current=-1;cam=null
  photo?.close?.();photo=null
  if(overview)overview.width=overview.height=1
  overview=null;lastMap=-1
 }
 function dispose(){
  releaseMap()
  layer?.remove();layer=button=mini=hint=null;expanded=false
  attack?.classList.remove('canUse')
  attack=mapTitle=mapGrid=null;gridContent=''
 }
 function toggle(){
  if(!layer?.isConnected||layer.hidden)return
  expanded=!expanded
  layer.classList.toggle('expanded',expanded)
  button.setAttribute('aria-expanded',String(expanded))
  lastMap=-1
 }
 addEventListener('keydown',e=>{
  if(mode!=='party'||!layer?.isConnected||layer.hidden||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='KeyM'){toggle();e.preventDefault()}
 })
 function mount(){
  const root=$('party')
  if(layer?.isConnected||!root)return
  layer=document.createElement('section');layer.id='fieldUI';expanded=false
  layer.innerHTML='<button id="fieldMap" aria-label="협동 지도" aria-expanded="false"><canvas width="336" height="194"></canvas><span class="mapTitle"></span><span class="mapGrid"></span><span class="mapLegend">금색은 나 · 민트색은 동료 · 붉은색은 적<br>전투가 계속됩니다. 지도를 눌러 닫으세요.</span></button><div id="fieldAction"></div>'
  button=layer.querySelector('button');button.onclick=toggle
  mini=layer.querySelector('canvas').getContext('2d');hint=layer.querySelector('#fieldAction')
  attack=$('actattack');mapTitle=layer.querySelector('.mapTitle');mapGrid=layer.querySelector('.mapGrid')
  root.append(layer);lastMap=-1;gridContent=''
 }
 function setup(g){
  releaseMap();current=g.area
  if(expanded)toggle()
  const exits=g.props.filter(o=>o.type==='gate')
  overview=document.createElement('canvas');overview.width=mapW;overview.height=mapH
  const m=overview.getContext('2d')
  function darken(){
   m.fillStyle='#09061791';m.fillRect(0,0,mapW,mapH)
  }
  if(g.field){
   land.init(g.zone,g.area*9277+113,g.width,g.height,exits,[],g.area%9,g.rocks)
   m.save();m.scale(mapW/g.width,mapH/g.height)
   land.draw(m,0,0,g.width,g.height,0);m.restore();darken()
  }else{
   const token=epoch
   imageFor(regionPhoto(g.area)).then(image=>{
    if(epoch!==token){image.close?.();return}
    photo=image;m.drawImage(image,0,0,mapW,mapH);darken()
   }).catch(()=>{ /* Keep a visible floor and interactive exits if a photo fails. */ })
  }
 }
 function updateMap(g,me,frames,view){
  if(g.time>=lastMap&&g.time-lastMap<(expanded?.095:.16))return
  lastMap=g.time
  const count=[1,10,19,28,37,46].filter(i=>g.done[i]).length
  const caption=expanded?(g.area===54?'가시나무 심장부':regions[g.zone])+' · 문장 '+count+'/6':'지도 '+(touch?'':'M　')+'◆ '+count+'/6'
  if(mapTitle.textContent!==caption)mapTitle.textContent=caption
  if(height<=550&&!expanded)return
  const m=mini,sx=mapW/g.width,sy=mapH/g.height
  m.fillStyle='#170f1d';m.fillRect(0,0,mapW,mapH)
  m.drawImage(overview,0,0)
  m.strokeStyle='#eddbcf9e';m.lineWidth=1.6;m.strokeRect(view.x*sx,view.y*sy,view.w*sx,view.h*sy)
  const marker=(o,color,r,shape)=>{
   m.save();m.translate(o.x*sx,o.y*sy)
   m.beginPath();m.fillStyle=color;m.strokeStyle='#0c0710';m.lineWidth=2
   if(shape==='diamond'){m.rotate(.7854);m.rect(-r,-r,r*2,r*2)}
   else if(shape==='cross'){m.rect(-r,-3,r*2,6);m.rect(-3,-r,6,r*2)}
   else m.arc(0,0,r,0,T)
   m.stroke();m.fill();m.restore()
  }
  for(const o of g.props){
   if(o.type==='crate'||!visibleProp(g,o))continue
   if(o.type==='gate')marker(o,o.locked?'#c17b85':'#f5e6bd',6,'diamond')
   else marker(o,o.type==='rune'?'#de9bff':'#e2a04a',4,'diamond')
  }
  for(const a of frames.values())if(!a.spirit&&a.kind&&a.hp>0&&!a.sleep)marker(a,pinColor.enemy,a.big?8:4)
  if(g.focus){
   m.strokeStyle='#fff7c2';m.lineWidth=2.5;m.beginPath()
   m.arc(g.focus.x*sx,g.focus.y*sy,12+2*sin(clock*5),0,T);m.stroke()
  }
  for(const a of g.players){
   if(a.id!==me.id)marker(frames.get(a.id)||a,a.hp>0?pinColor.ally:pinColor.down,7,a.hp>0?'diamond':'cross')
  }
  marker(frames.get(me.id)||me,pinColor.self,8,'diamond')
  if(expanded){
   const start=min(g.zone,5)*9
   const html=atlas[min(g.zone,5)].map((name,j)=>{
    const i=start+j
    const state=g.area===i?'here':g.done[i]?'done':g.visited[i]?'seen':''
    return '<span class="'+state+'">'+(state==='here'?'◆ ':g.done[i]?'✓ ':'')+name+'</span>'
   }).join('')
   if(gridContent!==html){mapGrid.innerHTML=html;gridContent=html}
  }
 }
 function guides(g,me,frames,v){
  const placed=[]
  function guide(o,color,label){
   if(!o)return
   const x=(o.x-v.x)*v.scale,y=(o.y-v.y-28)*v.scale
   if(x>20&&x<width-20&&y>57&&y<height-46)return
   const marginY=min(height*.28,touch?132:83)
   const a=atan2(y-height/2,x-width/2),r=min((width/2-24)/abs(cos(a)),(height/2-marginY)/abs(sin(a)))
   const px=round(width/2+cos(a)*r),py=round(height/2+sin(a)*r)
   if(placed.some(p=>hypot(px-p.x,py-p.y)<40))return
   placed.push({x:px,y:py})
   local(px,py,()=>{
    circle(0,0,15,'#100b16df');c.rotate(a)
    c.fillStyle=color;c.beginPath();c.moveTo(9,0);c.lineTo(-6,-8);c.lineTo(-3,0);c.lineTo(-6,8);c.closePath();c.fill()
   })
   if(label)textAt(label,clamp(px,48,width-48),py+31,color,13)
  }
  for(const a of g.players)if(a.id!==me.id&&a.hp<=0)guide(a,pinColor.down,'소생')
  guide(g.focus,pinColor.goal,'목표')
  for(const a of g.players)if(a.id!==me.id&&a.hp>0)guide(frames.get(a.id)||a,pinColor.ally,a.name.slice(0,5))
 }
 function visibleProp(g,o){
  return !(o.id&&g.boxes[o.id]||o.type==='rune'&&g.done[g.area])
 }
 function cameraFor(g,frames){
  // Include downed allies. Their revival circle must stay visible, too.
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const p of g.players){
   const a=frames.get(p.id)||p
   l=min(l,a.x);r=max(r,a.x);t=min(t,a.y);b=max(b,a.y)
  }
  // Keep nameplates below the quest band. On a phone in landscape reserve
  // the sides for controls instead of taking height away from the playfield.
  const short=height<=550,vertical=width<height
  const side=short?min(184,width*.215):min(38,width*.032)
  const top=short?min(78,height*.21):vertical?min(211,height*.277):min(134,height*.18)
  const bottom=short?min(48,height*.115):vertical?min(192,height*.25):107
  const usableW=width-2*side,usableH=height-top-bottom
  const preferred=max(width/(g.field?1710:1672),height/(vertical?1240:970))
  const fit=min(usableW/(r-l+222),usableH/(b-t+276))
  const z=min(preferred,fit)
  const now=performance.now()
  if(!cam||cam.w!==width||cam.h!==height)cam={x:l,y:t,scale:z,w:width,h:height,at:now}
  const dt=clamp((now-cam.at)*.001,0,.12)
  cam.at=now
  // Use time-based damping for 30/60/120 Hz. Zooming in is slower than
  // zooming out. The hard limit still includes everyone after a dash or warp.
  const limit=min(usableW/(r-l+156),usableH/(b-t+204))
  if(abs(z-cam.scale)<.001)cam.scale=z
  const scale=cam.scale=min(limit,cam.scale+(z-cam.scale)*(1-Math.exp(-dt*(z>cam.scale?3:10))))
  const w=width/scale,h=height/scale,pan=1-Math.exp(-dt*10)
  function axis(before,goal,size,map,low,high){
   const v=size>=map?map*.5:clamp(goal,size/2,map-size/2)
   const center=dt<=0||abs(v-before)>size*.8?v:before+(v-before)*pan
   return clamp(center,low,high)
  }
  // Center on the party, clamping to the map only when it does not hide
  // a player behind the HUD at a gate. All calculations are in world units.
  const x=cam.x=axis(cam.x,(l+r)*.5,w,g.width,r+78+side/scale-w/2,l-78-side/scale+w/2)
  const y=cam.y=axis(cam.y,(t+b)*.5-54+(bottom-top)*.5/scale,h,g.height,
   b+49+bottom/scale-h/2,t-155-top/scale+h/2)
  return {x:x-w/2,y:y-h/2,w,h,scale,lightX:(l+r)*.5,lightY:(t+b)*.5}
 }
 function draw(g,frames,me,hero,age){
  mount()
  if(current!==g.area)setup(g)
  const center=frames.get(me.id)||me,view=cameraFor(g,frames),{x,y,w,h,scale}=view
  const onScreen=o=>o.x>=x-155&&o.x<=x+w+155&&o.y>=y-120&&o.y<=y+h+245
  if(layer){
   if(layer.hidden!==(g.scene>=0))layer.hidden=g.scene>=0
   const prompt=me.hp>0&&g.scene<0?me.prompt||'':''
   const label=prompt?(touch?'공격　':'J　')+prompt:''
   if(hint.textContent!==label){hint.textContent=label;attack?.classList.toggle('canUse',!!prompt)}
   if(!layer.hidden)updateMap(g,me,frames,view)
  }
  const lit=scenery.begin({x,y,w,h,W:g.width,H:g.height,field:g.field,area:g.area,zone:g.zone,player:center,t:clock,source:g.field?land.plate:photo})
  // decor() and drawEnemy() read a handful of solo globals. Use only the
  // current snapshot for this synchronous draw and leave the solo save intact.
  const previous=[area,zone,save,field,near]
  c.save()
  try{
   area=g.area;zone=g.zone;save=g;field=g.field;near=null
   c.scale(scale,scale);c.translate(-x,-y)
   if(!lit){
   if(g.field)land.draw(c,x,y,w,h,clock)
   else if(photo){
    c.imageSmoothingEnabled=true;c.drawImage(photo,0,0,g.width,g.height)
   }else{
    c.fillStyle='#64525e';c.fillRect(0,0,g.width,g.height)
   }
   nightfall(x,y,w,h,view.lightX,view.lightY,clock)
   }
   c.imageSmoothingEnabled=false
   const actors=g.props.filter(a=>onScreen(a)&&visibleProp(g,a))
   if(me.prompt&&me.hp>0){
    let nearest=Infinity
    for(const a of actors){
     const d=(a.x-me.x)**2+(a.y-me.y)**2
     if(d<nearest&&d<(a.type==='gate'?145:118)**2){nearest=d;near=a}
    }
   }
   for(const a of frames.values()){
    if(a.kind&&(a.hp<=0||a.sleep))continue
    if(a.state==='warn')warnings(a)
    if(onScreen(a))actors.push(a)
   }
   for(const a of actors.sort((u,v)=>u.y-v.y)){
    if(a.type)decor(a)
    else if(a.spirit)paintSpirit(a,clock,scale)
    else if(a.kind)drawEnemy(a)
    else hero(a,clock,scale)
   }
   if(!lit&&g.field)land.front(c,x,y,w,h,clock,center.x,center.y)
   for(const e of g.effects)if(e.x2!=null||onScreen(e)||e.size>155)paintEffect(e)
   for(const s of g.shots)if(onScreen(s)){
    const lead=min(age,.11)*(s.speed||0)
    local(s.x+cos(s.a)*lead,s.y-30+sin(s.a)*lead,()=>{
     if(s.talisman)paintTalisman(s,clock)
     else if(s.arrow)drawArrow(c,s,clock)
     else if(s.friendly)drawMissile(c,s,clock)
     else {glow(0,0,40,'#ff2397ee');circle(0,0,15,'#ee155a');circle(0,0,8,'#ffd9db')}
    })
   }
   if(g.focus&&onScreen(g.focus)){
    const goal=g.focus
    local(goal.x,goal.y+20+4*sin(clock*4),()=>{
     glow(0,0,23,'#ffac4988');textAt('◆',0,7,pinColor.goal,21)
    })
   }
  }finally{
   c.restore()
   ;[area,zone,save,field,near]=previous
  }
  guides(g,me,frames,view)
 }
 return {draw,dispose}
})()
