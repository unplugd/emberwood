'use strict';
const basicIcon=j=>({warrior:'slash',mage:'missile',archer:'bow',rogue:'dagger',guardian:'hammer',summoner:'talisman'}[j]);
function img(k){
 const prefix={mage:'staff',archer:'bow',rogue:'blades',guardian:'aegis',summoner:'bell'}[save?.job];
 if(prefix&&arms.includes(k))k=prefix+arms.indexOf(k);
 return kit[k]?kitImg(k):icon(k)
}
let selected='',bagTab=0,viewZone=0,viewNode=0,feedback='';
const labelsFor=['무기','방어구','장신구'];
function updateHud(){
 $('radar').hidden=!field;
 document.body.classList.toggle('wizard',isMage());document.body.classList.toggle('caller',isSummoner());
 $('slash').innerHTML=img(basicIcon(save.job));
 $('slash').setAttribute('aria-label',jobName()+' 기본 공격 및 상호작용');
 $('level').textContent='Lv. '+lvl();$('place').innerHTML='<span>'+names(area)+'</span>';
 document.body.classList.toggle('finale',!!boss);
 $('task').hidden=!!boss;$('task').innerHTML=icon('gem')+objective();$('bossbar').hidden=!boss;
 if(boss)$('bossbar').firstElementChild.textContent=boss.shielded?'보호막 · 수호령 처치':(['','정예','필드 보스','중간 보스','최종 보스'][boss.big]+ ' Lv. '+boss.level+' · '+boss.title+(boss.big>=3?'  '+((boss.phase||0)+1)+'단계':''));
 $('skills').classList.toggle('point',save.points>0&&currentSkills().some(k=>canUse(k)&&save.spells[k]<5));
 [...save.hot,'potion'].forEach((k,i)=>{
  const potion=k==='potion',b=$(potion?'drink':'cast'+i),sealed=!potion&&!canUse(k);
  b.innerHTML=img(k)+'<b></b><small>'+quickKeys[i]+'</small>'+(potion?'<em>'+save.items.potion+'</em>':'');
  b.title=(skills[k]||itemInfo[k])[0]+(sealed?' · Lv. '+skills[k][4]+' 해제':'');
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-keyshortcuts',quickKeys[i]);b.classList.toggle('sealed',sealed)
 });
 let q=$('portrait').firstElementChild.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,54,54);if(!['warrior','mage'].includes(save.job)){q.translate(27,67);q.scale(1.78,1.78);drawAlly(save.job,q,0,PI/2,false,-1,-1,1,0)}else{q.translate(27,isMage()?66:74);q.scale(isMage()?1.68:2,isMage()?1.68:2);(isMage()?drawMage:drawHero)(q,0,PI/2,false,-1,-1,1);}
 liveHud()
}
function nextReturn(){
 if(!returns.length)return null;
 const now=Date.now();let remaining=Infinity;
 for(let q of returns)remaining=min(remaining,q.spot?q.arrive-stageTime:(q.due-now)/1000);
 return max(0,Math.ceil(remaining))
}
function packBadge(b,hero,hot,index){
 const slot=hot.findIndex(key=>key==='callWolf'||key==='callRaven'||key==='hong');
 if(slot!==index){if(b.dataset.pack)delete b.dataset.pack;return}
 const count='소환 '+bond.count(hero)+'/'+bond.cap;
 if(b.dataset.pack!==count)b.dataset.pack=count
}
function liveHud(){
 const ticker=$('returnClock'),next=nextReturn();
 const value=next===null?'':next?'↻  재등장 '+next+'초':'↻  재등장 대기';
 if(ticker.textContent!==value){ticker.hidden=!value;ticker.textContent=value}
 for(let [id,a,b] of [['hp',p.hp,life()],['mp',floor(p.mp),mana()],['xp',atSummit(save)?need():save.xp,need()],['energy',p.stam,100]]){
 let v=$(id);v.firstElementChild.style.transform='scaleX('+clamp(a/b,0,1)+')';
 if(v.children.length===2){let s=(id==='mp'&&!isMage()?resource():id.toUpperCase())+'  '+a+' / '+b;if(v.lastElementChild.textContent!==s)v.lastElementChild.textContent=s}
 }
 if(boss)$('bossbar').querySelector('i').style.width=100*max(0,boss.hp)/boss.max+'%';
 const learn=$('learn');
 learn.hidden=!(p.learnTime>0);if(!learn.hidden&&learn.textContent!==p.learn)learn.textContent=p.learn;
 $('notice').style.opacity=toast>0?1:0;$('prompt').style.opacity=near&&!toast?1:0;$('keys').style.opacity=activeTime>9?0:1;
 for(let i=0;i<quickKeys.length;i++){
 const potion=i===skillKeys.length,k=save.hot[i],b=$(potion?'drink':'cast'+i),cd=potion?p.pot:p.timers[k],v=b.querySelector('b'),txt=!potion&&!canUse(k)?'Lv.'+skills[k][4]:cd>0?Math.ceil(cd):!potion&&!bond.canCast(p,k)?'최대':'';
 if(!potion)packBadge(b,p,save.hot,i);
 if(v.textContent!==String(txt))v.textContent=txt;
 b.classList.toggle('dim',potion?!save.items.potion:p.mp<skills[k][1])
 }
}
function btn(id,s,cls='',disabled=false,title=''){return '<button type="button" class="'+cls+'" data-act="'+id+'" '+(disabled?'disabled ':'')+(title?'aria-label="'+title+'" title="'+title+'"':'')+'>'+s+'</button>'}
const tabs={bag:'가방',status:'상태',skills:'스킬',map:'지도',quest:'의뢰'};
const wallet=()=>'<div class="wallet">'+img('coin')+save.gold+' G '+img('shard')+save.items.shard+' '+img('medal')+save.items.medal+' / 6</div>';
const eqLabel=k=>k?gearName(k)+(bonus(k)?' +'+bonus(k):''):'없음';
const row=(k,v)=>'<div class="line"><span>'+k+'</span><strong>'+v+'</strong></div>';
function statsPage(){
 return '<div class="record">'+img('crown')+'<div>Lv. '+lvl()+'　'+jobName()+'<small>'+(atSummit(save)?'최고 레벨':'경험치 '+save.xp+' / '+need())+'　·　스킬 포인트 '+save.points+'</small></div></div>'+
 '<div class="numbers">'+row('체력',p.hp+' / '+life())+row(resource(),floor(p.mp)+' / '+mana())+row('공격력',atk())+row('방어력',armor())+row('치명타',crit()+'%')+row('발견 지역',Object.keys(save.visited).length+' / 55')+row('난이도',rules().name)+row('처치한 적',Object.keys(save.kills).length+(save.extraKills||0))+'</div>'+save.gear.map((k,j)=>btn('gear:'+j,(k?img(k):'◇')+'<span>'+labelsFor[j]+'</span><b>'+eqLabel(k)+'</b>','equipment')).join('')+
 '<small>초록색은 구르기 기력, 금색은 경험치입니다.</small>'
}
function inventory(){
 let list=bagTab===0?save.owned:Object.keys(itemInfo);
 if(!list.includes(selected))selected=list[0];
 let k=selected,g=gears[k],equipped=g&&wears(k),rank=bonus(k),cost=(rank+1)*60,ore=rank+1;
 let h='<div class="switch">'+btn('tab:0','장비 '+save.owned.length,!bagTab?'picked':'')+btn('tab:1','소비품 · 재료',bagTab?'picked':'')+'</div>';
 h+='<div class="grid">'+list.map(a=>btn('item:'+a,img(a)+(wears(a)?'<b>장착</b>':'')+(itemInfo[a]?'<i>'+save.items[a]+'</i>':bonus(a)?'<i>+'+bonus(a)+'</i>':''),a===k?'picked':'',false,gears[a]?gearName(a):itemInfo[a][0])).join('')+'</div>';
 let detail=g?power(k)&&g[1]!==2?(g[1]?'방어력 +':'공격력 +')+power(k)+'　'+gearDesc(k):gearDesc(k):k==='ether'?resource()+' 65 회복':itemInfo[k][1];
 h+='<div class="record">'+img(k)+'<div>'+(g?eqLabel(k):itemInfo[k][0])+'<small>'+detail+'</small></div></div><div class="actions">';
 if(g){h+=btn('equip:'+k,equipped?'장착 중':'장착','primary',equipped);
 if(g[1]!==2)h+=btn('upgrade:'+k,rank===5?'최대 강화':'강화　'+cost+' G · 광석 '+ore,'',rank>=5)}
 else if(['potion','ether','herb'].includes(k))h+=btn('consume:'+k,k==='herb'?'물약 제조':'사용하기','primary',save.items[k]<1);
 return h+'</div>'
}
function skillPage(){
 const list=currentSkills();
 if(!list.includes(selected))selected=save.hot[0];
 const k=selected,[title,cost,cd,desc,level]=skills[k],n=save.spells[k],open=canUse(k);

 return '<div class="sub">'+jobName()+'　Lv. '+lvl()+'　·　강화 포인트 <em>'+save.points+'</em></div>'+
 '<div class="skillGrid">'+list.map(a=>{
   const bound=save.hot.indexOf(a);
   return btn('pick:'+a,img(a)+'<div>'+skills[a][0]+'<small>'+(canUse(a)?save.spells[a]+'단계'+(bound>=0?'　'+skillKeys[bound]:''):'Lv. '+skills[a][4]+' 해제')+'</small></div>',(k===a?'picked ':'')+(!canUse(a)?'sealed':''))
 }).join('')+'</div><div class="record">'+(k==='hong'?'<canvas id="hongPortrait" width="132" height="126" aria-label="홍이장군"></canvas>':img(k))+'<div>'+title+'　<em>'+resource()+' '+cost+' · '+cd+'초</em><small>'+desc+'</small></div></div>'+
 (open?'<div class="actions">'+btn('train:'+k,n>=5?'최고 단계':'강화 · 1P','primary',n>=5||!save.points)+'</div>':
 '<p class="unlockNote">Lv. '+level+'에 자동으로 배웁니다.</p>')+
 '<div class="equipRow">'+skillKeys.map((letter,j)=>{
   const current=save.hot[j],chosen=current===k;
   return btn('bind:'+j,img(current)+'<strong>'+letter+'</strong><small>'+(chosen?'장착 중':open?'장착':skills[current][0])+'</small>',chosen?'active':'',!open||chosen,letter+' · '+skills[current][0]+(chosen?' 장착 중':open?' 자리에 '+title+' 장착':''))
 }).join('')+'</div>'+
 '<small class="training">'+(isSummoner()?'부적을 맞히면 공명이 5씩 회복됩니다. 늑대·까마귀·홍이장군은 합쳐서 최대 4마리입니다. 늑대는 부를 때마다 한 마리씩 늘어납니다.':isMage()?'마법 미사일은 마나를 소모하지 않습니다.':'기본 공격을 맞히면 투지가 6씩 회복됩니다.')+'<br>레벨이 오르면 1P를 받아 기술을 5단계까지 강화할 수 있습니다.</small>'
}
function questPage(){
 let hunted=save.done[base()+6],trial=save.done[base()+8],paid=save.contracts[zone];
 return '<div class="record">'+img('sage')+'<div>'+episodeTitle(zone)+'<small>'+(area===54?'여섯 개의 문장으로 가시왕의 저주를 풀자.':epics[zone])+'</small></div></div>'+
 row('서쪽 길을 거쳐 필드 보스 처치',save.done[base()]?'완료':'진행 중')+row('동쪽 길을 거쳐 비석 점등',save.done[base()+2]?'완료':'진행 중')+row('마을 북쪽의 중간 보스 처치',save.done[base()+1]?'완료':'진행 중')+
 '<div class="record">'+img('quest')+'<div>장로의 부탁 · '+names(base()+6)+'<small>남서쪽 정예를 쓰러뜨리고 여기서 보상을 받으세요.</small></div></div>'+btn('claim',paid?'보상 지급 완료':'금화 180 · 광석 4개 받기','primary',paid||!hunted)+row('남동쪽 연전 시련 · '+names(base()+8),trial?'완료':'스킬 포인트 +1')
}
function mapPage(){
 let h='<div class="switch chapters">'+regions.map((a,i)=>btn('zone:'+i,a+'<small>Lv. '+['1–5','6–9','10–13','14–17','18–21','22–25'][i]+'</small>',viewZone===i?'picked':'')).join('')+'</div>';
 let b=viewZone*9;
 h+='<div class="routes">';
 for(let k=0;k<9;k++){
 let n=b+k,seen=save.visited[n],name=['필드 보스','중간 보스','비석','서쪽 길','거점','동쪽 길','현상 수배','입구','시련'][k];
 h+=btn('node:'+n,'<strong>'+(n===area?'◆ ':save.done[n]?'✓ ':'')+names(n)+'</strong><small>'+name+'</small>',(n===viewNode?'picked ':'')+(seen?'seen':'fog'))
 }
 h+='</div>';
 if(viewZone===5)h+=btn('node:54','가시나무 심장부 · 최종 보스',viewNode===54?'picked':'');
 let same=area===viewNode,known=save.visited[viewNode],d=destRoute(area,viewNode);
 h+='<div class="travel"><div>'+names(viewNode)+'<small>'+(same?'현재 위치':known?(lastCombat>0?'전투 종료 후 이동 가능':'발견한 장소'):d?'이곳에서 '+cardinal[d]+'쪽 출구로 출발':'이전 봉인을 먼저 해제하세요.')+'</small></div>'+btn('warp:'+viewNode,'빠른 이동','primary',same||!known||lastCombat>0)+'</div>';
 h+='<canvas id="mini" width="760" height="372" aria-label="현재 지역 상세 지도"></canvas><small>현재 지역　<em>◆ 나</em>　<span style="color:#ff8888">● 적</span>　<span style="color:#ffd466">■ 보물</span>　◇ 출구</small>';
 return h
}
function minimap(){
 let m=$('mini').getContext('2d');m.save();m.scale(760/W,372/H);if(field)land.draw(m,0,0,W,H,clock);else m.drawImage(bg,0,0,W,H);
 m.fillStyle='#00122a66';m.fillRect(0,0,W,H);m.restore();
 for(let o of [...props,...foes,p]){
 if(!validProp(o)||o.hp<=0||o.sleep||o.type==='crate')continue;
 m.save();m.translate(o.x/W*760,o.y/H*372);m.fillStyle=o===p?'#23ffd8':o.kind?'#fb4459':o.type==='rune'?'#cb84ff':o.type==='chest'?'#ffd54b':'#fff7ca';
 m.strokeStyle='#142130';m.lineWidth=3;m.beginPath();
 if(o.kind)m.arc(0,0,o.big?15:8,0,T);else{if(o===p||o.type==='gate')m.rotate(PI/4);let r=o===p?13:8;m.rect(-r,-r,r*2,r*2)}
 m.fill();m.stroke();m.restore()
 }
}
const stock={potion:22,ether:16,shard:38,feather:95,amulet:155,ring:215,boots:185};
function shopPage(){
 return '<div class="record">'+img('merchant')+'<div>떠돌이 상인 나루<small>광석으로 가방에서 장비를 강화할 수 있어요.</small></div></div>'+Object.entries(stock).map(([k,g])=>btn('buy:'+k,img(k)+'<span>'+(itemInfo[k]||gears[k])[0]+'</span><b>'+g+' G</b>','equipment',save.owned.includes(k)||g>save.gold)).join('')
}
const soundtrack=[10,0,3,4,5,6,7,8,11,2,9,1];
function musicRoom(){
 const tracks=['서곡',...regions,'거점','필드 전투','보스전','최종 결전','엔딩'];
 return '<div class="sub">'+(muted||!sounds.music()?'곡을 고르면 음악이 재생됩니다.':'♫　'+sounds.trackName())+'</div><div class="trackList">'+
 soundtrack.map((n,i)=>btn('play:'+n,'<em>'+String(i+1).padStart(2,'0')+'</em><span>'+sounds.tracks[n]+'<small>'+tracks[i]+'</small></span>',!muted&&sounds.music()&&sounds.tracks[n]===sounds.trackName()?'picked':'')).join('')+
 '</div><div class="actions">'+btn('music',muted||!sounds.music()?'음악 켜기':'음악 끄기')+btn('page:pause','메뉴로','primary')+'</div>'
}
function modal(k,keep=false){
 if(!ready)return;
 if(mode==='album'&&k!=='album')sounds.setArea(areaMusic());
 let panel=$('dialog'),y=keep?panel.scrollTop:0;resetInput();mode=k;$('veil').hidden=!mode;
 if(!k){activeTime=0;panel.innerHTML='';updateHud();return}
 if(!keep){feedback='';selected=k==='bag'?save.gear[0]:'';bagTab=0;viewZone=zone;viewNode=area}
 const title=tabs[k]||({album:'음악 감상실',shop:'상점',pause:'여정 일시 정지',reset:'모험 초기화',dead:'빛이 희미해졌다',win:'숲의 심장이 다시 뛴다',plus:'새 여정 +'})[k];
 let h='<header><h2 id="heading">'+title+'</h2>'+(k==='dead'?'':btn('resume','×','close',false,'닫기'))+'</header>';
 if(tabs[k])h+='<div class="menutabs">'+Object.entries(tabs).map(([a,b])=>btn('page:'+a,b,k===a?'picked':'')).join('')+'</div>';
 if(['status','bag','shop'].includes(k))h+=wallet();
 if(k==='bag')h+=inventory();
 if(k==='status')h+=statsPage();
 if(k==='skills')h+=skillPage();
 if(k==='map')h+=mapPage();
 if(k==='quest')h+=questPage();
 if(k==='shop')h+=shopPage();
 if(k==='album')h+=musicRoom();
 if(k==='pause'){
  const next=nextReturn();
  h+='<div class="chapterLink">'+btn('journal',img('book')+'<span>'+episodeTitle(zone)+'<small>이야기 다시 보기</small></span>')+btn('switchJob','주인공 선택')+'</div>'+row('전투 난이도',lastCombat>0?'전투 중 변경 불가':rules().name)+
    '<div class="switch">'+difficulties.map((r,i)=>btn('difficulty:'+i,r.name,r===rules()?'picked':'',lastCombat>0)).join('')+'</div>'+
    '<small>'+['공격 속도와 피해가 낮습니다.','빈틈을 노리는 적에게 맞서세요.','더 빠른 연속 공격과 강한 피해에 주의하세요.'][save.difficulty??1]+
    '<br>일반 몬스터 재등장 '+rules().delay+'초'+(next!=null?'　·　다음 등장 '+(next?next+'초 후':'대기 중'):'')+'</small>'+
    scenery.controls()+'<p>붉은 범위를 피하고 푸른 방어 자세는 스킬로 깨세요.</p><small>'+(touch?'공격 버튼을 길게 누르면 연속 공격합니다.<br>상자·아이템·출구 앞에서 공격 버튼을 한 번 누르세요.':'WASD 이동 · J 공격 및 상호작용 · K 구르기<br>Q / R / E / X 스킬 · F 체력 물약 · I 가방 · M 지도')+'</small><small>'+(writeOK?'이 브라우저에 진행 상황 자동 저장':'저장 공간을 사용할 수 없습니다.')+'　·　'+floor(elapsed/60)+'분</small>'+btn('resume','계속하기','primary')+'<div class="actions">'+btn('page:album','음악 감상실')+btn('sound',muted?'소리 켜기':'전체 음소거')+btn('page:quest','의뢰 보기')+'</div><small class="song">♫　'+(muted?'전체 음소거':sounds.music()?sounds.trackName():'배경음악 꺼짐')+'</small>'+(save.done[54]?btn('page:plus','새 여정 +'):'')+btn('page:reset','처음부터 시작','subtle');
 }
 if(k==='dead')h+='<p>획득한 장비와 진행 상황은 유지됩니다.</p>'+btn('retry','회복하고 재도전','primary');
 if(k==='reset'||k==='plus')h+='<p>'+(k==='reset'?''+jobName()+'의 장비와 진행 기록만 사라집니다.':'장비와 성장 기록을 유지하고 더 강한 적과 새로 시작합니다.')+'</p>'+btn('restart',k==='reset'?'이 주인공만 초기화':'다음 회차 시작')+btn('page:pause','취소','primary');
 if(k==='win')h+='<p>여섯 문장이 빛을 되찾고 마침내 가시왕의 저주가 풀렸다.</p>'+row('모험 시간',floor(elapsed/60)+'분 '+floor(elapsed%60)+'초')+row('방문한 장소',Object.keys(save.visited).length+' / 55')+row('처치한 적',Object.keys(save.kills).length+(save.extraKills||0))+btn('resume','자유 탐험 계속하기','primary')+btn('page:plus','새 여정 +');
 if(feedback)h+='<div class="feedback">'+feedback+'</div>';
 panel.innerHTML=h;
 if(k==='skills'&&$('hongPortrait')){
  const art=$('hongPortrait').getContext('2d');art.imageSmoothingEnabled=false;art.translate(66,120);art.scale(2,2);
  drawSpirit(art,'hong',0,1.35,false,0)
 }
 if(k==='map')minimap();panel.scrollTop=y
}
$('dialog').onclick=e=>{
 const action=e.target.closest('button')?.dataset.act;if(!action)return;
 let [cmd,arg]=action.split(':'),n=Number(arg),k=selected;feedback='';fx('ui');
 switch(cmd){
 case 'resume':modal('');return;
 case 'page':modal(arg);return;
 case 'retry':enter(area,'retry');return;
 case 'restart':{
 let old=save;save=fresh(old.job);save.difficulty=old.difficulty??1;
 if(mode==='plus'){for(let field of ['lv','xp','points','spells','hot','owned','plus','gear','gold'])save[field]=old[field];save.loop=old.loop+1}
 elapsed=0;enter(7,'new');return}
 case 'warp':if(save.visited[n]&&lastCombat<=0){fx('portal');enter(n,'warp');return}break;
 case 'difficulty':if(mode==='pause'&&lastCombat<=0&&difficulties[n])save.difficulty=n;break;
 case 'sound':sound();break;
 case 'visual':scenery.set(arg);render();break;
 case 'motion':scenery.set('motion');break;
 case 'music':{
  const on=muted||!sounds.music();
  if(muted)sound();sounds.music(on);saveAudioPref();break
 }
 case 'play':if(muted)sound();sounds.setArea(n);sounds.music(true);saveAudioPref();break;
 case 'journal':storyJournal();return;
 case 'switchJob':persist();showHeroes();return;
 case 'zone':viewZone=n;viewNode=n*9+4;break;
 case 'node':viewNode=n;break;
 case 'gear':modal('bag');selected=save.gear[n]||'sword';break;
 case 'tab':bagTab=n;selected='';break;
 case 'item':case 'pick':selected=arg;break;
 case 'equip':if(save.owned.includes(arg)){save.gear[gears[arg][1]]=arg;p.hp=min(p.hp,life());fx('equip');feedback='장착 완료'}break;
 case 'consume':if(arg==='herb'){if(save.items.herb<3)feedback='별꽃이 3개 필요합니다.';else{save.items.herb-=3;feedback=give('potion')}}else feedback=drink(arg);break;
 case 'upgrade':{
 let r=bonus(arg)+1;
 if(save.gold<r*60||save.items.shard<r)feedback='금화나 광석이 부족합니다.';
 else if(r<=5){save.gold-=r*60;save.items.shard-=r;save.plus[arg]=r;fx('level');feedback=eqLabel(arg)+' 강화 성공'}break}
 case 'train':if(canUse(k)&&save.points>0&&save.spells[k]<5){save.spells[k]++;save.points--;fx('level');feedback=skills[k][0]+' Lv. '+save.spells[k]}break;
 case 'bind':if(bindSkill(save,k,n)){fx('equip');feedback=skillKeys[n]+' · '+skills[k][0]+' 장착 완료'}break;
 case 'buy':if(stock[arg]<=save.gold&&!save.owned.includes(arg)){save.gold-=stock[arg];feedback=give(arg);fx('buy')}break;
 case 'claim':if(save.done[base()+6]&&!save.contracts[zone]){save.contracts[zone]=1;save.gold+=180;save.items.shard+=4;fx('chest');feedback='의뢰 보상 획득'}break
 }
 updateHud();persist();modal(mode,true)
};
