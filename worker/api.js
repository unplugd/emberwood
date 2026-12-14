const send=(o,status=200)=>Response.json(o,{status,headers:{'cache-control':'no-store'}})
const fail=(message,status=400)=>send({message},status)
const int=(n,a,b)=>Math.min(b,Math.max(a,Math.round(Number(n)||0)))
const buttons=['roll',...raid.skillKeys,'potion','attack','tap']
function clean(hero,id){
 const h=hero||{},name=String(h.name||'').replace(/[^ㄱ-ㅎㅏ-ㅣ가-힣a-zA-Z0-9_-]/g,'').slice(0,10)
 if(!name||!['warrior','mage','archer','rogue','guardian','summoner'].includes(h.job))return
 const slots=Array.isArray(h.hot)&&h.hot.length===2?2:raid.skillKeys.length
 const profile={id,name,job:h.job,lv:int(h.lv,1,100),xp:int(h.xp,0,1679),armor:int(h.armor,0,30),power:int(h.power,10,260),
 hot:Array.from({length:slots},(_,i)=>String(h.hot?.[i]||'').slice(0,16)),
 ranks:Array.from({length:slots},(_,i)=>int(h.ranks?.[i],0,5))}
 raid.expandPair(profile)
 return profile
}
function member(hero,now){return {hero,seen:now,seq:-1,held:{},button:{}}}
function randomCode(){
 const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>abc[n%32]).join('')
}
// Keep a straggler on the same screen when the leader explores a large field.
// The party can spread out to flank enemies. A downed ally still needs a rescue.
function regroup(g,id,narrow){
 const lead=g.players.find(p=>p.id===id)
 if(!lead||!g.field||g.scene>=0)return
 const others=g.players.filter(p=>p!==lead),span=narrow?550:1100
 const xs=g.players.map(p=>p.x),ys=g.players.map(p=>p.y)
 if(Math.max(...xs)-Math.min(...xs)<=span&&Math.max(...ys)-Math.min(...ys)<=645)return
 const centerX=(Math.max(...xs)+Math.min(...xs))/2,centerY=(Math.max(...ys)+Math.min(...ys))/2
 const x0=Math.max(lead.x-span,Math.min(lead.x,centerX-span/2))
 const y0=Math.max(lead.y-645,Math.min(lead.y,centerY-322))
 for(const p of others){
  const x=Math.max(x0,Math.min(p.x,x0+span)),y=Math.max(y0,Math.min(p.y,y0+645))
  if(x===p.x&&y===p.y)continue
  if(p.hp<=0||g.players.some(q=>q.hp<=0))continue
  if(!g.rocks.some(o=>(o.x-x)**2+(o.y-y)**2<(o.r+17)**2)){p.x=x;p.y=y}
  else if(Math.hypot(x-p.x,y-p.y)>105){p.x=lead.x;p.y=lead.y}
 }
}
function clearButtons(r){
 for(const p of r.game?.players||[])p.pendingSkill=null
 for(const m of r.members){m.held={};m.button={};m.keyAt=0;m.travel=null}
}
function resumeScene(r,force,now){
 const g=r.game
 if(!g?.campaign||g.scene<0||!r.members.length)return
 if(!force&&!r.members.every(m=>r.readers?.includes(m.hero.id)))return
 campaign.finishScene(g,g.sound)
 r.readers=[];r.readyTime=0;r.tick=now;clearButtons(r)
}
function advance(r,now){
 const g=r.game
 if(g?.phase!=='fight')return
 if(g.campaign&&g.scene>=0){r.tick=now;return}
 // Integrate elapsed time once per room, regardless of the number of browsers.
 let dt=Math.min(.5,(now-r.tick)/1000)
 if(dt<.012)return
 r.tick=now
 const inputs={}
 for(const m of r.members)inputs[m.hero.id]=now-m.keyAt<700?{...m.held,...m.button}:{}
 while(dt>.000001&&g.phase==='fight'){
  const step=Math.min(.035,dt)
  if(g.campaign){
   const before=g.area
   campaign.step(g,inputs,step,r.host)
   regroup(g,r.host,r.members.some(m=>m.narrow))
   if(g.scene>=0||before!==g.area){
    r.readers=[];r.readyTime=0;clearButtons(r);break
   }
  }else raid.step(g,inputs,step)
  dt-=step
  for(const m of r.members){inputs[m.hero.id]=now-m.keyAt<700?m.held:{};m.button={}}
 }
 if(!g.campaign&&g.phase==='win'){
  for(const m of r.members)m.reward={round:r.round,zone:r.zone,job:m.hero.job}
 }
}
function removeMember(r,id){
 r.members=r.members.filter(m=>m.hero.id!==id)
 if(r.game)r.game.players=r.game.players.filter(p=>p.id!==id)
 if(r.host===id){r.host=r.members[0]?.hero.id||'';r.readyTime=0}
 r.readers=r.readers?.filter(v=>v!==id)||[]
}
function view(r,id,code,client={}){
 let game=r.game
 let checkpoint,award
 if(game?.campaign){
  const p=game.players.find(a=>a.id===id)
  checkpoint=campaign.checkpoint(game)
  award=p?.loot
 }else if(!game){checkpoint=r.last?.checkpoint;award=r.last?.loot?.[id]}
 // Static geography and unchanged progress are cached by each client.
 let stamp
 if(checkpoint){stamp=stateKey(checkpoint);if(client.stamp===stamp)checkpoint=undefined}
 if(game&&client.compact){
  const mapKey=r.round+'-'+game.area
  const skip=client.mapKey===mapKey
  game={...game,players:game.players.map(p=>{
   const {loot,atk,power,armor,pendingSkill,spinPower,spinHits,cd,chain,slot,...actor}=p
   return actor
  }),foes:game.foes.map(e=>{
   const {speed,turn,wait,reinforced,partySize,...actor}=e
   return actor
  })}
  if(game.campaign){
   delete game.pending;delete game.returns;delete game.misses;delete game.slain
   if(skip)delete game.rocks
  }
 }
 return send({id,code,zone:r.zone,host:r.host,round:r.round,game,stamp,checkpoint,award,readers:r.readers||[],kind:r.kind||'raid',
  reward:r.members.find(m=>m.hero.id===id)?.reward,members:r.members.map(m=>m.hero)},
  200)
}
function stateKey(v){
 const t=JSON.stringify(v)
 let h=0
 for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619)
 return h.toString(36)
}
async function handle(request,db){
 if(request.method!=='POST'||!request.headers.get('content-type')?.includes('application/json'))return fail('잘못된 요청입니다.',405)
 if(Number(request.headers.get('content-length'))>24576)return fail('요청이 너무 큽니다.')
 const raw=await request.text()
 if(raw.length>24576)return fail('요청이 너무 큽니다.')
 let data
 try{data=JSON.parse(raw)}catch{}
 if(!/^[0-9a-f]{32}$/.test(data?.token||''))return fail('다시 입장해 주세요.')
 const {op,code,hero,input}=data
 const id=(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data.token)))
 const uid=Array.from(new Uint8Array(id).slice(0,10),n=>n.toString(16).padStart(2,'0')).join('')
 const profile=clean(hero,uid)
 if(op==='create'){
  if(!profile)return fail('한글, 영문, 숫자로 이름을 입력하세요.')
  const now=Date.now(),key=randomCode(),r={members:[member(profile,now)],host:uid,kind:data.kind==='story'?'story':'raid',zone:0,game:null,round:''}
  await db.prepare('DELETE FROM rooms WHERE stamp < ?').bind(now-3600000).run()
  await db.prepare('INSERT INTO rooms VALUES (?,0,?,?)').bind(key,now,JSON.stringify(r)).run()
  return view(r,uid,key)
 }
 if(!/^[A-Z0-9]{8}$/.test(code))return fail('파티 코드 8자리를 확인하세요.')
 for(let retry=0;retry<6;retry++){
  const row=await db.prepare('SELECT version,stamp,body FROM rooms WHERE code=?').bind(code).first()
  const now=Date.now()
  if(!row||now-row.stamp>60000)return fail('파티가 종료됐거나 코드가 맞지 않습니다.',404)
  const r=JSON.parse(row.body)
  for(const m of r.members)raid.expandPair(m.hero)
  for(const p of r.game?.players||[])raid.expandPair(p)
  for(const m of r.members)if(now-m.seen>45000)removeMember(r,m.hero.id)
  if(!r.members.length)return fail('파티가 종료됐습니다.',404)
  let self=r.members.find(m=>m.hero.id===uid)
  if(op==='join'&&!self){
   if(!profile)return fail('한글, 영문, 숫자로 이름을 입력하세요.')
   if(r.game)return fail('원정 중입니다. 대기실로 돌아온 뒤 참가하세요.')
   if(r.members.length>=5)return fail('정원이 찼습니다. 최대 5명까지 참가할 수 있습니다.')
   self=member(profile,now);r.members.push(self)
  }
  if(!self)return fail('파티 연결이 만료됐습니다.',403)
  self.seen=now;self.narrow=!!data.narrow
  const validInput=op==='poll'&&input&&(!input.travel||data.area===r.game?.area)&&r.game?.phase==='fight'&&data.round===r.round&&Number.isSafeInteger(data.seq)&&data.seq>self.seq
  // Apply fresh edge actions in this response when the last tick was recent.
  if(validInput&&(input.travel||now-r.tick<160)&&!(r.game.scene>=0))assignInput()
  advance(r,now)
  function assignInput(){
    self.seq=data.seq;self.keyAt=now
    const len=Math.max(1,Math.hypot(+input.x||0,+input.y||0))
    self.held={x:(+input.x||0)/len||0,y:(+input.y||0)/len||0,attack:!!input.attack}
    // Cumulative movement survives a short tap entirely between two packets.
    // Only elapsed input time is accepted. The server owns collisions and speed.
    const t=input.travel
    if(t&&Number.isFinite(t.x)&&Number.isFinite(t.y)&&Number.isSafeInteger(t.epoch)){
     const g=r.game,p=g.players.find(a=>a.id===uid)
     const last=self.travel?.epoch===t.epoch?self.travel:{x:0,y:0,at:now,budget:.22}
     const dx=t.x-last.x,dy=t.y-last.y,d=Math.hypot(dx,dy)
     const budget=Math.min(.8,last.budget+Math.max(0,now-last.at)/1000)
     const accepted=Math.min(budget,d)
     self.held.integrated=true
     if(p.hp>0&&!p.roll&&accepted>0&&Number.isFinite(d)){
      const speed=(p.snare>0?.52:1)*(p.spin?243:p.sw?182:305)*accepted/d
      raid.move(g,p,dx*speed,dy*speed)
      if(g.campaign)regroup(g,r.host,r.members.some(m=>m.narrow))
     }
     self.travel={x:t.x,y:t.y,epoch:t.epoch,budget:budget-accepted,at:now}
    }
    for(const k of buttons)if(input[k])self.button[k]=true
  }
  if(op==='leave')removeMember(r,uid)
  else if(op==='read'){
   const g=r.game
   if(g?.campaign&&g.scene>=0&&data.round===r.round&&data.scene===g.scene){
    if(!r.readers.includes(uid))r.readers.push(uid)
    if(uid===r.host){
     if(g.scene===5&&!g.sound)g.sound=data.sound==='song'?'song':'knock'
     r.readyTime||=now
    }
    resumeScene(r,uid===r.host&&data.force&&now-r.readyTime>=20000,now)
   }
  }else if(['start','reset','zone','camp'].includes(op)){
   if(r.host!==uid)return fail('파티장만 선택할 수 있습니다.')
   if(op==='reset'||op==='camp'){
    if(r.round!==data.round||r.game?.phase==='fight'&&!(op==='camp'&&r.game.campaign))return fail('아직 전투 중입니다.')
    if(r.game?.campaign){
     r.last={checkpoint:campaign.checkpoint(r.game),loot:Object.fromEntries(r.game.players.map(p=>[p.id,p.loot]))}
     for(const m of r.members){
      const p=r.game.players.find(p=>p.id===m.hero.id)
      if(p)Object.assign(m.hero,{lv:p.lv,xp:p.xp,power:p.power,hot:p.hot,ranks:p.ranks})
     }
    }
    r.game=null;r.readers=[]
   }else{
    if(r.game)return fail('이미 출발했습니다.')
    r.zone=int(data.zone,0,6)
    if(['story','raid'].includes(data.kind))r.kind=data.kind
    if(op==='start'){
     if(r.members.length<2)return fail('동료가 한 명 더 필요합니다.')
     r.round=crypto.randomUUID();r.tick=now
     for(const m of r.members){m.held={};m.button={};m.seq=-1;m.travel=null}
     r.readers=[];r.readyTime=0
     const heroes=r.members.map(m=>m.hero)
     r.game=r.kind==='story'?campaign.start(heroes,data.checkpoint||null):raid.start(heroes,r.zone)
     delete r.last
    }
   }
  }else if(op==='poll'||op==='join'){
   if(!r.game&&profile&&(!r.last||profile.lv>=self.hero.lv))self.hero=profile
   if(validInput&&self.seq!==data.seq&&r.game?.phase==='fight'&&!(r.game.scene>=0))assignInput()
  }else return fail('지원하지 않는 명령입니다.')
  resumeScene(r,false,now)
  const result=r.members.length?await db.prepare('UPDATE rooms SET body=?,version=version+1,stamp=? WHERE code=? AND version=?').bind(JSON.stringify(r),now,code,row.version).run():
   await db.prepare('DELETE FROM rooms WHERE code=? AND version=?').bind(code,row.version).run()
  if(result.meta.changes)return op==='leave'?send({ok:true}):view(r,uid,code,data)
 }
 return fail('동기화 중입니다.',409)
}
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname
  if(path==='/api/party'){
   try{return await handle(request,env.DB)}catch(e){console.error('party',e.message);return fail('원정 서버에 다시 연결하고 있습니다.',503)}
  }
  const key=path==='/'?'index.html':path.slice(1)
  if(!Object.hasOwn(files,key))return new Response('Not found',{status:404})
  const [mime,body]=files[key],image=mime.startsWith('image/')
  let bytes=body
  if(image&&request.method!=='HEAD'){
   if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(body)
   else{
    const raw=atob(body)
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
   }
  }
  return new Response(request.method==='HEAD'?null:bytes,{headers:{'content-type':mime,'cache-control':image?'public,max-age=86400':'no-cache','x-content-type-options':'nosniff'}})
 }
}
