// All mutable expedition state lives in a JSON snapshot. Player IDs never stand
// in for authority here: the caller maps authenticated members to input slots.
const raid=(()=>{
  const {min,max,abs,round,cos,sin,atan2,hypot,PI}=Math;
  const clamp=(v,lo,hi)=>max(lo,min(v,hi));
  const num=(v,lo,hi)=>clamp(Number(v)||0,lo,hi);
  const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>atan2(b.y-a.y,b.x-a.x);
  const raidBounds={left:220,right:1450,top:305,bottom:780};
  const courtBounds={left:100,right:1572,top:220,bottom:870};
  const bounds=s=>!s.campaign?raidBounds:s.field?
    {left:100,right:s.width-100,top:100,bottom:s.height-100}:courtBounds;
  const levels=[1,6,10,14,18,22,26];
  const types=[
    'wolf slime archer bat spider','crab moth archer slime mimic','wolf spider mage knight moth',
    'golem wisp bat mage guard','knight mage wisp crab guard','reaper mimic knight golem moth',
    'reaper wisp mage knight guard'
  ].map(k=>k.split(' '));
  const field=[
    ['wolf','은빛 송곳니 루칸'],['crab','암초왕 카르크'],['spider','홍실의 아라네'],['golem','빙벽의 우르'],
    ['wyrm','잿불비늘 이그나'],['reaper','밤의 사냥꾼 베일'],['titan','망각의 거신 발칸']
  ];
  const final=[
    ['knight','녹슨 기사 오르딘'],['queen','파도의 여왕 세라'],['reaper','단풍지기 렌'],['wyrm','빙룡 니베르'],
    ['titan','용광의 거신 발칸'],['queen','월식의 마녀 루네'],['boss','가시왕 모르칸']
  ];
  // Health multiplier, speed, collision radius, attack rotation.
  const monsters={
    slime:[.86,110,24,'dash smash'],bat:[.82,194,24,'dash dash smash'],wolf:[1.14,183,32,'dash smash dash'],
    archer:[.91,128,26,'shot fan shot'],mage:[.93,104,27,'meteor shot fan'],moth:[.9,147,25,'fan dash shot'],
    spider:[1,149,30,'web dash smash'],wisp:[.83,170,20,'burst dash'],crab:[1.19,107,31,'smash dash'],
    mimic:[1.28,144,28,'dash smash'],guard:[1.35,100,31,'smash dash'],knight:[1.25,129,31,'dash smash'],
    golem:[1.44,91,36,'smash meteor dash'],wyrm:[1,155,42,'fan dash meteor burst'],reaper:[1.22,164,37,'dash burst meteor'],
    queen:[1,156,36,'meteor fan burst dash'],titan:[1,118,45,'smash meteor burst dash'],boss:[1,177,56,'dash meteor fan smash burst']
  };
  const rotations={
    wolf:'dash smash dash fan',crab:'smash burst dash meteor',spider:'web dash burst meteor',
    golem:'meteor smash dash burst',knight:'dash smash fan meteor',reaper:'dash meteor burst dash fan'
  };
  for(const k in monsters){
    const v=monsters[k];
    v[4]=(rotations[k]||v[3]).split(' ');
    v[3]=v[3].split(' ');
  }
  // Class base HP, attack interval and [skill, resource cost, cooldown, unlock level].
  const jobs={
    warrior:[174,.34,['spin',22,4,2],['rush',16,3.8,4],['parry',14,5,7],['quake',29,7,10],['roar',26,14,14],['execution',38,8,18]],
    mage:[135,.435,['nova',22,5.5,1],['bolt',24,4.5,2],['dash',18,3.8,5],['bloom',32,14,9],['inferno',36,8,13],['comet',48,11,18]],
    archer:[145,.34,['volley',17,3.8,2],['pierce',20,5,4],['retreat',16,5,7],['snare',24,7,10],['focus',24,13,14],['rain',38,10,18]],
    rogue:[150,.255,['flurry',16,3,2],['ambush',19,4.5,4],['venom',21,10,7],['shuriken',26,7,10],['evasion',20,12,14],['finisher',35,8,18]],
    summoner:[140,.4,...bond.skills],
    guardian:[199,.395,['bash',16,4,2],['brace',18,10,4],['tackle',20,5,7],['rally',28,15,10],['deflect',20,6,14],['judgment',36,9,18]]
  };
  const abilities={};
  for(const job in jobs)for(const [key,cost,cd,lv] of jobs[job].slice(2))abilities[key]={job,cost,cd,lv};
  // The X key needs its own wire name: input.x is the movement axis.
  const skillKeys=['q','r','e','skillX'];
  function expandPair(hero){
    // Old room snapshots retain their first two bindings, ranks and cooldowns.
    if(hero.hot.length!==2)return;
    for(const [key,,,level] of jobs[hero.job].slice(2)){
      if(hero.hot.includes(key))continue;
      hero.hot.push(key);
      hero.ranks.push(hero.lv>=level?1:0);
      if(hero.timers)hero.timers.push(0);
      if(hero.hot.length===skillKeys.length)break
    }
  }
  function player(info,slot,size,zone){
    const job=Object.hasOwn(jobs,info.job)?info.job:'warrior';
    const lv=round(num(info.lv,1,100));
    const power=round(num(info.power,8+lv*2,8+lv*2+50)),armor=round(num(info.armor,0,30));
    const hot=skillKeys.map(()=>null),ranks=skillKeys.map(()=>0);
    for(let i=0;i<skillKeys.length;i++){
      const k=info.hot?.[i],ability=abilities[k];
      if(ability?.job!==job||hot.includes(k))continue;
      hot[i]=k;
      if(lv>=ability.lv)ranks[i]=round(num(info.ranks?.[i],0,5));
    }
    // Soft-sync both directions while preserving a benefit from level and gear.
    const sync=clamp(lv-levels[zone],-8,10);
    const atk=10*(1+sync*.014+min(.21,(power-8-lv*2)*.005));
    const hp=round(jobs[job][0]*(1+sync*.012+armor*.006));
    const mp=job==='mage'?min(155,98+lv*2):100;
    return {id:info.id,slot,name:String(info.name||'').slice(0,24),job,hot,ranks,lv,power,armor,atk,
      x:478+slot%2*98,y:543+(slot-(size-1)/2)*90,hp,max:hp,mp,maxMp:mp,stam:100,
      dir:0,walk:false,sw:0,roll:0,hurt:0,inv:0,spin:0,guard:0,buff:0,combo:1,chain:0,
      cd:0,lock:0,pendingSkill:null,snare:0,parry:0,shield:0,timers:skillKeys.map(()=>0),pot:0,potions:4,revive:0,damage:0};
  }
  function start(players,zone){
    zone=round(num(zone,0,6));
    const group=players.slice(0,5);
    const s={zone,time:0,wave:1,phase:'fight',players:group.map((p,i)=>player(p,i,group.length,zone)),
      foes:[],shots:[],effects:[],kills:0,rest:0,serial:0};
    spawnWave(s);
    return s
  }
  function solid(s,x,y,pad){
    if(!s.campaign||!s.field||!s.rocks)return false;
    for(const q of s.rocks){
      const r=q.r+pad,dx=q.x-x,dy=q.y-y;
      if(abs(dx)<r&&abs(dy)<r&&dx*dx+dy*dy<r*r)return true
    }
    return false
  }
  // Ray against the shared field blockers. Return the nearest one so enemies
  // choose a tangent to it rather than pushing into a tree indefinitely.
  function obstacle(s,a,b,pad=0){
    if(!s.campaign||!s.field||!s.rocks)return null;
    const dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy;
    let first=null,best=l2;
    for(const q of s.rocks){
      const x=q.x-a.x,y=q.y-a.y,dot=x*dx+y*dy;
      if(dot<=0||dot>=best)continue;
      if((x*dy-y*dx)**2<(q.r+pad)**2*l2){first=q;best=dot}
    }
    return first
  }
  function move(s,o,x,y){
    const {left,right,top,bottom}=bounds(s);
    if(!s.campaign||!s.field||!s.rocks?.length){
      o.x=clamp(o.x+x,left,right);o.y=clamp(o.y+y,top,bottom);return
    }
    // Subdivide displacement from charge, knockback and ambush too.
    const parts=max(1,Math.ceil(max(abs(x),abs(y))/14));
    for(let j=0;j<parts;j++){
      const nx=clamp(o.x+x/parts,left,right),ny=clamp(o.y+y/parts,top,bottom);
      if(!solid(s,nx,o.y,17))o.x=nx;
      if(!solid(s,o.x,ny,17))o.y=ny
    }
  }
  function spawn(s,kind,x,y,big=0,title=''){
    const n=s.players.length,id=++s.serial;
    const [mult,speed,r]=monsters[kind];
    const mobHealth=s.campaign?(s.area===7?78:104)*mult*(.45+.285*n):
      (s.wave===2?142:s.wave===1?114:91)*mult*(.78+.103*n);
    const bossHealth=(s.campaign?[0,455,1040,1590,2500][big]:
      big===2?1150:big===3?1730:2120)*n;
    const hp=round((big?bossHealth:mobHealth)*(1+s.zone*.09));
    const seed=(id*2.39996)%(PI*2);
    const e={id,kind,x,y,big,title,hp,max:hp,partySize:n,seed,dir:x>(s.width||1670)/2?PI:0,r:big?(big===4?66:51):r,
      level:levels[s.zone]+(s.zone<6?s.wave:0),state:'walk',age:0,duration:1,pattern:'',range:0,
      speed:(big?max(135,speed):speed)*(1+s.zone*.024),wait:.65+id%5*.14,flash:0,frozen:0,
      angry:false,turn:big?0:id%2,reinforced:0};
    if(s.campaign){
      e.awake=!s.field;
      const tier=s.area%9;
      e.level=s.area===7?1:s.area===54?26:levels[s.zone]+(big===3?(s.zone?3:4):
        big===2?(s.zone?2:3):tier===8?3:tier===7?0:tier===2||tier===6?2:1)
    }
    s.foes.push(e);
    return e
  }
  function spawnWave(s){
    const n=s.players.length,pool=types[s.zone],w=s.wave;
    let avg=0;
    for(const p of s.players)avg+=p.x/n;
    // Spawn new groups across the arena, clear of the party's current position.
    const edge=avg<835?1325:345,sign=avg<835?-1:1;
    if(w>=3){
      const [kind,title]=(w===3?field:final)[s.zone];
      spawn(s,kind,edge+sign*75,535,w===3?2:s.zone===6?4:3,title);
      return
    }
    const total=n+(w===1?3:5);
    for(let i=0;i<total;i++){
      const row=i%5,col=Math.floor(i/5),index=(i+(w-1)*3)%pool.length;
      const y=350+row*94+col*23;
      const x=edge+sign*(abs(row-2)*40+col*153);
      spawn(s,pool[index],x,y);
    }
  }
  function nearest(s,o,radius){
    let best=null;
    for(const e of s.foes){
      if(e.hp<=0)continue;
      const d=distance(o,e);
      if(d<radius&&!obstacle(s,o,e)){best=e;radius=d}
    }
    return best
  }
  // Visual effects are disposable. A pending delayed attack uses its own damage field.
  function pulse(s,o,size,col,kind='ring',dur=.36,end=null){
    const v={x:o.x,y:o.y,size,col,kind,dur,life:dur};
    if(end){v.x2=end.x;v.y2=end.y-40;v.y-=40}
    // Leave space for all delayed strikes even during a burst of visual effects.
    if(s.effects.length>=45){
      const index=s.effects.findIndex(o=>!o.damage);
      if(index===-1)return v;
      s.effects.splice(index,1)
    }
    s.effects.push(v);
    return v
  }
  function hit(s,p,e,amount,stun=0){
    if(e.hp<=0)return;
    const damage=round(amount);
    p.damage+=min(damage,e.hp);
    e.hp=max(0,e.hp-damage);
    if(s.campaign)e.awake=true;
    e.flash=.13;
    if(stun>0)e.frozen=max(e.frozen,e.big?.2:stun);
    if(e.hp===0){
      s.kills++;
      pulse(s,e,e.big?184:69,e.big?'#ffd07d':'#ba88fa','nova',.44)
    }
  }
  function circleHit(s,p,origin,r,amount,stun=0,execute=false){
    for(const e of s.foes){
      if(distance(origin,e)<=r+e.r&&!obstacle(s,origin,e))hit(s,p,e,execute&&e.hp<=e.max*.35?2*amount:amount,stun)
    }
  }
  function heal(s,p,fraction){
    if(p.hp<=0)return;
    p.hp=min(p.max,p.hp+round(fraction*p.max));
    pulse(s,p,105,'#62ffbc','bloom',.54)
  }
  function hurt(s,p,damage,web=false){
    if(p.hp<=0||p.inv>0||p.roll>0)return;
    if(p.parry>0){
      p.parry=0;p.guard=p.shield;p.inv=.46;p.mp=min(p.maxMp,p.mp+20);
      circleHit(s,p,p,198,p.counter,.55);
      pulse(s,p,205,'#ffd480','spin');
      return
    }
    const reduction=(p.shield>0||p.pactWard>0)?.55:p.job==='warrior'&&p.buff>0?.8:1;
    p.hp=max(0,p.hp-round(damage*reduction));
    p.hurt=.24;p.inv=.65;
    if(web)p.snare=1.25;
    if(!p.hp){
      if(p.job==='summoner'){p.spirits=[];p.pactWard=p.pactHunt=0}
      p.pendingSkill=null;p.walk=false;p.roll=p.spin=p.sw=p.guard=p.shield=p.buff=p.parry=p.inv=0;
      pulse(s,p,107,'#fc6878');
    }
  }
  function missile(s,p,a,target,damage,charged=false,spread=false){
    if(s.shots.length>=86)return;
    const arrow=p.job==='archer',speed=arrow?930:charged?785:705;
    s.shots.push({id:++s.serial,x:p.x,y:p.y,a,speed,life:(spread?775:660)/speed,
      owner:p.slot,track:arrow?0:target?.id||0,damage,charged,friendly:true,arrow,talisman:p.job==='summoner'||undefined,web:false})
  }
  const strength=p=>p.atk*(p.job==='warrior'&&p.buff>0?p.fury:1);
  function basic(s,p){
    const mage=p.job==='mage',bow=p.job==='archer',ranged=mage||bow||p.job==='summoner';
    const e=nearest(s,p,ranged?615:206);
    if(e)p.dir=angle(p,e);
    p.combo=p.chain>0?p.combo%3+1:1;p.chain=.92;p.sw=.25;
    const third=p.combo===3,focus=bow&&p.buff>0;
    p.cd=focus?.255:jobs[p.job][1];
    const atk=strength(p);
    if(ranged){
      const d=mage?(third?1.76:1.23):(third?1.32:.93);
      missile(s,p,p.dir,e,atk*d*(focus&&((p.count=(p.count||0)+1)%p.crit===0)?1.65:1),third)
    }else{
      const rogue=p.job==='rogue',tank=p.job==='guardian';
      const reach=rogue?84:tank?106:100;
      const d=atk*(rogue?.78:tank?1.08:1)*(third?1.78:1)*(rogue&&p.buff>0?1.25:1);
      let landed=false;
      for(const m of s.foes){
        if(m.hp<=0)continue;
        const dist=distance(p,m);
        if(dist<=reach+m.r&&(dist<56||cos(angle(p,m)-p.dir)>-.16)&&!obstacle(s,p,m)){hit(s,p,m,d);landed=true}
      }
      if(landed)p.mp=min(p.maxMp,p.mp+6)
    }
  }
  function lineHit(s,p,a,reach,amount,width,stun=0){
    const dx=cos(a),dy=sin(a);
    for(const e of s.foes){
      const u=clamp(dx*(e.x-p.x)+dy*(e.y-p.y),0,reach);
      if(hypot(p.x+dx*u-e.x,p.y+dy*u-e.y)<=e.r+width&&!obstacle(s,p,e))hit(s,p,e,amount,stun)
    }
  }
  function cast(s,p,i){
    const k=p.hot[i],lv=p.ranks[i],skill=abilities[k];
    if(!lv||skill?.job!==p.job||p.lv<skill.lv||p.timers[i]>0||p.mp<skill.cost)return;
    // A press is present only in the first simulation step of a network update.
    const wait=max(p.roll,p.lock,p.spin);
    if(wait>0){
      if(wait<=.3)p.pendingSkill={i,until:s.time+.35};
      return
    }
    p.pendingSkill=null;
    const target=nearest(s,p,650);
    if(!target&&['comet','bolt','inferno','volley','rain','snare','retreat','pierce'].includes(k))return;
    if(k==='ambush'&&(!target||distance(p,target)>300))return;
    if(k==='finisher'&&(!target||distance(p,target)>158+target.r))return;
    if(k==='shuriken'&&(!target||distance(p,target)>420))return;
    if(k==='bloom'&&!s.players.some(o=>o.hp>0&&o.hp<o.max))return;
    if(p.job==='summoner'&&!bond.canCast(p,k))return;
    p.timers[i]=skill.cd;p.mp-=skill.cost;p.lock=.3;
    if(p.job==='summoner'){
      bond.cast(p,k,lv);
      if(k==='pactMend'){
        for(const ally of s.players)if(distance(p,ally)<=360)heal(s,ally,.14+.025*lv);
      }
      pulse(s,p,k==='hong'?202:109,k==='hong'?'#ff6555':'#77ecd3','ring',.45);
      return
    }
    const d=strength(p)*(1.56+.44*lv);
    const a=target?angle(p,target):p.dir;
    p.dir=a;
    switch(k){
      case 'spin':case 'flurry':{
        const rogue=k==='flurry';
        p.spin=rogue?.42:1;p.spinHits=0;p.spinPower=d*(rogue?.6:.54);
        p.sw=0;p.cd=p.spin;p.inv=max(p.inv,.15);
        break
      }
      case 'rush':case 'dash':case 'tackle':{
        const length=k==='tackle'?250:300;
        const from={x:p.x,y:p.y};
        lineHit(s,p,a,length,d*(k==='rush'?1.67:k==='dash'?1.22:1.45),64,k==='tackle'?.6:0);
        move(s,p,length*cos(a),length*sin(a));
        p.inv=max(p.inv,.38);
        pulse(s,from,64,k==='dash'?'#ce8aff':'#ffb463','dash',.34,p);
        break
      }
      case 'parry':case 'deflect':
        p.guard=p.parry=(k==='parry'?.5:.65)+lv*.06;
        p.counter=d*(k==='parry'?2.25:2.45);
        pulse(s,p,90,'#ffe2a3');break;
      case 'roar':
        p.buff=5;p.fury=1.3+.05*lv;
        pulse(s,p,175,'#ff9b4e');break;
      case 'execution':
        p.sw=.25;p.cd=.4;
        circleHit(s,p,p,168,2.25*d,0,true);
        pulse(s,p,170,'#ff9c53','spin');break;
      case 'quake':
        circleHit(s,p,p,248,d*1.7,.78+.08*lv);
        pulse(s,p,248,'#ffca7b');break;
      case 'nova':
        circleHit(s,p,p,330,d*1.04,1.28+.16*lv);
        pulse(s,p,330,'#75dcff','nova');break;
      case 'bolt':{
        let o=p;
        const struck=[];
        for(let j=0;j<lv+3;j++){
          let best=null,dist=j?390:650;
          for(const e of s.foes){
            if(e.hp<=0||struck.includes(e))continue;
            const reach=distance(o,e);
            if(reach<dist&&!obstacle(s,o,e)){best=e;dist=reach}
          }
          if(!best)break;
          pulse(s,o,24,'#ffeb76','bolt',.35,best);
          hit(s,p,best,d*1.45);
          struck.push(best);o=best
        }
        break
      }
      case 'bloom':case 'rally':
        for(const ally of s.players){
          if(ally.hp<=0)continue;
          if(k==='rally'){
            heal(s,ally,.12+.03*lv);
            ally.stam=min(100,ally.stam+50)
          }else{
            heal(s,ally,.17+.055*lv);
            ally.inv=max(.5,ally.inv)
          }
        }
        break;
      case 'inferno':case 'rain':{
        const targets=s.foes.filter(e=>e.hp>0&&distance(p,e)<650&&!obstacle(s,p,e)),rain=k==='rain';
        for(let j=0;j<3;j++){
          const o=rain?target:targets[j]||target;
          const effect=pulse(s,o,rain?202:158,rain?'#89f5bf':'#ffb64a',rain?'ring':'inferno',.3+j*.25);
          effect.damage=d*.91;effect.owner=p.slot
        }
        break
      }
      case 'comet':{
        const targets=s.foes.filter(e=>e.hp>0&&distance(p,e)<650&&!obstacle(s,p,e));
        for(let j=0;j<7;j++){
          const aim=targets[j%targets.length];
          missile(s,p,angle(p,aim)+(j-3)*.32,aim,d*.62,true,true)
        }
        break
      }
      case 'volley':
        for(let j=-1;j<=1;j++)missile(s,p,a+j*.22,target,d*.62,true);
        break;
      case 'pierce':
        lineHit(s,p,a,730,d*1.7,25);
        pulse(s,p,22,'#98ff98','bolt',.27,{x:p.x+730*cos(a),y:p.y+730*sin(a)});
        break;
      case 'retreat':
        missile(s,p,a,target,d*1.15,true);
        move(s,p,-160*cos(a),-160*sin(a));p.inv=max(p.inv,.35);
        pulse(s,p,69,'#93ffb4');break;
      case 'snare':
        circleHit(s,p,target,165,d*1.1,1.1+.12*lv);
        pulse(s,target,165,'#8dff92','spin');break;
      case 'focus':
        p.buff=5;p.crit=round(100/(10+3*lv));
        pulse(s,p,96,'#8dff92','nova');break;
      case 'ambush':{
        const from={x:p.x,y:p.y};
        move(s,p,target.x-p.x-(target.r+30)*cos(target.dir),target.y-p.y-(target.r+30)*sin(target.dir));
        p.inv=max(p.inv,.35);p.dir=angle(p,target);p.sw=.25;
        hit(s,p,target,d*1.8);
        pulse(s,from,80,'#de86ff','dash',.34,p);
        break
      }
      case 'venom':
        p.buff=5;pulse(s,p,95,'#bcfa6a','spin');break;
      case 'shuriken':{
        let count=0;
        for(const e of s.foes){
          if(e.hp<=0||distance(p,e)>420||obstacle(s,p,e))continue;
          hit(s,p,e,d*1.36);
          pulse(s,p,18,'#d2acff','bolt',.23,e);
          if(++count>=5)break
        }
        break
      }
      case 'evasion':
        p.stam=100;p.inv=max(p.inv,1+.2*lv);
        pulse(s,p,108,'#c692ff','spin');break;
      case 'finisher':
        hit(s,p,target,d*(target.hp<target.max*.35?5.7:2.85));p.sw=.25;
        pulse(s,target,120,'#ff6e85','spin');break;
      case 'bash':
        circleHit(s,p,p,140,d*1.4,.65+.08*lv);
        for(const e of s.foes)if(!e.big&&distance(e,p)<=140+e.r){
          const ang=angle(p,e);
          move(s,e,50*cos(ang),50*sin(ang))
        }
        pulse(s,p,140,'#91cff7');break;
      case 'brace':
        for(const o of s.players)if(o.hp>0&&distance(p,o)<=260){
          o.shield=max(o.shield,3+.3*lv);
          o.guard=max(o.guard,o.shield);
          pulse(s,o,83,'#83cfff')
        }
        break;
      case 'judgment':
        circleHit(s,p,p,262,d*2.5,1);
        pulse(s,p,262,'#ffda86','nova');break
    }
  }
  const timers=['roll','hurt','inv','chain','sw','guard','buff','cd','lock','snare','parry','shield','pot'];
  function heroTurn(s,p,input,dt){
    for(const k of timers)if(p[k]>0)p[k]=max(0,p[k]-dt);
    for(let i=0;i<p.timers.length;i++)p.timers[i]=max(0,p.timers[i]-dt);
    if(p.hp<=0)return;
    const dx=num(input?.x,-1,1),dy=num(input?.y,-1,1),len=hypot(dx,dy);
    p.walk=len>.03;
    p.mp=min(p.maxMp,p.mp+(p.job==='mage'?7:p.job==='summoner'?3:2.6)*dt);
    if(input?.potion&&!p.pot&&p.potions>0&&p.hp<p.max){p.pot=6;--p.potions;heal(s,p,.32)}
    if(input?.roll&&p.stam>=32&&!p.roll){
      p.stam-=32;p.roll=.26;p.sw=p.spin=p.parry=0;p.cd=.22;
      if(p.walk)p.dir=atan2(dy,dx)
    }
    if(p.roll>0){
      move(s,p,cos(p.dir)*565*dt,sin(p.dir)*565*dt);
    }else{
      p.stam=min(100,p.stam+20*dt);
      if(p.walk&&!p.sw)p.dir=atan2(dy,dx);
      const speed=(p.snare>0?.52:1)*(p.spin?243:p.sw?182:305)*dt/max(1,len);
      if(p.walk&&!input.integrated)move(s,p,dx*speed,dy*speed);
    }
    if(!s.campaign&&s.rest>0)return;
    if(p.pendingSkill&&!p.roll&&!p.lock&&!p.spin){
      const {i,until}=p.pendingSkill;p.pendingSkill=null;
      if(s.time<=until)cast(s,p,i)
    }
    for(let i=0;i<skillKeys.length;i++)if(input?.[skillKeys[i]])cast(s,p,i);
    if(p.roll>0)return;
    if(p.spin>0){
      const rogue=p.job==='rogue',size=rogue?104:178;
      if(p.spinHits<(rogue?3:5)&&(rogue?.42:1)-p.spin>=p.spinHits*(rogue?.14:.2)-.00001){
        p.spinHits++;circleHit(s,p,p,size,p.spinPower);
        pulse(s,p,size,rogue?'#d4a3ff':'#ffc27b','spin',.26)
      }
      p.spin=max(0,p.spin-dt)
    }else if(input?.attack&&!p.cd)basic(s,p)
  }
  function state(e,name,duration=1){
    e.state=name;e.age=0;e.duration=duration;
    if(name==='walk'||name==='stun')e.wolfId=undefined
  }
  function hunt(s,e,pattern){
    // Most enemies converge on nearby threats. Every third boss attack and
    // ranged casts pressure the back row, including players attempting a rescue.
    const backline=pattern==='meteor'||(e.big&&e.turn%3===2)||(!e.big&&e.id%3===1);
    let best=null,score=Infinity;
    for(const p of s.players){
      if(p.hp<=0)continue;
      let cost=distance(e,p);
      if(s.campaign&&s.field&&cost>1180)continue;
      if(backline){
        if(p.slot===(e.turn+e.id)%s.players.length)cost-=310;
        if(p.job==='mage'||p.job==='archer'||p.job==='summoner')cost-=75;
        cost-=85*(1-p.hp/p.max);
      }
      if(p.job==='guardian'&&p.shield>0)cost-=325;
      if(cost<score){best=p;score=cost}
    }
    return best
  }
  function prepare(s,e,p,k,d){
    const boss=!!e.big;
    const dash=k==='dash',smash=k==='smash',burst=k==='burst',meteor=k==='meteor';
    e.pattern=k;e.dir=angle(e,p);
    if(meteor)e.target={x:p.x,y:p.y};else delete e.target;
    if(dash)e.range=min(d+85,boss?482:312);
    else if(smash)e.range=boss?174:113;
    else if(meteor)e.range=boss?150:105;
    else if(burst)e.range=95;
    else e.range=boss?780:660;
    const warn=meteor?1.12:smash?.82:dash?.79:burst?.9:.76;
    state(e,'warn',warn*(e.angry?.85:1)*(1-s.zone*.027));
    e.turn++
  }
  // Wolves can intercept shots and soak area damage. Other companions stay ethereal.
  function hitWolves(s,origin,r,damage,shot=false){
    for(const p of s.players){
      if(p.hp<=0||!p.spirits?.length)continue;
      for(const w of p.spirits){
        if(w.kind!=='wolf'||!bond.living(w))continue;
        const reach=shot?w.r+10:r;
        if(abs(origin.x-w.x)>reach||abs(origin.y-w.y)>reach||distance(origin,w)>reach||obstacle(s,origin,w))continue;
        bond.hurt(w,damage);
        if(shot)return true
      }
    }
    return false
  }
  function enemyAttack(s,e){
    const k=e.pattern,boss=!!e.big;
    const dmg=(boss?(e.big===2?19:23):11)*(1+s.zone*.06)*(e.angry?1.13:1);
    state(e,'attack',k==='dash'?.31:.36);
    e.damage=dmg;
    if(k==='dash')return;
    if(k==='meteor'||k==='smash'||k==='burst'){
      const origin=e.target||e,damage=dmg*(k==='burst'?.86:1.2);
      hitWolves(s,origin,e.range,damage);
      for(const p of s.players)if(distance(p,origin)<=e.range&&!obstacle(s,origin,p))hurt(s,p,damage);
      pulse(s,origin,e.range,k==='meteor'?'#ff5979':'#ff9d74',k==='meteor'?'nova':'ring');
      if(k!=='burst')return
    }
    const count=k==='burst'?(boss?(e.angry?16:12):8):k==='shot'?1:boss?7:3;
    const spacing=k==='burst'?PI*2/count:k==='web'?(boss?.15:.43):boss?.22:.24;
    const speed=(k==='web'?289:k==='shot'?445:boss?375:328)*(1+s.zone*.028);
    for(let i=0;i<count&&s.shots.length<86;i++){
      const a=e.dir+spacing*(i-(count-1)*.5);
      s.shots.push({id:++s.serial,x:e.x,y:e.y,a,speed,life:(boss?863:700)/speed,
        damage:dmg*(k==='burst'?.79:.9),friendly:false,arrow:e.kind==='archer',charged:boss,web:k==='web'})
    }
  }
  function reinforce(s,e){
    const n=s.players.length;
    if(!e.angry&&e.hp<e.max*.4){
      e.angry=true;pulse(s,e,170,'#ff435c','nova',.56)
    }
    const fieldBoss=s.campaign&&e.big===2;
    if(fieldBoss?(e.reinforced||e.hp>e.max*.46):
       (e.big<3||e.hp>e.max*(e.reinforced===0?.64:.29)||e.reinforced>=2))return;
    ++e.reinforced;
    const pool=types[s.zone];
    for(let i=0;i<Math.ceil(n/2);i++){
      let x=(e.x<835?1275:395)+70*(i%2),y=374+163*i;
      if(fieldBoss){
        let valid=false;
        for(let j=0;j<24;j++){
          const a=e.seed+2.4*j+i*2.1;
          x=e.x+345*cos(a);y=e.y+345*sin(a);
          if(x<125||y<125||x>s.width-125||y>s.height-125||solid(s,x,y,42))continue;
          if(s.players.every(o=>distance(o,{x,y})>140)){valid=true;break}
        }
        if(!valid)continue
      }
      const add=spawn(s,pool[(e.reinforced+i*2)%pool.length],x,y);
      if(s.campaign){add.summon=true;add.awake=true}
      pulse(s,add,84,'#d862ff')
    }
  }
  function enemyTurn(s,e,dt){
    if(e.hp<=0)return;
    e.flash=max(0,e.flash-dt);
    // Pick a target before winding up. Telegraphs stay fixed even if a wolf vanishes.
    const wolf=e.state==='walk'?bond.taunt(e,s.players):bond.findWolf(s.players,e.wolfId);
    e.wolfId=wolf?.id;
    if(s.campaign&&s.field){
      const aggro=e.awake?1180:e.big?795:630;
      if(!e.wolfId&&!s.players.some(p=>p.hp>0&&distance(p,e)<=aggro)){
        if(e.awake){e.awake=false;e.wait=.65;delete e.target;state(e,'walk')}
        return
      }
      e.awake=true
    }
    if(e.big){
      // A departing member should not leave the remaining party facing a
      // five-person health bar. Downed players still count as party members.
      if(s.players.length>0&&e.partySize>s.players.length){
        const ratio=s.players.length/e.partySize;
        e.hp=max(1,round(e.hp*ratio));e.max=round(e.max*ratio);
        e.partySize=s.players.length
      }
      reinforce(s,e)
    }
    if(e.frozen>0){e.frozen=max(0,e.frozen-dt);return}
    e.age+=dt;
    if(e.state==='warn'){
      if(e.age>=e.duration)enemyAttack(s,e);
      return
    }
    if(e.state==='attack'){
      if(e.pattern==='dash'){
        const delta=e.range*min(dt,e.duration-e.age+dt)/e.duration;
        move(s,e,delta*cos(e.dir),delta*sin(e.dir));
        if(wolf&&distance(e,wolf)<e.r+wolf.r){
          bond.hurt(wolf,e.damage);
          e.age=e.duration
        }else{
          hitWolves(s,e,e.r+23,e.damage);
          for(const p of s.players)if(distance(e,p)<e.r+23)hurt(s,p,e.damage)
        }
      }
      if(e.age>=e.duration)state(e,'stun',e.big?(e.angry?.27:.46):.63);
      return
    }
    if(e.state==='stun'){
      if(e.age>=e.duration){
        state(e,'walk');
        e.wait=(e.big?(e.angry?.39:.71):1.07+e.id%5*.09)*(1-s.zone*.035)
      }
      return
    }
    e.wait=max(0,e.wait-dt);
    const rotation=monsters[e.kind][e.big?4:3];
    let k=rotation[e.turn%rotation.length];
    const p=wolf||hunt(s,e,k);
    if(!p)return;
    const d=distance(e,p),a=angle(e,p);
    e.dir=a;
    if(e.big&&d>235&&(k==='smash'||k==='burst'))k=e.turn%2?'meteor':'dash';
    const ranged=['meteor','shot','fan','web'].includes(k);
    const reach=k==='smash'?(e.big?153:96):k==='dash'?(e.big?439:282):k==='burst'?(e.big?352:241):e.big?733:597;
    const block=obstacle(s,e,p,18);
    if(!e.wait&&d<=reach&&(!block||k==='meteor')){
      prepare(s,e,p,k,d);
      return
    }
    // Hold a firing position, flank other enemies, and avoid stacking on a hero.
    const ideal=ranged?305:e.r+27;
    let drift=ranged?.54:.31;
    let chase=d>ideal+24?1:d<ideal-21?-.69:0;
    const {left,right,top,bottom}=bounds(s);
    if(chase<0&&(e.x<left+71||e.x>right-71||e.y<top+55||e.y>bottom-56))chase=0;
    if(!ranged&&d<97)drift=.16;
    if((e.id+e.turn)%2)drift*=-1;
    let x=chase*cos(a)-drift*sin(a),y=chase*sin(a)+drift*cos(a);
    if(block){
      const dx=block.x-e.x,dy=block.y-e.y,d=hypot(dx,dy);
      if(!e.detour||e.detour.x!==block.x||e.detour.y!==block.y){
        e.detour={x:block.x,y:block.y,sign:dx*(p.y-e.y)-dy*(p.x-e.x)<0?-1:1}
      }
      const turn=Math.asin(min(1,(block.r+27)/max(1,d)));
      const theta=atan2(dy,dx)+e.detour.sign*turn;
      x=cos(theta);y=sin(theta)
    }else if(e.detour)delete e.detour;
    for(const other of s.foes){
      if(other===e||other.hp<=0)continue;
      const sep=distance(other,e),gap=e.r+other.r+21;
      if(sep<gap&&sep>0){
        const force=1.48*(1-sep/gap)/sep;
        x+=(e.x-other.x)*force;y+=(e.y-other.y)*force
      }
    }
    const speed=e.speed*(e.angry?1.23:1)*dt/max(1,hypot(x,y));
    move(s,e,x*speed,y*speed)
  }
  function shotTurn(s,b,dt){
    if(b.friendly&&b.track){
      const t=s.foes.find(e=>e.id===b.track&&e.hp>0);
      if(t){
        const diff=angle(b,t)-b.a;
        b.a+=clamp(atan2(sin(diff),cos(diff)),-9*dt,9*dt)
      }
    }
    b.x+=b.speed*dt*cos(b.a);b.y+=b.speed*dt*sin(b.a);
    b.life-=dt;
    const {left,right,top,bottom}=bounds(s);
    if(b.x<left-45||b.x>right+45||b.y<top-45||b.y>bottom+45||solid(s,b.x,b.y,0))return false;
    if(b.friendly){
      const p=s.players.find(o=>o.slot===b.owner);
      if(!p)return false;
      for(const e of s.foes){
        if(e.hp<=0||distance(b,e)>e.r+14)continue;
        hit(s,p,e,b.damage);
        if(b.talisman)p.mp=min(p.maxMp,p.mp+5);
        else if(b.arrow)p.mp=min(p.maxMp,p.mp+6);
        return false
      }
    }else{
      if(hitWolves(s,b,0,b.damage,true))return false;
      for(const p of s.players)if(p.hp>0&&distance(p,b)<29){
        hurt(s,p,b.damage,b.web);
        return false
      }
    }
    return b.life>0
  }
  function effectsTurn(s,dt){
    for(let i=s.effects.length-1;i>=0;i--){
      const v=s.effects[i];v.life-=dt;
      if(v.life>0)continue;
      s.effects.splice(i,1);
      if(v.damage){
        const p=s.players.find(o=>o.slot===v.owner);
        if(!p)continue;
        circleHit(s,p,v,v.size,v.damage);
        pulse(s,v,v.size,v.col,v.kind==='inferno'?'nova':'spin')
      }
    }
  }
  function rescue(s,dt){
    let living=0;
    for(const p of s.players){
      if(p.hp>0){living++;continue}
      let helpers=0;
      for(const o of s.players)if(o.hp>0&&distance(o,p)<=112)helpers++;
      p.revive=clamp(p.revive+dt*(helpers>0?min(2,1+.5*(helpers-1))/2.7:-.4),0,1);
      if(p.revive>=1){
        p.hp=round(p.max*.43);p.inv=2;p.revive=0;living++;
        pulse(s,p,137,'#68ffb4','bloom',.65)
      }
    }
    return living
  }
  function cleared(s){
    s.shots.length=0;
    if(s.wave===4){s.phase='win';return}
    s.rest=3.5;
    for(const p of s.players){
      p.pendingSkill=null;p.spin=p.roll=p.snare=p.revive=0;
      p.hp=min(p.max,p.hp+round(p.max*.35));p.stam=100;p.mp=p.maxMp;
      p.inv=1;
      pulse(s,p,112,'#67fbb0','bloom',.72)
    }
  }
  function step(s,inputs,dt){
    if(s.phase!=='fight'||dt<=0)return;
    s.time+=dt;
    effectsTurn(s,dt);
    for(const p of s.players){
      heroTurn(s,p,inputs?.[p.id],dt);
      // Companions remain active through dodges, and their durations tick between waves.
      if(p.job==='summoner'&&p.hp>0)bond.step(p,s.foes,dt,(spirit,target,radius,multiplier,stun)=>{
        circleHit(s,p,target,radius,strength(p)*multiplier,stun);
        const kind=spirit.kind;
        if(kind==='raven')pulse(s,spirit,14,'#c0aaff','bolt',.19,target);
        pulse(s,target,max(40,radius),kind==='hong'?'#ff7159':kind==='raven'?'#bf9eff':'#6af5df',kind==='hong'?'spin':'ring',.27)
      })
    }
    if(!s.campaign&&s.rest>0){
      s.rest=max(0,s.rest-dt);
      if(!s.rest){s.wave++;spawnWave(s)}
      return
    }
    for(const e of s.foes)enemyTurn(s,e,dt);
    for(let i=s.shots.length-1;i>=0;i--)if(!shotTurn(s,s.shots[i],dt))s.shots.splice(i,1);
    for(let i=s.foes.length-1;i>=0;i--)if(!s.foes[i].hp)s.foes.splice(i,1);
    if(!rescue(s,dt))s.phase='lose';
    else if(!s.campaign&&!s.foes.length)cleared(s)
  }
  return {start,step,spawn,player,abilities,move,skillKeys,expandPair}
})();
