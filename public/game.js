'use strict';
const $=s=>document.getElementById(s),cv=$('world'),c=cv.getContext('2d',{alpha:true}),PI=Math.PI,T=2*PI;
const {sin,cos,abs,hypot,random,round,min,max,atan2,floor}=Math,clamp=(x,a,b)=>min(b,max(a,x)),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>atan2(b.y-a.y,b.x-a.x),fx=sounds.fx;
let W=1672,H=941,width,height,dpr,zoom,ox,oy,camX,camY,portrait,touch,ready=false,mode='',clock=0,elapsed=0,shake=0,fade=0,toast=0,stop=0,playing=false,winTimer=0,area=7,p,foes=[],props=[],shots=[],particles=[],labels=[],effects=[],near,save,muted=false,waypoint=null,attackHeld=false,queued=0,rollQueued=false,activeTime=0;
const keys=new Set(),joy={id:null,x:0,y:0},SAVE='emberwood-journey-2';
let spawnZones=[],zone=0,slot=7,bg=null,field=false,rocks=[],exits=[],boss=null,lock=0,hazards=[],stageTime=0,lastCombat=0,loading=false,writeOK=true,missedSave=false;
const regions=['바람꽃 숲','산호 해안','단풍 고원','서리 산맥','잿불 협곡','달그늘 왕국'];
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
const epics=['모두가 잊어버린 가족의 흔적을 따라 북쪽 돌문 너머로 가자.','왕의 편지가 밀려오는 바닷가에서 이름이 지워지는 이유를 알아내자.','잊혀 가는 집을 떠올릴 수 있게 단풍잎에 소리를 담아 보내자.','얼어붙은 호수 아래 아이들을 지키는 빙룡을 찾아가자.','이솔의 왕관을 녹여 새벽을 멈출 종을 완성하자.','왕이 끝까지 읽지 못한 편지를 찾아 여섯 번째 문장을 되찾자.'];
const gears={
 sword:['여행자의 검',0,0,'가벼운 한손검'],sabre:['바람의 검',0,3,'세 번째 베기의 위력이 증가한다.'],katana:['해일도',0,8,'치명타 확률 +12%'],frostblade:['서리 송곳니',0,15,'적을 베면 이동 속도를 늦춘다.'],flameblade:['홍염검',0,22,'세 번째 베기의 위력이 증가한다.'],sundering:['별을 가르는 검',0,29,'강한 세 번째 베기 · 치명타 확률 +15%'],
 armor:['천 갑옷',1,0,'가벼운 여행복'],cloak:['바람 망토',1,3,'이동 속도 +12%'],mail:['성기사 사슬갑옷',1,6,'최대 체력 +25'],shield:['빙하의 방패',1,10,'피격 후 무적 시간 +0.4초'],robe:['달빛 갑옷',1,14,'마나 재생 속도 +50%'],
 feather:['매의 깃털',2,0,'구르기 기력 소모 감소'],amulet:['숲의 목걸이',2,0,'최대 체력 +40'],ring:['폭풍 반지',2,0,'스킬 피해 +25%'],boots:['비룡의 장화',2,0,'이동 속도 +18%'],crown:['새벽의 왕관',2,0,'치명타 확률 +18%']
};
// Name, focus/mana cost, cooldown, description, level required.
const skills={
 spin:['휠윈드',22,4,'이동하며 1초 동안 주위의 적을 다섯 번 벤다. 구르면 멈춘다.',2],
 rush:['돌파',16,3.8,'앞으로 파고들며 경로의 적을 어깨로 쳐낸다. 돌진 중에는 피해를 받지 않는다.',4],
 parry:['반격 태세',14,5,'짧게 방어한다. 타이밍을 맞추면 피해를 막고 주위를 반격하며 투지 20을 얻는다.',7],
 quake:['대지 강타',29,7,'땅을 내려쳐 주변 적을 기절시킨다. 보스는 더 빨리 회복한다.',10],
 roar:['전장의 함성',26,14,'5초간 공격력을 높이고 받는 피해를 20% 줄인다.',14],
 execution:['결정타',38,8,'넓게 검을 내리친다. 체력이 35% 이하인 적에게 두 배의 피해를 준다.',18],
 nova:['얼음꽃',22,5.5,'주위의 적을 얼린다. 보스는 더 빨리 녹는다.',1],
 bolt:['연쇄 번개',24,4.5,'가까운 적에게서 다음 적으로 번개가 옮겨간다.',2],
 dash:['그림자 이동',18,3.8,'공간을 가르며 전방으로 이동하고 경로의 적에게 마법 피해를 준다.',5],
 bloom:['생명의 샘',32,14,'체력을 회복하고 잠시 피격을 막는다.',9],
 inferno:['유성우',36,8,'적의 위치에 시간차로 운석 세 개를 떨어뜨린다.',13],
 comet:['별의 파도',48,11,'마법 미사일 일곱 발을 쏜다. 여러 적을 나눠 노리며 한 명만 남으면 집중 공격한다.',18],
 volley:['삼연사',17,3.8,'가까운 적을 향해 화살 세 발을 한꺼번에 쏜다.',2],
 pierce:['관통 사격',20,5,'일직선으로 날아가 적들을 꿰뚫는 강철 화살을 쏜다.',4],
 retreat:['이탈 사격',16,5,'뒤로 뛰어 거리를 벌리며 화살을 쏜다. 도약 중에는 피해를 받지 않는다.',7],
 snare:['올가미',24,7,'가까운 적에게 그물을 던져 주변의 적까지 묶는다. 보스는 빨리 풀려난다.',10],
 focus:['집중 조준',24,13,'5초 동안 활을 더 빨리 쏘고 치명타 확률이 증가한다.',14],
 rain:['화살비',38,10,'가까운 적의 위치에 화살비를 세 차례 퍼붓는다.',18],
 flurry:['난도질',16,3,'주위의 적을 순식간에 세 번 벤다. 구르면 멈춘다.',2],
 ambush:['기습',19,4.5,'가까운 적의 등 뒤로 파고들어 쌍검을 꽂는다. 이동 중에는 피해를 받지 않는다.',4],
 venom:['맹독 칼날',21,10,'5초 동안 쌍검에 독을 발라 기본 공격에 추가 피해를 준다.',7],
 shuriken:['표창 난사',26,7,'주위의 적 최대 다섯 명에게 표창을 하나씩 던진다.',10],
 evasion:['잔상 회피',20,12,'기력을 모두 회복하고 잠시 모든 공격을 피한다.',14],
 finisher:['숨통 끊기',35,8,'가장 가까운 적의 급소를 찌른다. 체력이 35% 이하인 적에게 두 배의 피해를 준다.',18],
 bash:['방패 강타',16,4,'방패를 휘둘러 가까운 적들을 밀어내고 잠시 기절시킨다.',2],
 brace:['철벽 방어',18,10,'방패로 몸을 감싸 받는 피해를 45% 줄인다. 강화하면 더 오래 버틴다.',4],
 tackle:['방패 돌진',20,5,'방패를 앞세워 돌진하며 경로의 적을 기절시킨다. 돌진 중에는 피해를 받지 않는다.',7],
 rally:['전열 정비',28,15,'숨을 고르고 최대 체력의 일부와 기력 50을 회복한다.',10],
 deflect:['흘려치기',20,6,'적의 공격을 흘려 피해를 막고 주위를 반격하며 투지 20을 얻는다.',14],
 judgment:['심판의 망치',36,9,'전투 망치로 땅을 내려쳐 넓은 범위의 적을 기절시킨다.',18]
};
const summonSkills={
 callWolf:['달빛 늑대','한 번에 늑대 한 마리를 불러 18초간 주변 적의 공격을 유도한다. 늑대는 체력이 다하면 사라진다.'],
 pactWard:['수호의 매듭','방울을 울려 4초 이상 받는 피해를 45% 줄인다.'],
 callRaven:['밤까마귀','20초 동안 하늘에서 적 무리를 덮치는 까마귀를 부른다.'],
 pactMend:['치유의 종','자신과 가까운 파티원의 체력을 회복한다. 강화할수록 회복량이 늘어난다.'],
 pactHunt:['사냥의 북','6초 이상 모든 소환수의 공격 속도를 45% 높인다.'],
 hong:['홍이장군','붉은 갑옷의 장군이 22초간 함께 싸운다. 세 번째 공격마다 넓은 범위의 적을 기절시킨다.']
};
for(const [key,cost,cd,level] of bond.skills){
 const [name,desc]=summonSkills[key];skills[key]=[name,cost,cd,desc,level]
}
const disciplines={
 warrior:['spin','rush','parry','quake','roar','execution'],
 mage:['nova','bolt','dash','bloom','inferno','comet'],
 archer:['volley','pierce','retreat','snare','focus','rain'],
 rogue:['flurry','ambush','venom','shuriken','evasion','finisher'],
 guardian:['bash','brace','tackle','rally','deflect','judgment'],
 summoner:bond.skills.map(a=>a[0])
};
const jobStats={
 warrior:{name:'전사 카일',hp:104,growth:7,interval:.34,reach:100,power:1},
 mage:{name:'마법사 유나',hp:86,growth:6,interval:.435},
 archer:{name:'궁수 린',hp:92,growth:6,interval:.34},
 rogue:{name:'도적 시온',hp:94,growth:7,interval:.255,reach:84,power:.78},
 guardian:{name:'수호기사 레온',hp:120,growth:8,interval:.395,reach:106,power:1.08},
 summoner:{name:'소환사 서비',hp:90,growth:6,interval:.4}
};
const isMage=()=>save?.job==='mage',isSummoner=()=>save?.job==='summoner',isRanged=()=>isMage()||isSummoner()||save?.job==='archer';
const jobName=()=>jobStats[save?.job||'warrior'].name,resource=()=>isMage()?'마나':isSummoner()?'공명':'투지';
const currentSkills=()=>disciplines[save.job],canUse=k=>currentSkills().includes(k)&&lvl()>=skills[k][4]&&save.spells[k]>0;
const arms=['sword','sabre','katana','frostblade','flameblade','sundering'];
// Shared item IDs keep older upgrade, loot and shop records intact.
const armNames={
 mage:['여행자의 지팡이','바람의 지팡이','해일의 홀','서리의 지팡이','홍염의 홀','별을 부르는 지팡이'],
 archer:['사냥꾼의 활','까마귀 활','심해의 장궁','서리 가시활','잿불 장궁','월식을 꿰뚫는 활'],
 rogue:['낡은 쌍검','까마귀 발톱','해무의 비수','서리 송곳니','혈화 쌍검','밤을 찢는 쌍검'],
 summoner:['길잡이 방울','바람의 방울','산호 요령','설원의 은령','불꽃 요령','망자의 금령'],
 guardian:['파수꾼의 방패','흑철 방패','심해의 방벽','서리 문장 방패','잿빛 성벽','망자의 왕실 방패']
};
function gearName(k){return armNames[save?.job]?.[arms.indexOf(k)]||gears[k][0]}
function gearDesc(k){
 if(k==='robe')return resource()+' 재생 속도 +50%';
 if(!arms.includes(k)||save.job==='warrior')return gears[k][3];
 const basic={summoner:'부적을 던져 공명을 모은다.',mage:'마법 미사일을 쏜다.',archer:'먼 거리에서 화살을 쏜다.',rogue:'쌍검으로 빠르게 벤다.',guardian:'방패를 들고 망치로 내리친다.'};
 const hit={summoner:'부적',mage:'미사일',archer:'화살',rogue:'베기',guardian:'타격'}[save.job];
 return [basic[save.job],'세 번째 '+hit+' 피해 증가','치명타 확률 +12%','명중 시 적의 이동 속도를 늦춘다.','세 번째 '+hit+' 피해 증가','강화 '+hit+' · 치명타 확률 +15%'][arms.indexOf(k)]
}
const skillKeys=['Q','R','E','X'],quickKeys=[...skillKeys,'F'];
function bindSkill(s,k,i){
 if(!Number.isInteger(i)||!skillKeys[i]||!disciplines[s.job].includes(k)||!s.spells[k]||s.hot[i]===k)return false;
 const old=s.hot.indexOf(k);
 if(old>=0)s.hot[old]=s.hot[i];
 s.hot[i]=k;
 return true
}
function atSummit(s){return s.job==='summoner'&&s.lv>=100}
function syncSkills(s){
 const list=disciplines[s.job],learnHong=atSummit(s)&&!s.spells?.hong;
 if(atSummit(s)){s.lv=100;s.xp=0}
 s.spells=Object.fromEntries(list.map(k=>[k,s.lv>=skills[k][4]?clamp(s.spells?.[k]||1,1,5):0]));
 // Preserve assigned slots first, including custom two-slot saves.
 const old=s.hot||[];
 const slots=skillKeys.map((_,i)=>list.includes(old[i])&&old.indexOf(old[i])===i?old[i]:null);
 const unused=list.filter(k=>!slots.includes(k));
 s.hot=slots.map(k=>k||unused.shift());
 if(learnHong)bindSkill(s,'hong',3);
 return s
}
function adaptSave(s,job){
 if(!s.job){
  // Preserve invested points from the mixed skill tree, less its two free ranks.
  s.points+=max(0,Object.values(s.spells||{}).reduce((v,n)=>v+n,0)-2);
  s.spells={};s.hot=[];s.refunded=true;
  if(s.lv===1){
   const slain=Object.keys(s.kills).filter(k=>k.startsWith('7:')).length;
   s.xp=max(s.xp,32*slain);
   if(s.xp>=96){s.xp-=96;s.lv=2;s.points++}
  }
 }
 s.job=job;
 return syncSkills(s)
}
const itemInfo={potion:['붉은 물약','최대 체력의 32% 회복 · 재사용 6초'],ether:['푸른 물약','마나 65 회복'],herb:['별꽃','3개를 모아 붉은 물약을 만든다.'],shard:['별빛 광석','금화와 함께 무기와 방어구를 강화한다.'],medal:['수호 문장','여섯 문장을 모아 가시왕의 문을 열자.']};
const fresh=(job='warrior')=>syncSkills({job,v:2,difficulty:1,respawn:{},at:7,seconds:0,gold:0,lv:1,xp:0,points:1,spells:{},hot:[],gear:['sword','armor',null],owned:['sword','armor'],plus:{},items:{potion:4,ether:2,herb:0,shard:0,medal:0},kills:{},boxes:{},done:{},visited:{},contracts:{},drops:{},runes:{},loop:0,fruit:0});
const wears=k=>save.gear.includes(k),lvl=()=>save.lv,bonus=k=>save.plus[k]||0;
const power=k=>gears[k][2]+bonus(k)*(gears[k][1]===0?3:2),atk=()=>round((10+2*(lvl()-1)+power(save.gear[0]))*(p?.fury>0?1.3+p.furyRank*.05:1)),armor=()=>power(save.gear[1]),crit=()=>5+(wears('katana')?12:wears('sundering')?15:0)+(wears('crown')?18:0)+(p?.focus>0?10+3*save.spells.focus:0);
const life=()=>jobStats[save.job].hp+(lvl()-1)*jobStats[save.job].growth+(wears('amulet')?40:0)+(wears('mail')?25:0)+save.fruit*10,mana=()=>isMage()?94+lvl()*3:100,need=()=>80+lvl()*16;
const count=i=>Object.keys(save.kills).filter(k=>k.startsWith(i+':')).length;
const saveKey=(j='warrior')=>j==='warrior'?SAVE:SAVE+'-'+j;
function load(job='warrior'){
 try{let s=JSON.parse(localStorage.getItem(saveKey(job)));if(s?.v===2&&Number.isInteger(s.at)&&s.at>=0&&s.at<=54)return adaptSave(s,job);
 if(job!=='warrior')return fresh(job);
 let old=JSON.parse(localStorage.getItem('emberwood-story-v1'));if(old?.slain){
 let n=fresh();n.seconds=old.seconds||0;n.fruit=old.spring?1:0;
 for(let id of old.slain)if(id.startsWith('0-'))n.kills['7:'+id[2]]=true;
 if(old.chests?.includes(0)){n.owned.push('sabre');n.gear[0]='sabre';n.boxes['7:0']=true}
 if(old.chests?.includes(1)){n.owned.push('robe');n.gear[1]='robe'}
 if(Object.keys(n.kills).length===3){n.done[7]=true;n.lv=2;n.points=2}
 if(old.area>0){n.done[7]=true;n.lv=3;n.at=4;n.points=3;n.visited[7]=true}
 if(n.owned.length>2||old.area>0||old.spring||old.slain.length)n.legacy=1;
 return syncSkills(n)}
 }catch{}
 return fresh(job)
}
function persist(){
 if(!save||loading||!ready)return;
 save.at=area;save.seconds=floor(elapsed);
 try{localStorage.setItem(saveKey(save.job),JSON.stringify(save));writeOK=true}catch{writeOK=false;if(!missedSave){msg('저장 공간을 사용할 수 없습니다.',4);missedSave=true}}
}
function earn(x,g){
 save.gold+=g;if(atSummit(save))return;save.xp+=x;
 while(save.xp>=need()){save.xp-=need();save.lv++;save.points++;syncSkills(save);p.hp=min(life(),p.hp+round(life()*.24));p.mp=min(mana(),p.mp+35);fx('level');const k=currentSkills().find(k=>skills[k][4]===lvl());
 if(k){p.learn=skills[k][0]+' 습득'+(save.hot.includes(k)?' · '+(touch?'바로 사용 가능':skillKeys[save.hot.indexOf(k)]):' · 스킬 메뉴에서 장착');p.learnTime=4;if(k==='hong'){p.learn='최고 레벨 달성 · 홍이장군 습득 · X';p.learnTime=6;fx('hong')}}
 msg('레벨 '+lvl()+' 달성 · 스킬 포인트 +1');burst(p.x,p.y-35,'#66fff3',24)}
}
function give(k,n=1){
 if(gears[k]){if(save.owned.includes(k)){save.items.shard+=3;return '별빛 광석 ×3'}
 save.owned.push(k);let j=gears[k][1];if(!save.gear[j]||power(k)>power(save.gear[j])){save.gear[j]=k;return gearName(k)+' 장착'}return gearName(k)+' 획득'}
 save.items[k]+=n;return itemInfo[k][0]+' ×'+n
}
function msg(s,len=2.3){$('notice').textContent=s;toast=len}
const base=()=>zone*9,localId=n=>base()+n;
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
function locked(i,dir){
 if(i===54)return false;
 const b=floor(i/9)*9;
 return dir==='N'&&((i===7||i%9===1)&&!save.done[i]||i%9===4&&!(save.done[b]&&save.done[b+2]))
}
function destRoute(from,to){
 let queue=[[from,null]],seen=new Set([from]);
 for(let [a,first] of queue){if(a===to)return first;for(let [d,i] of Object.entries(paths(a)))if(!seen.has(i)&&!locked(a,d)){queue.push([i,first||d]);seen.add(i)}}
}
function clue(){
 if((save.misses?.[area]||0)>=2)return '별의 순서  '+runeOrder().join(' · ');
 return ['별이 적은 것부터 켜기','별이 많은 것부터 켜기','둘과 하나, 그다음은 오름차순','네 별에서 한 별까지 거꾸로','홀수 먼저, 짝수 나중 · 작은 별부터','셋, 하나, 넷, 둘, 마지막은 다섯'][zone]
}
function runeOrder(){
 return [[1,2,3],[3,2,1],[2,1,3,4],[4,3,2,1],[1,3,2,4],[3,1,4,2,5]][zone]
}
let focusTarget=null;
function objective(){
 let s='',to=null;focusTarget=null;
 if(area===54)s=save.done[54]?'숲의 빛을 되찾았다':'가시왕 처치';
 else if(area===7&&!save.done[7])s='새싹 슬라임 처치  '+count(7)+' / 3';
 else if(slot===0&&!save.done[area])s='필드 보스 처치';
 else if(slot===1&&!save.done[area])s='수호자의 문장 회수';
 else if(slot===2&&!save.done[area]){
 if(foes.some(e=>e.hp>0))s='비석의 파수꾼 처치  '+count(area)+' / '+(6+zone);
 else{s=clue()+'  ('+(save.runes[area]||0)+'/'+runeOrder().length+')';focusTarget=zone===0?props.find(o=>o.type==='rune'&&o.n===runeOrder()[save.runes[area]||0]):null}
 }
 else if([6,8].includes(slot)&&!save.done[area])s=slot===6?'현상 수배 · 정예 사냥':'시련의 무리 격파  '+count(area)+' / '+(9+zone*2);
 else if(save.done[54])s='자유 탐험 · 미완료 의뢰 찾기';
 else {
 if(save.done[base()+1])to=zone===5?54:base()+16;
 else if(area===7||slot===7)to=base()+4;
 else if(!save.done[base()]&&!save.done[base()+2]&&slot===4)s='서쪽 필드 보스 · 동쪽 비석';
 else if(!save.done[base()+2]&&(slot===5||save.done[base()]))to=base()+2;
 else if(!save.done[base()])to=base();
 else to=base()+1;
 if(to!=null){let d=destRoute(area,to);if(d){focusTarget=exits.find(o=>o.d===d);s=cardinal[d]+'쪽 · '+names(to)+' 이동'}else s='다음 봉인 찾기'}
 }
 return s
}
function regionPhoto(i){return i===7?'glade':i===54?'abyss':i%9===1?['ruins','sand','maple','ice','lava','ruins'][floor(i/9)]:null}
async function imageFor(name){
 if(location.protocol==='file:'){
  const image=new Image(),bridge=window.webkit?.messageHandlers?.texture;
  if(bridge){
   try{image.src=await bridge.postMessage(name);await image.decode();return image}catch{}
  }
  image.src='./'+name+'.webp';await image.decode();return image
 }
 const response=await fetch('./'+name+'.webp',{cache:'force-cache'});if(!response.ok)throw Error('area');
 const blob=await response.blob();
 if(typeof createImageBitmap==='function'){try{return await createImageBitmap(blob)}catch{}}
 const url=URL.createObjectURL(blob),image=new Image();try{image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
}
function dispose(){
 if(bg){if(bg.close)bg.close();else bg.removeAttribute('src');bg=null}
 pendingEpisode=false;returns=[];land.release();if(radarBase){radarBase.width=radarBase.height=1;radarBase=null}hazards=[];rocks=[];near=null;$('prompt').innerHTML='';$('slash').classList.remove('usable');foes=[];props=[];shots=[];particles=[];labels=[];effects=[];exits=[];boss=near=focusTarget=null
}
let battleMusic=0;
function areaMusic(){return area===54?(boss?9:1):boss?2:slot===4?8:battleMusic>0?11:[0,3,4,5,6,7][zone]}
function scoreCombat(dt){
 if(!field||boss||slot===4)return;
 const previous=battleMusic;
 if(lastCombat>0)battleMusic=3.2;
 else battleMusic=max(0,battleMusic-dt);
 if(!!previous!==!!battleMusic)sounds.setArea(areaMusic())
}
async function enter(i,how='walk'){
 if(loading)return;loading=true;resetInput();mode='';$('veil').hidden=true;$('dialog').innerHTML='';
 $('loading').hidden=false;$('loading').innerHTML='<i></i><span>'+names(i)+'</span>';
 let from=area,old=p;ready=false;dispose();area=i;zone=min(5,floor(i/9));slot=i===54?9:i%9;
 field=!regionPhoto(i);W=field?(slot===4?2840:3400+area%3*280):1672;H=field?(slot===4?1780:2010+area%4*100):941;
 let mx=W/2,my=H/2;spawnZones=[];
 try{
 if(!field)bg=await imageFor(regionPhoto(i));
 for(let [d,to] of Object.entries(paths(i))){
 let x=d==='W'?135:d==='E'?W-135:field?mx:d==='N'?850:835,y=d==='N'?(field?222:250):d==='S'?(field?H-200:855):my;
 let g={x,y,type:'gate',d,to};exits.push(g);props.push(g)
 }
 let back=how==='walk'&&exits.find(e=>e.to===from);
 let x=back?back.x+(back.d==='W'?150:back.d==='E'?-150:0):mx;
 let y=back?back.y+(back.d==='N'?154:back.d==='S'?-154:0):field?my+335:710;
 if(i===7&&!back){x=815;y=570}
 if(field&&!back&&slot===4)y=my+195;
 p={x,y,dir:back?.d==='N'||!back&&i===7?PI/2:-PI/2,hp:life(),mp:isMage()||isSummoner()?mana():55,stam:100,roll:0,cd:0,sw:0,inv:0,hurt:0,vx:0,vy:0,walk:false,combo:0,chain:0,hit:new Set(),timers:{},pot:0};
 if(old&&['walk','warp'].includes(how)){p.hp=clamp(old.hp,1,life());p.mp=clamp(old.mp,0,mana());p.timers=old.timers;p.pot=old.pot;
  if(isSummoner()){
   p.pactWard=old.pactWard;p.pactHunt=old.pactHunt;
   p.spiritSeq=old.spiritSeq;
   p.spirits=(old.spirits||[]).filter(bond.living).map(a=>{
    const {dx,dy}=bond.offset(a);return {...a,x:x+dx,y:y+dy,attack:0}
   })
  }
 }
 if(field)populateField(mx,my);else populateArena();wakeWave();
 if(field){
 let safe=[{x:mx,y:my+335,r:130},{x:mx,y:my,r:295},...spawnZones,...props.filter(o=>o.type!=='drop').map(o=>({x:o.x,y:o.y,r:125}))];
 rocks=land.init(zone,area*9277+113,W,H,exits,safe,slot)||[]
 }
 }catch(e){
 console.error(e);loading=false;$('loading').innerHTML='<span>지역을 불러오지 못했습니다</span><button>다시 시도</button>'; $('loading').querySelector('button').onclick=()=>enter(i,'retry');return
 }
 battleMusic=stageTime=lock=lastCombat=activeTime=0;camX=null;shake=toast=winTimer=stop=0;fade=.32;save.visited[i]=true;loading=false;ready=true;
 if(field)makeRadar();sounds.setArea(areaMusic());sounds.pause(false);$('loading').hidden=true;
 if(how==='boot'&&save.legacy){msg('이전 모험의 기록을 이어받았습니다.',4);delete save.legacy}
 if(how==='boot'&&!writeOK)msg('저장할 수 없는 브라우저입니다.');
 if(how==='retry')save.items.potion=max(2,save.items.potion);
 if(save.refunded){p.learn='전사 기술 적용 · 기존 강화 포인트 반환';p.learnTime=5;delete save.refunded}
 resize();contextual();updateHud();persist();render();storyCheck()
}
function rngFor(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
function chest(x,y,k=0){props.push({x,y,type:'chest',id:area+':'+k})}
function populateArena(){
 if(area===7){
 spawn('slime',portrait?661:531,406,0);spawn('slime',portrait?986:1136,528,1);spawn('slime',portrait?441:560,699,2);
 chest(1296,372);if(!save.fruit)props.push({x:52,y:488,type:'fruit'})
 }else if(!save.done[area]){
 let [kind,title]=area===54?['boss','가시왕 모르칸']:dBoss[zone];spawn(kind,838,455,0,area===54?4:3,title);
 }else if(area!==54)chest(1200,525)
}
function populateField(mx,my){
 const rand=rngFor(991+area*37),pool=pools[zone],point=(n,m=0)=>{let a=n*2.4+area*.7,r=.33+.45*rand();return [round(mx+cos(a)*mx*r),round(my+sin(a)*my*r)]};
 if(slot===4){
 props.push({x:mx-240,y:my,type:'merchant'},{x:mx+240,y:my,type:'sage'},{x:mx,y:my,type:'fire'});
 chest(mx+515,my-330)
 }else{
 let num=slot===2?6+zone:slot===8?9+zone*2:slot===0?5+zone:8+zone;
 if(slot===0)spawn(fBoss[zone][0],mx,my,90,2,fBoss[zone][1]);
 if(slot===6)spawn(['spider','mimic','knight','moth','mage','reaper'][zone],mx,my,90,1,'현상 수배범');
 for(let j=0;j<num;j++){
 let [x,y]=point(j);
 if(slot===8){let a=j*2.4;x=mx+cos(a)*440;y=my+sin(a)*395}
 spawn(pool[(j+area)%pool.length],x,y,j,0,'',slot===8?floor(j/4):0)
 }
 if(slot===2){
 let n=runeOrder().length;for(let j=0;j<n;j++){
 let a=(j+zone+1)*T/n-PI/2;props.push({x:mx+cos(a)*362,y:my+sin(a)*300,type:'rune',n:j+1})
 }
 }
 chest(mx+535,my-305);
 if(slot===3||slot===5||slot===7)chest(mx-845,my+475,1);
 for(let j=0;j<4;j++){let [x,y]=point(j+20);props.push({x,y,type:'crate',id:area+':c'+j})}
 }
 for(let o of save.drops[area]||[])props.push(o)
}
function validProp(o){
 return !((o.type==='chest'||o.type==='crate')&&save.boxes[o.id]||o.type==='rune'&&save.done[area])
}
function actionName(o){
 if(o.type==='gate')return locked(area,o.d)?'봉인 조사':names(o.to)+' 이동';
 return {chest:'보물 상자 열기',fruit:'숲의 열매 획득',rune:'비석 점등',fire:'모닥불에서 회복',merchant:'상점',sage:'의뢰 확인',crate:'상자 부수기',drop:itemInfo[o.item]?.[0]+' 줍기'}[o.type]
}
function contextual(){
 let nearest=null,d=Infinity;
 for(let o of props){
 if(!validProp(o))continue;
 let a=dist(p,o);
 if(a<(o.type==='gate'?145:o.type==='drop'?135:116)&&a<d){nearest=o;d=a}
 }
 if(nearest&&foes.some(e=>e.hp>0&&!e.sleep&&dist(e,p)<112+e.r))nearest=null;
 if(near===nearest)return;near=nearest;
 $('prompt').innerHTML=near?(touch?'': '<kbd>J</kbd> ')+actionName(near):'';
 $('slash').classList.toggle('usable',!!near);
}
function usable(o){return o.type==='drop'||o.type==='chest'||o.type==='fruit'||o.type==='crate'}
function interact(o){
 if(!o||mode||loading||!validProp(o))return;waypoint=null;
 switch(o.type){
 case 'gate':
 if(locked(area,o.d)){msg(slot===4?'서북쪽 보스와 동북쪽 비석의 봉인을 풀어야 한다.':'먼저 적을 쓰러뜨리자.');return}
 fx('portal');enter(o.to);return;
 case 'merchant':modal('shop');return;
 case 'sage':modal('quest');return;
 case 'fire':p.hp=life();p.mp=mana();save.items.potion=max(save.items.potion,3);fx('heal');msg('체력과 '+resource()+' 회복 · 붉은 물약 최소 3개 보급');break;
 case 'fruit':save.fruit=1;p.hp=life();props=props.filter(a=>a!==o);fx('level');msg('숲의 열매 · 최대 체력 +10');break;
 case 'drop':
 let drops=props.filter(a=>a.type==='drop'&&dist(a,p)<145);
 save.drops[area]=(save.drops[area]||[]).filter(a=>!drops.includes(a));props=props.filter(a=>!drops.includes(a));
 msg(drops.map(a=>give(a.item)).join('  '));fx('pickup');break;
 case 'crate':
 save.boxes[o.id]=true;save.gold+=6+zone*3;msg(give('herb')+' · '+(6+zone*3)+' G');fx('hit');break;
 case 'chest':{
 if([0,2,6,8].includes(slot)&&!save.done[area]){msg('이곳의 목표를 완료하면 상자가 열린다.');return}
 save.boxes[o.id]=true;fx('chest');
 let reward=area===7?'sabre':slot===6?['feather','boots','ring','amulet','crown','sundering'][zone]:slot===0?['cloak','mail','frostblade','shield','robe','crown'][zone]:slot===1?['katana','amulet','shield','flameblade','sundering','robe'][zone]:slot===8?'shard':o.id.endsWith(':1')?'ether':'potion';
 let g=28+zone*9;earn(15,g);let prize=give(reward,gears[reward]?1:slot===8?6:2);msg(prize+' · '+g+' G'+(area===7?' · 세 번째 공격 강화':''),3);break
 }
 case 'rune':{
 if(foes.some(e=>e.hp>0)){msg('파수꾼을 모두 쓰러뜨려야 한다.');return}
 let seq=runeOrder(),n=save.runes[area]||0;
 if(seq[n]===o.n){save.runes[area]=++n;fx('switch');if(n===seq.length){save.done[area]=true;earn(100+zone*25,80);fx('portal');msg('별의 봉인 해제 · 동쪽 열쇠 획득')}}
 else {save.runes[area]=0;save.misses??={};save.misses[area]=(save.misses[area]||0)+1;msg('순서가 어긋났다. 처음부터 다시 켜자.');fx('hurt')}
 break
 }}
 burst(o.x,o.y-32,'#ffdc78',19);near=null;$('slash').classList.remove('usable');contextual();updateHud();persist()
}
const bounds=[
 [[20,452],[266,452],[223,338],[262,272],[455,284],[728,333],[778,328],[800,222],[902,222],[928,329],[1030,318],[1380,273],[1450,315],[1420,372],[1496,418],[1437,580],[1460,708],[1345,761],[1150,764],[992,852],[927,894],[710,894],[650,842],[503,773],[351,766],[219,653],[258,514],[20,514]],
 [[153,361],[296,304],[728,330],[777,332],[803,222],[900,222],[930,329],[1380,309],[1500,361],[1491,748],[1330,816],[930,835],[902,898],[772,898],[744,837],[274,805],[166,735]],
 [[220,313],[1436,313],[1530,772],[1372,805],[939,827],[905,895],[771,895],[739,827],[244,807],[146,746]]
];
function allowed(x,y){
 if(field)return x>=100&&y>=100&&x<=W-100&&y<=H-100&&!rocks.some(a=>abs(a.x-x)<a.r+17&&abs(a.y-y)<a.r+17&&(a.x-x)**2+(a.y-y)**2<(a.r+17)**2);
 let ok=false,b=bounds[area===7?0:area===54?2:1];for(let i=0,j=b.length-1;i<b.length;j=i++){
 let [ax,ay]=b[i],[bx,by]=b[j];if((ay>y)!=(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)ok=!ok
 }return ok
}
function move(o,dx,dy){
 if(allowed(o.x+dx,o.y))o.x+=dx;
 if(allowed(o.x,o.y+dy))o.y+=dy;
}
