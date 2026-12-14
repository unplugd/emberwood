'use strict';
// Keep world coordinates and UI text independent of the scene's pixel budget.
// The same frame sampler covers solo, shared fields and expedition battles.
let sceneQuality=1,frameCount=0,observed=0,smoothWindows=0,previousDraw=-1
function sizeBuffer(){
 const base=min(2,devicePixelRatio||1,Math.sqrt(2304000/(width*height)))
 dpr=base*sceneQuality
 const w=round(width*dpr),h=round(height*dpr)
 if(cv.width!==w)cv.width=w
 if(cv.height!==h)cv.height=h
}
function adaptBuffer(ms){
 // Ignore menus, hidden tabs, resumed sessions and map-load spikes.
 const drew=previousDraw!==worldDrawCount
 previousDraw=worldDrawCount
 if(!drew||document.hidden||ms<=0||ms>180){
  observed=frameCount=smoothWindows=0
  return
 }
 observed+=ms;frameCount++
 if(observed<1100)return
 const average=observed/frameCount
 observed=frameCount=0
 const before=sceneQuality
 if(average>23){
  sceneQuality=max(.64,sceneQuality-.18)
  smoothWindows=0
 }else if(average<17.8&&sceneQuality<1){
  if(++smoothWindows>=6){sceneQuality=min(1,sceneQuality+.09);smoothWindows=0}
 }else smoothWindows=0
 if(before!==sceneQuality)sizeBuffer()
}
function resize(){
 width=max(1,innerWidth);height=max(1,innerHeight);sizeBuffer();
 touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||width<570;
 portrait=width/height<.84;document.body.classList.toggle('touch',touch);
 zoom=max(width/1672,height/941)*(portrait?.88:1);camX=null
}
addEventListener('resize',()=>{resize();if(ready)render()});resize();
function engage(){
 if(!ready||mode)return;
 if(!playing){playing=true;sounds.unlock()}
}
function clearStick(){
 joy.id=null;joy.x=joy.y=0;$('stick').firstElementChild.style.transform=''
}
function resetInput(){if(p)p.pendingSkill=null;clearStick();keys.clear();queued=0;rollQueued=attackHeld=false;waypoint=null;for(let b of document.querySelectorAll('.pressed'))b.classList.remove('pressed')}
function sound(){muted=!sounds.toggle();saveAudioPref()}
function menu(k){if(mode==='story'||mode==='heroes'||mode==='dead'||winTimer||!ready)return;sounds.unlock();fx(k==='map'?'map':'ui');modal(mode?'':k)}
function action(){
 if(!ready||mode||winTimer)return;engage();contextual();
 if(near){interact(near);return}
 attackHeld=true;queued=.23
}
$('radar').onclick=()=>menu('map');
$('bag').innerHTML=img('bag');$('skills').innerHTML=img('book');
for(let k of ['map','bag','status','skills','pause'])$(k).onclick=()=>menu(k);
$('veil').onclick=e=>{if(e.target===$('veil')&&mode!=='dead')modal('')};
function hot(i){if(!ready||mode||winTimer)return;engage();if(i===skillKeys.length)msg(drink('potion'),.85);else cast(i)}
const quickCodes=quickKeys.map(k=>'Key'+k);
for(let i=0;i<quickKeys.length;i++){
 const b=$(i===skillKeys.length?'drink':'cast'+i);
 // The stick owns the primary pointer. Secondary touches may never emit click.
 b.onpointerdown=e=>{
  if(e.button!==0)return;
  e.preventDefault();
  hot(i)
 };
 // Keyboard and assistive activation still work without double firing on release.
 b.onclick=e=>{if(e.detail===0)hot(i)}
}
const shortcuts={KeyI:'bag',KeyB:'bag',KeyL:'skills',KeyC:'status',KeyM:'map',KeyP:'pause',KeyT:'quest',Escape:'pause'};
const actions=['KeyJ','Space'];
addEventListener('keydown',e=>{
 let k=e.code;
 if(mode==='story'){if(e.repeat||storyKey(k))e.preventDefault();return}
 if(mode==='party')return;
 if(mode==='heroes'){if(e.repeat||heroKey(k))e.preventDefault();return}
 if(![...Object.keys(shortcuts),...actions,'KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyK','ShiftLeft','ShiftRight','KeyV',...quickCodes].includes(k)||e.metaKey||e.ctrlKey||e.altKey)return;
 e.preventDefault();if(e.repeat||!ready)return;
 if(mode==='album'&&k==='Escape'){modal('pause');return}
 if(shortcuts[k]){menu(shortcuts[k]);return}
 if(k==='KeyV'){sound();return}
 if(mode||winTimer)return;
 engage();keys.add(k);
 if(actions.includes(k))action();
 if(k==='KeyK'||k.startsWith('Shift'))rollQueued=true;
 const slot=quickCodes.indexOf(k);if(slot>=0)hot(slot)
});
addEventListener('keyup',e=>{keys.delete(e.code);if(actions.includes(e.code))attackHeld=false});
addEventListener('blur',()=>{resetInput();if(playing&&ready&&!mode&&!winTimer)modal('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ready&&!winTimer){persist();if(playing&&!mode)modal('pause')}});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault());
function steer(e){
 if(e.pointerId!==joy.id)return;
 let r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=hypot(x,y),f=min(r.width*.32,d)/max(d,1);
 joy.x=d>6?x/d:0;joy.y=d>6?y/d:0;$('stick').firstElementChild.style.transform='translate('+x*f+'px,'+y*f+'px)'
}
$('stick').onpointerdown=e=>{if(joy.id!==null)return;engage();joy.id=e.pointerId;$('stick').setPointerCapture(e.pointerId);steer(e)};
$('stick').onpointermove=steer;
$('stick').onlostpointercapture=e=>{if(e.pointerId===joy.id)clearStick()};
for(let id of ['slash','dodge']){
 let b=$(id);
 b.onpointerdown=e=>{
 e.preventDefault();if(!ready||mode||winTimer)return;engage();b.classList.add('pressed');b.setPointerCapture(e.pointerId);
 if(id==='slash')action();else rollQueued=true
 };
 b.onlostpointercapture=()=>{b.classList.remove('pressed');if(id==='slash')attackHeld=false}
}
cv.onpointerdown=e=>{
 if(!ready||mode||winTimer)return;engage();let pt={x:(e.clientX-ox)/zoom,y:(e.clientY-oy)/zoom};
 if(e.button===2){rollQueued=true;return}
 let enemy=foes.find(q=>!q.sleep&&dist({...q,y:q.y-q.r},pt)<q.r+38);
 if(enemy){if(isRanged()&&dist(p,enemy)<580&&clearSight(p,enemy)){p.aim=enemy;queued=.44;waypoint=null;return}waypoint={target:enemy,x:enemy.x,y:enemy.y};return}
 let o=props.find(o=>validProp(o)&&dist(o,{x:pt.x,y:pt.y+(o.type==='gate'?55:32)})<74);
 if(o){if(near===o)interact(near);else waypoint={...o,obj:o};return}
 if(allowed(pt.x,pt.y))waypoint=pt;else{p.dir=angle(p,pt);queued=.2}
};
function frame(ts){
 adaptBuffer(ts-last);
 let dt=clamp((ts-last)/1000,0,.05);last=ts;
 if(mode==='heroes')paintRoster(ts);
 if(!mode&&ready){
 clock+=dt;toast=max(0,toast-dt);fade=max(0,fade-dt);stop=max(0,stop-dt);shake=max(0,shake-42*dt);
 for(let a of particles){a.x+=a.dx*dt;a.y+=a.dy*dt;a.dy+=430*dt;a.life-=dt}particles=particles.filter(a=>a.life>0);
 for(let f of labels){f.y-=dt*65;f.life-=dt}labels=labels.filter(f=>f.life>0);
 if(playing&&stop<=0){
 activeTime+=dt;
 if(waypoint?.target){let e=waypoint.target;if(e.hp<=0)waypoint=null;else if(isRanged()?dist(p,e)<535&&clearSight(p,e):dist(p,e)<83+e.r){p.aim=e;queued=.44;waypoint=null}else{waypoint.x=e.x;waypoint.y=e.y}}
 let n=Math.ceil(dt/.016);for(let j=0;j<n&&!mode&&ready;j++)tick(dt/n)
 }
 if(!mode)scoreCombat(dt);render()
 }
 requestAnimationFrame(frame)
}
let last=performance.now();initHeroes();requestAnimationFrame(frame)
