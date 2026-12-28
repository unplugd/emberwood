function circle(x,y,r,col){c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=col;c.fill()}
function glow(x,y,r,col){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');circle(x,y,r,g)
}
function star(x,y,size,col){
 x=round(x);y=round(y);let s=round(size);c.fillStyle=col;c.fillRect(x-s,y-1,s*2,3);c.fillRect(x-1,y-s,3,s*2);c.fillRect(x-2,y-2,5,5)
}
function shadow(w){
 c.save();c.scale(1,.38);
 const s=c.createRadialGradient(0,0,w*.15,w*.21,w*.31,w*1.36);
 s.addColorStop(0,'#050919bd');s.addColorStop(.6,'#070c2361');s.addColorStop(1,'#05081700');
 c.fillStyle=s;c.fillRect(-w*1.4,-w*1.3,w*3,w*3);c.restore()
}
function local(x,y,fn){c.save();c.translate(round(x),round(y));fn();c.restore()}
function stamp(i,w,baseline=0){let h=round(i.height/i.width*w);c.drawImage(i,-round(w/2),baseline-h,w,h)}
function decor(o){
 let t=clock;local(o.x,o.y,()=>{
 if(o.type==='gate'){
 let sealed=locked(area,o.d);
 if(field){
 shadow(57);glow(0,-56,79,sealed?'#ff525288':'#32ffeeb5');stamp(kit.portal,103);
 textAt((sealed?'◆ ':'')+names(o.to),0,-124,sealed?'#ffc49b':'#ffedbd',22)
 }else if(o.d==='N'){
 if(!sealed){c.globalAlpha=.82+sin(t*3)*.13;glow(0,-85,116,'#00ffdfef');c.strokeStyle='#7bffec';c.lineWidth=4;c.beginPath();c.ellipse(0,-83,48,71,0,0,T);c.stroke();
 for(let k=0;k<14;k++)star(sin(k*131+t*2)*50,-(t*48+k*97)%154,3,'#eafff8')
 }else{glow(0,-75,48,'#35f5ed78');stamp(icons.gem,26,-58+round(5*sin(t*2)))}
 }else{c.fillStyle='#ffe29c';c.beginPath();c.moveTo(-18,-12);c.lineTo(0,1);c.lineTo(18,-12);c.lineTo(0,10);c.fill()}
 }else if(o.type==='chest'){
 let closed=!save.boxes[o.id];shadow(42);if(closed)glow(0,-33,73,'#ffdd4099');stamp(closed?(field?kit.chestGold:icons.chest):icons.open,76);
 if(closed){star(24,-51,7+3*sin(5*t),'#fffecc');star(-29,-36,5+3*cos(t*4),'#fffbd7');star(6,-69+sin(t*4)*4,4,'#fff')}
 }else if(o.type==='rune'){
 shadow(37);stamp(icons.stone,58);let lit=runeOrder().slice(0,save.runes[area]||0).includes(o.n);
 if(lit){glow(0,-52,75,'#21fff3be');stamp(icons.gem,27,-37)}
 else{c.globalAlpha=.5;stamp(icons.gem,23,-40);c.globalAlpha=1}
 for(let i=0;i<o.n;i++)star((i-(o.n-1)*.5)*18,-105+sin(t*2)*3,7,lit?'#61fff1':'#ffe088');
 }else if(o.type==='fruit'){glow(0,-24,60,'#ffd965c9');stamp(icons.heart,38,-10+round(sin(t*3)*5))}
 else if(o.type==='drop'){shadow(17);glow(0,-31,39,'#ffeebaaa');stamp(kit[o.item],36,-10+round(sin(t*4)*4))}
 else if(o.type==='crate'){if(!save.boxes[o.id]){shadow(30);stamp(kit.crate,53)}}
 else{
 shadow(35);let fire=o.type==='fire';if(fire)glow(0,-44,112+sin(t*7)*9,'#ffba38c9');
 stamp(kit[o.type],fire?75:86,round(2*sin(t*2)));
 textAt(({merchant:'잡화 상인',sage:'의뢰 · 장로',fire:'모닥불'})[o.type],0,-116,'#fff1b2',22);
 }
 if(o===near){c.fillStyle='#ffff98';c.strokeStyle='#342337';c.lineWidth=3;c.beginPath();c.moveTo(-9,19);c.lineTo(9,19);c.lineTo(0,10);c.closePath();c.fill();c.stroke()}
 })
}
function warnings(e){
 let progress=e.age/e.duration;
 local(e.target?.x??e.x,e.target?.y??e.y,()=>{
 c.strokeStyle='#ff705b';c.lineWidth=3;c.fillStyle='#fd214842';c.beginPath();
 if(e.pattern==='dash'){c.rotate(e.dir);let r=e.r+23;c.roundRect(-r,-r,e.range+2*r,2*r,r)}
 else if(['shot','fan','web'].includes(e.pattern)){
 c.rotate(e.dir);let a=e.pattern==='shot'?.055:e.pattern==='web'?.51:e.big?.73:.29;
 c.moveTo(0,0);c.arc(0,0,max(340,e.range),-a,a);c.closePath()
 }else c.arc(0,0,e.pattern==='burst'?95:e.range,0,T);
 c.fill();c.stroke();c.fillStyle='#ff9d615c';
 if(e.pattern==='dash')c.fillRect(0,-e.r,progress*e.range,e.r*2);
 else if(['smash','meteor'].includes(e.pattern))circle(0,0,progress*e.range,'#ff54756e')
 })
}
const heights={slime:20,bat:22,guard:31,wolf:24,moth:28,mage:28,archer:26,crab:18,wisp:27,mimic:22,golem:28,spider:20,knight:31,wyrm:40,reaper:42,queen:43,titan:42,boss:56};
function drawEnemy(e){
 local(e.x,e.y,()=>{
 shadow(e.r*1.17);let z=e.big?min(5.6,(e.big===4?201:e.big===1?118:157)/heights[e.kind]):e.kind==='slime'?3.2:2.95;
 if(e.big)glow(0,-76,128,e.angry?'#ff257785':'#e47aff54');
 if(e.kind==='bat')c.translate(0,-29);
 c.save();c.scale(z,z);if(e.flash>0)c.filter='brightness(2.3) saturate(.5)';
 drawFoe(c,e.kind,clock+e.seed,e.dir,e.frozen>0?'stun':e.state,min(1,e.age/e.duration));c.restore();
 let y=-heights[e.kind]*z-15;
 if(e.shielded){circle(0,-74,117,'#8ddfff3a');c.lineWidth=5;c.strokeStyle='#69eaff';c.beginPath();c.arc(0,-74,117,0,T);c.stroke();stamp(kit.shield,43,-51)}
 if(e.guard){c.strokeStyle='#91deff';c.lineWidth=6;c.beginPath();c.arc(0,-20,e.r+22,e.dir-1.35,e.dir+1.35);c.stroke()}
 if(mode!=='party'&&area===7&&!save.done[7]&&save.kills[e.id])textAt('↻',0,y-34,'#e2baff',21);
 if(e.echo)star(0,y-10,10,'#75fcfb');
 if(e.frozen>0){glow(0,y/2,-y*.82,'#54efffa1');star(0,y+4,12,'#e0ffff')}
 if(e.hp<e.max&&!e.big){c.fillStyle='#1b1b31';c.fillRect(-26,y,52,8);c.fillStyle='#ff695c';c.fillRect(-24,y+2,48*e.hp/e.max,4)}
 if(mode!=='party'&&!e.big&&!e.echo&&area!==7&&(e.awake||e.hp<e.max)&&e.state!=='warn')textAt('Lv.'+e.level,0,y-6,e.level>lvl()+2?'#ff8e77':'#ffefbc',16);
 if(e.wolfId)stamp(kit.callWolf,27,y-7-(e.state==='warn'?30:mode!=='party'&&!e.big&&area!==7?18:0));
 if(e.state==='warn'){textAt('!',0,y-10,'#ffda72',29)}
 })
}
function textAt(s,x,y,color,size=21){
 c.font='900 '+size+'px system-ui,sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#221b32';c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)
}
function paintPact(a){
 if(a.pactWard>0){
  glow(0,-37,86,'#5affdd88');c.strokeStyle='#81ffe8aa';c.lineWidth=3;
  c.beginPath();c.arc(0,-44,58,0,T);c.stroke()
 }
 if(a.pactHunt>0)for(let n=0;n<3;n++){
  const k=clock*4+T*n/3;star(53*cos(k),-12+16*sin(k),6,'#ffb860')
 }
}
function paintTalisman(s,t){
 glow(0,0,32,'#69ffd6dd');c.rotate(s.a+PI/2+.2*sin(t*28));stamp(kit.talisman,34,17)
}
function paintSpirit(s,t,scale=zoom){
 if(!bond.living(s))return;
 local(s.x,s.y,()=>{
  const hong=s.kind==='hong',raven=s.kind==='raven',tint=hong?'#ffad6c':raven?'#c4abff':'#7affdc';
  c.globalAlpha=clamp(s.life*2,0,1);
  shadow(hong?46:raven?19:33);
  glow(0,raven?-76:hong?-52:-30,hong?95:58,tint+'62');
  if(raven&&s.attack>.4&&s.tx!=null){
   c.strokeStyle='#c5aaffb0';c.lineWidth=6*s.attack;c.beginPath();c.moveTo(0,-80);c.lineTo(s.tx-s.x,s.ty-s.y-25);c.stroke()
  }
  if(s.kind==='wolf'){
   c.fillStyle='#10121b';c.fillRect(-30,-75,60,9);
   c.fillStyle=s.hp<s.max*.3?'#ff915f':'#7cf89a';c.fillRect(-28,-73,56*s.hp/s.max,5);
   if(s.inv>.18)glow(0,-25,60,'#ff6857cf')
  }
  c.save();c.scale(2.6,2.6);drawSpirit(c,s.kind,t,s.dir,s.walk,s.attack);c.restore();
  if(hong)textAt('홍이장군',0,-152,'#ffd094',clamp(12/scale,19,32));
  c.fillStyle='#130b1e';c.fillRect(-25,8,50,6);
  c.fillStyle=tint;c.fillRect(-24,9,48*s.life/bond.specs[s.kind].duration,4)
 })
}
function drawPlayer(){
 local(p.x,p.y,()=>{
 shadow(34);paintPact(p);let sw=p.sw>0?1-p.sw/.25:-1,roll=p.roll>0?1-p.roll/.26:-1;
 if(p.inv>0&&Math.floor(clock*14)%2)c.globalAlpha=.52;
 if(p.brace>0||p.focus>0||p.venom>0){let col=p.brace>0?'#ffd67e':p.focus>0?'#5effb7':'#df84ff';glow(0,-26,74,col+'88');textAt(p.brace>0?'철벽':p.focus>0?'집중':'맹독',0,-118,col,19)}
 if(p.fury>0){glow(0,-30,80,'#ff8a2790');textAt('함성 '+Math.ceil(p.fury),0,-114,'#ffd174',18)}
 if(p.parry>0){circle(0,-37,59,'#ffda6a33');c.beginPath();c.arc(0,-37,58,-PI/2,T*min(1,p.parry/.56)-PI/2);c.strokeStyle='#fff4b7';c.lineWidth=5;c.stroke()}
 if(p.spin>0){
  c.save();c.translate(0,-30);c.scale(1,.72);c.rotate((1-p.spin)*T*4);
  for(let j=0;j<3;j++){
   c.rotate(T/3);c.beginPath();c.arc(0,0,175,0,1.9);c.arc(0,0,119,1.9,0,true);c.fillStyle='#f9ba5366';c.fill();
   c.beginPath();c.arc(0,0,158,0,1.7);c.lineWidth=9;c.strokeStyle='#fff0b4';c.stroke()
  }
  c.restore()
 }
 if(!isRanged()&&sw>=0){
 let a=p.dir+3*sw-1.5;let end=a-min(sw*3,1.89);
 c.save();c.translate(0,-32);c.globalAlpha=.82*sin(sw*PI);
 c.beginPath();c.arc(0,0,93,end,a);c.arc(0,0,52,a,end,true);c.fillStyle=p.combo===3?'#65fff8':'#fff6c0';c.fill();
 c.beginPath();c.arc(0,0,96,end,a);c.strokeStyle='white';c.lineWidth=6;c.stroke();c.restore()
 }
 c.scale(2.7,2.7);
 const tier=wears('sword')?1:wears('flameblade')||wears('sundering')?3:2;
 if(isMage())drawMage(c,clock,p.dir,p.walk,sw,roll,tier,p.hurt);
 else if(save.job!=='warrior')drawAlly(save.job,c,clock,p.dir,p.walk,sw,roll,tier,p.hurt);
 else drawHero(c,clock,p.spin>0?(1-p.spin)*T*4:p.dir,p.walk,p.spin>0?.5:sw,roll,tier)
 })
}
const specks=Array.from({length:115},()=>[random()*W,random()*H,random()*9]);
function atmosphere(){
 let t=clock;
 for(let [x,y,k] of specks){
 let v=.5+.5*sin(k*31+t*1.8),a=x+sin(t*.6+k*3)*21,b=(y+H-(t*(8+k*1.5))%H);
 b=b%H;c.globalAlpha=v*.85;
 if(k>7){glow(a,b,15,area===54?'#fa3277aa':'#ff403ba0');star(a,b,3+v*2,area===54?'#ffa5bb':'#ffb58c')}
 else{c.fillStyle=['#ff8053','#a6f9ff','#ff6796'][area===7?0:area===54?2:1];c.fillRect(a,b,3,3)}
 }
 c.globalAlpha=1;
 if(area===7){
 for(let k=0;k<24;k++){let x=134+48*sin(1.2*k)+24*cos(k+t),y=(k*71+t*39)%910;if(y<420||y>543){c.globalAlpha=.48+.38*sin(k+t*4);c.fillStyle='#e3fdff';c.fillRect(x,y,5+k%8,2)}}
 c.globalAlpha=1;
 for(let i=0;i<6;i++)local(315+i*205+sin(t*1.2+i)*51,472+sin(i*54)*139+cos(t*.7+i)*40+sin(t*2)*7,()=>{
 c.rotate(sin(t*2+i)*.5);c.scale(.3+.75*abs(sin(t*11+i)),1);c.fillStyle=i%2?'#9c143e':'#533255';c.fillRect(-8,-6,6,7);c.fillRect(2,-6,6,7);c.fillRect(-6,1,12,3);c.fillStyle='#474574';c.fillRect(-1,-4,2,9)})
 }
}
function camera(){
 let vw=width/zoom,vh=height/zoom;
 let cx=clamp(p.x,vw/2,W-vw/2),cy=field?clamp(p.y,vh/2,H-vh/2):portrait?H/2:clamp(H/2+(p.y-H/2)*.11+max(0,p.y-745)*.32,vh/2,H-vh/2);
 if(camX==null){camX=cx;camY=cy}
 camX+=(cx-camX)*.19;camY+=(cy-camY)*.19;
 ox=width/2-camX*zoom;oy=height/2-camY*zoom
}
function compass(){
 let targets=boss?.shielded?foes.filter(e=>e.echo&&e.hp>0):focusTarget?[focusTarget]:boss?[boss]:slot===4?[...exits.filter(e=>e.d==='W'||e.d==='E')]:[];
 if(!targets.length&&[2,7,8].includes(slot))targets=foes.filter(e=>!e.sleep&&e.hp>0&&(area!==7||!save.kills[e.id])).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,1);
 for(let o of targets){
 let x=ox+o.x*zoom,y=oy+o.y*zoom-25;if(x>=0&&x<=width&&y>=0&&y<=height)continue;
 let a=atan2(y-height/2,x-width/2),r=min((width/2-22)/abs(cos(a)),(height/2-(portrait?163:touch?87:76))/abs(sin(a)));
 local(width/2+cos(a)*r,height/2+sin(a)*r,()=>{
 c.rotate(a);circle(0,0,14,'#11192bcc');c.fillStyle=o.kind?'#ff8967':'#8effda';c.beginPath();c.moveTo(8,0);c.lineTo(-5,-7);c.lineTo(-3,0);c.lineTo(-5,7);c.closePath();c.fill()
 })
 }
}
function paintEffect(v){
 const pc=1-v.life/v.dur;c.save();c.globalAlpha=1-pc*.9;c.strokeStyle=v.col;c.shadowColor=v.col;c.shadowBlur=8;c.lineWidth=5;
 if(v.kind==='bolt'||v.kind==='dash'){
 c.beginPath();c.moveTo(v.x,v.y);for(let i=1;i<=8;i++){let noise=v.kind==='bolt'&&i<8?32:0;c.lineTo(v.x+(v.x2-v.x)*i/8+noise*(random()-.5),v.y+(v.y2-v.y)*i/8+noise*(random()-.5))}
 c.lineWidth=v.kind==='bolt'?6:36;c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke()
 }else{
 let r=max(1,v.size*(.21+.79*sin(pc*1.57)));c.translate(v.x,v.y);c.scale(1,.8);c.rotate(5*pc);
 if(v.kind==='inferno'){c.globalAlpha=.8;circle(0,0,v.size,'#ff774744');c.beginPath();c.arc(0,0,v.size,0,T);c.stroke()}
 c.beginPath();c.arc(0,0,r,0,T);c.stroke();
 if(v.kind==='spin'){c.lineWidth=16;for(let i=0;i<3;i++){c.beginPath();c.arc(0,0,r*.86,i*T/3,i*T/3+1.3);c.stroke()}}
 if(v.kind==='nova'||v.kind==='bloom')for(let i=0;i<14;i++){c.rotate(T/14);star(0,r,13,'#f1ffff');c.fillStyle=v.col;c.fillRect(-4,r*.45,8,r*.43)}
 }
 c.restore()
}
function render(){
 if(!ready)return;
 camera();let t=clock,vx=-ox/zoom,vy=-oy/zoom,vw=width/zoom,vh=height/zoom;
 let visible=o=>o.x>=vx-160&&o.x<=vx+vw+160&&o.y>=vy-140&&o.y<=vy+vh+240;
 const sx=ox+(random()-.5)*shake,sy=oy+(random()-.5)*shake;
 const lit=scenery.begin({x:-sx/zoom,y:-sy/zoom,w:vw,h:vh,W,H,field,area,zone,t,player:p,source:field?land.plate:bg});
 c.save();c.translate(sx,sy);c.scale(zoom,zoom);
 if(!lit){
 if(field)land.draw(c,vx,vy,vw,vh,t);
 else{
 c.imageSmoothingEnabled=true;c.drawImage(bg,0,0,W,H);
 if(portrait){c.save();c.scale(1,-1);c.drawImage(bg,0,0,bg.width,24,0,0,W,80);c.drawImage(bg,0,-H*2,W,H);c.restore()}
 }
 nightfall(vx,vy,vw,vh,p.x,p.y,t);
 }
 c.imageSmoothingEnabled=false;
 if(waypoint){c.strokeStyle='#f9ffd5';c.lineWidth=3;c.beginPath();c.ellipse(waypoint.x,waypoint.y,16+sin(t*5)*3,7,0,0,T);c.stroke()}
 for(let h of hazards)if(visible(h)){
 circle(h.x,h.y,h.r,'#ff38453d');c.beginPath();c.arc(h.x,h.y,h.r,0,T);c.lineWidth=3;c.strokeStyle='#ff675a';c.stroke();c.beginPath();c.arc(h.x,h.y,h.r*(1-h.life/h.dur),0,T);c.lineWidth=5;c.strokeStyle=h.col;c.stroke()
 }
 for(let q of returns)if(q.spot&&visible(q.spot))local(q.spot.x,q.spot.y,()=>{
  let t=clamp(1-(q.arrive-stageTime)/1.6,0,1);
  circle(0,0,41,'#8c4ef34d');c.strokeStyle='#edbeff';c.lineWidth=4;c.beginPath();c.arc(0,0,41,-PI/2,T*t-PI/2);c.stroke();
  textAt('재등장',0,-8,'#f7d4ff',19)
 });
 let active=foes.filter(e=>e.hp>0&&!e.sleep&&visible(e));
 for(let e of foes)if(e.hp>0&&e.state==='warn')warnings(e);
 for(let o of [...props.filter(visible),...active,...(p.spirits||[]).filter(visible),p].sort((a,b)=>a.y-b.y))o===p?drawPlayer():o.spirit?paintSpirit(o,t):o.kind?drawEnemy(o):decor(o);
 if(!lit&&field){c.save();c.globalAlpha=.47;land.front(c,vx,vy,vw,vh,t,p.x,p.y);c.restore()}else if(!lit)atmosphere();
 for(let v of effects)paintEffect(v);
 for(let s of shots)if(visible(s))local(s.x,s.y-30,()=>{
 if(s.talisman)paintTalisman(s,t);else if(s.arrow)drawArrow(c,s,t);else if(s.missile)drawMissile(c,s,t);
 else{glow(0,0,38,'#ff2397ee');circle(0,0,13,s.web?'#9e62db':'#e21460');circle(0,0,8,'#ffd9db')}
 });
 for(let a of particles)if(visible(a)){c.globalAlpha=min(1,a.life*3);c.fillStyle=a.col;c.fillRect(a.x,a.y,a.size,a.size)}
 for(let f of labels)if(visible(f)){c.globalAlpha=min(1,f.life*4);textAt(f.s,f.x,f.y,f.col,21)}
 c.restore();
 let g=c.createLinearGradient(0,0,0,height);g.addColorStop(0,portrait?'#081429ee':'#061b324d');g.addColorStop(portrait?.23:.17,'#0d122400');g.addColorStop(.74,'#0d122400');g.addColorStop(1,portrait?'#0c1225c9':'#0b102642');c.fillStyle=g;c.fillRect(0,0,width,height);
 compass();if(p.hurt>0||fade>0){c.fillStyle=fade>0?'rgba(9,18,31,'+min(1,fade*2)+')':'rgba(255,50,64,'+p.hurt+')';c.fillRect(0,0,width,height)}
 radar();if(clock>=hudTime||clock<hudTime-.05){liveHud();hudTime=clock+1/30}
}
let radarBase=null,radarTime=0,hudTime=0;
function makeRadar(){
 if(!radarBase)radarBase=document.createElement('canvas');
 radarBase.width=296;radarBase.height=170;
 let m=radarBase.getContext('2d');m.save();m.scale(296/W,170/H);land.draw(m,0,0,W,H,clock);m.restore();m.fillStyle='#03122480';m.fillRect(0,0,296,170);radarTime=-1
}
function radar(){
 if(!field||!radarBase||clock<radarTime)return;
 radarTime=clock+.10;
 const m=$('radar').firstElementChild.getContext('2d');m.drawImage(radarBase,0,0);
 m.strokeStyle='#fff9';m.lineWidth=1.5;m.strokeRect(-ox/zoom*296/W,-oy/zoom*170/H,width/zoom*296/W,height/zoom*170/H);
 for(let q of returns)if(q.spot){m.fillStyle='#d5a3ff';m.fillRect(q.spot.x/W*296-4,q.spot.y/H*170-4,8,8)}
 for(let o of [...props,...foes,p]){
 if(!validProp(o)||o.hp<=0||o.sleep||['crate','drop'].includes(o.type))continue;
 m.save();m.translate(o.x/W*296,o.y/H*170);
 m.fillStyle=o===p?'#56ffdc':o.kind?'#ff5158':o.type==='rune'?'#d58aff':o.type==='gate'?'#fff6c9':'#ffd652';
 m.lineWidth=2.2;m.strokeStyle='#111930';m.beginPath();
 if(o.kind)m.arc(0,0,o.big?8:5,0,T);else{let r=o===p?8:5;if(o===p||o.type==='gate')m.rotate(PI/4);m.rect(-r,-r,2*r,2*r)}
 m.fill();m.stroke();m.restore()
 }
}

// Grade only the floor. Build a small, smooth lighting texture and blend it
// once. This avoids reading back and compositing the full framebuffer for
// each fog bank and each of the old saturation and multiply passes.
let worldDrawCount=0,veilCache=null
function nightfall(x,y,w,h,cx,cy,t){
 worldDrawCount++
 if(!veilCache){
  const surface=document.createElement('canvas')
  surface.width=224;surface.height=144
  veilCache={surface,ctx:surface.getContext('2d'),time:-1}
 }
 const v=veilCache,ctx=v.ctx
 const u=cx-x,b=cy-y
 if(v.w!==w||v.h!==h||t<v.time||t-v.time>=.065||abs(u-v.u)>8||abs(b-v.b)>8){
  v.time=t;v.u=u;v.b=b;v.w=w;v.h=h
  ctx.setTransform(v.surface.width/w,0,0,v.surface.height/h,0,0)
  ctx.globalCompositeOperation='copy';ctx.fillStyle='#090c2a96';ctx.fillRect(0,0,w,h)
  ctx.globalCompositeOperation='source-over'
  const r=min(590,max(366,w*.37)),torch=ctx.createRadialGradient(u,b,0,u,b,r)
  torch.addColorStop(0,'#ffa2553a');torch.addColorStop(.34,'#c3796013');torch.addColorStop(.72,'#13112938');torch.addColorStop(1,'#04071d7d')
  ctx.fillStyle=torch;ctx.fillRect(0,0,w,h)
  const sky=ctx.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#780c28a1');sky.addColorStop(.33,'#6c19342a');sky.addColorStop(.75,'#100e2200');sky.addColorStop(1,'#0a071977')
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  const fog=ctx.createRadialGradient(0,0,0,0,0,450)
  fog.addColorStop(0,'#9bbadc30');fog.addColorStop(1,'#9bbadc00')
  ctx.fillStyle=fog
  for(let i=0;i<7;i++){
   ctx.save();ctx.translate((i*317+t*(8+i))%(w+700)-350,h*(.16+(i*.381)%1*.79));ctx.scale(1,.145)
   ctx.fillRect(-450,-450,900,900);ctx.restore()
  }
 }
 c.save();c.imageSmoothingEnabled=true;c.drawImage(v.surface,x,y,w,h)
 for(let i=0;i<52;i++){
  const a=x+(i*383+t*9+11*sin(t+i)+36)%w,b=y+h-(i*71+t*(12+i%24))%h
  c.globalAlpha=.64+.35*sin(i+t*2);c.fillStyle=i%5?'#ff764d':'#ffe0a5';c.fillRect(a,b,2,3+i%4)
 }
 c.restore()
}
