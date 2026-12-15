// One deterministic spirit simulation for the solo game and the party worker.
const bond=(()=>{
 const skills=[
  ['callWolf',16,4,1],['pactWard',16,10,4],['callRaven',22,15,7],
  ['pactMend',25,14,10],['pactHunt',26,16,18],['hong',40,32,100]
 ]
 const specs={
  wolf:{duration:18,speed:405,range:64,pace:.93,power:.54,radius:40,dx:-84,dy:35},
  raven:{duration:20,speed:450,range:240,pace:1.24,power:.65,radius:76,dx:74,dy:-52},
  hong:{duration:22,speed:390,range:112,pace:.85,power:1.32,radius:140,dx:-110,dy:-74}
 }
 const cap=4, summons={callWolf:'wolf',callRaven:'raven',hong:'hong'}
 const positions=[[-84,44],[84,44],[-48,-76],[48,-76]]
 const living=a=>a.life>0&&(a.hp==null||a.hp>0)
 function count(p){
  let n=0
  if(p.spirits)for(const a of p.spirits)if(living(a))n++
  return n
 }
 function canCast(p,key){
  const kind=summons[key]
  return !kind||count(p)<cap||(kind!=='wolf'&&p.spirits.some(a=>a.kind===kind&&living(a)))
 }
 function offset(a){
  const [dx,dy]=a.kind==='wolf'?positions[a.slot??0]:[specs[a.kind].dx,specs[a.kind].dy]
  return {dx,dy}
 }
 function prepareWolf(p,a,rank,maxHp){
  const health=Math.round(maxHp*(.66+.06*(rank-1)))
  let slot=0
  while(p.spirits.some(o=>o!==a&&o.kind==='wolf'&&o.slot===slot))slot++
  p.spiritSeq=(p.spiritSeq||0)+1
  Object.assign(a,{slot,id:(p.id??'solo')+':wolf:'+p.spiritSeq,ownerId:p.id??'solo',hp:health,max:health,r:24,inv:0})
 }
 function cast(p,key,rank,maxHp=p.max||90){
  if(!canCast(p,key))return false
  if(key==='pactWard'){p.pactWard=4+.4*rank;return true}
  if(key==='pactHunt'){p.pactHunt=6+.5*rank;return true}
  const kind=summons[key]
  if(!kind)return
  const group=p.spirits=(p.spirits||[]).filter(living)
  const pet=(kind!=='wolf'&&group.find(o=>o.kind===kind))||{}
  if(!pet.kind)group.push(pet)
  Object.assign(pet,{kind,spirit:true,life:specs[kind].duration,rank,dir:p.dir,cd:.2,attack:0,hits:0,walk:false})
  if(kind==='wolf')prepareWolf(p,pet,rank,maxHp)
  const {dx,dy}=offset(pet)
  pet.x=p.x+dx;pet.y=p.y+dy
  return true
 }
 function taunt(e,players){
  let best=360*360,closest=null
  for(const p of players){
   if(!p.spirits||p.hp<=0)continue
   for(const a of p.spirits){
    if(a.kind!=='wolf'||!living(a))continue
    const d=(a.x-e.x)**2+(a.y-e.y)**2
    if(d<=best){best=d;closest=a}
   }
  }
  return closest
 }
 function findWolf(players,id){
  if(!id)return null
  for(const p of players)if(p.spirits&&p.hp>0)
   for(const a of p.spirits)if(a.kind==='wolf'&&a.id===id&&living(a))return a
  return null
 }
 function hurt(a,amount){
  if(!a||a.kind!=='wolf'||!living(a)||a.inv>0)return false
  a.hp=Math.max(0,a.hp-Math.max(1,Math.round(amount)));a.inv=.32
  if(!a.hp)a.life=0
  return true
 }
 function step(p,enemies,dt,hit){
  if(p.pactWard>0)p.pactWard=Math.max(0,p.pactWard-dt)
  if(p.pactHunt>0)p.pactHunt=Math.max(0,p.pactHunt-dt)
  if(!p.spirits?.length)return
  if(p.hp<=0){p.spirits=[];return}
  for(let i=p.spirits.length-1;i>=0;i--){
   const a=p.spirits[i],spec=specs[a.kind]
   // Bring a single wolf from a room created before packs into the new format.
   if(a.kind==='wolf'&&a.hp==null)prepareWolf(p,a,a.rank||1,p.max||90)
   if(a.inv>0)a.inv=Math.max(0,a.inv-dt)
   a.life-=dt
   if(!living(a)){p.spirits.splice(i,1);continue}
   a.cd-=dt*(p.pactHunt>0?1.45:1)
   a.attack=Math.max(0,a.attack-dt/.38)
   // Ethereal companions can cross obstacles but stay tethered to their owner.
   let target=null,best=Infinity
   for(const e of enemies){
    if(e.hp<=0||e.sleep||e.shielded)continue
    const dist=(p.x-e.x)**2+(p.y-e.y)**2
    if(dist>620*620)continue
    const score=(a.x-e.x)**2+(a.y-e.y)**2+dist*.35
    if(score<best){best=score;target=e}
   }
   const wolf=a.kind==='wolf',pos=wolf?positions[a.slot]:null
   let dx=target?target.x-a.x:p.x+(wolf?pos[0]:spec.dx)-a.x
   let dy=target?target.y-a.y:p.y+(wolf?pos[1]:spec.dy)-a.y
   // Wolves close from different sides instead of stacking on one pixel.
   if(wolf&&target&&p.spirits.length>1){
    const r=spec.range+(target.r||0),length=Math.hypot(...pos)
    const vx=dx+pos[0]*r*.74/length,vy=dy+pos[1]*r*.74/length
    if(vx*vx+vy*vy>225){
     const f=Math.min(1,dt*spec.speed/Math.hypot(vx,vy))
     a.x+=vx*f;a.y+=vy*f;a.walk=true;a.dir=Math.atan2(vy,vx)
     if((target.x-a.x)**2+(target.y-a.y)**2>r*r||a.cd>0)continue
    }
    dx=target.x-a.x;dy=target.y-a.y
   }
   const distance=Math.hypot(dx,dy),reach=target?spec.range+(target.r||0):6
   a.walk=distance>reach
   if(distance>2)a.dir=Math.atan2(dy,dx)
   if(a.walk){
    const ratio=Math.min(distance-reach*.86,dt*(target?spec.speed:Math.max(440,distance*3)))/distance
    a.x+=dx*ratio;a.y+=dy*ratio
   }else if(target&&a.cd<=0){
    a.cd=spec.pace;a.attack=1;a.hits++
    const slam=a.kind==='hong'&&a.hits%3===0
    a.tx=target.x;a.ty=target.y
    hit(a,target,slam?236:spec.radius,spec.power*(1+.14*(a.rank-1))*(slam?1.85:1),slam?.82:0)
   }
  }
 }
 return {skills,specs,cast,step,cap,count,canCast,offset,living,taunt,findWolf,hurt}
})();
