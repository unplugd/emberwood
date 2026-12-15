// A co-op story is a single world. Players keep individual equipment and earnings.
// This file is composed between raid.js and api.js in the worker build.
const campaign=(()=>{
const {sin,cos,hypot,round,floor,min,max,PI}=Math,T=2*PI;
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const atlas=[
 ['늑대 바위','수호자의 전당','별빛 공터','이끼 숲길','나루 캠프','물안개 길','고목의 굴','바람꽃 숲','풀잎 투기장'],
 ['소라 절벽','해신의 제단','진주 만','해풍 언덕','모래별 항구','소금길','난파선 터','햇살 사구','해적의 결투장'],
 ['붉은 여울','홍련 신사','여우 정원','낙엽 고개','노을 마을','붉은 숲길','산적의 소굴','비단 오솔길','단풍 연무장'],
 ['빙하 분지','백야 성당','눈꽃 호수','칼바람 길','설원 기지','청빙 계곡','얼음 무덤','첫눈 고개','서리 원형장'],
 ['잿빛 분화구','용광로 심장','잿불 제단','유황 절벽','불꽃 대장간','검댕 길','폐광 심층','그을린 들판','잿더미 투기장'],
 ['초승달 묘지','달빛 유적','별의 샘','안개의 길','새벽 피난처','은하수 길','버려진 왕릉','황혼의 뜰','망자의 무대']
];
const names=i=>i===54?'가시나무 심장부':atlas[floor(i/9)][i%9];
const fBoss=[['wolf','은빛 송곳니 루칸'],['crab','암초왕 카르크'],['spider','홍실의 아라네'],['golem','빙벽의 우르'],['wyrm','잿불비늘 이그나'],['reaper','밤의 사냥꾼 베일']];
const dBoss=[['knight','녹슨 기사 오르딘'],['queen','파도의 여왕 세라'],['reaper','단풍지기 렌'],['wyrm','빙룡 니베르'],['titan','용광의 거신 발칸'],['queen','월식의 마녀 루네']];
const pools=['slime wolf bat archer spider','crab moth archer slime mimic','wolf spider mage knight moth','golem wisp bat mage guard','knight mage wisp crab guard','reaper mimic knight golem moth'].map(s=>s.split(' '));
const cardinal={N:'북',S:'남',W:'서',E:'동'};
function paths(i){
 if(i===54)return {S:46};
 if(i===7)return {N:4};
 let z=floor(i/9),b=9*z,k=i%9;
 return [
 {S:b+3},{S:b+4,N:z===5?54:b+16},{S:b+5},
 {N:b,E:b+4,S:b+6},{N:b+1,W:b+3,E:b+5,S:b+7},{N:b+2,W:b+4,S:b+8},
 {N:b+3,...(z?{E:b+7}:{})},{N:b+4,S:b-8,W:b+6,E:b+8},{N:b+5,...(z?{W:b+7}:{})}
 ][k]
}
function rngFor(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
const orders=[[1,2,3],[3,2,1],[2,1,3,4],[4,3,2,1],[1,3,2,4],[3,1,4,2,5]]
const clues=['별이 적은 것부터','별이 많은 것부터','둘과 하나, 그다음은 오름차순','네 별에서 한 별까지','홀수 먼저, 짝수 나중','셋, 하나, 넷, 둘, 다섯']
const creatures=['spider','mimic','knight','moth','mage','reaper']
const flags=(data,n)=>Object.fromEntries(Array.from({length:n},(_,i)=>i).filter(i=>data?.[i]===true||data?.[i]===1).map(i=>[i,true]))
function clean(src){
 const at=Number.isInteger(src?.at)&&src.at>=0&&src.at<=54?src.at:7
 const done=flags(src?.done,55),boxes={},runes={},visited=flags(src?.visited,55),seen=flags(src?.seen,14)
 const sound=['song','knock'].includes(src?.sound)?src.sound:'',slain={}
 for(let i=0;i<55;i++){
  for(const id of ['0','1','c0','c1','c2','c3','fruit','supply','contract']){
   const k=i+':'+id
   if(src?.boxes?.[k]===true)boxes[k]=true
  }
  if(i%9===2){
   const n=orders[floor(i/9)].length
   if(done[i])runes[i]=n
   else if(src?.runes?.[i]>0)runes[i]=min(n-1,max(0,src.runes[i]|0))
  }
  if(Number.isInteger(src?.slain?.[i])&&src.slain[i]>0)slain[i]=src.slain[i]&0xfffff
 }
 return {at,done,boxes,runes,visited,seen,sound,slain}
}
function checkpoint(g){
 return {at:g.area,done:{...g.done},boxes:{...g.boxes},runes:{...g.runes},visited:{...g.visited},seen:{...g.seen},sound:g.sound,slain:{...g.slain}}
}
function locked(g,d){
 const i=g.area,b=g.zone*9
 return d==='N'&&((i===7||i%9===1)&&!g.done[i]||i%9===4&&!(g.done[b]&&g.done[b+2]))
}
function note(g,text,duration=2.5){g.notice=text;g.noticeUntil=g.time+duration}
function grant(g,xp=0,gold=0,shard=0,item=''){
 const gains=[]
 for(const p of g.players){
  p.loot.gold+=gold;p.loot.shard+=shard;p.loot.xp+=xp
  if(item)p.loot.items.push(item)
  p.xp+=xp
  const before=p.lv
  while(p.xp>=80+p.lv*16&&p.lv<100){
   p.xp-=80+p.lv*16;p.lv++;p.power+=2
   p.atk+=.14;p.max+=2;p.hp=p.hp?min(p.max,p.hp+round(.23*p.max)):0
   if(p.job==='mage')p.maxMp=min(155,p.maxMp+2)
   p.mp=min(p.maxMp,p.mp+35)
   for(let j=0;j<p.hot.length;j++){
    const ability=raid.abilities[p.hot[j]]
    if(ability?.job===p.job&&p.lv>=ability.lv)p.ranks[j]=max(1,p.ranks[j])
   }
  }
  if(p.lv===100)p.xp=0
  // Equip once on level-up. A subsequent gate or save must retain a custom layout.
  if(before<100&&p.lv===100&&p.job==='summoner'&&!p.hot.includes('hong')){
   p.hot[3]='hong';p.ranks[3]=1;p.timers[3]=0
   if(p.pendingSkill?.i===3)p.pendingSkill=null
   gains.push(p.name+' Lv.100 · 홍이장군 X 장착')
  }else if(before!==p.lv)gains.push(p.name+' Lv.'+p.lv)
 }
 if(gains.length)note(g,'성장 · '+gains.join(' / '))
}
function geometry(g){
 if(!g.field)return []
 const {area:i,zone:z,width:w,height:h}=g,slot=i%9
 const rng=rngFor(i*9277+113),rocks=[],types=[['tree','tree','rock'],['tree','tree','rock'],['tree','tree','rock'],['tree','rock','spire'],['spire','rock','pillar'],['tree','pillar','spire','rock']][z]
 const occupied=[...g.props,...g.foes,...g.players]
 const total=round(w*h/154000)
 for(let j=0;j<total*32&&rocks.length<total;j++){
  const x=round(205+(w-410)*rng()),y=round(210+(h-410)*rng())
  if(Math.abs(x-w/2)<185||Math.abs(y-h/2)<172)continue
  if(hypot(x-w/2,y-h/2)<([2,8].includes(slot)?685:435))continue
  if(occupied.some(q=>hypot(q.x-x,q.y-y)<235||hypot(q.x-x,q.y-y+120)<180))continue
  if(rocks.some(q=>hypot(q.x-x,q.y-y)<259))continue
  const name=slot===4&&rocks.length<2?'tent':types[floor(types.length*rng())]
  const r={tent:66,tree:43,rock:45,spire:36,pillar:30}[name]
  rocks.push({x,y,r,name})
 }
 return rocks
}
function enter(g,i){
 const from=g.area,z=i===54?6:floor(i/9),slot=i===54?9:i%9
 const field=i!==7&&i!==54&&slot!==1
 const w=field?(slot===4?2840:3400+i%3*280):1672,h=field?(slot===4?1780:2010+i%4*100):941
 const mx=w/2,my=h/2
 Object.assign(g,{area:i,at:i,zone:z,field,width:w,height:h,props:[],foes:[],shots:[],effects:[],rocks:[],scene:-1,wave:1,rest:0,notice:'',noticeUntil:0,focus:null,arrived:g.time,returns:[],pending:[]})
 g.visited[i]=true
 for(const [d,to] of Object.entries(paths(i))){
  const x=d==='W'?135:d==='E'?w-135:field?mx:d==='N'?850:835,y=d==='N'?(field?222:250):d==='S'?(field?h-200:855):my
  g.props.push({x,y,type:'gate',d,to,locked:locked(g,d)})
 }
 const back=g.props.find(q=>q.to===from)
 const x0=back?back.x+(back.d==='W'?210:back.d==='E'?-210:0):i===7?815:mx
 const y0=back?back.y+(back.d==='N'?190:back.d==='S'?-190:0):i===7?570:field?my+(slot===4?195:335):710
 const horizontal=!back||back.d==='N'||back.d==='S'
 g.players.forEach((p,j)=>{
  const spacing=(j-(g.players.length-1)/2)*77
  const data=raid.player(p,j,g.players.length,z)
  Object.assign(data,{x:x0+(horizontal?spacing:0),y:y0+(horizontal?0:spacing),dir:back?.d==='N'?PI/2:-PI/2,
   hp:max(1,round((p.hp/p.max)*data.max)),mp:min(data.maxMp,p.mp),inv:1.3,damage:p.damage,potions:p.potions,pot:p.pot,timers:p.timers,
   loot:p.loot,xp:p.xp,prompt:'',lastTap:g.time-.75})
  // Merge into the existing player to preserve spiritSeq and all active bonds.
  Object.assign(p,data)
  for(const spirit of p.spirits||[]){
   const {dx,dy}=bond.offset(spirit)
   spirit.x=p.x+dx;spirit.y=p.y+dy;spirit.attack=0
  }
 })
 const prop=(type,x,y,id)=>g.props.push({x,y,type,id:i+':'+id})
 const chest=(x,y,k=0)=>prop('chest',x,y,k)
 const monster=(k,x,y,n,big=0,title='')=>{
  if(big&&g.done[i])return
  if(!big&&(g.slain[i]&(1<<n))){
   if(i===7||slot===2||slot===8)return
   g.returns.push({kind:k,x,y,n,due:g.time+18+n})
   return
  }
  if(slot===8&&g.foes.length>=4){g.pending.push({kind:k,x,y,n});return}
  const f=raid.spawn(g,k,x,y,big,title)
  f.index=n;f.originX=x;f.originY=y
 }
 if(i===7){
  if(!g.done[i]){monster('slime',531,406,0);monster('slime',1136,528,1);monster('slime',560,699,2)}
  chest(1296,372)
  if(!g.boxes['7:fruit'])prop('fruit',125,488,'fruit')
 }else if(!field){
  if(!g.done[i]){
   const [k,title]=i===54?['boss','가시왕 모르칸']:dBoss[z]
   monster(k,838,455,0,i===54?4:3,title)
  }else if(i!==54)chest(1200,525)
 }else if(slot===4){
  prop('merchant',mx-240,my,'merchant');prop('sage',mx+240,my,'sage');prop('fire',mx,my,'fire');chest(mx+515,my-330)
 }else{
  const rand=rngFor(991+i*37),pool=pools[z]
  const point=j=>{const a=j*2.4+i*.7,r=.33+.45*rand();return [round(mx+cos(a)*mx*r),round(my+sin(a)*my*r)]}
  const num=slot===2?6+z:slot===8?9+z*2:slot===0?5+z:8+z
  if(slot===0)monster(fBoss[z][0],mx,my,90,2,fBoss[z][1])
  if(slot===6)monster(creatures[z],mx,my,90,1,'현상 수배범')
  for(let j=0;j<num;j++){
   let [x,y]=point(j)
   if(slot===8){x=round(mx+cos(j*2.4)*440);y=round(my+sin(j*2.4)*395)}
   if(![2,8].includes(slot)||!g.done[i])monster(pool[(j+i)%pool.length],x,y,j)
  }
  if(slot===2){
   const n=orders[z].length
   for(let j=0;j<n;j++){
    const a=(j+z+1)*T/n-PI/2
    g.props.push({x:round(mx+cos(a)*362),y:round(my+sin(a)*300),type:'rune',n:j+1})
   }
  }
  chest(mx+535,my-305)
  if([3,5,7].includes(slot))chest(mx-845,my+475,1)
  for(let j=0;j<4;j++)prop('crate',...point(j+20),'c'+j)
 }
 g.rocks=geometry(g)
 sceneCheck(g)
 objective(g)
}
function sceneCheck(g){
 const n=g.area===54?12+Number(!!g.done[54]):2*g.zone+Number(!!g.done[g.zone*9+1])
 if(!g.seen[n])g.scene=n
 else if(g.done[54]&&g.seen[13])g.phase='win'
}
function finishScene(g,sound){
 const n=g.scene
 if(n<0||g.phase!=='fight')return
 if(n===5)g.sound=sound==='song'?'song':'knock'
 g.seen[n]=true;g.scene=-1
 if(n===13)g.phase='win'
 for(const p of g.players)p.inv=max(1,p.inv)
 objective(g)
}
function route(g,target){
 const seen=new Set([g.area]),queue=[[g.area,null]]
 for(const [i,first] of queue){
  if(i===target)return first
  const b=floor(i/9)*9
  for(const [d,next] of Object.entries(paths(i))){
   if(seen.has(next)||d==='N'&&((i===7||i%9===1)&&!g.done[i]||i%9===4&&!(g.done[b]&&g.done[b+2])))continue
   queue.push([next,first||d]);seen.add(next)
  }
 }
 return null
}
function objective(g){
 const i=g.area,slot=i%9,z=g.zone,b=z*9
 g.focus=null
 for(const o of g.props)if(o.type==='gate')o.locked=locked(g,o.d)
 const boss=g.foes.find(f=>f.big)
 if(i===54||boss){
  g.objective=i===54&&g.done[54]?'가시왕의 저주 해제':(boss?.title||'가시왕')+' 처치'
  if(boss)g.focus={x:boss.x,y:boss.y}
  return
 }
 if(!g.done[i]&&(i===7||slot===2||slot===8)){
  if(g.foes.length){
   const n=i===7?3:slot===2?6+z:9+2*z
   g.objective=(i===7?'새싹 슬라임':slot===2?'비석의 파수꾼':'시련의 무리')+'  '+max(0,n-g.foes.length-g.pending.length)+' / '+n
   const nearest=g.foes.reduce((a,c)=>dist(c,g.players[0])<dist(a,g.players[0])?c:a)
   g.focus={x:nearest.x,y:nearest.y};return
  }
  if(slot===2){
   const n=g.runes[i]||0,order=orders[z],hint=(g.misses[i]||0)>=2
   g.objective='비석 · '+(hint?order.join(' → '):clues[z])+'  '+n+'/'+order.length
   if(hint||!z)g.focus=g.props.find(o=>o.type==='rune'&&o.n===order[n])
   return
  }
  g.done[i]=true
  for(const o of g.props)if(o.type==='gate')o.locked=locked(g,o.d)
 }
 const target=g.done[b+1]?(z===5?54:b+16):!g.done[b]&&!g.done[b+2]&&slot===5?b+2:!g.done[b]?b:!g.done[b+2]?b+2:b+1
 const d=route(g,target),gate=g.props.find(o=>o.type==='gate'&&o.d===d)
 if(gate){
  g.focus=gate
  g.objective=slot===4&&!g.done[b]&&!g.done[b+2]?'서쪽 보스 · 동쪽 비석':cardinal[d]+'쪽 · '+names(gate.to)+' 이동'
 }else g.objective='다음 봉인 찾기'
}
const prompts={chest:'보물 상자 열기',crate:'상자 부수기',fruit:'숲의 열매 나누기',rune:'비석 점등',fire:'일행 회복',sage:'의뢰 확인',merchant:'보급품 받기'}
function nearby(g,p){
 if(!p.hp)return null
 let nearest=null,best=Infinity
 for(const o of g.props){
  if(g.boxes[o.id]||o.type==='rune'&&g.done[g.area])continue
  const d=dist(o,p)
  if(d<best&&d<(o.type==='gate'?145:118)){nearest=o;best=d}
 }
 if(nearest&&g.foes.some(f=>dist(p,f)<112+f.r))return null
 return nearest
}
function prompt(o,leader){
 if(!o)return ''
 if(o.type==='gate')return o.locked?'봉인 조사':leader?names(o.to)+' 이동':'파티장과 함께 이동'
 return prompts[o.type]||''
}
function interact(g,p,o,host){
 const i=g.area,z=g.zone,k=i%9
 if(o.type==='gate'){
  if(o.locked)return note(g,k===4?'서쪽 보스와 동쪽 비석의 봉인이 남았다.':'먼저 이곳의 적을 처치하세요.')
  if(p.id!==host)return note(g,'파티장이 문 앞에서 공격하면 전원이 함께 이동합니다.')
  if(g.players.some(a=>!a.hp))return note(g,'쓰러진 동료를 먼저 일으키세요.')
  enter(g,o.to)
  return true
 }
 if(o.type==='chest'){
  if([0,2,6,8].includes(k)&&!g.done[i])return note(g,'이곳의 목표를 달성해야 상자가 열립니다.')
  g.boxes[o.id]=true
  const item=i===7?'sabre':k===6?['feather','boots','ring','amulet','crown','sundering'][z]:
   k===0?['cloak','mail','frostblade','shield','robe','crown'][z]:
   k===1?['katana','amulet','shield','flameblade','sundering','robe'][z]:''
  if(!item&&k!==8)for(const a of g.players)a.potions=min(12,a.potions+2)
  grant(g,15,28+z*9,k===8?6:0,item)
  note(g,'공동 보물 · 금화 +'+(28+z*9)+(item?' · 장비 획득':k===8?' · 광석 +6':' · 물약 +2'))
 }else if(o.type==='crate'){
  g.boxes[o.id]=true;grant(g,0,6+z*3)
  note(g,'일행 전원 금화 +'+(6+z*3))
 }else if(o.type==='fruit'){
  g.boxes[o.id]=true;g.props=g.props.filter(q=>q!==o)
  for(const a of g.players)if(a.hp>0)a.hp=a.max
  grant(g,0,0,2);note(g,'숲의 열매 · 일행 회복 · 광석 +2')
 }else if(o.type==='fire'){
  for(const a of g.players){a.hp=a.max;a.mp=a.maxMp;a.potions=max(a.potions,4);a.revive=0}
  note(g,'모닥불 · 일행 회복 및 물약 보급')
 }else if(o.type==='merchant'){
  if(g.boxes[i+':supply'])return note(g,'상인 · 모닥불에서 물약을 다시 채우세요.')
  g.boxes[i+':supply']=true;grant(g,0,0,1)
  for(const a of g.players)a.potions=min(12,a.potions+2)
  note(g,'상인의 지원 · 일행 전원 물약 +2, 광석 +1')
 }else if(o.type==='sage'){
  if(g.boxes[i+':contract'])return note(g,'장로 · 이제 동쪽 비석과 서쪽 보스를 살펴보게.')
  if(!g.done[z*9+6])return note(g,'의뢰 · 서남쪽 '+names(z*9+6)+'에서 수배범을 처치하세요.',4)
  g.boxes[i+':contract']=true;grant(g,115+z*21,92,3);note(g,'수배 의뢰 완료 · 금화 +92, 광석 +3')
 }else if(o.type==='rune'){
  if(g.foes.length)return note(g,'비석의 파수꾼을 모두 처치하세요.')
  if(g.time<(g.runeDelay||0))return
  g.runeDelay=g.time+.4
  const order=orders[z],n=g.runes[i]||0
  if(order[n]===o.n){
   g.runes[i]=n+1;note(g,'비석 점등 · '+(n+1)+' / '+order.length)
   if(n+1===order.length){
    g.done[i]=true;grant(g,100+z*25,80,2)
    note(g,'동쪽 봉인 해제 · 금화 +80, 광석 +2')
   }
  }else{
   g.runes[i]=0;g.misses[i]=(g.misses[i]||0)+1;note(g,'순서가 어긋났습니다. 처음부터 다시 켜세요.')
  }
 }
}
function reap(g,e){
 const z=g.zone,i=g.area,k=i%9
 if(e.summon)return
 if(e.big){
  g.done[i]=true
  grant(g,125+z*34,72+z*2,e.big+1)
  note(g,e.title+' 격파'+(e.big===3?' · 수호 문장 획득':''))
  if(e.big>=3){
   g.shots=[];g.foes=[];g.effects=[]
   if(i!==54)g.props.push({type:'chest',x:1200,y:525,id:i+':0'})
   for(const p of g.players){p.hp=p.max;p.potions=max(p.potions,4);p.revive=0}
   sceneCheck(g)
  }
  return
 }
 const mask=1<<e.index,fresh=!(g.slain[i]&mask)
 g.slain[i]=(g.slain[i]||0)|mask
 const xp=i===7?32:17+z*3,gold=5+z*2
 grant(g,fresh?xp:round(xp*.3),fresh?gold:round(gold*.3))
 if(i!==7&&[3,5,7].includes(k)&&g.slain[i]===(1<<(8+z))-1)g.done[i]=true
 if(i!==7&&![2,8].includes(k)){
  g.returns.push({kind:e.kind,x:e.originX,y:e.originY,n:e.index,due:g.time+43+e.index%8})
 }
 if(i===7&&g.slain[i]===7||k===8&&g.slain[i]===(1<<(9+2*z))-1){
  g.done[i]=true
  if(k===8)grant(g,110+z*33,80,2)
  note(g,i===7?'북쪽 문 개방 · 파티장이 문 앞에서 공격하세요.':'시련 완료 · 보물 상자가 열렸습니다.')
 }
}
function step(g,inputs,dt,hostId){
 if(g.scene>=0||g.phase!=='fight'||dt<=0)return
 const nextInputs={...inputs}
 for(const p of g.players){
  const input=inputs?.[p.id],tap=input?.tap||input?.attack&&!p.held
  p.held=!!input?.attack
  if(p.hp&&tap&&g.time-p.lastTap>.22){
   const o=nearby(g,p)
   if(o){
    p.lastTap=g.time;nextInputs[p.id]={...input,attack:false}
    if(interact(g,p,o,hostId))return
   }
  }
 }
 const old=g.foes.slice()
 raid.step(g,nextInputs,dt)
 for(const e of old)if(!e.hp)reap(g,e)
 if(!g.foes.length&&g.pending.length){
  g.wave++
  for(const q of g.pending.splice(0,4)){
   const e=raid.spawn(g,q.kind,q.x,q.y)
   e.index=q.n;e.originX=q.x;e.originY=q.y
  }
  note(g,'시련 · '+g.wave+'번째 무리',1.3)
 }
 for(let j=g.returns.length-1;j>=0;j--){
  const q=g.returns[j]
  if(q.due>g.time||g.players.some(a=>dist(a,q)<370))continue
  const e=raid.spawn(g,q.kind,q.x,q.y)
  e.index=q.n;e.originX=q.x;e.originY=q.y
  g.returns.splice(j,1)
 }
 if(g.time>g.noticeUntil)g.notice=''
 for(const p of g.players)p.prompt=prompt(nearby(g,p),p.id===hostId)
 objective(g)
}
function start(players,cp){
 const c=clean(cp),z=floor(c.at/9)
 const g={...c,campaign:true,area:-1,phase:'fight',time:0,serial:0,kills:0,misses:{},players:players.slice(0,5).map((a,j)=>{
  const p=raid.player(a,j,players.length,z)
  p.xp=p.lv===100?0:min(79+16*p.lv,max(0,a.xp|0));p.loot={xp:0,gold:0,shard:0,items:[]}
  return p
 })}
 enter(g,c.at)
 return g
}
return {start,step,finishScene,checkpoint,clean}
})()
