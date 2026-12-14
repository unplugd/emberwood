'use strict';
const party=(()=>{
 const root=document.createElement('section')
 root.id='party';root.hidden=true;document.body.append(root)
 const routes=['망자의 성문','침몰한 제단','피의 신사','빙결의 대성당','잿빛 용광로','월식의 궁전','가시왕의 심연']
 const levels=[1,6,10,14,18,22,26],floors=['ruins','sand','maple','ice','lava','glade','abyss']
 const lastBoss=[...dBoss.map(a=>a[1]),'가시왕 모르칸']
 const defaults={name:'',job:'warrior'}
 try{Object.assign(defaults,JSON.parse(localStorage.getItem('ember-party-pref')))}catch{}
 let reload=performance.getEntriesByType('navigation')[0]?.type==='reload',room=null,job=Object.hasOwn(jobStats,defaults.job)?defaults.job:'warrior',nick='',token='',timer=0,active=0,busy=false,pending=null,taps={},seq=0,view='',terrain=null,floorName='',reward='',lastRound='',lastUpdate=0,frames=new Map(),lastSong=-1
 const held=new Set(),axis={x:0,y:0}
 const end=(text,el='raidMsg')=>{const node=$(el);if(node&&node.textContent!==text)node.textContent=text}
 const iconFor=k=>kitImg(k)||icon(k)
 const url=code=>location.origin+location.pathname+'#party='+code
 const journalKey=()=>saveKey(job)+'-coop-story'
 let checkpointStamp,latestCheckpoint,earnedStamp='',saveFault=false,rtt=110,urgent=false
 function resume(){
  try{return JSON.parse(localStorage.getItem(journalKey()))?.[0]||null}catch{return null}
 }
 function capture(obj){
  if(obj.checkpoint){
   const cp=obj.checkpoint
   try{
    const list=JSON.parse(localStorage.getItem(journalKey()))||[]
    const entry={at:cp.at,data:cp,round:obj.round,stamp:obj.stamp}
    if(list[0]?.round!==entry.round||list[0]?.stamp!==entry.stamp){
     localStorage.setItem(journalKey(),JSON.stringify([entry,...list.filter(v=>v.round!==obj.round)].slice(0,3)))
    }
    checkpointStamp=obj.stamp;latestCheckpoint=cp
   }catch{saveFault=true}
  }
  const a=obj.award
  if(!a)return
  const signature=[obj.round,a.xp,a.gold,a.shard,a.items.length].join('/')
  if(signature===earnedStamp)return
  const hero=load(job),log=hero.campaignLog??=[],last=log.find(v=>v.round===obj.round)
  const xp=max(0,a.xp-(last?.xp||0)),gold=max(0,a.gold-(last?.gold||0)),shard=max(0,a.shard-(last?.shard||0))
  hero.gold+=gold;hero.items.shard+=shard;if(!atSummit(hero))hero.xp+=xp
  for(const item of a.items.slice(last?.count||0)){
   if(Object.hasOwn(gears,item)){
    if(hero.owned.includes(item))hero.items.shard+=3
    else hero.owned.push(item)
   }else if(Object.hasOwn(hero.items,item)&&item!=='medal')hero.items[item]++
  }
  while(hero.xp>=80+hero.lv*16&&hero.lv<100){hero.xp-=80+hero.lv*16;hero.lv++;hero.points++;syncSkills(hero)}
  hero.campaignLog=[{round:obj.round,xp:a.xp,gold:a.gold,shard:a.shard,count:a.items.length},...log.filter(v=>v.round!==obj.round)].slice(0,12)
  try{localStorage.setItem(saveKey(job),JSON.stringify(hero));earnedStamp=signature}catch{saveFault=true}
  reward=`금화 +${a.gold}　경험치 +${a.xp}　광석 +${a.shard}　·　Lv. ${hero.lv}`
 }
 function sheet(inner){
  fieldView.dispose()
  root.className='lobby'
  $('game').classList.remove('raiding')
  root.innerHTML=`<div class="tavern">${inner}<small role="status" id="raidMsg"></small></div>`
 }
 function open(note=''){
  mode='party';$('game').inert=true;root.hidden=false;view=''
  const code=location.hash.match(/^#party=([A-Z0-9]{8})$/i)?.[1]||''
  checkpointStamp=latestCheckpoint=null;saveFault=urgent=false
  token=crypto.randomUUID().replaceAll('-','');seq=0
  sheet(`<div class="sigil">${kitImg('party')}</div><h2>함께 떠나는 여정</h2>
  <p>2~5인 파티로 같은 필드를 탐험하고 여섯 봉인을 푸세요.</p>
  <div class="pick">${Object.entries(jobStats).map(([j,d])=>`<button data-job="${j}" aria-pressed="${j===job}">${iconFor(basicIcon(j))}<span>${d.name.split(' ')[0]}</span><small>Lv. ${load(j).lv}</small></button>`).join('')}</div>
  <div id="loadout" role="group" aria-label="스킬 장착"></div><p class="expeditionNote">캐릭터의 성장과 장비는 솔로와 공유합니다. 협동 스토리는 별도로 저장됩니다.</p>
  <label>모험가 이름<input id="nick" maxlength="10" placeholder="한글 · 영문 · 숫자" autocomplete="off"></label>
  <button id="createRaid" class="blood">파티 만들기</button>
  <div class="joinBox"><input aria-label="파티 코드" id="invite" maxlength="8" placeholder="파티 코드 8자리" autocapitalize="characters" autocomplete="off"><button id="joinRaid">참가하기</button></div>
  <button class="link" id="backRaid">캐릭터 선택으로</button>`)
  $('nick').value=nick||defaults.name||''
  $('invite').value=code.toUpperCase()
  function pick(j){
   job=j
   for(const b of root.querySelectorAll('[data-job]'))b.setAttribute('aria-pressed',b.dataset.job===job)
   const s=load(j)
   const panel=$('loadout')
   panel.innerHTML=s.hot.map((k,i)=>{
    const options=disciplines[j].map(v=>`<option value="${v}" ${v===k?'selected':''} ${s.spells[v]?'':'disabled'}>${skills[v][0]}${s.spells[v]?'':' · Lv.'+skills[v][4]}</option>`).join('')
    return `<label><strong>${skillKeys[i]}</strong><select aria-label="${skillKeys[i]} 스킬" ${s.lv<skills[disciplines[j][0]][4]?'disabled':''}>${options}</select></label>`
   }).join('')
   panel.querySelectorAll('select').forEach((box,i)=>box.onchange=()=>{
    const current=load(j)
    if(bindSkill(current,box.value,i)){
     try{localStorage.setItem(saveKey(j),JSON.stringify(current));fx('equip')}
     catch{end('스킬 장착을 저장하지 못했습니다. 저장 공간을 확인하세요.')}
    }
    pick(j)
   })
  }
  for(const b of root.querySelectorAll('[data-job]'))b.onclick=()=>{pick(b.dataset.job);fx('ui')}
  pick(job)
  $('createRaid').onclick=()=>enterRoom('create')
  $('joinRaid').onclick=()=>enterRoom('join')
  $('backRaid').onclick=()=>{busy=false;active++;clearTimeout(timer);root.hidden=true;root.innerHTML='';$('game').inert=false;history.replaceState(null,'',location.pathname+location.search);showHeroes()}
  if(code){$('joinRaid').className='blood';$('createRaid').className=''}
  end(note)
  if(code&&reload){
   reload=false
   try{
    const restore=JSON.parse(sessionStorage.getItem('ember-room'))
    if(restore?.code===code&&Date.now()-restore.time<44000){
     token=restore.token;seq=restore.seq+2;nick=restore.nick;job=restore.job
     pick(job);end('원정대에 복귀 중…');request('join',{code})
    }
   }catch{}
  }
 }
 function profile(){
  const s=load(job),[w,a]=s.gear
  return {name:nick,job,lv:s.lv,xp:s.xp,power:8+2*s.lv+gears[w][2]+(s.plus[w]||0)*3,armor:gears[a][2]+(s.plus[a]||0)*2,hot:s.hot,ranks:s.hot.map(k=>s.spells[k]||0)}
 }
 function enterRoom(op){
  if(busy)return
  sounds.unlock()
  nick=$('nick').value.trim()||jobStats[job].name.split(' ')[1]
  const code=$('invite').value.toUpperCase().trim()
  if(op==='join'&&!/^[A-Z0-9]{8}$/.test(code)){end('코드 8자리를 확인하세요.');return}
  end('파티에 연결 중…')
  request(op,{code,kind:'story'})
 }
 function leave(message=''){
  try{sessionStorage.removeItem('ember-room')}catch{}
  active++;clearTimeout(timer);pending=null;busy=false
  if(room)fetch('/api/party',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'leave',token,code:room.code})}).catch(()=>{})
  coopStory.close();fieldView.dispose();cancelAnimationFrame(raf);clearInput();room=null;frames.clear();terrain?.close?.();terrain=null;floorName='';lastSong=-1
  history.replaceState(null,'',location.pathname+location.search)
  sounds.setArea(10);open(message)
 }
 function award(r){
  if(!r||lastRound===r.round)return
  const s=load(r.job),gold=65+r.zone*27,xp=126+r.zone*54
  if(!s.raids?.includes(r.round)){
   s.raids=[r.round,...(s.raids||[])].slice(0,20)
   s.gold+=gold;s.items.shard+=1+r.zone;if(!atSummit(s))s.xp+=xp
   while(s.xp>=80+s.lv*16){s.xp-=80+s.lv*16;s.lv++;s.points++;syncSkills(s)}
   try{localStorage.setItem(saveKey(r.job),JSON.stringify(s))}catch{reward='기기 저장 실패 · 저장 공간을 확인하세요.';return}
  }
  reward=`금화 +${gold}　경험치 +${xp}　광석 +${1+r.zone}　·　Lv. ${s.lv}`
  lastRound=r.round
 }
 let travel={x:0,y:0,epoch:Date.now()},sampleAt=0,ack={x:0,y:0}
 function recordTravel(){
  const at=performance.now(),dt=clamp((at-sampleAt)*.001,0,.25)
  sampleAt=at
  if(!dt||room?.game?.phase!=='fight'||room.game.scene>=0)return
  const {x,y}=input(),len=max(1,hypot(x,y))
  travel.x+=dt*x/len;travel.y+=dt*y/len
 }
 function input(){
  return {x:axis.x+Number(held.has('right'))-Number(held.has('left')),y:axis.y+Number(held.has('down'))-Number(held.has('up')),attack:held.has('attack'),...taps}
 }
 async function request(op='poll',more={}){
  if(busy){if(op!=='poll')pending=[op,more];return}
  clearTimeout(timer);busy=true
  const stamp=active,fight=room?.game?.phase==='fight',start=performance.now()
  let payload={op,token,compact:true,narrow:portrait,stamp:checkpointStamp,mapKey:room?.game?.campaign?room.round+'-'+room.game.area:undefined,code:room?.code,round:room?.round,...more},pressed=taps
  urgent=false
  if(fight){if(op==='poll'&&!(room.game.scene>=0)){recordTravel();payload.area=room.game.area;payload.input={...input(),travel:{...travel}};payload.seq=++seq;taps={}}}
  else payload.hero=profile()
  const controller=new AbortController(),cancel=setTimeout(()=>controller.abort(),6500)
  let retry=false
  try{
   const res=await fetch('/api/party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal})
   const obj=await res.json()
   if(stamp!==active)return
   if(!res.ok){
    if(room&&[403,404].includes(res.status))return leave(obj.message)
    if(res.status===409||res.status>=500)throw Error(obj.message)
    end(obj.message);return
   }
   if(!room){
    try{localStorage.setItem('ember-party-pref',JSON.stringify({name:nick,job}))}catch{}
    history.replaceState(null,'',url(obj.code));fx('portal')
   }
   const old=room?.game
   if(obj.game?.campaign&&!obj.game.rocks&&old?.area===obj.game.area)obj.game.rocks=old.rocks
   const change=old?.area!==obj.game?.area||old?.scene!==obj.game?.scene
   if(payload.input?.travel?.epoch===travel.epoch)ack=payload.input.travel
   if(change){frames.clear();clearInput()}
   room=obj
   rtt=rtt*.8+min(540,performance.now()-start)*.2
   if(!old||seq%25===0||obj.game?.scene>=0)try{sessionStorage.setItem('ember-room',JSON.stringify({code:obj.code,token,job,nick,seq:seq+25,time:Date.now()}))}catch{}
   award(obj.reward);capture(obj)
   const g=obj.game,me=g?.players.find(a=>a.id===obj.id),prev=old?.players.find(a=>a.id===obj.id)
   if(prev&&me){
    if(me.hp<prev.hp)fx('hit')
    else if(me.sw>prev.sw)fx(job==='summoner'?'paper':job==='mage'?'missile':'swing')
    else if(me.roll>prev.roll)fx('roll')
    if(me.job==='summoner')me.timers.forEach((cd,i)=>{if(cd>prev.timers[i])fx(skillSound[me.hot[i]])})
   }
   lastUpdate=performance.now()
   display()
   coopStory.sync(obj,(sound,force)=>request('read',{scene:g.scene,sound,force,round:obj.round}))
   if(saveFault)end('자동 저장 실패 · 브라우저 저장 공간을 확인하세요.')
  }catch(err){
   if(stamp!==active)return
   console.warn('party sync',err.message);retry=true;taps={...pressed,...taps}
   end(room?'연결 복구 중…':'서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.')
   if(op!=='poll'&&room)pending??=[op,more]
  }finally{
   clearTimeout(cancel)
   if(stamp===active){
    busy=false
    if(room){
     const playing=room.game?.phase==='fight'
     const delay=retry?280:pending||urgent?0:room.game?.scene>=0?460:playing?max(3,78-(performance.now()-start)):room.game?750:950
     timer=setTimeout(()=>{const next=pending;pending=null;next?request(...next):request()},delay+random()*6)
    }
   }
  }
 }
 function memberList(members,id,host){return members.map(m=>`<div>${iconFor(basicIcon(m.job))}<strong>${m.name}${m.id===id?' (나)':''}</strong><span>${m.id===host?'파티장　':''}Lv. ${m.lv} ${jobStats[m.job].name.split(' ')[0]}</span></div>`).join('')}
 function startName(leader,members,story){return (members.length<2?'동료를 기다리는 중':leader?story?'스토리 시작':'원정 시작':'파티장이 출발을 준비 중')+'　'+members.length+' / 5'}
 function display(){
  const {game:g,members,host,id,code,zone:z}=room,leader=host===id
  const key=g?room.round+g.phase+host:JSON.stringify([host,members.map(m=>[m.id,m.lv,m.job,m.name]),z,room.kind])
  const track=g?g.phase==='win'?1:g.campaign?g.area===54?9:g.area%9===4?8:g.foes.some(e=>e.big)?2:[0,3,4,5,6,7][g.zone]:g.wave===4?9:g.wave===3?2:11:7
  if(lastSong!==track){sounds.setArea(track);lastSong=track}
  if(!g&&root.classList.contains('lobby')&&$('beginRaid')&&view!==key&&room.kind===($('storyMode')?.getAttribute('aria-pressed')==='true'?'story':'raid')&&$('storyMode')?.disabled===!leader){
   const list=root.querySelector('.partyList')
   if(list){
    list.innerHTML=memberList(members,id,host)
    if($('raidZone'))$('raidZone').value=z
    if($('zoneTargets'))$('zoneTargets').textContent=(z===6?'망각의 거신 발칸':fBoss[z][1])+'　→　'+lastBoss[z]
    $('beginRaid').disabled=!leader||members.length<2
    $('beginRaid').textContent=startName(leader,members,room.kind==='story')
    view=key
   }
  }
  if(view===key){if(g?.phase==='fight')end('');return}
  view=key
  if(!g){
   const story=room.kind==='story',cp=resume(),canContinue=cp&&!cp.data.seen?.[13]
   sheet(`<h2>파티 대기실</h2><p>초대 링크나 아래 코드를 친구에게 보내세요.</p>
   <div class="joinBox"><strong class="code">${code}</strong><button id="inviteCopy">초대 링크 복사</button></div>
   <div class="partyList">${memberList(members,id,host)}</div>
   <div class="modePick"><button id="storyMode" aria-pressed="${story}" ${leader?'':'disabled'}>스토리 협동</button><button id="raidMode" aria-pressed="${!story}" ${leader?'':'disabled'}>보스 원정</button></div>
   ${story?`<p>파티장이 문에서 공격하면 모두 함께 이동합니다.<br>대화는 각자 읽고 준비를 누르세요.</p>
    ${leader&&canContinue?`<label>시작 위치<select id="storyStart"><option value="resume">이어하기 · ${names(cp.at)}</option><option value="new">처음부터 · 바람꽃 숲</option></select></label>`:''}`:
   `<label>원정지<select aria-label="원정지" id="raidZone" ${leader?'':'disabled'}>${routes.map((n,i)=>`<option value="${i}" ${z===i?'selected':''}>${n} · 권장 Lv. ${levels[i]}</option>`).join('')}</select></label>
   <p id="zoneTargets">${z===6?'망각의 거신 발칸':fBoss[z][1]}　→　${lastBoss[z]}</p>`}
   <button class="blood" id="beginRaid" ${leader&&members.length>1?'':'disabled'}>${members.length<2?'동료를 기다리는 중':leader?story?'스토리 시작':'원정 시작':'파티장이 출발을 준비 중'}　${members.length} / 5</button>
   <button class="link" id="exitRaid">파티 나가기</button>`)
   $('inviteCopy').onclick=async()=>{try{await navigator.clipboard.writeText(url(code));end('초대 링크를 복사했습니다.')}catch{end('친구에게 코드 '+code+' 를 보내세요.')}}
   $('storyMode').onclick=()=>request('zone',{kind:'story',zone:z})
   $('raidMode').onclick=()=>request('zone',{kind:'raid',zone:z})
   if($('raidZone'))$('raidZone').onchange=e=>request('zone',{zone:+e.target.value})
   $('beginRaid').onclick=()=>request('start',{kind:room.kind,zone:room.zone,checkpoint:story&&$('storyStart')?.value==='resume'?cp.data:null})
   $('exitRaid').onclick=()=>leave()
  }else if(g.phase==='fight'){
   frames.clear();clearInput();controls();cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)
  }else{
   const won=g.phase==='win'
   fx(won?'win':'lose')
   sheet(`<h2>${g.campaign?(won?'여섯 봉인의 끝':'파티 전멸'):won?'원정 성공':'원정대 전멸'}</h2><p>${g.campaign?names(g.area):routes[z]}　·　${g.kills}마리 처치　·　${floor(g.time)}초</p>
   <div class="partyList">${g.players.map(m=>`<div>${iconFor(basicIcon(m.job))}<strong>${m.name}</strong><span>누적 피해　${round(m.damage)}</span></div>`).join('')}</div>
   <p>${g.campaign?reward+(won?'':'<br>대기실에서 이 지역부터 이어갈 수 있습니다.'):won?reward:'쓰러진 동료 곁에 약 3초간 머물면 다시 일어납니다.'}</p>
   <button class="blood" id="again" ${leader?'':'disabled'}>${leader?'대기실로 돌아가기':'파티장의 귀환 대기 중'}</button><button class="link" id="exitRaid">파티 나가기</button>`)
   $('again').onclick=()=>request('reset')
   $('exitRaid').onclick=()=>leave()
  }
 }

 // Keep the X skill distinct from the horizontal input axis.
 const skillActions=['q','r','e','skillX']
 const battleActions=[...skillActions,'potion','roll','attack']
 const bindings={...Object.fromEntries(skillKeys.map((key,i)=>['Key'+key,skillActions[i]])),KeyJ:'attack',Space:'attack',KeyF:'potion',KeyK:'roll',ShiftLeft:'roll',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}
 function clearInput(){travel={x:0,y:0,epoch:travel.epoch+1};sampleAt=performance.now();ack={x:0,y:0};held.clear();axis.x=axis.y=0;taps={}}
 function press(k){
  recordTravel();held.add(k);if(k==='attack')taps.tap=true
  if(battleActions.includes(k))taps[k]=true
  if(!busy)request();else urgent=true
 }
 addEventListener('keydown',e=>{
  if(mode!=='party'||e.metaKey||e.ctrlKey)return
  if(room?.game?.scene>=0){if(e.repeat||coopStory.key(e.code))e.preventDefault();return}
  if(e.code==='Escape'){if(!room)$('backRaid')?.click();else $('retreatRaid')?.click();return}
  const k=bindings[e.code]
  if(!k||room?.game?.phase!=='fight')return
  e.preventDefault();if(!e.repeat)press(k)
 })
 function release(k){
  recordTravel();if(!held.delete(k)||room?.game?.phase!=='fight')return
  if(!busy)request();else urgent=true
 }
 addEventListener('keyup',e=>release(bindings[e.code]))
 addEventListener('blur',()=>{recordTravel();held.clear();axis.x=axis.y=0})
 function controls(){
  const m=room.game.players.find(p=>p.id===room.id)
  root.className='battleUI';$('game').classList.add('raiding')
  const slots=[...skillActions.map((action,i)=>[action,skillKeys[i],m.hot[i]]),['potion','F','potion'],['roll','K','dodge'],['attack','J',basicIcon(job)]]
  root.innerHTML=`<div id="squad"></div><div id="raidStage"></div>
  <div id="raidTools"><button id="raidMusic">${muted?'음소거':'♫'}</button>${room.game.campaign&&room.id===room.host?'<button id="saveCamp">귀환</button>':''}<button id="retreatRaid">퇴장</button></div>
  <div id="raidTip"></div><div id="raidMsg" role="status"></div>
  <div id="pad"><i></i></div><div id="raidKeys">WASD 이동　·　J 공격 / 사용　·　K 회피　·　Q R E X 기술</div>
  <div id="raidBtns">${slots.map(([key,letter,k],i)=>`<button data-action="${key}" data-skill="${k}" id="act${key}" aria-keyshortcuts="${letter}" aria-label="${i<skillKeys.length?skills[k][0]:['물약','회피','공격'][i-skillKeys.length]}">${iconFor(k)}<small>${letter}</small><span></span></button>`).join('')}</div>`
  $('raidMusic').onclick=()=>{sound();end(muted?'음소거':'♫','raidMusic')}
  if($('saveCamp'))$('saveCamp').onclick=()=>{
   if($('saveCamp').textContent==='귀환'){end('다 같이 귀환','saveCamp');setTimeout(()=>end('귀환','saveCamp'),2800)}
   else request('camp')
  }
  $('retreatRaid').onclick=()=>{
   if($('retreatRaid').textContent==='퇴장'){end('퇴장 확정','retreatRaid');setTimeout(()=>end('퇴장','retreatRaid'),2700)}
   else leave()
  }
  for(const b of root.querySelectorAll('[data-action]')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.action)}
   b.onlostpointercapture=()=>release(b.dataset.action)
  }
  const pad=$('pad')
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e);if(!busy)request();else urgent=true}
  pad.onpointermove=e=>{
   if(!pad.hasPointerCapture(e.pointerId))return
   const box=pad.getBoundingClientRect(),r=box.width/2,x=e.clientX-box.left-r,y=e.clientY-box.top-r,d=max(r*.55,hypot(x,y))
   recordTravel();axis.x=x/d;axis.y=y/d
   pad.firstElementChild.style.transform=`translate(${axis.x*r*.6}px,${axis.y*r*.6}px)`
  }
  pad.onlostpointercapture=()=>{recordTravel();axis.x=axis.y=0;pad.firstElementChild.style.transform='';if(!busy)request();else urgent=true}
  if(!room.game.campaign&&floorName!==floors[room.zone]){
   const key=floorName=floors[room.zone]
   imageFor(key).then(img=>{if(key!==floorName)return img.close?.();terrain?.close?.();terrain=img}).catch(()=>{floorName=''})
  }
 }
 function hero(a,t,scale=1){
  const self=a.id===room.id,col=self?'#ffe899':'#72fbe5'
  local(a.x,a.y,()=>{
   shadow(34);paintPact(a)
   c.beginPath();c.ellipse(0,0,39,14,0,0,T);c.strokeStyle=col;c.lineWidth=self?4:2;c.stroke()
   if(a.hp<=0){
    circle(0,-28,34,'#130c1cbd');textAt('✚',0,-19,'#ff9896',29)
    c.beginPath();c.arc(0,-28,35,-PI/2,T*a.revive-PI/2);c.strokeStyle='#a7ffc0';c.lineWidth=6;c.stroke()
    textAt(a.name+' · '+round(a.revive*100)+'%',0,-79,col,max(21,min(37,11/scale)));return
   }
   const sw=a.sw>0?1-a.sw/.25:-1,roll=a.roll>0?1-a.roll/.26:-1
   if(a.guard>0||a.shield>0||a.buff>0)glow(0,-44,95,'#ffe48f88')
   if(a.spin>0||sw>=0&&!['archer','mage','summoner'].includes(a.job)){
    c.beginPath();c.arc(0,-32,a.spin>0?149:86,a.dir-1.25,a.dir+(a.spin>0?5:1.25))
    c.strokeStyle='#fff2b8cf';c.lineWidth=9;c.stroke()
   }
   c.save();c.scale(2.62,2.62)
   if(a.hurt>0)c.filter='brightness(1.7)'
   const args=[c,t,a.spin>0?t*22:a.dir,a.walk,sw,roll,a.lv>=15?3:a.lv>=5?2:1,a.hurt]
   if(a.job==='warrior')drawHero(...args)
   else if(a.job==='mage')drawMage(...args)
   else drawAlly(a.job,...args)
   c.restore()
   textAt((self?'◆ ':'')+a.name,0,-124,col,max(21,min(37,11/scale)))
   c.fillStyle='#100b11';c.fillRect(-39,-117,78,9);c.fillStyle=col;c.fillRect(-37,-115,74*a.hp/a.max,5)
  })
 }
 let raf=0,lastPaint=0,lastHUD=0
 function paint(ts){
  const g=room?.game
  if(!g||g.phase!=='fight')return
  raf=requestAnimationFrame(paint)
  if(g.scene>=0||document.hidden)return
  const dt=clamp((ts-lastPaint)/1000,0,.1),age=clamp((ts-lastUpdate)/1000,0,.16)
  lastPaint=ts;clock=g.time+age
  recordTravel()
  const me=g.players.find(v=>v.id===room.id),now=input()
  const actors=[...g.foes.filter(v=>v.hp>0),...g.players],next=new Map()
  for(const a of actors){
   const last=frames.get(a.id)||a,own=a===me&&a.hp>0
   const speed=1-Math.exp(-dt*(own?19:12))
   const dx=travel.x-ack.x,dy=travel.y-ack.y
   const scaleInput=own&&!a.roll?(a.snare>0?.52:1)*(a.sw?182:a.spin?243:305)/max(1,hypot(dx,dy)/.62):0
   let x=a.x+dx*scaleInput,y=a.y+dy*scaleInput
   const lead=hypot(x-a.x,y-a.y)
   if(g.campaign){
    x=clamp(x,100,g.width-100);y=clamp(y,g.field?100:220,g.field?g.height-100:870)
    if(own&&g.field&&g.rocks.some(q=>(q.x-x)**2+(q.y-y)**2<(q.r+17)**2)){x=a.x;y=a.y}
   }else{x=clamp(x,220,1450);y=clamp(y,305,780)}
   const velocity=own&&lead>0&&(x!==a.x||y!==a.y)?min(dt*270,lead):0
   const px=last.x+now.x*velocity,py=last.y+now.y*velocity
   const predicted={...a,x:px+(x-px)*speed,y:py+(y-py)*speed}
   if(own&&!a.roll&&!a.sw&&hypot(now.x,now.y)>.03){predicted.walk=true;predicted.dir=atan2(now.y,now.x)}
   next.set(a.id,predicted)
  }
  for(const owner of g.players)for(const spirit of owner.spirits||[]){
   const id=owner.id+':'+spirit.kind,last=frames.get(id)||spirit,f=1-Math.exp(-dt*15)
   next.set(id,{...spirit,id,x:last.x+(spirit.x-last.x)*f,y:last.y+(spirit.y-last.y)*f})
  }
  frames=next
  if(g.campaign)fieldView.draw(g,frames,me,hero,age)
  else{
  const center=frames.get(me.id),scale=max(width/1672,height/(portrait?1330:960)),vw=width/scale,vh=height/scale
  const cx=clamp(center.x,vw/2,1672-vw/2),cy=vh>941?508:clamp(center.y-70,vh/2,941-vh/2)
  const left=cx-vw/2,top=cy-vh/2
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#0c0810';c.fillRect(0,0,width,height)
  c.save();c.scale(scale,scale);c.translate(-left,-top)
  if(terrain){c.imageSmoothingEnabled=true;c.drawImage(terrain,0,0,1672,941)}
  nightfall(left,top,vw,vh,center.x,center.y,clock)
  c.strokeStyle='#fec1845c';c.lineWidth=2;c.beginPath();c.roundRect(193,280,1284,527,45);c.stroke()
  c.imageSmoothingEnabled=false
  for(const a of frames.values())if(a.state==='warn')warnings(a)
  for(const a of [...frames.values()].sort((a,b)=>a.y-b.y))a.spirit?paintSpirit(a,clock,scale):a.kind?drawEnemy(a):hero(a,clock)
  for(const v of g.effects)paintEffect(v)
  for(const b of g.shots)local(b.x+cos(b.a)*age*b.speed,b.y-30+sin(b.a)*age*b.speed,()=>{
   if(b.talisman)paintTalisman(b,clock)
   else if(b.arrow)drawArrow(c,b,clock)
   else if(b.friendly)drawMissile(c,b,clock)
   else{glow(0,0,38,'#ff2397ee');circle(0,0,15,'#ee155a');circle(0,0,8,'#ffd9db')}
  })
  for(const a of frames.values())if(!a.spirit&&(a.x<left||a.x>left+vw)){
   const side=a.x<left
   textAt((side?'◀ ':'')+(a.kind?a.big?'보스':'적':a.name)+(side?'':' ▶'),left+(side?68:vw-68),a.y-35,a.kind?'#ff9b82':'#74ffde',23)
  }
  c.restore()
  }
  if(ts-lastHUD<85)return
  lastHUD=ts
  const boss=g.foes.find(v=>v.big&&v.hp>0&&(!g.campaign||v.awake)),down=g.players.some(a=>a.hp<=0)
  const bar=(v,col)=>`<div class="lifeLine"><i style="width:${clamp(v*100,0,100)}%;background:${col}"></i></div>`
  const bars=[me,...g.players.filter(a=>a!==me)].map(a=>`<div class="allyLine">${a===me?'◆ ':''}${a.name} Lv.${a.lv}　${a.hp>0?Math.ceil(a.hp)+' / '+a.max:'소생 대기'}${bar(a.hp/a.max,a===me?'#f35571':'#5cdecb')}${a===me?bar(a.mp/a.maxMp,'#68afef')+bar(a.stam/100,'#a9c681'):''}</div>`).join('')
  const stage=`${boss?boss.title+'　'+Math.ceil(boss.hp*100/boss.max)+'%' :g.campaign?names(g.area):routes[g.zone]+'　'+g.wave+' / 4'}${boss?bar(boss.hp/boss.max,'#f2435e'):'<small>'+(g.campaign?g.objective:g.kills+' 마리 처치')+'</small>'}`
  for(const [key,value] of [['squad',bars],['raidStage',stage]]){
   const node=$(key);if(node._last!==value){node._last=value;node.innerHTML=value}
  }
  end(me.hp<=0?'동료의 소생 대기 중':down?'쓰러진 동료 곁에 머물러 소생':g.noticeUntil>g.time?g.notice:g.rest>0?'다음 적이 다가온다…':'','raidTip')
  for(const [i,k] of battleActions.entries()){
   const b=$('act'+k)
   const ability=skills[me.hot[i]]
   if(ability&&b.dataset.skill!==me.hot[i]){
    b.dataset.skill=me.hot[i];b.innerHTML=iconFor(me.hot[i])+'<small>'+skillKeys[i]+'</small><span></span>'
    b.setAttribute('aria-label',ability[0])
   }
   const label=ability?!me.ranks[i]?'Lv.'+ability[4]:me.timers[i]>0?Math.ceil(me.timers[i]):me.mp<ability[1]?'부족':''
    :k==='potion'?(me.pot>0?Math.ceil(me.pot)+'초':'×'+me.potions):k==='roll'&&me.stam<32?'부족':''
   b.classList.toggle('sealed',!!ability&&!me.ranks[i])
   if(b.lastElementChild.textContent!==String(label))b.lastElementChild.textContent=label;b.classList.toggle('pressed',held.has(k))
  }
 }
 return {open}
})()

