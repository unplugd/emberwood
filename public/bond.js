// One deterministic spirit simulation for the solo game and the party worker.
const bond=(()=>{
 const skills=[
  ['callWolf',16,12,1],['pactWard',16,10,4],['callRaven',22,15,7],
  ['pactMend',25,14,10],['pactHunt',26,16,18],['hong',40,32,100]
 ]
 const specs={
  wolf:{duration:18,speed:405,range:64,pace:.93,power:.54,radius:40,dx:-84,dy:35},
  raven:{duration:20,speed:450,range:240,pace:1.24,power:.65,radius:76,dx:74,dy:-52},
  hong:{duration:22,speed:390,range:112,pace:.85,power:1.32,radius:140,dx:-110,dy:-74}
 }
 function cast(p,key,rank){
  if(key==='pactWard'){p.pactWard=4+.4*rank;return}
  if(key==='pactHunt'){p.pactHunt=6+.5*rank;return}
  const kind={callWolf:'wolf',callRaven:'raven',hong:'hong'}[key]
  if(!kind)return
  const {duration,dx,dy}=specs[kind]
  const group=p.spirits??=[]
  const pet=group.find(o=>o.kind===kind)||{}
  if(!pet.kind)group.push(pet)
  Object.assign(pet,{kind,spirit:true,life:duration,rank,x:p.x+dx,y:p.y+dy,dir:p.dir,cd:.2,attack:0,hits:0,walk:false})
 }
 function step(p,enemies,dt,hit){
  if(p.pactWard>0)p.pactWard=Math.max(0,p.pactWard-dt)
  if(p.pactHunt>0)p.pactHunt=Math.max(0,p.pactHunt-dt)
  if(!p.spirits?.length)return
  if(p.hp<=0){p.spirits=[];return}
  for(let i=p.spirits.length-1;i>=0;i--){
   const a=p.spirits[i],spec=specs[a.kind]
   a.life-=dt
   if(a.life<=0){p.spirits.splice(i,1);continue}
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
   const dx=target?target.x-a.x:p.x+spec.dx-a.x,dy=target?target.y-a.y:p.y+spec.dy-a.y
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
 return {skills,specs,cast,step}
})();
