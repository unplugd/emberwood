'use strict';
let heroFrame=-1,chosen={},overturePlaying=false;
const rosterVisuals={
 warrior:['kyle','#ffc26b',4.13,1.24,'휠윈드 · 돌파'],
 mage:['yuna','#79f5ff',3.68,1.30,'얼음꽃 · 연쇄 번개'],
 archer:['rin','#90ffb1',4,1.56,'삼연사 · 관통 사격'],
 rogue:['sion','#d7abff',4.1,1.93,'난도질 · 기습'],
 guardian:['leon','#ffed91',3.75,1.98,'방패 강타 · 철벽 방어'],
 summoner:['seobi','#75f6e1',4,1.57,'Lv.100 홍이장군']
};
const heroIds=Object.values(rosterVisuals).map(v=>v[0]);
function saveAudioPref(){
 try{localStorage.setItem('emberwood-audio',JSON.stringify({muted,music:sounds.music()}))}catch{}
}
function updateInvite(){
 const invited=/^#party=[A-Z0-9]{8}$/i.test(location.hash);
 $('teamUp').querySelector('.teamText').textContent=invited?'초대받은 파티에 참가':'스토리 협동 · 보스 원정';
 return invited
}
function initHeroes(){
 try{
  const pref=JSON.parse(localStorage.getItem('emberwood-audio'));
  if(pref?.music===false)sounds.music(false);
  if(pref?.muted)muted=!sounds.toggle()
 }catch{}
 for(const id of heroIds)$(id).onclick=()=>chooseHero($(id).dataset.job);
 $('teamUp').querySelector('.teamMark').innerHTML=kitImg('party');
 $('teamUp').onclick=()=>{sounds.unlock();fx('ui');party.open()};
 $('overture').onclick=()=>{
  if(muted)sound();
  sounds.unlock();sounds.music(!overturePlaying);
  overturePlaying=!overturePlaying;
  saveAudioPref();updateOverture()
 };
 showHeroes();
 const checkInvite=()=>{if(mode==='heroes'&&updateInvite())party.open()};
 addEventListener('hashchange',checkInvite);
 if(updateInvite())requestAnimationFrame(checkInvite)
}
function heroKey(k){
 if(scenery.key(k))return true;
 const active=document.activeElement,i=heroIds.indexOf(active?.id);
 if(/^Digit[1-6]$/.test(k))$(heroIds[+k.slice(-1)-1]).click();
 else if(k==='KeyP')$('teamUp').click();
 else if(['KeyJ','Enter','Space','NumpadEnter'].includes(k)){
  if(active===$('overture')||active===$('teamUp')||i>=0)active.click();
  else $(heroIds[0]).click()
 }else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(k)){
  const d=['ArrowRight','ArrowDown','KeyD','KeyS'].includes(k)?1:-1;
  const j=i<0?(d>0?0:heroIds.length-1):(i+heroIds.length+d)%heroIds.length;
  $(heroIds[j]).focus()
 }else return false;
 return true
}
function updateOverture(){
 $('overture').textContent=overturePlaying?'♫　음악 끄기':'♫　서곡 듣기'
}
function showHeroes(){
 const hadGame=ready,fromParty=mode==='party';
 if(hadGame){resetInput();ready=false;dispose()}
 playing=false;mode='heroes';heroFrame=-1;
 $('dialog').innerHTML='';$('veil').hidden=$('loading').hidden=true;
 $('heroes').hidden=false;
 for(const el of $('game').children)if(el!==$('heroes'))el.inert=true;
 for(const id of heroIds){
  const card=$(id),s=load(card.dataset.job);chosen[s.job]=s;
  const resume=!!s.visited[s.at]||s.lv>1||s.legacy||s.refunded||s.seconds>0;
  card.classList.toggle('returning',!!resume);
  card.querySelector('.saveInfo').textContent=resume?'Lv. '+s.lv+' · '+names(s.at):rosterVisuals[s.job][4];
  card.querySelector('.enterGame').textContent=resume?'이어하기':'새 여정'
 }
 $('world').getContext('2d').clearRect(0,0,cv.width,cv.height);
 sounds.setArea(10);if(fromParty)sounds.unlock();
 overturePlaying=(hadGame||fromParty)&&!muted&&sounds.music();updateOverture();
 updateInvite();paintRoster(performance.now())
}
function chooseHero(job){
 if(mode!=='heroes'||!chosen[job])return;
 sounds.unlock();fx('portal');
 save=chosen[job];chosen={};elapsed=save.seconds||0;
 $('heroes').hidden=true;
 for(const el of $('game').children)el.inert=false;
 p=null;enter(save.at,'boot')
}
function paintRoster(ts){
 scenery.title(ts);if(scenery.viewing())return;
 if(heroFrame>=0&&ts-heroFrame<50)return;heroFrame=ts;
 const t=ts/1000;
 for(const id of heroIds){
  const card=$(id),job=card.dataset.job,[,tint,scale,dir]=rosterVisuals[job];
  const g=card.querySelector('canvas').getContext('2d');
  g.clearRect(0,0,280,216);g.save();
  g.translate(140,186);g.imageSmoothingEnabled=false;
  g.fillStyle='#080e24a8';g.beginPath();g.ellipse(0,0,76,13,0,0,T);g.fill();
  for(let n=0;n<2;n++){
   g.strokeStyle=tint;g.lineWidth=n?1:2;g.globalAlpha=.56+n*.3;
   g.beginPath();g.ellipse(0,0,100-n*9,22-n*4,0,0,T);g.stroke()
  }
  for(let i=0;i<24;i++){
   const x=sin(i*78.32)*112,y=-((t*22+i*43+dir*120)%165),s=1+i%3;
   g.globalAlpha=(.55+.43*sin(i*7+t*3))*(1+y/180);g.fillStyle=tint;
   g.fillRect(x-1,y-s,2,s*2+1);g.fillRect(x-s,y-1,s*2+1,2)
  }
  g.globalAlpha=1;
  g.scale(scale,scale);
  if(job==='warrior'||job==='mage')(job==='mage'?drawMage:drawHero)(g,t,dir,false,-1,-1,job==='mage'?1:2);
  else drawAlly(job,g,t,dir,false,-1,-1,1,0);
  g.restore()
 }
}
