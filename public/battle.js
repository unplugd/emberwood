function burst(x,y,col,n=10,force=165){
 for(let i=0;i<n;i++){let a=random()*T,f=(.3+random())*force;
 particles.push({x,y,dx:cos(a)*f,dy:sin(a)*f-75,life:.25+random()*.4,col,size:3+random()*5})}
}
function label(o,s,col='#fff2bc'){labels.push({x:o.x,y:o.y-(o.kind==='boss'?172:o===p?99:71),s,col,life:.67})}
const mobData={
 slime:[1,90,24,'dash'],bat:[.92,166,24,'dash'],wolf:[1.32,178,32,'dash dash smash'],archer:[1,115,26,'shot fan'],mage:[1.2,92,27,'meteor shot'],moth:[1,120,25,'fan dash'],spider:[1.2,134,30,'web dash'],wisp:[.9,140,20,'burst'],crab:[1.55,87,31,'smash dash'],mimic:[1.65,125,28,'dash smash'],guard:[1.8,85,31,'smash'],knight:[1.9,105,31,'dash smash'],golem:[2.15,68,36,'smash meteor'],wyrm:[2.2,125,42,'fan dash meteor'],reaper:[2,138,37,'dash burst'],queen:[2,125,36,'meteor fan'],titan:[2.4,70,45,'smash burst'],boss:[3,153,56,'dash smash burst']
};
const bossMoves={
 wolf:'dash dash smash fan',crab:'smash burst dash smash',spider:'web dash web burst',golem:'meteor smash dash meteor',wyrm:'fan dash meteor burst',reaper:'dash burst dash meteor',knight:'dash smash fan dash',queen:'fan meteor burst dash',titan:'smash meteor burst dash',boss:'dash smash burst meteor fan dash'
};
const difficulties=[
 {name:'모험',damage:.72,tempo:.82,delay:35},
 {name:'도전',damage:1,tempo:1,delay:25},
 {name:'악몽',damage:1.32,tempo:1.17,delay:16}
];
const rules=()=>difficulties[save.difficulty]||difficulties[1];
let returns=[];
function renews(index,big){return !big&&index<100&&![2,8].includes(slot)}
function scheduleReturn(kind,x,y,index,due){
 returns.push({kind,x,y,index,due,spot:null})
}
function safeReturn(o,margin){
 return allowed(o.x,o.y)&&dist(o,p)>margin&&exits.every(g=>dist(g,o)>146)&&foes.every(e=>e.hp<=0||dist(e,o)>95)
}
function tickReturns(){
 if(!returns.length)return;
 const now=Date.now();
 for(let i=returns.length-1;i>=0;i--){
  let q=returns[i];
  if(q.due-now>1600)continue;
  if(!q.spot){
   for(let n=0;n<25;n++){
    let a=n*2.4+q.index,r=n===0?0:n<13?168:310;
    let o={x:q.x+r*cos(a),y:q.y+r*sin(a)};
    if(safeReturn(o,235)&&returns.every(b=>!b.spot||dist(b.spot,o)>100)){
     q.spot=o;q.arrive=stageTime+1.6;break
    }
   }
   if(!q.spot)q.due=now+2200;
  }else if(stageTime>=q.arrive){
   if(!safeReturn(q.spot,165)){q.spot=null;continue}
   const e=spawn(q.kind,q.x,q.y,q.index,0,'',0,true);
   e.x=q.spot.x;e.y=q.spot.y;e.wait=1.05;
   burst(e.x,e.y-18,'#d2adff',13);
   returns.splice(i,1)
  }
 }
}
let pendingEpisode=false;
function monsterLevel(big=0){
 const low=[1,6,10,14,18,22][zone],high=[5,9,13,17,21,25][zone];
 const target=area===54?26:area===7?1:big===3?high:big===2?high-1:slot===8?high:low+(slot===7?0:slot===2||slot===6?2:1);
 const base=max(target,min(lvl(),high));
 return base+floor(max(0,lvl()-high)*(rules()===difficulties[2]?.85:.55))
}
function spawn(kind,x,y,index,big=0,title='',wave=0,revive=false){
 const id=area+':'+index;
 if(!revive){
  spawnZones.push({x,y,r:big?175:90});
  if(save.kills[id]){
   if(renews(index,big))scheduleReturn(kind,x,y,index,min(save.respawn?.[id]||0,Date.now()+35000));
   return
  }
 }
 const [mult,speed,radius,pat]=mobData[kind],level=monsterLevel(big);
 // Area floors preserve danger; partial catch-up allows upgraded equipment to matter.
 const core=6+level*2.24,health=big?core*[0,23,76,103+zone*4,207][big]:
   (area===7?62:57+level*13)*mult*(slot===8?.86:1);
 const hp=round(health*(1+save.loop*.42));
 let e={kind,x,y,hx:x,hy:y,big,title,id,index,hp,max:hp,level,r:big?(big===4?66:51):radius,speed,
  seq:[...new Set((big?bossMoves[kind]||pat:pat).split(' '))],state:'idle',dir:x>W/2?PI:0,
  age:0,duration:1,wait:.5+index%4*.14,flash:0,vx:0,vy:0,seed:random()*T,frozen:0,slow:0,angry:false,step:0,wave,sleep:wave>0,
  side:index%2?1:-1,ranged:['archer','mage','moth','queen'].includes(kind),
  agile:['wolf','bat','spider','reaper','mimic'].includes(kind),armored:['knight','guard','golem','crab','titan'].includes(kind)};
 if(!big&&level>=6&&['guard','crab','knight','golem','mimic'].includes(kind)&&!e.seq.includes('dash'))e.seq.push('dash');
 if(!big&&level>=14&&e.ranged&&!e.seq.includes('meteor'))e.seq.push('meteor');
 foes.push(e);if(big)boss=e;return e
}
function wakeWave(){
 if(slot!==8)return;
 let n=min(...foes.filter(e=>e.hp>0).map(e=>e.wave));
 for(let e of foes)e.sleep=e.wave>n
}
function kill(e){
 if(e.echo){
 burst(e.x,e.y-32,'#75fcfb',20);fx('switch');
 if(boss&&!foes.some(o=>o.echo&&o.hp>0)){
 boss.shielded=false;state(boss,'stun',1.15);msg('보호막 파괴 · 반격의 기회!',1.4);fx('portal');updateHud()
 }
 return
 }
 burst(e.x,e.y-27,e.big?'#ff95de':'#ffe69b',e.big?38:13);const repeat=!!save.kills[e.id];save.kills[e.id]=true;
 if(renews(e.index,e.big)){
  const due=Date.now()+rules().delay*1000;
  (save.respawn??={})[e.id]=due;scheduleReturn(e.kind,e.hx,e.hy,e.index,due)
 }
 let g=(e.big?72:5)+zone*2,xp=e.big?125+zone*34:area===7?32:17+zone*3;
 if(repeat){save.extraKills=(save.extraKills||0)+1;xp=round(xp*.3);g=round(g*.3)}
 earn(xp,g);label(e,(atSummit(save)?'':'+'+xp+' XP  ·  ')+g+' G','#ffde74');
 if(e.big){
 save.done[area]=true;shake=9;save.items.shard+=e.big+1;
 if(e.big===4){shots=[];effects=[];winTimer=2;fx('win')}
 else{
 if(e.big===3){save.items.medal++;chest(1200,525);save.points++;shots=[]}
 if(e.big===2)save.points++;
 msg(e.title+' 격파 · '+(e.big===3?'수호 문장 획득':e.big===2?'서쪽 열쇠 획득':'의뢰 보상 해금'),3.3);fx('win')
 }
 boss=null;hazards=[];sounds.setArea(areaMusic());if(e.big===3)pendingEpisode=true;
 }else{
 if(area===7&&!save.done[7]&&count(7)===3){save.done[7]=true;msg('북쪽 석문이 열렸다!');fx('portal')}
 if(slot===8){wakeWave();if(!foes.some(a=>a.hp>0)){save.done[area]=true;save.points++;msg('시련 완료 · 스킬 포인트 +1');fx('win')}}
 if(!repeat&&field&&e.index%3===1){
 let item=['potion','ether','shard','herb'][(area+parseInt(e.id.split(':')[1]))%4],o={x:e.x,y:e.y,item,type:'drop'};
 (save.drops[area]??=[]).push(o);props.push(o)
 }
 if([3,5,7].includes(slot)&&area!==7&&count(area)>=8+zone)save.done[area]=true
 }
 updateHud();persist()
}
function shieldPhase(e){
 e.guard=e.follow=false;e.shielded=true;e.phase=(e.phase||0)+1;e.frozen=0;e.angry=true;
 shots=[];hazards=[];effects=[];e.state='idle';e.wait=1;e.special=3.5;e.x=W/2;e.y=435;
 let list=area===54?(e.phase===1?['knight','golem']:['mage','wolf','archer']):[['wolf','archer'],['crab','moth'],['mage','spider'],['golem','bat'],['knight','wisp'],['reaper','mage']][zone];
 list.forEach((kind,i)=>{
 spawn(kind,[563,1102,844][i],[589,589,718][i],101+i);
 let s=foes[foes.length-1];s.echo=true;s.awake=true;s.wait=1.15;s.hp=s.max=round(s.max*1.16)
 });
 fx('boss');msg('보호막을 깨려면 수호령을 처치하세요.',2.5);updateHud()
}
function strike(e,d,a,push=0,skill=false){
 if(!e||e.hp<=0||e.sleep||e.shielded)return;
 let blocked=e.guard&&!skill&&e.frozen<=0&&cos(e.dir-angle(e,p))>.2;
 if(blocked)d*=.38;
 if(skill){e.guard=false;e.exposed=1.6}
 e.awake=true;
 let critical=random()*100<crit();d=round(d*(critical?1.65:1)*(skill&&wears('ring')?1.25:1));e.hp-=d;e.flash=.11;lastCombat=2;
 shake=max(shake,critical?4:2);stop=.017;fx('hit');label(e,(blocked?'방어 ':critical?'✦ ':'')+d,critical?'#ffe04a':'#fff2cc');
 let f=e.big||blocked||e.state==='warn'?0:(push||92);e.vx=cos(a)*f;e.vy=sin(a)*f;burst(e.x,e.y-30,'#ffefb8',7);
 if(wears('frostblade'))e.slow=e.big?.3:.72;
 if(e.big>=3){
 let cut=e.big===4?[.67,.34][e.phase||0]:e.phase?0:.5;
 if(cut&&e.hp<=e.max*cut){e.hp=round(e.max*cut);shieldPhase(e);return}
 }
 if(e.hp<=0)kill(e)
}
function rawDamage(o,factor){
 const powerLevel=o.level||monsterLevel(boss?.big||0);
 return (area===7?21:23+powerLevel*2.17)*factor+save.loop*11
}
function biteBack(w,o,factor){
 const damage=round(rawDamage(o,factor)*rules().damage);
 if(bond.hurt(w,damage)){
  label(w,'−'+damage,'#ffac80');lastCombat=3;
  if(w.hp<=0)burst(w.x,w.y-20,'#6ff7e7',10)
 }
}
function hitPack(o,center,r,factor,shot=false){
 if(!p.spirits?.length)return false;
 for(const w of p.spirits){
  if(w.kind!=='wolf'||!bond.living(w)||dist(center,w)>(shot?w.r+10:r)||!clearSight(center,w))continue;
  biteBack(w,o,factor);
  if(shot)return true
 }
 return false
}
function hurt(o,factor=1){
 if(p.inv>0||p.roll>0||p.hp<=0||winTimer||mode)return;
 if(p.parry>0&&!isMage()){
  p.parry=0;p.inv=.46;p.mp=min(mana(),p.mp+20);fx('guard');
  strikeAround(217,p.counter,295,.7);pulse(p.x,p.y-23,217,'#ffeba4','spin');label(p,'반격!');return
 }
 let damage=round(max(13,rawDamage(o,factor)-armor()*.69)*rules().damage*(p.fury>0?.8:(p.brace>0||p.pactWard>0)?.55:1));
 p.hp=max(0,p.hp-damage);p.inv=wears('shield')?.98:.58;p.hurt=.22;shake=6;fx('hurt');lastCombat=3;label(p,'−'+damage,'#ff7878');
 let a=angle(o,p);p.vx=240*cos(a);p.vy=240*sin(a);
 if(p.hp<=0){p.spirits=[];fx('lose');persist();modal('dead')}
}
function nearestFoe(radius,origin=p,visible=false){
 let t=null;for(let e of foes){if(e.hp<=0||e.sleep||e.shielded)continue;let d=dist(origin,e);if(d<radius&&(!visible||clearSight(origin,e))){radius=d;t=e}}return t
}
function missile(a,target,boost=false,spell=0,pierce=false){
 const arrow=save.job==='archer',speed=arrow?930:boost?785:705;
 const basic=arrow||isSummoner()?(boost?(heavyWeapon()?1.58:1.32):.93):(boost?(heavyWeapon()?2.05:1.76):1.23);
 shots.push({x:p.x+cos(a)*21,y:p.y+sin(a)*21,a,target,charged:boost,spell,
  speed,life:615/speed,missile:true,friendly:true,arrow,talisman:isSummoner(),pierced:pierce?new Set():null,
  damage:spell||atk()*basic})
}
const heavyWeapon=()=>['sabre','flameblade','sundering'].includes(save.gear[0]);
function slash(){
 p.combo=p.chain>0?p.combo%3+1:1;p.chain=.92;p.sw=.25;p.cd=p.focus>0?.255:jobStats[save.job].interval;p.hit.clear();
 if(isRanged()){
  const target=p.aim?.hp>0&&!p.aim.shielded&&dist(p,p.aim)<590&&clearSight(p,p.aim)?p.aim:
   foes.filter(e=>e.hp>0&&!e.shielded&&!e.sleep&&dist(p,e)<585&&abs(e.x-p.x)<width/zoom*.52&&abs(e.y-p.y)<height/zoom*.55&&clearSight(p,e))
    .sort((a,b)=>dist(a,p)-dist(b,p))[0];
  p.aim=null;if(target)p.dir=angle(p,target);
  fx(isSummoner()?'paper':isMage()?'missile':'swing');missile(p.dir,target,p.combo===3);return
 }
 fx('swing');let target=nearestFoe(218);if(target)p.dir=angle(p,target)
}
function updateMissile(s,dt){
 const t=s.target;
 if(t&&t.hp>0&&!t.shielded){
  const diff=angle(s,t)-s.a,turn=(s.arrow?(s.spell?5:2.6):s.spell?11:5)*dt;
  s.a+=clamp(atan2(sin(diff),cos(diff)),-turn,turn)
 }
 const next={x:s.x+cos(s.a)*dt*s.speed,y:s.y+sin(s.a)*dt*s.speed};
 if(field&&!clearSight(s,next)||field&&rocks.some(o=>dist(next,o)<o.r)){s.life=0;burst(s.x,s.y-30,'#c0cfff',4);return}
 Object.assign(s,next);
 for(const e of foes){
  if(e.hp<=0||e.sleep||e.shielded||s.pierced?.has(e)||dist(e,s)>e.r+(s.charged?21:13))continue;
  strike(e,s.damage,s.a,32,!!s.spell);
  burst(s.x,s.y-30,s.arrow?'#b6dd90':s.charged?'#ffc8ff':'#63f1ff',8);
  if(!s.spell)p.mp=min(mana(),p.mp+(s.talisman?5:s.arrow?6:2));
  if(!s.pierced){s.life=0;return}
  s.pierced.add(e)
 }
}
function drink(k){
 if(!save.items[k])return '물약이 없다.';
 if(k==='potion'&&p.hp>=life()||k==='ether'&&p.mp>=mana())return '이미 가득 찼다.';
 if(k==='potion'&&p.pot>0)return '물약 대기 중';
 save.items[k]--;if(k==='potion'){p.hp=min(life(),p.hp+round(life()*.32));p.pot=6}else p.mp=min(mana(),p.mp+65);
 fx('heal');burst(p.x,p.y-30,'#74fbb4',16);persist();updateHud();return itemInfo[k][0]+' 사용'
}
function pulse(x,y,size,col,kind='ring',dur=.42){effects.push({kind,x,y,size,col,life:dur,dur})}
function strikeAround(radius,amount,lift=0,stun=0,origin=p){
 for(const e of foes){
  if(e.hp<=0||e.sleep||e.shielded||dist(e,origin)>radius+e.r||!clearSight(origin,e))continue;
  if(stun)e.frozen=max(e.frozen,e.big?.2:stun);
  strike(e,typeof amount==='function'?amount(e):amount,angle(origin,e),lift,true)
 }
}
const skillRange={volley:610,pierce:610,retreat:610,snare:590,rain:590,ambush:300,shuriken:420,finisher:158};
const skillSound={
 callWolf:'call',callRaven:'call',pactWard:'guard',pactMend:'heal',pactHunt:'hunt',hong:'hong',
 rush:'swing',quake:'hit',roar:'boss',execution:'swing',parry:'guard',comet:'missile',
 volley:'swing',pierce:'swing',retreat:'roll',snare:'guard',focus:'guard',rain:'swing',
 flurry:'swing',ambush:'roll',venom:'guard',shuriken:'swing',evasion:'roll',finisher:'swing',
 bash:'hit',brace:'guard',tackle:'guard',rally:'heal',deflect:'guard',judgment:'hit'
};
// Advance in short steps so both evasion and rushes respect arena walls.
function lunge(a,length,col,onStep){
 const start={x:p.x,y:p.y};waypoint=null;
 for(let d=0;d<length;d+=10){
  const step=min(10,length-d);
  move(p,cos(a)*step,sin(a)*step);
  if(onStep)onStep()
 }
 effects.push({kind:'dash',x:start.x,y:start.y-36,x2:p.x,y2:p.y-36,life:.27,dur:.27,col})
}
function castBow(k,lv,amount,a,target){
 const col='#b6dd90';
 if(k==='focus'){
  p.focus=5;pulse(p.x,p.y-32,96,col);label(p,'집중 조준',col);return
 }
 p.dir=a;p.sw=.25;
 if(k==='volley'){
  for(let i=-1;i<=1;i++)missile(a+i*.24,target,false,amount*.62)
 }else if(k==='pierce'){
  missile(a,null,true,amount*1.7,true)
 }else if(k==='retreat'){
  // Release at the original distance so the backward leap cannot put the target out of range.
  missile(a,target,true,amount*1.15);p.inv=max(p.inv,.35);lunge(a+PI,160,col)
 }else if(k==='snare'){
  strikeAround(165,amount*1.1,32,1.1+.12*lv,target);pulse(target.x,target.y,165,col,'spin')
 }else if(k==='rain'){
  for(let j=0;j<3;j++){
   const delay=.25+j*.29;
   effects.push({kind:'rain',x:target.x,y:target.y,size:202,col,d:amount*.91,life:delay,dur:delay})
  }
 }
}
function castBlades(k,lv,amount,a,target){
 const col='#d1a5ff';
 if(k==='flurry'){
  p.flurry=.36;p.flurryHits=0;p.flurryPower=amount*.6;p.sw=0;p.cd=.36
 }else if(k==='ambush'){
  p.inv=max(p.inv,.35);lunge(a,dist(p,target)+target.r+26,col);
  p.dir=angle(p,target);strike(target,amount*1.8,p.dir,42,true);
  pulse(target.x,target.y-30,92,col,'spin')
 }else if(k==='venom'){
  p.venom=5;p.venomPower=amount*.25;pulse(p.x,p.y-30,105,'#b4d961');label(p,'맹독 칼날','#b4d961')
 }else if(k==='shuriken'){
  const victims=foes.filter(e=>e.hp>0&&!e.sleep&&!e.shielded&&dist(p,e)<420&&clearSight(p,e))
   .sort((e,b)=>dist(p,e)-dist(p,b)).slice(0,5);
  for(let e of victims){
   pulse(e.x,e.y-30,58,col,'spin',.26);strike(e,amount*1.36,angle(p,e),65,true)
  }
 }else if(k==='evasion'){
  p.stam=100;p.inv=max(p.inv,1+.2*lv);pulse(p.x,p.y-30,124,col,'spin');label(p,'잔상 회피',col)
 }else if(k==='finisher'){
  p.dir=a;strike(target,amount*(target.hp<=target.max*.35?5.7:2.85),a,135,true);
  pulse(target.x,target.y-30,105,'#db657b','spin');shake=6
 }
}
function castShield(k,lv,amount,a){
 const col='#f6c36c';
 if(k==='bash'){
  strikeAround(140,amount*1.4,240,.65+.08*lv);pulse(p.x,p.y-25,140,col,'spin')
 }else if(k==='brace'){
  p.brace=3+.3*lv;pulse(p.x,p.y-30,95,col);label(p,'철벽 방어',col)
 }else if(k==='tackle'){
  const hit=new Set();p.dir=a;p.inv=max(p.inv,.38);
  lunge(a,250,col,()=>{
   for(const e of foes){
    if(hit.has(e)||e.hp<=0||e.sleep||e.shielded||dist(p,e)>e.r+62||!clearSight(p,e))continue;
    hit.add(e);e.frozen=max(e.frozen,e.big?.2:.6);strike(e,amount*1.45,a,220,true)
   }
  })
 }else if(k==='rally'){
  p.hp=min(life(),p.hp+round(life()*(.12+.03*lv)));p.stam=min(100,p.stam+50);
  pulse(p.x,p.y,154,col);burst(p.x,p.y-25,col,22);label(p,'전열 정비',col)
 }else if(k==='deflect'){
  p.parry=.65+.06*lv;p.counter=amount*2.45
 }else if(k==='judgment'){
  shake=8;strikeAround(262,amount*2.5,205,1);burst(p.x,p.y,col,32,375);
  pulse(p.x,p.y,262,col);pulse(p.x,p.y,199,'#ff9462','spin')
 }
}
function cast(i){
 if(mode||!ready||winTimer||p.hp<=0)return;
 const k=save.hot[i];
 if(!canUse(k)){if(skills[k])msg('Lv. '+skills[k][4]+'에 '+skills[k][0]+' 습득',1);return}
 const [name,cost,cd]=skills[k],lv=save.spells[k];
 if(p.timers[k]>0)return;
 if(isSummoner()&&!bond.canCast(p,k)){msg('소환 한도 4/4 · 빈자리가 필요합니다.',1.2);return}
 if(p.mp<cost){msg(isMage()?'마나가 부족하다.':'기본 공격으로 '+(isSummoner()?'공명을':'투지를')+' 모으세요.',.85);return}
 // Only buffer near the end of an action. Recheck the target and cost on use.
 const wait=max(lock,p.roll,p.spin||0,p.flurry||0);
 if(wait>0||rollQueued){
  if(wait<=.3)p.pendingSkill={i,until:stageTime+.35};
  return
 }
 p.pendingSkill=null;
 if(k==='pactMend'&&p.hp>=life()){msg('체력이 가득 찼다.',.8);return}
 const target=nearestFoe(skillRange[k]||650,p,!!skillRange[k]);
 if(!target&&(['bolt','inferno','comet'].includes(k)||skillRange[k]&&k!=='retreat')){msg('사거리 안에 적이 없다.',.8);return}
 if(k==='bloom'&&p.hp>=life()){msg('체력이 가득 찼다.',.8);return}
 p.mp-=cost;p.timers[k]=cd;lock=.3;
 fx(skillSound[k]||k);
 let amount=atk()*(1.56+.44*lv),a=target?angle(p,target):p.dir;
 if(isSummoner()){
  bond.cast(p,k,lv,life());
  if(k==='pactMend'){
   const heal=min(life()-p.hp,round(life()*(.14+.025*lv)));p.hp+=heal;label(p,'+'+heal,'#99ffc2')
  }else label(p,name,k==='hong'?'#ffd395':'#a9ffe3');
  const col=k==='hong'?'#ff6349':'#68e5cc';
  pulse(p.x,p.y-24,k==='hong'?236:105,col,'ring',.58);burst(p.x,p.y-28,col,18,200);
  return
 }
 if(save.job==='archer')return castBow(k,lv,amount,a,target);
 if(save.job==='rogue')return castBlades(k,lv,amount,a,target);
 if(save.job==='guardian')return castShield(k,lv,amount,a);
 if(k==='spin'){
  p.spin=1;p.spinHits=0;p.spinPower=amount*.54;p.sw=0;p.cd=1;p.inv=max(p.inv,.15)
 }else if(k==='parry'){
  p.parry=.5+lv*.06;p.counter=amount*2.25
 }else if(k==='roar'){
  p.fury=5;p.furyRank=lv;pulse(p.x,p.y-20,190,'#ffaa4e');label(p,'함성','#ffc487')
 }else if(k==='quake'){
  shake=7;strikeAround(248,amount*1.7,145,.78+lv*.08);burst(p.x,p.y,'#f4bf82',30,360);pulse(p.x,p.y,248,'#ffca7b')
 }else if(k==='execution'){
  p.dir=a;p.sw=.25;p.cd=.4;p.hit=new Set(foes);
  strikeAround(168,e=>amount*(e.hp<=e.max*.35?4.5:2.25),235);
  pulse(p.x,p.y-18,170,'#ff9c53','spin');shake=6
 }else if(k==='comet'){
  const targets=foes.filter(e=>e.hp>0&&!e.sleep&&!e.shielded&&dist(e,p)<590);
  for(let n=0;n<7;n++){
   const t=targets[n%targets.length]||target;missile(angle(p,t)+(n-3)*.32,t,true,amount*.62)
  }
 }else if(k==='nova'){
  pulse(p.x,p.y-24,330,'#75dcff',k);
  strikeAround(330,amount*1.04,340,1.28+lv*.16)
 }else if(k==='bloom'){
 p.hp=min(life(),p.hp+round(life()*(.17+.055*lv)));p.inv=max(p.inv,.5);pulse(p.x,p.y,137,'#5bff94',k,.7);burst(p.x,p.y-28,'#73ffa6',25)
 }else if(k==='bolt'){
 let start=p,used=new Set();
 for(let j=0;j<lv+3;j++){
 let e=foes.filter(o=>o.hp>0&&!o.sleep&&!o.shielded&&!used.has(o)&&dist(o,start)<(j?390:650)).sort((a,b)=>dist(a,start)-dist(b,start))[0];if(!e)break;
 used.add(e);effects.push({kind:k,x:start.x,y:start.y-40,x2:e.x,y2:e.y-46,life:.35,dur:.35,col:'#ffeb76'});strike(e,amount*1.45,angle(start,e),110,true);start=e
 }
 }else if(k==='dash'||k==='rush'){
 let x=p.x,y=p.y,hit=new Set();p.dir=a;p.inv=max(p.inv,.38);
 for(let j=0;j<30;j++){move(p,cos(a)*10,sin(a)*10);for(let e of foes)if(!hit.has(e)&&dist(p,e)<e.r+64){strike(e,amount*(k==='rush'?1.67:1.22),a,k==='rush'?330:80,true);hit.add(e)}}
 effects.push({kind:'dash',x,y:y-36,x2:p.x,y2:p.y-36,life:.34,dur:.34,col:k==='rush'?'#ffb463':'#ce8aff'})
 }else if(k==='inferno'){
 for(let j=0;j<3;j++){let e=foes.filter(e=>e.hp>0&&!e.sleep&&!e.shielded&&dist(e,p)<650)[j]||target;effects.push({kind:k,x:e.x,y:e.y,size:158,life:.3+j*.25,dur:.3+j*.25,col:'#ffb64a',d:amount*.91})}
 }
}
function tickHero(dt){
 for(let k of ['cd','roll','sw','inv','hurt','chain','parry','fury','focus','venom','brace','learnTime'])p[k]=max(0,(p[k]||0)-dt);
 let dx=joy.x+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),dy=joy.y+(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
 if(dx||dy)waypoint=null;
 if(waypoint){
 if(dist(p,waypoint)<(waypoint.obj?75:9)){let action=waypoint.obj;waypoint=null;if(action&&near===action){interact(action);return}}
 else {dx=waypoint.x-p.x;dy=waypoint.y-p.y}
 }
 let len=hypot(dx,dy);if(len>0){dx/=len;dy/=len}
 if(rollQueued&&p.stam>=(wears('feather')?22:32)&&!p.roll){p.stam-=wears('feather')?22:32;p.roll=.26;p.sw=p.spin=p.flurry=p.parry=0;p.cd=.22;p.vx=p.vy=0;p.dir=len?atan2(dy,dx):p.dir;fx('roll')}
 rollQueued=false;
 if(p.roll>0){
 move(p,cos(p.dir)*dt*565,sin(p.dir)*dt*565);
 if(random()<.5)burst(p.x,p.y,'#eafdf1',1,48)
 }else{
 p.stam=min(100,p.stam+dt*20);if(len&&!p.sw)p.dir=atan2(dy,dx);
 if(p.pendingSkill&&!lock&&!p.spin&&!p.flurry){
  const {i,until}=p.pendingSkill;p.pendingSkill=null;
  if(stageTime<=until)cast(i)
 }
 if((queued>0||attackHeld)&&!p.cd&&!p.spin&&!p.flurry){slash();queued=0}
 queued-=dt;
 p.walk=len>0;let v=(p.snare>0?.52:1)*(p.spin?243:p.sw?(isMage()?133:190):field?350:296)*(wears('boots')?1.18:1)*(wears('cloak')?1.12:1);
 let bx=p.x,by=p.y;
 move(p,(dx*v+p.vx)*dt,(dy*v+p.vy)*dt);if(waypoint&&p.x===bx&&p.y===by)waypoint=null;
 if(p.spin>0){
  p.spin=max(0,p.spin-dt);
  if(p.spinHits<5&&1-p.spin>=p.spinHits*.2){
   p.spinHits++;strikeAround(178,p.spinPower,42);if(p.spinHits%2)fx('swing')
  }
 }else if(p.flurry>0){
  p.flurry=max(0,p.flurry-dt);
  if(p.flurryHits<3&&.36-p.flurry>=p.flurryHits*.12){
   p.flurryHits++;strikeAround(104,p.flurryPower,18);pulse(p.x,p.y-34,104,'#d1a5ff','spin',.17);
   if(p.flurryHits>1)fx('swing')
  }
 }else if(!isRanged()&&p.sw>0&&p.sw<.211){
 const stats=jobStats[save.job];
 for(let e of foes){if(e.shielded||e.sleep||p.hit.has(e)||e.hp<=0)continue;let a=angle(p,e);
 if(dist(p,e)<stats.reach+e.r&&(cos(a-p.dir)>-.16||dist(p,e)<56)){
  p.hit.add(e);strike(e,atk()*stats.power*(p.combo===3?(heavyWeapon()?2.36:1.78):1),a);
  if(p.venom>0&&e.hp>0&&!e.shielded){strike(e,p.venomPower,a,42,true);burst(e.x,e.y-30,'#a7da64',5)}
  p.mp=min(mana(),p.mp+6)
 }}
 }
 }
 p.vx*=Math.exp(-11*dt);p.vy*=Math.exp(-11*dt);
}
function state(e,s,d=1){e.state=s;e.age=0;e.duration=d}
function reachOf(e,k){
 if(k==='smash')return e.big?170:111;
 if(k==='dash')return e.big?455:e.agile?329:e.level>=6?293:area===7?238:258;
 if(k==='burst')return e.big?344:238;
 return e.big?590:520
}
function pickMove(e,d,sight,prey){
 let choice=null,best=-1;
 for(let k of e.seq){
  if(d>reachOf(e,k)||(!sight&&k!=='meteor'))continue;
  let score=random()*.85;
  if(k===e.pattern&&e.seq.length>1)score-=.6;
  if(k==='smash'&&d<133)score+=.85;
  if(k==='burst'&&d<180)score+=.6;
  if(k==='dash'&&d>196)score+=.8;
  if(k==='meteor'&&(!sight||prey.sw>0))score+=.55;
  if(k==='web'&&!prey.snare)score+=.5;
  if(k==='fan'&&d<230)score+=.6;
  if(score>best){choice=k;best=score}
 }
 return choice
}
function windUp(e,k,d,prey){
 const big=!!e.big,tempo=rules().tempo*(1+min(.14,e.level*.005));
 lastCombat=max(lastCombat,2.5);e.guard=false;e.pattern=k;e.step++;
 const lead=(k==='smash'||k==='burst'?0:k==='dash'?.23:k==='meteor'?.32:min(.47,d/800))/tempo;
 const aim={x:prey.x+(prey.dx||0)*lead,y:prey.y+(prey.dy||0)*lead};
 if(!allowed(aim.x,aim.y)||k!=='meteor'&&!clearSight(e,aim)){aim.x=prey.x;aim.y=prey.y}
 e.dir=angle(e,aim);e.target=k==='meteor'?aim:null;
 e.range=k==='smash'?reachOf(e,k)+32:k==='meteor'?(big?147:108):min(reachOf(e,k)+54,dist(e,aim)+85);
 let delay=k==='meteor'?.77:k==='smash'?.59:k==='dash'?.51:.49;
 if(area===7)delay=.59;
 if(big)delay+=.085;
 if(e.angry)delay-=.09;
 if(e.follow)delay-=.06;
 state(e,'warn',max(.36,delay/tempo))
}
function recover(e){
 e.wolfId=undefined;
 // One quick follow-up, then a committed opening for a counter.
 e.follow=!e.follow&&(e.big?(e.angry||e.step%3===1):e.level>=10&&e.step%4===1);
 const recovery=e.follow?.17:e.big?(e.angry?.52:.64):e.ranged?.28:.43;
 state(e,'stun',recovery/rules().tempo);
 if(e.ranged||e.agile)e.side*=-1
}
function ai(e,dt){
 if(e.hp<=0||e.sleep||e.shielded)return;
 const big=!!e.big,tempo=rules().tempo*(1+min(.14,e.level*.005));
 e.flash-=dt;e.frozen-=dt;e.slow-=dt;e.exposed=(e.exposed||0)-dt;
 if(e.frozen>0){e.guard=false;return}
 // Commit to the telegraphed direction, then reacquire a living target.
 const committed=e.state==='warn'||e.state==='attack';
 const wolf=p.spirits?.length?(committed?bond.findWolf([p],e.wolfId):bond.taunt(e,[p])):null;
 const prey=wolf||p;
 e.wolfId=wolf?.id;
 let d=dist(prey,e);
 if(field&&d>1080&&slot!==8){
  if(e.awake){e.awake=e.guard=e.follow=false;state(e,'idle');e.wait=.45}
  if(hypot(e.hx-e.x,e.hy-e.y)>48)steerMob(e,e.hx,e.hy,e.speed,dt)
  return
 }
 e.age+=dt;e.wait-=dt;
 if(e.state!=='warn'&&e.state!=='attack')move(e,e.vx*dt,e.vy*dt);
 e.vx*=Math.exp(-11*dt);e.vy*=Math.exp(-11*dt);
 if(e.big>=2&&e.awake&&d<740){
  e.special=(e.special??2.8)-dt*tempo;
  if(e.special<=0){lastCombat=max(lastCombat,2.5);special(e,prey);e.special=e.angry?3.2:4.6}
 }
 if(big&&e.hp<e.max*.5&&!e.angry){
  e.angry=true;fx('boss');burst(e.x,e.y-64,'#fa68cb',28);
  let reinforcements=[];
  if(e.big===2){
   // Clearing the perimeter before engaging keeps the boss isolated.
   e.special=min(e.special??1,.6);
   reinforcements=foes.filter(o=>!o.big&&!o.awake&&o.hp>0&&dist(o,p)<1060)
    .sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,2);
   for(let o of reinforcements){o.awake=true;o.rally=3.5;o.wait=.8}
  }
  msg(e.title+(reinforcements.length?' · 광폭화 · 지원 요청!':' · 광폭화'),1.6)
 }
 if(e.state==='warn'){
  if(e.age<e.duration)return;
  if(e.pattern==='dash'){state(e,'attack',(big?.34:.255)/tempo);return}
  if(e.pattern==='smash'||e.pattern==='meteor'){
   let o=e.target||e;pulse(o.x,o.y,e.range,'#ff9468','ring',.3);hitPack(e,o,e.range,big?1.38:1.08);if(dist(p,o)<e.range)hurt(e,big?1.38:1.08);
   shake=4;burst(o.x,o.y,'#ff9488',19,280);fx('hit')
  }else{
   let count={burst:e.angry?18:big?14:9,fan:big?7:3,shot:1,web:5}[e.pattern];
   for(let i=0;i<count;i++)shots.push({x:e.x,y:e.y,a:e.dir+(e.pattern==='burst'?i*T/count:(i-(count-1)/2)*.225),
    speed:(e.pattern==='web'?280:e.pattern==='shot'?495:e.angry?425:365)*tempo,level:e.level,life:2.35,web:e.pattern==='web',big});
   fx('swing')
  }
  recover(e);return
 }
 if(e.state==='attack'){
  let step=e.range*min(dt,e.duration-e.age+dt)/e.duration;
  move(e,cos(e.dir)*step,sin(e.dir)*step);
  if(wolf&&dist(e,wolf)<e.r+wolf.r){biteBack(wolf,e,big?1.21:1);recover(e);return}
  hitPack(e,e,e.r+23,big?1.21:1);
  if(dist(e,p)<e.r+23)hurt(e,big?1.21:1);
  if(e.age>=e.duration)recover(e);return
 }
 if(e.state==='stun'){
  if(e.age>=e.duration){state(e,'idle');e.wait=(e.follow?.06:big?.24:e.ranged?.58:.34)/tempo}
  return
 }
 if(!e.awake&&(wolf||d<(big||slot===8?880:area===7?345:655))){
  e.awake=true;
  if(area!==7)for(let ally of foes)if(!ally.awake&&!ally.sleep&&dist(ally,e)<380&&dist(ally,p)<810){
   ally.awake=true;ally.wait=.65+random()*.3
  }
 }
 if(!e.awake){
  if(hypot(e.hx-e.x,e.hy-e.y)>65){steerMob(e,e.hx,e.hy,e.speed,dt);return}
  let m=clock*.91+e.seed,dx=e.hx+31*cos(m)-e.x,dy=e.hy+20*sin(m*1.4)-e.y;move(e,dx*dt,dy*dt);e.dir=dx>0?0:PI;return
 }
 e.dir=angle(e,prey);
 const sight=clearSight(e,prey),speed=(big?231:e.speed*1.58)*tempo*(e.angry?1.19:1)*(e.slow>0?.56:1);
 const inView=abs(e.x-p.x)<width/zoom*.5+10&&abs(e.y-p.y)<height/zoom*.5+20;
 if(e.wait<=0&&inView){
  let k=pickMove(e,d,sight,prey);
  if(k){
   if(!big&&foes.some(a=>a!==e&&a.state==='warn'&&a.age<.23/tempo)){e.wait=.14;return}
   windUp(e,k,d,prey);return
  }
 }
 e.guard=e.armored&&e.exposed<=0&&sight&&d<440;
 let x=prey.x,y=prey.y,rate=1;
 if(e.rally>0){e.rally-=dt;if(d>420)rate=1.75}
 const a=e.dir+e.side*PI/2;
 // Intercept a fleeing target or close on a recent potion user.
 const retreat=!wolf&&(p.dx*cos(e.dir)+p.dy*sin(e.dir))>145;
 if(!wolf&&!e.ranged&&d>210&&(retreat||p.pot>4.5||isRanged()&&p.sw>0)){
  rate=max(rate,e.agile?1.55:1.32);
  if(d>280&&e.slow<=0)rate=max(rate,min(2.35,343/speed))
 }
 if(e.ranged&&sight&&inView&&d<440){
  const gap=clamp(min(316,width/zoom*.37)-d,-80,180);
  x=e.x-cos(e.dir)*gap+cos(a)*86;y=e.y-sin(e.dir)*gap+sin(a)*86;
  rate=d<200?1.22:.78;
  if(!allowed(x,y)){e.side*=-1;x=e.x-cos(a)*95;y=e.y-sin(a)*95}
 }else if(e.agile&&d>140&&sight&&!e.follow){
  const flank=min(152,d*.46);
  x+=cos(a)*flank+(prey.dx||0)*.26;y+=sin(a)*flank+(prey.dy||0)*.26;
  if(!allowed(x,y)){x=prey.x;y=prey.y}
 }else if(d<=e.r+36){
  x=e.x+cos(a)*78;y=e.y+sin(a)*78;rate=.62
 }
 e.state='walk';steerMob(e,x,y,speed*rate,dt)
}
function tick(dt){
 elapsed+=dt;stageTime+=dt;
 if(winTimer){winTimer-=dt;if(winTimer<=0){winTimer=0;persist();if(!storyCheck())modal('win')}else if(random()<.35)burst(W/2,H/2,'#e774ff',4,280);return}
 lock=max(0,lock-dt);p.pot=max(0,p.pot-dt);lastCombat=max(0,lastCombat-dt);p.snare=max(0,(p.snare||0)-dt);
 for(let k in p.timers)p.timers[k]=max(0,p.timers[k]-dt);
 p.mp=min(mana(),p.mp+dt*(isMage()||isSummoner()?3:1.7)*(wears('robe')?1.5:1));
 const oldX=p.x,oldY=p.y;
 tickHero(dt);if(!ready||mode||winTimer)return;
 p.dx=(p.dx||0)*.88+.12*clamp((p.x-oldX)/dt,-350,350);
 p.dy=(p.dy||0)*.88+.12*clamp((p.y-oldY)/dt,-350,350);
 if(isSummoner())bond.step(p,foes,dt,(spirit,target,radius,power,stun)=>{
  const center={x:target.x,y:target.y};
  strikeAround(radius,atk()*power,22,stun,center);
  pulse(center.x,center.y-24,radius,spirit.kind==='hong'?'#ff7856':'#82ffea',stun?'spin':'ring',.26);
  if(stun){shake=6;fx('hunt')}
 });
 tickReturns();
 for(let e of foes){
 ai(e,dt);if(mode)return;
 if(e.shielded||e.sleep||!e.awake||e.hp<=0||e.state==='warn'||e.state==='attack')continue;
 for(let b of foes)if(e!==b&&b.hp>0&&!b.sleep&&dist(e,b)<e.r+b.r+6){let a=angle(b,e);move(e,cos(a)*dt*65,sin(a)*dt*65)}
 }
 for(let h of hazards){
 h.life-=dt;
 if(h.life<=0){
 hitPack(h,h,h.r,1.2);if(dist(h,p)<=h.r)hurt(h,1.2);pulse(h.x,h.y,h.r,h.col);burst(h.x,h.y,h.col,10,160)
 }
 }
 hazards=hazards.filter(h=>h.life>0);
 for(let s of shots){
 s.life-=dt;if(s.missile){updateMissile(s,dt);continue}s.x+=cos(s.a)*dt*s.speed;s.y+=sin(s.a)*dt*s.speed;
 if(field&&rocks.some(o=>(o.x-s.x)**2+(o.y-s.y)**2<o.r**2))s.life=0;
 else if(hitPack(s,s,0,s.big?1.12:.85,true))s.life=0;
 else if(dist(p,s)<28){if(s.web&&!p.inv&&!p.roll&&!p.parry)p.snare=1.3;hurt(s,s.big?1.12:.85);s.life=0}
 }
 shots=shots.filter(s=>s.life>0&&s.x>0&&s.x<W&&s.y>0&&s.y<H);
 for(let v of effects){
 if((v.life-=dt)>0)continue;
 if(v.kind==='rain'){
  strikeAround(v.size,v.d,30,0,v);pulse(v.x,v.y,v.size,v.col);fx('swing');
  for(let n=0;n<11;n++){
   const a=n*2.4,r=19+n*16;
   burst(v.x+cos(a)*r,v.y+sin(a)*r,v.col,4,112)
  }
 }else if(v.kind==='inferno'){burst(v.x,v.y,'#ff7e45',25,260);pulse(v.x,v.y,157,'#ff9756');
 for(let e of foes)if(!e.sleep&&dist(e,v)<v.size+e.r)strike(e,v.d,angle(v,e),0,true)}}
 effects=effects.filter(a=>a.life>0);foes=foes.filter(e=>e.hp>0);contextual()
 if(pendingEpisode&&!mode&&!winTimer){pendingEpisode=false;storyCheck()}
}
function special(e,prey){
 const n=e.big===4?(e.cycle=(e.cycle??0)+1)%6:zone;
 const col=['#b8f981','#6bf6ff','#ffbb4c','#aeeeff','#ff7552','#ef85ef'][n];
 function mark(x,y,r,delay){if(x>=0&&y>=0&&x<=W&&y<=H)hazards.push({x,y,r,col,life:delay,dur:delay})}
 let a=angle(e,prey);
 if(n===0){for(let j=-2;j<=2;j++)mark(prey.x+j*100*cos(a),prey.y+j*100*sin(a),70,.85+.1*abs(j))}
 if(n===1){for(let j=-3;j<=3;j++)mark(prey.x+j*104,prey.y,85,1+.1*j)}
 if(n===2){for(let j=0;j<7;j++)mark(prey.x+cos(a+j*T/7)*130,prey.y+sin(a+j*T/7)*130,76,.8+j*.1);mark(prey.x,prey.y,80,1.44)}
 if(n===3){for(let j=-2;j<=2;j++){mark(prey.x+j*123,prey.y,78,1.02);if(j)mark(prey.x,prey.y+j*123,78,1.02)}}
 if(n===4){mark(prey.x,prey.y,144,1.1);for(let j=0;j<6;j++)mark(prey.x+cos(j*T/6)*270,prey.y+sin(j*T/6)*270,105,1.7)}
 if(n===5){for(let j=-3;j<=3;j++){mark(prey.x+j*90,prey.y+j*90,83,1.05);if(j)mark(prey.x+j*90,prey.y-j*90,83,1.55)}}
}
