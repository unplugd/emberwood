import {testScenes} from './scene-test.mjs'
import {testMaterials} from './material-test.mjs'
import {testSummonParty} from "./summon-party.mjs"
import { testFourParty } from './four-party.mjs'
import { createContext, runInContext } from 'node:vm'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { database } from './database.mjs'

// Use the same worker composition as build.mjs, without packaging any game assets.
const source = ['const files = {};', readFileSync('public/bond.js','utf8'), ...['raid', 'campaign', 'api'].map(name =>
  readFileSync('worker/' + name + '.js', 'utf8'))].join('\n')
const { default: site } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))

testMaterials(test,assert)
testScenes(test,assert)

function fixture(t) {
  const env = { DB: database() }
  let now = 1800000000000
  t.mock.method(Date, 'now', () => now)
  async function post(data, status = 200) {
    const request = new Request('https://game.test/api/party', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data)
    })
    const response = await site.fetch(request, env)
    const result = await response.json()
    assert.equal(response.status, status, data.op + ' returned ' + response.status + ' ' + (result.message || ''))
    assert.equal(response.headers.get('cache-control'), 'no-store')
    if (status !== 200) assert.deepEqual(Object.keys(result), ['message'])
    return result
  }
  function tab(job, hot = [], token = crypto.randomUUID().replaceAll('-', '')) {
    const hero = { job, hot, name: '모험가', lv: 26, power: 100, armor: 30, ranks: [5, 5] }
    const send = (op, code, fields = {}, status) => post({ token, op, code, ...fields }, status)
    return {
      token, hero, send,
      create: () => send('create', undefined, { hero }),
      join: (code, status) => send('join', code, { hero }, status),
      poll: (code, fields, status) => send('poll', code, fields, status)
    }
  }
  return { db:env.DB, post, tab, advance(ms) { now += ms } }
}

test('each browser keeps its identity when joining again and sees only its room', async t => {
  const { post, tab } = fixture(t)
  const host = tab('warrior'), guest = tab('archer'), other = tab('rogue')
  const room = await host.create(), separate = await other.create()
  const { code } = room
  assert.match(code, /^[A-Z0-9]{8}$/)
  assert.notEqual(code, separate.code)
  assert.equal(room.host, room.id)
  await post({ op: 'join', code, hero: guest.hero }, 400)
  await post({ op: 'join', code, hero: guest.hero, token: 'invalid' }, 400)
  await tab('unknown').join(code, 400)
  await other.poll(code, {}, 403)
  await host.poll(separate.code, {}, 403)
  const guestView = await guest.join(code)
  const reconnected = await tab('archer', [], guest.token).join(code)
  assert.equal(reconnected.id, guestView.id)
  assert.notEqual(guestView.id, room.id)
  assert.deepEqual(reconnected.members.map(m => m.id), [room.id, guestView.id])
  assert.deepEqual((await host.poll(code)).members, guestView.members)
  assert.deepEqual((await other.poll(separate.code)).members, separate.members)
  for (const client of [host, guest]) assert.ok(!JSON.stringify(guestView).includes(client.token))
})

test('five distinct slots, restricted leader actions and explicit departures', async t => {
  const { tab } = fixture(t)
  const host = tab('warrior'), extra = tab('mage')
  const { code } = await host.create()
  await host.send('start', code, { zone: 1 }, 400)
  const guests = ['mage', 'archer', 'rogue', 'guardian'].map(job => tab(job))
  await Promise.all(guests.map(g => g.join(code)))
  const full = await host.poll(code)
  assert.equal(full.members.length, 5)
  assert.equal(new Set(full.members.map(m => m.id)).size, 5)
  await extra.join(code, 400)
  await guests[0].send('zone', code, { zone: 5 }, 400)
  await guests[0].send('start', code, { zone: 5 }, 400)
  assert.equal((await host.poll(code)).zone, 0)
  await host.send('zone', code, { zone: 2 })
  assert.equal((await guests[0].poll(code)).zone, 2)
  await host.send('leave', code)
  await host.poll(code, {}, 403)
  const remaining = await guests[0].poll(code)
  assert.equal(remaining.host, full.members[1].id)
  assert.equal((await extra.join(code)).members.length, 5)
  for (const guest of guests) await guest.send('leave', code)
  await extra.send('leave', code)
  await extra.poll(code, {}, 404)
})

test('in-flight joins, class restrictions, stale inputs and missing host', async t => {
  const { tab, advance } = fixture(t)
  const host = tab('guardian', ['brace', 'comet']), guest = tab('rogue', ['ambush', 'finisher'])
  guest.hero.lv = 4
  const { code } = await host.create()
  const { id } = await guest.join(code)
  const start = await host.send('start', code, { zone: 6 })
  const { round, game } = start
  assert.equal(game.zone, 6)
  assert.deepEqual(game.players.map(p => p.ranks), [[5, 0, 1, 1], [5, 0, 1, 0]])
  await tab('mage').join(code, 400)
  assert.equal((await guest.join(code)).id, id)
  await host.send('zone', code, { zone: 0 }, 400)
  await host.send('reset', code, { round }, 400)
  await host.poll(code, { round, seq: 4, input: { x: 1 } })
  await host.poll(code, { round, seq: 3, input: { x: -1 } })
  await guest.poll(code, { round, seq: 1, input: { x: -1 } })
  advance(150)
  const shared = await guest.poll(code)
  assert.ok(shared.game.players[0].x > game.players[0].x)
  assert.ok(shared.game.players[1].x < game.players[1].x)
  assert.deepEqual((await host.poll(code)).game, shared.game)
  advance(30000)
  await guest.poll(code)
  advance(16000)
  const solo = await guest.poll(code)
  assert.equal(solo.host, id)
  assert.deepEqual(solo.members.map(m => m.id), [id])
  assert.deepEqual(solo.game.players.map(p => p.id), [id])
  await host.poll(code, {}, 403)
  advance(61000)
  await guest.poll(code, {}, 404)
})

// Send ordinary controls to the worker. The test never edits a room or a foe.
function controls(game, index) {
  const p = game.players[index]
  const distance = o => Math.hypot(o.x - p.x, o.y - p.y)
  const ally = game.players[1 - index]
  const enemy = game.foes.reduce((best, e) => !best || distance(e) < distance(best) ? e : best, null)
  const target = ally.hp ? enemy : ally
  const move = target && distance(target) > (target === ally ? 68 : 300)
  const heal = game.players.some(o => o.hp > 0 && o.hp < .65 * o.max)
  return {
    x: move ? target.x - p.x : 0, y: move ? target.y - p.y : 0,
    attack: true, potion: p.hp < .4 * p.max,
    q: p.job === 'mage' ? heal : !!enemy, r: !!enemy
  }
}

test('two active players share all four waves, rewards and a fresh rematch', async t => {
  const { tab, advance } = fixture(t)
  const host = tab('mage', ['bloom', 'comet']), guest = tab('archer', ['volley', 'rain'])
  const { code } = await host.create()
  await guest.join(code)
  let { game, round } = await host.send('start', code, { zone: 0 })
  const waves = new Set(), bosses = new Set()
  for (let seq = 0; seq < 1000 && game.phase === 'fight'; seq++) {
    waves.add(game.wave)
    for (const foe of game.foes) if (foe.big) bosses.add(foe.big)
    await host.poll(code, { round, seq, input: controls(game, 0) })
    await guest.poll(code, { round, seq, input: controls(game, 1) })
    advance(250)
    game = (await host.poll(code)).game
  }
  assert.equal(game.phase, 'win', 'phase at ' + game.time + 's, wave ' + game.wave)
  assert.deepEqual([...waves], [1, 2, 3, 4])
  assert.deepEqual([...bosses], [2, 3])
  assert.ok(game.kills > 2 && game.players.every(p => p.damage > 0))
  for (const client of [host, guest]) {
    const view = await client.poll(code)
    assert.deepEqual(view.game, game)
    assert.deepEqual(view.reward, { round, zone: 0, job: client.hero.job })
    assert.deepEqual((await client.poll(code)).reward, view.reward)
  }
  await guest.send('reset', code, { round }, 400)
  await host.send('reset', code, { round: 'old' }, 400)
  assert.equal((await host.send('reset', code, { round })).game, null)
  const next = await host.send('start', code, { zone: 1 })
  assert.notEqual(next.round, round)
  assert.equal(next.game.zone, 1)
  assert.equal(next.game.wave, 1)
  assert.equal(next.game.kills, 0)
  await guest.poll(code, { round, seq: 12345, input: { x: -1 } })
  advance(150)
  assert.equal((await host.poll(code)).game.players[1].x, next.game.players[1].x)
})

test('an idle party loses together without earning a reward', async t => {
  const { tab, advance } = fixture(t)
  const host = tab('rogue'), guest = tab('warrior')
  const { code } = await host.create()
  await guest.join(code)
  let view = await host.send('start', code, { zone: 6 })
  for (let i = 0; i < 180 && view.game.phase === 'fight'; i++) {
    advance(500)
    view = await host.poll(code)
    await guest.poll(code)
  }
  assert.equal(view.game.phase, 'lose')
  assert.ok(view.game.players.every(p => !p.hp))
  const other = await guest.poll(code)
  assert.equal(other.game.phase, 'lose')
  assert.equal(view.reward, undefined)
  assert.equal(other.reward, undefined)
})

test('a guardian can stand beside a fallen ally to revive them', async t => {
  const { tab, advance } = fixture(t)
  const mage = tab('mage'), guardian = tab('guardian', ['brace', 'rally'])
  mage.hero.lv = 1
  mage.hero.armor = 0
  const { code } = await mage.create()
  await guardian.join(code)
  let { game, round } = await mage.send('start', code, { zone: 0 })
  let down = false, aiding = false
  for (let seq = 0; seq < 160 && game.phase === 'fight'; seq++) {
    const [ally, tank] = game.players
    if (!ally.hp) down = true
    if (ally.revive > 0) aiding = true
    if (down && ally.hp) break
    const dx = ally.x - tank.x, dy = ally.y - tank.y
    const move = Math.hypot(dx, dy) > 55
    const input = { x: move ? dx : 0, y: move ? dy : 0, q: true, potion: tank.hp < tank.max * .6 }
    await guardian.poll(code, { round, seq, input })
    advance(250)
    game = (await mage.poll(code)).game
  }
  assert.ok(down && aiding)
  assert.equal(game.phase, 'fight')
  assert.ok(game.players.every(p => p.hp > 0))
  assert.deepEqual((await guardian.poll(code)).game, game)
})
test('story waits for readers and lets both players clear the forest and enter camp together',async t=>{
 const {tab,advance}=fixture(t)
 const h=tab('mage',['nova','bolt']),b=tab('archer',['volley','pierce'])
 for(const u of [h,b])Object.assign(u.hero,{lv:1,power:10,armor:0,ranks:[1,0]})
 const {code}=await h.send('create',null,{hero:h.hero,kind:'story'})
 const {id}=await b.join(code)
 let v=await h.send('start',code,{kind:'story',compact:true}),round=v.round
 assert.equal(v.game.scene,0)
 assert.equal(v.game.area,7)
 await h.send('read',code,{round,scene:0})
 advance(1200)
 assert.equal((await h.poll(code)).game.time,0)
 v=await b.send('read',code,{round,scene:0})
 assert.equal(v.game.scene,-1)
 let seq=0
 async function turn(action,other){
  ++seq
  const common={compact:true,round,seq}
  await b.poll(code,{...common,input:other})
  await h.poll(code,{...common,input:action})
  advance(110)
  v=await h.poll(code,{compact:true})
 }
 for(let j=0;j<400&&v.game.foes.length;j++){
  const a={attack:true,q:j%7===0,potion:j%20===0}
  await turn(a,a)
 }
 assert.equal(v.game.kills,3)
 assert.equal(v.game.done[7],true)
 for(const a of v.game.players)assert.equal(a.lv,2)
 for(let j=0;j<55&&v.game.area===7;j++){
  const a=v.game.players[0],d=Math.hypot(a.x-850,a.y-250)
  await turn(d<120?{tap:true,attack:true}:{x:(850-a.x)/d,y:(250-a.y)/d},{y:-.45})
 }
 assert.equal(v.game.area,4)
 assert.equal(v.checkpoint.at,4)
 const update=await b.poll(code,{compact:true,stamp:v.stamp,mapKey:round+'-4'})
 assert.equal(update.game.area,4);assert.equal(update.game.rocks,undefined)
 assert.equal(update.checkpoint,undefined);assert.equal(update.award.xp,v.award.xp)
 assert.equal(update.game.players[1].id,id)
 await b.send('camp',code,{round},400)
 const lobby=await h.send('camp',code,{round})
 assert.equal(lobby.checkpoint.at,4);assert.deepEqual(lobby.members.map(m=>m.lv),[2,2])
 const resumed=await h.send('start',code,{kind:'story',checkpoint:lobby.checkpoint})
 assert.equal(resumed.game.scene,-1);assert.equal(resumed.game.area,4)
 assert.ok(resumed.game.done[7]);assert.equal(resumed.game.players[0].loot.xp,0)
})
test('only leader commits branch, prior scene replies cannot skip another chapter',async t=>{
 const {tab}=fixture(t),a=tab('warrior'),b=tab('mage')
 const {code}=await a.create();await b.join(code)
 const {game,round}=await a.send('start',code,{kind:'story',checkpoint:{at:19,done:{19:true}}})
 assert.equal(game.scene,5)
 assert.equal((await b.send('read',code,{round,scene:5,sound:'knock'})).game.sound,'')
 const {game:g}=await a.send('read',code,{round,scene:5,sound:'song'})
 assert.equal(g.sound,'song');assert.equal(g.scene,-1)
 const result=await a.send('read',code,{round,scene:5,sound:'knock'})
 assert.equal(result.game.sound,'song')
})
test('between-poll taps survive high latency, duplicate input and release do not move twice',async t=>{
 const {tab,advance}=fixture(t),a=tab('warrior',['spin','rush']),b=tab('mage',['nova','bolt'])
 const {code}=await a.create();await b.join(code)
 const {game,round}=await a.send('start',code,{kind:'story',checkpoint:{at:4,seen:{0:true}}})
 const y=game.players[0].y
 let seq=0
 const send=(seconds,number=++seq)=>a.poll(code,{round,compact:true,area:4,seq:number,input:{x:0,y:0,travel:{epoch:1,x:0,y:-seconds}}})
 await send(0);advance(380)
 let v=await send(.09)
 assert.ok(Math.abs(v.game.players[0].y-y+27.45)<.001)
 advance(450);v=await send(.09,seq)
 assert.ok(Math.abs(v.game.players[0].y-y+27.45)<.001)
 advance(80);v=await send(.09)
 assert.ok(Math.abs(v.game.players[0].y-y+27.45)<.001)
 v=await send(700)
 assert.ok(y-v.game.players[0].y<280)
})

// Drive the production input handlers and combat loop without a renderer. A second
// touch sends pointerdown but may never generate a compatibility click.
function solo(job, lv = 5) {
 const nodes = {}, handlers = {}
 const element = id => nodes[id] ??= {
  classList:{toggle(){},add(){},remove(){}}, firstElementChild:{style:{}},
  getContext(){}, setPointerCapture(){},
  getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}
 }
 const env = createContext({
  document:{getElementById:element,body:element('body'),addEventListener(){},querySelectorAll:()=>[]},
  addEventListener:(key,cb)=>{handlers[key]=cb}, navigator:{maxTouchPoints:5},
  matchMedia:()=>({matches:true}),devicePixelRatio:2,innerWidth:390,innerHeight:844,
  sounds:{unlock(){},fx(){}},img(){},initHeroes(){},requestAnimationFrame(){},
  performance,updateHud(){},localStorage:{setItem(){}}
 })
 for(const name of ['bond','game','nav','battle','control']){
  runInContext(readFileSync('public/'+name+'.js','utf8'),env,{filename:name+'.js'})
 }
 const {hero,joy,save,step}=runInContext(`
  save=syncSkills({...fresh('${job}'),lv:${lv}});
  p={x:815,y:570,hp:40,mp:100,stam:100,vx:0,vy:0,dir:0,hit:new Set(),timers:{},pot:0};
  ready=true;
  ({hero:p,joy,save,step:()=>tick(.01)})
 `,env)
 const down=(id,pointerId)=>element(id).onpointerdown?.({
  pointerId,button:0,clientX:85,clientY:50,isPrimary:pointerId===1,pointerType:'touch',preventDefault(){}
 })
 const key=code=>handlers.keydown({code,preventDefault(){}})
 return {hero,joy,save,down,key,element,spawn:env.spawn,world:code=>runInContext(code,env),earn:env.earn,bind:env.bindSkill,sync:env.syncSkills,reset:env.resetInput,step(n=1){while(n-->0)step()}}
}

test('solo: second touch casts immediately, third touch drinks without stealing the stick',()=>{
 const {hero,joy,save,down,step,element}=solo('warrior')
 down('stick',1);step()
 const before=hero.x
 down('cast0',2)
 assert.equal(hero.spin,1)
 assert.equal(hero.mp,78)
 down('drink',3)
 assert.equal(save.items.potion,3)
 step(10)
 assert.ok(hero.x>before && hero.walk && hero.spin>0)
 assert.equal(joy.id,1)
 element('cast0').onlostpointercapture?.({pointerId:2})
 element('stick').onlostpointercapture({pointerId:1})
 assert.equal(joy.id,null)
 // A late compatibility click must not burn a second cooldown.
 step(410)
 element('cast0').onclick?.({detail:1})
 assert.equal(hero.timers.spin,0)
 element('cast0').onclick({detail:0})
 assert.equal(hero.spin,1)
})

test('solo: movement, dodge and rapid Q/R keep one valid follow-up without bypassing cooldowns',()=>{
 const {hero,key,step,reset}=solo('guardian')
 key('KeyD');key('KeyK');step();key('KeyQ')
 assert.ok(hero.roll>0 && !hero.timers.bash)
 step(29)
 assert.ok(hero.walk && hero.x>815 && hero.timers.bash>0)
 key('KeyR');key('KeyQ')
 assert.ok(!hero.timers.brace)
 step(32)
 assert.ok(hero.timers.brace>0 && hero.timers.bash<4)
 const mage=solo('mage',1)
 mage.key('KeyD');mage.key('KeyR');mage.step()
 assert.ok(!mage.hero.timers.bolt)
 mage.key('KeyK');mage.step();mage.key('KeyQ');mage.reset();mage.step(35)
 assert.ok(!mage.hero.timers.nova)
 reset()
})

test('party: movement and both skills survive a dodge, a brief lock and repeated polls',async t=>{
 const {tab,advance}=fixture(t),a=tab('guardian',['bash','brace']),b=tab('mage',['nova','bolt'])
 const {code}=await a.create();await b.join(code)
 const {round,game}=await a.send('start',code,{kind:'story',checkpoint:{at:4,seen:{0:true}}})
 let seq=0,seconds=0
 async function input(ms,extra={}){
  advance(ms);seconds+=ms/1000
  const v=await a.poll(code,{round,area:4,seq:++seq,input:{x:1,travel:{epoch:1,x:seconds,y:0},...extra}})
  return v.game.players[0]
 }
 const rolling=await input(70,{roll:true,q:true})
 assert.ok(rolling.x>game.players[0].x && rolling.roll>0 && !rolling.timers[0])
 const first=await input(245)
 assert.ok(first.timers[0]>0 && first.walk)
 const second=await input(60,{r:true,attack:true})
 assert.equal(second.timers[1],0)
 const done=await input(310)
 assert.ok(done.x>first.x && done.timers[0]<first.timers[0] && done.timers[1]>0)
 assert.ok(done.mp>=66 && done.mp<70)
})

test('solo: all six classes can cast while moving and holding attack',()=>{
 for(const [job,skill] of Object.entries({warrior:'spin',mage:'nova',archer:'focus',rogue:'flurry',guardian:'brace',summoner:'pactWard'})){
  const {hero,save,step,down}=solo(job,18)
  save.hot[1]=skill
  down('stick',1);down('slash',2);step()
  const x=hero.x
  down('cast1',3);step(5)
  assert.ok(hero.walk && hero.x>x && hero.timers[skill]>0,job)
 }
})

testFourParty(test,assert,fixture)

test('solo: old custom pairs, swaps and replacements always yield four distinct class skills',()=>{
 const {save,bind,sync}=solo('warrior',18)
 save.hot=['quake','spin'];save.spells.quake=4
 sync(save)
 assert.deepEqual([...save.hot],['quake','spin','rush','parry'])
 assert.equal(save.spells.quake,4)
 assert.equal(bind(save,'quake',3),true)
 assert.deepEqual([...save.hot],['parry','spin','rush','quake'])
 assert.equal(bind(save,'roar',2),true)
 assert.equal(bind(save,'nova',1),false)
 assert.equal(bind(save,'spin',4),false)
 assert.deepEqual([...sync(save).hot],['parry','spin','roar','quake'])
 const low=solo('warrior',2)
 assert.equal(low.bind(low.save,'quake',2),false)
 low.down('cast2',2);low.key('KeyX')
 assert.equal(low.hero.mp,100)
})

test('solo: four keyboard and touch skills cast while moving, with an independent potion',()=>{
 for(const input of ['keyboard','touch']){
  const {hero,save,key,down,step}=solo('guardian',14)
  if(input==='touch')down('stick',1);else key('KeyD')
  for(const [i,code] of ['Q','R','E','X'].entries()){
   const x=hero.x
   if(input==='touch')down('cast'+i,i+2);else key('Key'+code)
   step(33)
   assert.ok(hero.x>x && hero.walk && hero.timers[save.hot[i]]>0)
  }
  if(input==='touch')down('drink',6);else key('KeyF')
  assert.equal(save.items.potion,3)
  assert.equal(Object.keys(hero.timers).length,4)
 }
})

testSummonParty(test,assert,fixture)

test('solo: Seobi starts with a wolf, reaches the summit once, can reassign Hong',()=>{
 const novice=solo('summoner',1)
 novice.down('stick',1);novice.down('cast0',2);novice.step(5)
 assert.equal(novice.hero.spirits[0].kind,'wolf')
 assert.equal(novice.save.spells.hong,0)
 const {hero,save,earn,bind,sync,down,step}=solo('summoner',99)
 assert.equal(bind(save,'hong',3),false)
 earn(1663,0);assert.equal(save.lv,99)
 earn(1,0);assert.equal(save.lv,100)
 assert.equal(save.hot[3],'hong')
 assert.equal(save.spells.hong,1)
 down('stick',1);down('cast3',2);step(5)
 assert.equal(hero.spirits[0].kind,'hong')
 assert.ok(hero.walk&&hero.timers.hong>31)
 earn(50000,7);assert.equal(save.lv,100);assert.equal(save.xp,0);assert.equal(save.gold,7)
 assert.ok(bind(save,'pactMend',3))
 assert.equal(sync(JSON.parse(JSON.stringify(save))).hot[3],'pactMend')
 const mage=solo('mage',100)
 assert.equal(mage.bind(mage.save,'hong',3),false)
})

test('Hong follows, attacks nearby targets, stuns every third strike and expires',()=>{
 const bond=runInContext(readFileSync('public/bond.js','utf8')+'\nbond',createContext({}))
 const p={x:300,y:500,dir:0,hp:100},target={x:500,y:500,hp:100},hits=[]
 bond.cast(p,'hong',1);bond.cast(p,'hong',1);assert.equal(p.spirits.length,1)
 for(let i=0;i<2201;i++)bond.step(p,[target],.01,(a,t,r,d,s)=>hits.push({r,d,s}))
 assert.ok(hits.length>20)
 assert.ok(hits[2].r>hits[0].r&&hits[2].d>hits[0].d)
 assert.ok(hits.every(({s},i)=>!!s===(i%3===2)))
 assert.equal(p.spirits.length,0)
})

test('solo: four independent wolves, no cost for overflowing, reuse only an expired slot',()=>{
 const {hero,down,step}=solo('summoner',1)
 for(let i=0;i<4;i++){
  down('cast0',i+1);step(1)
  assert.equal(hero.spirits.length,i+1)
  assert.ok(hero.timers.callWolf>3.9)
  step(401)
 }
 const wolves=hero.spirits.slice(),mp=hero.mp
 assert.equal(new Set(wolves.map(w=>w.id)).size,4)
 assert.equal(new Set(wolves.map(w=>[w.x,w.y].join())).size,4)
 assert.ok(wolves[0].life<2&&wolves[3].life>13)
 down('cast0',5);step()
 assert.equal(hero.timers.callWolf,0);assert.ok(hero.mp>=mp)
 assert.equal(hero.spirits.length,4)
 step(200);assert.equal(hero.spirits.length,3)
 down('cast0',6);step()
 assert.equal(hero.spirits.length,4)
 assert.equal(hero.spirits[0],wolves[1])
 assert.equal(hero.spirits[3].slot,wolves[0].slot)
 assert.notEqual(hero.spirits[3].id,wolves[0].id)
})

test('solo: wolf, raven and Hong share four places and do not block defensive skills',()=>{
 const {hero,down,step}=solo('summoner',100)
 for(const [i,slot] of [0,2,3,0].entries()){
  down('cast'+slot,i+1);step(205)
 }
 assert.equal(hero.spirits.map(a=>a.kind).join(','),'wolf,raven,hong,wolf')
 step(200)
 const before=hero.mp
 down('cast0',5);step()
 assert.equal(hero.timers.callWolf,0);assert.ok(hero.mp>=before)
 down('cast1',6);step()
 assert.ok(hero.pactWard>0)
})

test('solo: an archer turns away from the closer hero to shoot a wolf and reacquires after death',()=>{
 const {hero,spawn,step,down,world}=solo('summoner',1)
 down('cast0',1);step()
 const w=hero.spirits[0]
 const e=spawn('archer',hero.x-40,hero.y,1)
 Object.assign(e,{wait:0,seq:['shot'],hp:999,max:999})
 Object.assign(w,{x:e.x-85,y:e.y,cd:5})
 step()
 assert.equal(e.wolfId,w.id);assert.equal(e.state,'warn');assert.ok(Math.cos(e.dir)<-.99)
 step(85);assert.ok(w.hp<w.max);assert.equal(hero.hp,40)
 world('p.spirits[0].hp=1;p.spirits[0].inv=0;shots.push({...p.spirits[0],speed:0,a:0,life:1})')
 step(2)
 assert.equal(hero.spirits.length,0)
 Object.assign(e,{state:'idle',wait:0})
 step();assert.equal(e.wolfId,undefined);assert.ok(Math.cos(e.dir)>.99)
})

test('solo: wolves stop a charge, splash damage still applies to nearby heroes',()=>{
 const {hero,spawn,step,down,world}=solo('summoner',1)
 down('cast0',1);step()
 const w=hero.spirits[0],e=spawn('slime',hero.x-105,hero.y,1)
 Object.assign(w,{x:e.x+50,y:e.y,cd:3})
 Object.assign(e,{state:'attack',pattern:'dash',dir:0,range:155,duration:.25,wolfId:w.id})
 step()
 assert.ok(w.hp<w.max);assert.equal(hero.hp,40);assert.equal(e.state,'stun')
 const hp=w.hp
 world('p.spirits[0].inv=0; hazards.push({x:p.x,y:p.y,r:135,life:.005})')
 step()
 assert.ok(w.hp<hp&&hero.hp<40)
})

test('iPhone: party and invitation use native handlers without navigating off the bundled page',async()=>{
 const sent=[]
 const handlers={
  party:{async postMessage(data){sent.push(JSON.parse(data));return {status:409,body:'{"message":"retry"}'}}},
  copy:{async postMessage(url){sent.push(url)}}
 }
 const device=runInContext(readFileSync('public/device.js','utf8')+'\ndevice',createContext({
  location:{protocol:'file:'},window:{webkit:{messageHandlers:handlers}},Response
 }))
 const res=await device.request({op:'poll'})
 assert.equal(res.status,409);assert.equal(res.ok,false)
 assert.equal((await res.json()).message,'retry')
 device.historyCode('ABCDEF23')
 await device.copy(device.invite('ABCDEF23'))
 assert.deepEqual(sent,[{op:'poll'},'https://emberwood-whisper-kr.workspace-388863.chatgpt.site/#party=ABCDEF23'])
})
