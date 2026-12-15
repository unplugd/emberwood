export function testSummonParty(test,assert,fixture){
 async function editRoom(db,code,edit){
  const row=await db.prepare('SELECT body FROM rooms WHERE code=?').bind(code).first()
  const room=JSON.parse(row.body)
  edit(room.game)
  await db.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(room),code).run()
 }

 test('party: rank and job checks protect Hong, talismans restore resonance on impact',async t=>{
  const {tab,advance}=fixture(t)
  const a=tab('summoner',['callWolf','pactWard','callRaven','hong']),b=tab('mage',['hong','bolt','callWolf','pactWard'])
  Object.assign(a.hero,{lv:99,ranks:[1,1,1,5]})
  Object.assign(b.hero,{lv:100,ranks:[5,5,5,5]})
  const {code}=await a.create()
  await b.join(code)
  let {round,game}=await a.send('start',code,{kind:'story',checkpoint:{at:7,seen:{0:true}}})
  assert.deepEqual(game.players.map(p=>p.ranks),[[1,1,1,0],[0,5,0,0]])
  await b.poll(code,{round,seq:1,input:{q:true}})
  advance(80)
  game=(await a.poll(code,{round,seq:1,input:{skillX:true,r:true,attack:true}})).game
  assert.ok(game.players.every(p=>!p.spirits?.length))
  const me=game.players[0]
  assert.ok(me.pactWard>0 && me.mp>=84 && me.mp<85)
  assert.equal(me.timers[3],0)
  assert.ok(game.shots.some(shot=>shot.talisman && shot.friendly))
  advance(330)
  game=(await a.poll(code,{round,seq:2,input:{}})).game
  assert.ok(game.players[0].damage>0)
  assert.ok(game.players[0].mp>=90 && game.players[0].mp<91)
 })

 test('story: reaching Lv100 replaces X once, Hong fights autonomously and shares rewards',async t=>{
  const {tab,advance}=fixture(t)
  const a=tab('summoner',['callWolf','pactWard','callRaven','pactMend']),b=tab('archer',['volley','pierce','focus','rain'])
  Object.assign(a.hero,{lv:99,xp:1663,ranks:[2,3,4,5]})
  const {code}=await a.create()
  await b.join(code)
  let {round,game}=await a.send('start',code,{kind:'story',checkpoint:{at:7,seen:{0:true}}})
  let seq=0
  async function input(action,ms=100){
   advance(ms)
   game=(await a.poll(code,{round,seq:++seq,input:action})).game
   return game.players[0]
  }
  await input({skillX:true})
  for(let n=0;n<80 && !game.kills;n++)await input({attack:true})
  const first=game.players[0]
  assert.equal(first.lv,100)
  assert.deepEqual(first.hot,['callWolf','pactWard','callRaven','hong'])
  assert.deepEqual(first.ranks,[2,3,4,1])
  assert.equal(first.timers[3],0)
  const summoned=await input({skillX:true})
  assert.equal(summoned.spirits[0].kind,'hong')
  assert.ok(summoned.timers[3]>31)
  const guestView=await b.poll(code,{compact:true})
  assert.deepEqual(guestView.game.players[0].spirits,summoned.spirits)
  const before=guestView.award.xp
  for(let n=0;n<65 && game.kills<2;n++)await input({})
  const hero=game.players[0]
  assert.ok(hero.spirits[0].hits>0 && hero.damage>summoned.damage)
  assert.ok((await b.poll(code)).award.xp>before)
  assert.equal(hero.xp,0)
  assert.ok(hero.timers[3]>0 && hero.timers[3]<summoned.timers[3])
  await a.send('camp',code,{round})
  const resumed=await a.send('start',code,{kind:'story'})
  assert.deepEqual(resumed.game.players[0].hot,hero.hot)
  assert.deepEqual(resumed.game.players[1].hot,b.hero.hot)
 })

 test('story: custom Hong slot and active companions follow the party through a gate',async t=>{
  const {tab,advance,db}=fixture(t)
  const a=tab('summoner',['hong','pactHunt','callWolf','callRaven']),b=tab('guardian')
  Object.assign(a.hero,{lv:100,ranks:[4,2,1,2]})
  const {code}=await a.create()
  await b.join(code)
  const {round}=await a.send('start',code,{kind:'story',checkpoint:{at:7,seen:{0:true},done:{7:true}}})
  let seq=0
  async function press(key){
   advance(500)
   const input={[key]:true,travel:{x:0,y:0,epoch:1}}
   return (await a.poll(code,{round,seq:++seq,input,area:7})).game.players[0]
  }
  const first=await press('q')
  await press('r');await press('e');await press('skillX')
  await editRoom(db,code,g=>Object.assign(g.players[0],{x:850,y:250}))
  const hero=await press('tap')
  assert.equal((await b.poll(code)).game.area,4)
  assert.deepEqual(hero.hot,a.hero.hot)
  assert.deepEqual(hero.spirits.map(o=>o.kind),['hong','wolf','raven'])
  assert.ok(hero.spirits.every(o=>Math.hypot(o.x-hero.x,o.y-hero.y)<150))
  assert.ok(hero.pactHunt>0 && hero.timers[0]>0 && hero.timers[0]<first.timers[0])
  assert.ok(hero.spirits[0].life<first.spirits[0].life)
 })

 test('raid: pact healing respects range and a fallen owner loses all companions and buffs',async t=>{
  const {tab,advance,db}=fixture(t)
  const a=tab('summoner',['pactMend','pactHunt','callWolf','pactWard']),b=tab('mage'),c=tab('guardian')
  a.hero.ranks=[2,1,1,1]
  const {code}=await a.create()
  await b.join(code);await c.join(code)
  const {round}=await a.send('start',code,{kind:'raid'})
  await editRoom(db,code,g=>{
   for(const hero of g.players)hero.hp=20
   g.players[2].x=950
  })
  let seq=0
  async function press(key,ms=350){
   await a.poll(code,{round,seq:++seq,input:{[key]:true}})
   advance(ms)
   return (await b.poll(code)).game.players
  }
  const [owner,close,far]=await press('q')
  for(const ally of [owner,close])assert.equal(ally.hp,20+Math.round(.19*ally.max))
  assert.equal(far.hp,20)
  await press('r');await press('e')
  const [active]=await press('skillX')
  assert.ok(active.pactHunt>0 && active.pactWard>0 && active.spirits[0].kind==='wolf')
  function incoming(damage){
   return editRoom(db,code,g=>{
    const p=g.players[0]
    p.inv=0
    g.shots=[{x:p.x,y:p.y,speed:0,a:0,life:1,damage,friendly:false}]
   })
  }
  await incoming(20)
  const [shielded]=await press('q',50)
  assert.equal(active.hp-shielded.hp,11)
  await incoming(999)
  const [fallen]=await press('q',50)
  assert.equal(fallen.hp,0)
  assert.deepEqual(fallen.spirits,[])
  assert.equal(fallen.pactHunt,0)
  assert.equal(fallen.pactWard,0)
 })

 test('party: five summoners have independent followers, expiry and cooldowns',async t=>{
  const {tab,advance}=fixture(t)
  const team=Array.from({length:5},()=>{
   const a=tab('summoner',['callWolf','callRaven','pactWard','hong'])
   Object.assign(a.hero,{lv:100,ranks:[1,1,1,1]})
   return a
  })
  const host=team[0]
  const {code}=await host.create()
  for(const ally of team.slice(1))await ally.join(code)
  const {round}=await host.send('start',code,{kind:'story',checkpoint:{at:4,seen:{0:true}}})
  let seq=0
  async function allUse(key){
   ++seq
   for(const ally of team)await ally.poll(code,{round,seq,input:{[key]:true}})
   advance(400)
   return (await host.poll(code,{compact:true})).game.players
  }
  await allUse('q')
  await allUse('r')
  const first=await allUse('skillX')
  assert.equal(first.length,5)
  for(const player of first)assert.deepEqual(player.spirits.map(o=>o.kind),['wolf','raven','hong'])
  const second=await allUse('skillX')
  assert.ok(second.every((p,i)=>p.spirits.length===3&&p.timers[3]<first[i].timers[3]&&p.mp>=first[i].mp))
  for(let j=0;j<44;j++){
   advance(500)
   await host.poll(code,{compact:true})
  }
  const end=await allUse('skillX')
  assert.ok(end.every(p=>p.spirits.length===0&&p.timers[3]>0))
 })

 test('story: each summoner can build a four-wolf pack, keep it across gates and refill open slots',async t=>{
  const {tab,advance,db}=fixture(t)
  const team=Array.from({length:5},()=>{
   const player=tab('summoner',['callWolf','callRaven','pactWard','hong'])
   Object.assign(player.hero,{lv:100,ranks:[1,1,1,1]})
   return player
  })
  const [host,guest]=team
  const {code}=await host.create()
  for(const member of team.slice(1))await member.join(code)
  const {round}=await host.send('start',code,{kind:'story',checkpoint:{at:7,seen:{0:true},done:{7:true}}})
  let seq=0
  async function tick(ms){
   while(ms>500){advance(500);await host.poll(code);ms-=500}
   advance(ms)
   return (await guest.poll(code,{compact:true})).game
  }
  async function press(key,who=team){
   ++seq
   for(const player of who)await player.poll(code,{round,seq,input:{[key]:true}})
   return tick(50)
  }
  let game
  for(let i=1;i<=4;i++){
   if(i>1)await tick(4050)
   game=await press('q')
   for(const a of game.players){
    assert.equal(a.spirits.length,i)
    assert.ok(a.spirits.every(w=>w.kind==='wolf'&&w.hp===w.max&&w.hp>0&&w.id))
    assert.ok(a.spirits[i-1].life>17.9&&a.spirits[i-1].life<=18)
    if(i>1)assert.ok(a.spirits[i-2].life<a.spirits[i-1].life-4)
   }
  }
  const ids=a=>a.spirits.map(w=>w.id)
  assert.equal(new Set(game.players.flatMap(ids)).size,20)
  const before=await tick(4050)
  for(const key of ['q','r','skillX']){
   const blocked=await press(key,[host])
   assert.deepEqual(ids(blocked.players[0]),ids(before.players[0]))
   assert.deepEqual(blocked.players[0].timers,[0,0,0,0])
   assert.ok(blocked.players[0].mp>=before.players[0].mp)
  }
  await editRoom(db,code,g=>Object.assign(g.players[0],{x:850,y:250}))
  const moved=await press('tap',[host])
  assert.equal(moved.area,4)
  assert.deepEqual(moved.players.map(ids),before.players.map(ids))
  const expired=await tick(1700)
  for(const [i,a] of expired.players.entries())assert.deepEqual(ids(a),ids(before.players[i]).slice(1))
  const added=await press('r',[host])
  assert.deepEqual(added.players[0].spirits.map(w=>w.kind),['wolf','wolf','wolf','raven'])
  assert.equal(added.players[1].spirits.length,3)
  const mixed=await tick(350)
  const stillFull=await press('q',[host])
  assert.equal(stillFull.players[0].spirits.length,4)
  assert.equal(stillFull.players[0].timers[0],0)
  assert.ok(stillFull.players[0].mp>=mixed.players[0].mp)
 })

 test('raid: an archer prefers the wolf to closer players, injures it and returns to players after its death',async t=>{
  const {tab,advance,db}=fixture(t)
  const host=tab('summoner',['callWolf','pactWard','callRaven','pactMend']),guest=tab('guardian')
  const {code}=await host.create()
  await guest.join(code)
  const {round}=await host.send('start',code,{kind:'raid'})
  async function tick(ms){
   advance(ms)
   return (await guest.poll(code)).game
  }
  await host.poll(code,{round,seq:1,input:{q:true}})
  await tick(50)
  // Players to the left, wolf to the right. Facing and actual damage must agree.
  await editRoom(db,code,g=>{
   const [a,b]=g.players
   Object.assign(a,{x:640,y:550,inv:0})
   Object.assign(b,{x:590,y:550,inv:0})
   Object.assign(a.spirits[0],{x:780,y:550})
   g.foes.length=1
   Object.assign(g.foes[0],{kind:'archer',x:700,y:550,hp:1000,max:1000,state:'walk',wait:0,turn:0})
  })
  const aimed=await tick(50)
  const [archer]=aimed.foes,wolf=aimed.players[0].spirits[0]
  assert.equal(archer.wolfId,wolf.id)
  assert.equal(archer.pattern,'shot')
  assert.equal(archer.state,'warn')
  assert.ok(Math.cos(archer.dir)>.9)
  await tick(500)
  const hit=await tick(500)
  const wounded=hit.players[0].spirits[0]
  assert.ok(wounded.hp<wolf.hp&&wounded.hp>0)
  assert.deepEqual(hit.players.map(p=>p.hp),aimed.players.map(p=>p.hp))
  await tick(400)
  await editRoom(db,code,g=>{
   const w=g.players[0].spirits[0]
   g.shots=[{x:w.x,y:w.y,speed:0,a:0,life:1,damage:999,friendly:false}]
  })
  const gone=await tick(100)
  assert.deepEqual(gone.players[0].spirits,[])
  await editRoom(db,code,g=>Object.assign(g.foes[0],{state:'walk',wait:0,turn:0}))
  const retargeted=await tick(50)
  assert.equal(retargeted.foes[0].state,'warn')
  assert.ok(Math.cos(retargeted.foes[0].dir)<-.9)
 })
}
