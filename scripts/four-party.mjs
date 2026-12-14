export function testFourParty(test,assert,fixture){
 test('party: Q R E X each have their own cooldown and the X skill is independent of lateral movement',async t=>{
  const {tab,advance}=fixture(t)
  const a=tab('guardian',['bash','brace','deflect','rally']),b=tab('mage',['nova','bolt','dash','bloom'])
  a.hero.ranks=[1,2,3,4]
  Object.assign(b.hero,{lv:4,ranks:[5,5,5,5]})
  const {code}=await a.create()
  await b.join(code)
  const {round,game}=await a.send('start',code,{kind:'story',checkpoint:{at:4,seen:{0:true}}})
  assert.deepEqual(game.players[0].ranks,[1,2,3,4])
  assert.deepEqual(game.players[1].ranks,[5,5,0,0])
  let seq=0,px=game.players[0].x
  async function press(key){
   advance(350)
   const input={x:1,travel:{epoch:4,x:(seq+1)*.05,y:0},[key]:true}
   const v=await a.poll(code,{round,area:4,compact:true,seq:++seq,input})
   const p=v.game.players[0]
   assert.ok(p.walk && p.x>px)
   px=p.x
   return p
  }
  for(const [i,key] of ['q','r','e','skillX'].entries()){
   const p=await press(key)
   assert.equal(p.timers.length,4)
   assert.ok(p.timers.every((n,j)=>j<=i?n>0:n===0))
  }
  const prev=(await b.poll(code)).game.players[0]
  const p=await press('skillX')
  assert.ok(p.timers.every((n,i)=>n<prev.timers[i]))
  assert.ok(p.mp>=prev.mp)
 })

 test('raid: invalid, duplicate and extra skills do not bypass class or rank limits',async t=>{
  const {tab,advance}=fixture(t)
  const a=tab('warrior',['spin','rush','spin','nova','quake']),b=tab('guardian',['bash','brace','rally','deflect'])
  a.hero.ranks=[1,2,5,5,5];b.hero.ranks=[1,2,3,4]
  const {code}=await a.create()
  await b.join(code)
  const {round,game}=await a.send('start',code,{kind:'raid',zone:0})
  assert.deepEqual(game.players[0].ranks,[1,2,0,0])
  await a.poll(code,{round,seq:1,input:{e:true,skillX:true}})
  await b.poll(code,{round,seq:1,input:{e:true,skillX:true}})
  advance(400)
  const [warrior,guardian]=(await b.poll(code)).game.players
  assert.deepEqual(warrior.timers,[0,0,0,0])
  assert.ok(guardian.timers[2]>0 && guardian.timers[3]>0)
 })

 test('party: active two-slot saves retain skill order, ranks, cooldowns and level locks',async t=>{
  const {db,tab}=fixture(t)
  const a=tab('warrior',['quake','spin']),b=tab('mage',['nova','bolt'])
  Object.assign(b.hero,{lv:5,ranks:[2,3]})
  const {code}=await a.create()
  await b.join(code)
  await a.send('start',code,{kind:'story',checkpoint:{at:4,seen:{0:true}}})
  const row=await db.prepare('SELECT body FROM rooms WHERE code=?').bind(code).first()
  const old=JSON.parse(row.body)
  for(const p of [...old.members.map(m=>m.hero),...old.game.players]){
   p.hot.length=p.ranks.length=2
   if(p.timers)p.timers=[1.2,2.8]
  }
  await db.prepare('UPDATE rooms SET body=? WHERE code=?').bind(JSON.stringify(old),code).run()
  const updated=await a.poll(code)
  const [warrior,mage]=updated.game.players
  assert.deepEqual(warrior.hot,['quake','spin','rush','parry'])
  assert.deepEqual(warrior.ranks,[5,5,1,1])
  assert.deepEqual(mage.hot,['nova','bolt','dash','bloom'])
  assert.deepEqual(mage.ranks,[2,3,1,0])
  assert.deepEqual(mage.timers,[1.2,2.8,0,0])
  assert.deepEqual(updated.members[0].hot,warrior.hot)
  assert.deepEqual((await b.poll(code)).game.players,updated.game.players)
 })

 test('story: third and fourth skills unlock for the right heroes on a shared kill',async t=>{
  const {tab,advance}=fixture(t)
  const a=tab('mage',['nova','bolt','dash','bloom']),b=tab('warrior',['spin','rush','parry','quake'])
  Object.assign(a.hero,{lv:4,xp:143,ranks:[5,5,5,5]})
  Object.assign(b.hero,{lv:9,xp:223,ranks:[5,5,5,5]})
  const {code}=await a.create()
  await b.join(code)
  let {round,game}=await a.send('start',code,{kind:'story',checkpoint:{at:7,seen:{0:true}}})
  assert.deepEqual(game.players.map(p=>p.ranks),[[5,5,0,0],[5,5,5,0]])
  for(let seq=1;seq<=60&&!game.kills;seq++){
   advance(100)
   game=(await a.poll(code,{round,seq,input:{attack:true,q:true,r:true}})).game
  }
  assert.deepEqual(game.players.map(p=>p.ranks),[[5,5,1,0],[5,5,5,1]])
 })
}
