'use strict';
// Two scenes for each seal. The last pair belongs to the thorn king.
const chronicle=(()=>{
 const titles=['두 번째 그릇','파도가 삼킨 이름','거꾸로 지는 잎','얼음 아래의 숨','왕관을 녹인 밤','달이 지는 창가','그리워할 자유'];
 const titlesB=['갑옷 속의 이름들','왕의 소원','마지막 단풍잎','얼어붙은 자장가','종의 혀','마지막 편지','돌아온 아침'];
 const places=['바람꽃 숲','산호 해안','단풍 고원','서리 산맥','잿불 협곡','달그늘 왕국','가시나무 심장부'];
 const colors=['#d9b98c','#9fc6d0','#eea183','#b0ccee','#ffab7c','#ceaccd','#f1c491'];
 const chapter=z=>(z<6?(z+1)+'장':'종장')+' · '+titles[z];
 // The same curse seen through six lives. The reply on the last morning
 // echoes the player's choice, including in journals from previous saves.
 const families={
  warrior:{
   name:'카일',kin:'유나',sprite:'mage',
   trace:'나루 아저씨, 내 동생 유나잖아요. 어제도 식탁에서 주문을 외우다 저 그릇을 깨뜨렸는데.',
   call:'오빠, 여기선 다들 자기 이름을 잊어. 나도 곧 그렇게 될 거야.',
   roof:'파란 지붕이야. 네가 거기 그린 별은 아직도 밤마다 빛나. 어젯밤엔 하나가 꺼졌어.',
   vow:'그럼 네가 맨 뒤를 맡아. 앞은 오빠가 뚫을게. 어릴 때처럼.',
   crown:'유나도 내 훈장을 깨물어 봤지. 진짜 금이면 우리 집 지붕부터 고치자고.',
   challenge:'이솔이 창문을 열어 달랬습니다. 그 앞을 가로막는 건 이제 왕 당신뿐이야.',
   home:['오빠, 문 열어 줘. 손이 시려서 주문이 안 외워져.','오빠, 끝 소절은 내가 부를게. 오빠는 거기서 늘 틀리잖아.'],
   end:'유나야, 잠깐만 손 잡고 있자. 네 손이 따뜻해질 때까지만.'
  },
  mage:{
   name:'유나',kin:'카일',sprite:'warrior',
   trace:'카일 오빠가 훈련을 마치면 늘 여기 앉아요. 그런데 오늘 아침엔 족보에도 오빠 이름이 없어요.',
   call:'유나야, 오빠 목소리 들리니? 방금 내 손에서 네가 써 준 이름이 사라졌어.',
   roof:'파란색이야. 오빠가 칠하고 남은 물감으로 내가 별을 그렸잖아. 길 잃지 말라고.',
   vow:'내가 별을 띄울게. 오빠, 아이들한테 하늘을 보라고 해. 눈을 감아도 보일 거야.',
   crown:'어릴 때 오빠 훈장을 깨물어 본 적 있어. 금이면 좋겠다고 생각했는데. 지붕에 비가 새서.',
   challenge:'편지 끝에 적힌 건 아주 짧은 부탁이에요. 창문 하나만 열어 달라고. 왜 그걸 못 해요?',
   home:['유나야, 식탁에 남은 흠집이 이쪽에서도 보이더라. 그걸 따라왔어.','네 노래 들으면서 걸었어. 끝 소절 틀리는 것도 여전하더라.'],
   end:'오빠, 손 펴 봐. 이번엔 지워지지 않게 써 줄게. 카, 일.'
  },
  archer:{
   name:'린',kin:'시온',sprite:'rogue',
   trace:'내 동생 시온은 왼발을 조금 끌어요. 문밖에도 그 흔적이 있어요. 맨발로, 눈밭까지.',
   call:'누나, 내 발자국 찾았지? 이번엔 일부러 남겨 뒀어.',
   roof:'붉은 기와에 까마귀 둥지가 두 개. 네가 훔쳐 온 은화가 든 건 동쪽 둥지고.',
   vow:'내 화살에 흰 깃을 달아 둘게. 한 발에 열 걸음. 아이들과 깃을 따라와.',
   crown:'시온도 은화를 깨물어 보던 버릇이 있었어. 도망칠 때마다 동전 소리로 찾았지.',
   challenge:'이솔이 보고 싶어 한 꽃은 창 바로 아래 피어 있어. 오늘은 내가 저 가시를 걷어 낼 거야.',
   home:['누나. 두 번만 답해 줘. 아직도 여기가 집인지 모르겠어.','누나, 그 노래 듣고 알았어. 숲에서 날 찾을 때마다 부르던 거잖아.'],
   end:'시온아, 잠깐 서 봐. 왼발부터 보여 줘. 그렇게 오래 맨발로 걸었으니.'
  },
  rogue:{
   name:'시온',kin:'린',sprite:'archer',
   trace:'우리 누나 린이 또 날 골탕 먹이나 봐요. 그런데 활이 남아 있네. 저건 잠잘 때도 쥐고 있는데.',
   call:'시온, 내 활은 두고 와. 이 문은 안에서 열쇠를 삼켜. 네 솜씨가 필요해.',
   roof:'붉은 기와야. 누나가 거기다 내 은화를 숨겼지. 까마귀한테 도둑질을 가르치는 줄 알았다니까.',
   vow:'자물쇠가 몇 개든 따 줄게. 누나, 하나만 약속해. 이번엔 나 두고 먼저 가지 마.',
   crown:'이빨 자국이 둘. 누나가 내게 줬던 첫 은화도 이랬어. 그 반쪽으로 일주일을 먹고살았지.',
   challenge:'훔친 세월이 여섯 해야. 도둑인 나도 남의 아이들한테 손대진 않아. 창문은 내가 열지.',
   home:['시온. 문 좀 열어 줘. 네가 열쇠를 훔쳐 간 건 아직 기억하거든.','시온, 그 노래를 다 외웠어? 내가 부르면 그렇게 귀를 막더니.'],
   end:'누나가 돌아올 때까지 집 지켰어. 오늘만큼은 정문으로 같이 들어가자.'
  },
  summoner:{
   name:'서비',kin:'단이',sprite:'dani',
   trace:'제 동생 단이 자리예요. 우리 둘은 발목에 방울을 하나씩 차요. 제가 멈추면 꼭 한 번 더 울리는데… 오늘은 조용해요.',
   call:'내 방울 소리 들려? 아까부터 발을 구르고 있어. 이쪽에선 아무 소리도 안 나.',
   armor:'잠깐만. 부적에 이름을 베껴 둘게. …이상해. 종이 위에서도 한 획씩 풀려 나가.',
   bottle:'이 병에도, 저 병에도 같은 부적이 붙었어. “내 딸을 찾아 주시오.” 맨 밑에 국왕의 인장이 찍혀 있어.',
   wish:'그럼 저 병들은 아침마다 보낸 거야? 딸을 묻은 것까지 잊어버려서?',
   roof:'검은 기와야. 처마 밑에 네가 그린 홍이장군이 서 있지. 갑옷을 칠하느라 내 붉은 먹을 다 썼잖아.',
   send:'단이는 그림 속 장군님한테 매일 자랑했어. 눈을 감아도 우리 집 소리는 안다고. 뭘 들려줄까?',
   vow:'단아, 붉은 갑옷의 홍이장군 이야기 기억나? 맨 끝에 처진 아이랑 나란히 걸어 주셨지. 너도 그 아이 손을 잡아 줘.',
   ice:'금이 갈 때마다 내 방울이 울려. 아이들이 저 아래에서 얼음을 두드리고 있어.',
   crown:'단이도 내 방울을 깨물었지. 안에 든 소리를 꺼내 보겠다고. 저렇게 꼭 두 자국이 남았어.',
   forge:'종의 혀를 만들고 남은 금으로 작은 방울 하나만 빚어 줘. 돌아오는 길에 맨 뒤에 선 아이가 찰 거야.',
   names:'문틈으로 부적을 넣어 줄게. 아이들 이름을 하나씩 적어 줘. 내가 집집마다 찾아가 읽어 줄게.',
   letter:'첫 줄부터 차근차근 읽어 드릴게요. 폐하가 잊으시면 옆에서 다시 읽으면 돼요.',
   challenge:'폐하, 제 동생이 돌아오면 전 또 그 애 방울 소리를 들을 거예요. 이솔이 목소리도 한 번만 더 들어 보세요.',
   home:['두 번 대답해야지. 왜 울어? 숟가락 줘 봐. 내가 해 줄게.','둘째 소절 또 잊었지? 그건 내가 부를 테니까 같이 가자.'],
   end:'단아, 나 여기서 잠깐 멈춰 볼게. …딸랑. 그래, 이 소리야.'
  },
  guardian:{
   name:'레온',kin:'소하',sprite:'child',
   trace:'내 딸 소하가 앉는 자리요. 밤새 성문을 지키고 돌아왔더니, 아이 방이 벽으로 막혀 있더군.',
   call:'아빠, 나야. 내 목소리 잊지 않았지? 여기선 울어도 아무도 안 와.',
   roof:'하얀 지붕이란다. 그 위에 네 빨간 목도리를 매달아 뒀어. 아빠가 멀리서도 집을 찾게.',
   vow:'소하야, 아이들 손을 잡아 주겠니? 아빠가 마지막 아이까지 다 지나갈 때까지 문을 지키마.',
   crown:'소하도 내 방패 가장자리에 이를 박았지. 젖니가 흔들린다며 웃던 게 바로 엊그제인데.',
   challenge:'폐하, 나도 딸을 잃었습니다. 그 고통을 다른 아비들에게 넘기는 일은 여기서 끝내겠습니다.',
   home:['아빠, 철장갑 벗고 대답해 줘. 그 쇳소리가 이제는 무서워.','아빠도 그 노래 아는구나. 엄마 목소리 잊을까 봐 매일 혼자 불렀어.'],
   end:'소하야, 이제 두 손이 다 비었단다. 이리 오렴. 집까지 안고 가마.'
  }
 };
 function script(n,job=save.job,sound=save.story.sound){
  const family=families[job]||families.warrior,{name:a,kin:b}=family;
  const knock=sound!=='song';
  const guardian=n===13?'가시왕 모르칸':dBoss[n>>1]?.[1];
  return [
   [['재가 내리던 아침','나루가 내게 물었다. 혼자 사는 집에 왜 늘 밥그릇을 두 개씩 꺼내느냐고. 빈 그릇에는 검은 가시가 자라고 있었다.'],
    [a,family.trace],
    ['북쪽 돌문','똑, 똑, 똑. 돌문 너머에서 우리 둘만 아는 신호가 들렸다. 나는 숟가락으로 두 번 답했다.'],
    [b,family.call],
    [b,'수호 문장 여섯 개를 모으면 가시왕이 숨긴 문이 열려. 제발, 날 찾아 줘.']],
   [[guardian,'내 갑옷을 열어 보아라. 첫 문장 아래 새겨진 이름들은 내가 이 문으로 들여보낸 자들이다.'],
    [a,family.armor||'아직 따뜻해. 손을 댈 때마다 한 글자씩 사라지고 있어.'],
    [guardian,'귀를 막고 문을 지킨 대가다. 산호 해안으로 가라. 파도는 우리가 잊은 말을 아직 기억한다.']],
   [['햇살 사구','썰물이 검은 병 수백 개를 토해 냈다. 마개를 뽑을 때마다 똑같은 남자의 울음이 새어 나왔다.'],
    [a,family.bottle||'“우리 아이를 찾아 주세요.” 전부 같은 글씨야. 서명은… 모르칸 국왕?'],
    [b,'병을 귀에 대 봐. 여기서도 매일 그 울음이 들려. 끝에 가면 꼭 아이 목소리로 바뀌어.']],
   [[guardian,'공주를 묻은 밤, 왕은 내게 빌었다. 내일 아침엔 아무도 그 애를 그리워하지 않게 해 달라고.'],
    [a,family.wish||'그래서 이름을 지웠어? 그 아이를 기억하는 사람들한테서?'],
    [guardian,'그 이름을 삼킨 뿌리가 무덤을 뚫고 자랐다. 새벽마다 산 사람을 하나씩 끌고 가며 배를 채웠지.']],
   [['단풍 고원','단풍잎이 땅에서 하늘로 떨어진다. 잎마다 누군가의 집 주소가 적혀 있다. 모두 검은 줄로 지워졌다.'],
    [b,'내가 살던 집이 잘 기억나지 않아. 지붕이… 무슨 색이었지?'],
    [a,family.roof]],
   [[guardian,'가시가 아직 먹어 치우지 못한 잎이 한 장 남았다. 집을 떠올릴 소리를 담아 보내라.'],
    [a,family.send||'눈을 감고도 집으로 돌아올 수 있게, 어떤 소리를 들려줄까?',true],
    ['바람에 실린 편지',knock?'오래된 나무 식탁을 숟가락으로 세 번 두드렸다. 잎이 세 번 떨리더니 눈발 속으로 사라졌다.':'어머니가 빵을 구울 때 부르던 노래를 불렀다. 마지막 음이 입술을 떠나자 잎은 산 너머로 날아갔다.']],
   [['첫눈 고개',knock?'발밑에서 두 번, 똑똑. 호수 밑바닥까지 얼어붙었는데도 대답이 돌아왔다.':'얼음 밑에서 노랫소리가 들렸다. 내가 늘 잊어버리던 둘째 소절까지 또렷하게.'],
    [b,'길이 보여. 그런데 아이들이 너무 많아. 다들 발목에 가시가 감겼어. 혼자 갈 순 없어.'],
    [a,family.vow]],
   [[guardian,'내 숨으로 이 호수를 얼렸다. 아이들이 잠든 사이에 가시가 더 자라지 못하도록.'],
    [a,family.ice||'얼음에 금이 가고 있어. 시간이 얼마나 남았지?'],
    [guardian,'눈이 녹기 전에 잿불 협곡에서 종의 혀를 벼려라. 왕을 깨워야 이 새벽이 끝난다.']],
   [['그을린 들판','장작 대신 이름을 태우는 용광로. 잿더미 속 작은 왕관 안쪽에 가느다란 이 자국이 두 개 났다.'],
    [a,family.crown],
    ['왕관에 새긴 글','아버지께. 제가 크면 꼭 맞을 거예요.  —  이솔']],
   [[guardian,'이솔. 이제야 기억나는구나. 내 망치 소리에 맞춰 춤을 추던 아이였는데.'],
    [a,family.forge||'이 왕관으로 종을 울리게 해 줘. 얼음 아래에서 아이들이 기다리고 있어.'],
    [guardian,'왕관을 녹여 종의 혀를 벼렸다. 달빛 유적에 가면 이솔이 남긴 마지막 편지가 있다.']],
   [['황혼의 뜰','모든 집에서 문손잡이가 사라졌다. 창문마다 검은 상복을 입은 사람들이 빈 요람을 흔든다.'],
    [b,'이쪽에선 문이 열려. 그런데 아이들이 두려워해. 돌아가도 아무도 자길 모를까 봐.'],
    [a,family.names||'한 명씩 이름을 물어봐 줘. 이쪽에서 내가 불러 줄게.']],
   [[guardian,'왕은 새벽마다 이 편지를 처음 읽는다. 마지막 줄에 닿기도 전에 딸을 잊어버리니까.'],
    ['이솔의 편지','아빠, 봄이 오면 내 창문을 열어 줘. 내가 좋아하던 바람꽃이 잘 보이게.'],
    [guardian,'여섯 문장이 모였다. 가시왕의 갑옷을 깨고, 이번엔 네가 편지를 끝까지 읽어 주거라.'],
    ...(family.letter?[[a,family.letter]]:[])],
   [['가시왕 모르칸','종을 울리지 마라. 저 아이들을 돌려보내면 나는 딸을 묻던 날로 돌아가야 한다.'],
    [a,family.challenge],
    ['가시왕 모르칸','그 편지를 내려놔! 내 아이를 두 번 잃을 순 없다!']],
   [[guardian,'이솔아. 늦어서 미안하다. 올해는 바람꽃이 유난히 많이 피었구나.'],
    ['여섯 해 만의 아침','왕이 창문을 열었다. 종이 울리고 이름을 부를 때마다 아이들이 문을 건너왔다. 이솔의 이름을 부르자 꽃잎 하나가 날아들었다.'],
    [b,(knock?'똑, 똑, 똑. ':'♪ … ')+family.home[knock?0:1]],
    [a,family.end]]
  ][n]
 }
 // One static pixel tableau per dialogue line. The red scarf belongs to Soha.
 const child=[
  '....kkkkkk....',
  '..kkhhhhhhkk..',
  '.khhaaaahhhhk.',
  '.khahhhhahhhk.',
  'khahhhhhhhhddk',
  'khhhffhhhhhddk',
  'khhffffhhfhddk',
  'khfkffkffhhddk',
  'kffkffkffhhddk',
  'khfffffffhdddk',
  'kdhfpppfhddddk',
  '.krrrrrrrkkdk.',
  '..krrRRrrrkk..',
  '..kswwwwsrrk..',
  '..kswwwwsRrk..',
  '.kswwwwwsRrkk.',
  '.kpfwwwwssRrrk',
  '.kkwwwwwsskrk.',
  '.kswwwwwsskk..',
  'ksswwwwssssk..',
  'kkkkkkkkkkkk..',
  '...kddkddk....',
  '..kdddkddk....',
  '..kkkkkkkk....'
 ];
 const inks={k:'#130f19',h:'#905041',d:'#4c2d30',a:'#dc925f',f:'#f6cf9a',p:'#dd9072',s:'#908491',w:'#ece0cc',r:'#8f2235',R:'#eb4342'};
 const daniInks={...inks,h:'#393151',d:'#272036',a:'#676083',r:'#137770',R:'#6cedcc',s:'#776759',w:'#f0cd87'};
 function drawFigure(job,c,dir){
  const pose=[c,.08,dir,false,-1,-1,1,0];
  if(job==='child'||job==='dani'){
   const palette=job==='dani'?daniInks:inks;
   for(const [y,row] of child.entries())for(let x=0;x<row.length;x++){
    const ink=palette[row[x]];
    if(ink){c.fillStyle=ink;c.fillRect(x-7,y-child.length,1,1)}
   }
   if(job==='dani'){
    c.fillStyle='#ae612a';c.fillRect(2,-4,3,2);
    c.fillStyle='#ffdf6b';c.fillRect(2,-4,2,1);
   }
  }else if(job==='warrior')drawHero(...pose);
  else if(job==='mage')drawMage(...pose);
  else drawAlly(job,...pose)
 }
 function paint(canvas,n,speaker,job=save.job){
  const c=canvas.getContext('2d'),z=n>>1,w=252,h=74,ending=n===13;
  const family=families[job]||families.warrior;
  canvas.width=w;canvas.height=h;c.imageSmoothingEnabled=false;
  const [top,light,far,near,fg,moon]=[
   ['#0c0c17','#c77662','#51313c','#292334','#100f1a','#ff674e'],
   ['#090e21','#81abb4','#344257','#253246','#0c111b','#ffe1b4'],
   ['#190d19','#f48050','#8a3437','#371c2a','#120d16','#ffb16e'],
   ['#10132a','#98c5de','#586786','#2c344e','#101423','#d7edff'],
   ['#1b0e1d','#ff8445','#922732','#411828','#170c14','#ff6338'],
   ['#100e1d','#be819c','#724161','#311d3a','#110e1a','#ffc1b6'],
   ['#0a060e','#e9483f','#6c202f','#311326','#0d0912','#ff493c'],
   ['#262034','#ffd89d','#94565c','#51384b','#190f1d','#fff3c2']
  ][ending?7:z];
  let seed=n*331+27;
  const rng=l=>((seed=seed*16807%2147483647)%l);
  function px(x,y,width,height,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),width,height)}
  function disc(x,y,r,col){for(let j=-r;j<=r;j++){let d=Math.floor(Math.sqrt(r*r-j*j));px(x-d,y+j,2*d+1,1,col)}}
  function line(x,y,x2,y2,col,d=1){
   const steps=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
   for(let i=0;i<=steps;i++)px(x+(x2-x)*i/steps,y+(y2-y)*i/steps,d,d,col)
  }
  function spire(x,y,r){
   px(x-r,y,r*2+1,53-y,near);
   for(let k=1;k<r*3+3;k++){let d=r-Math.floor(k/3);px(x-d,y-k,2*d+1,1,near)}
   px(x-r-1,y,r*2+3,1,near);
   for(let j=y+3;j<44;j+=6)px(x-1+rng(3),j,1,2,light)
  }
  function thorn(x,y,dir){
   for(let i=0;i<6;i++){
    const end=x+dir*(3+rng(7)),up=y-5-rng(8);
    line(x,y,end,up,fg,Math.max(1,3-(i>>1)));
    line(x,y,x-dir*(2+rng(4)),y-5,fg);
    x=end;y=up
   }
  }
  const grad=c.createLinearGradient(0,0,0,46);
  grad.addColorStop(0,top);grad.addColorStop(.83,light);grad.addColorStop(1,far);px(0,0,w,h,grad);
  for(let j=0;j<68;j++)px(rng(w),rng(25),1,1,'#ffdfbf77');
  const mx=z===5?146:126,my=ending?24:16;
  for(let i=21;i>=10;i-=2)disc(mx,my,i,moon+'18');
  disc(mx,my,10,moon);
  if(!ending){disc(mx+1,my-1,9,top);px(mx-3,my+10,7,1,'#fffadd')}
  for(let j=0;j<24;j++){let x=rng(w),y=rng(24)+7;px(x,y,9+rng(24),1,top+'53');px(x+4,y-1,4+rng(12),1,top+'26')}
  for(let j=0;j<7;j++){let x=83+rng(80),y=rng(17)+2;if(Math.abs(x-mx)<10)continue;px(x,y,1,1,fg);px(x-2,y-1,2,1,fg);px(x+1,y-1,1,1,fg)}
  for(let i=0;i<2;i++){
   for(let x=0;x<w;x++){
    const y=Math.floor(33+i*12+6*Math.sin(x*.045+i*2)+4*Math.cos(x*.09+z)+2*Math.cos(x*.18)+rng(3));
    px(x,y,1,h-y,i?near:far);
    if(z===3&&y<29+i*12)px(x,y,1,2+rng(3),'#cdddff')
   }
  }
  if(z===0||z===5||z===6){
   if(z===5)for(let j=-3;j<=3;j++)spire(124+12*j,16+Math.abs(j)*6+rng(6),4);
   else for(const side of [-1,1]){
    spire(126+side*23,27,5);
    spire(126+side*33,35,3);
    for(let i=0;i<19;i++)px(126+side*i,30+Math.floor(i*i/30),1,4,near);
    if(!ending)for(let i=0;i<8;i++)px(126+side*(i*2+1),33+Math.floor(i*i/7),1,1+rng(7),near)
   }
  }
  if(z===1){ // Hull and torn sail
   line(113,45,119,17,fg,2);line(106,20,129,24,fg);
   for(let i=0;i<18;i++)px(106+i,22+Math.floor(i/6),1,5+rng(8),near);
   line(95,36,106,46,fg,2);px(100,39,31,6,fg)
  }
  if(z===4){
   for(const x of [24,43,102,154,212,228])for(let i=0;i<3+rng(5);i++){
    px(x,i*5,3,5,near);px(x+1,i*5+1,1,3,light);px(x+1,i*5-1,1,2,fg)
   }
  }
  if(z===1||z===3||z===4){
   px(0,41,w,22,z===4?'#ad3230':z===3?'#647894':'#273848');
   for(let j=0;j<90;j++)px(rng(w),41+rng(19),2+rng(8),1,light+'5a');
   for(let j=0;j<18;j++)px(114+rng(18),41+j,2+rng(7),1,moon+'a3');
   if(z===3)for(let j=0;j<6;j++)line(126,55,98+rng(59),41+rng(17),near)
  }
  for(const side of [-1,1]){
   for(let i=0;i<7;i++){
    let x=126+side*(85+rng(40)),y=rng(44)-5;
    px(x-1,y+6,3,56-y,fg);
    for(let j=0;j<3;j++)for(let k=0;k<15;k++){
     let d=(k>>1)+j;px(x-d,y+k+j*8,1+d*2,1,fg)
    }
   }
   thorn(126+side*121,59,-side);thorn(126+side*84,59,side);
   if(z===2||n===12)thorn(126+side*100,39,-side)
  }
  if(z===2){
   const boughs=['#3d121e','#651b27','#952d28','#441521'];
   for(let j=0;j<340;j++){
    const u=rng(84),v=rng(26);
    if(u+v*3<96)px(j%2?u:w-u-3,v,2+rng(6),2+rng(3),boughs[rng(4)])
   }
   for(let j=0;j<52;j++)px(rng(w),rng(52),2,1,j%2?'#cf4936':'#fa8445')
  }
  px(0,58,w,16,fg);px(0,58,w,1,near);
  for(let j=0;j<115;j++)px(rng(w),59+rng(15),1+rng(7),1,light+'25');
  for(let j=0;j<40;j++)px(rng(w),54+rng(6),1,1+rng(3),ending?'#fff1cd':light+'88');
  const foe=(n%2&&n<12)||n===12?(z===6?'boss':dBoss[z][0]):null;
  function actor(x,right){
   const active=right?(speaker===family.kin||speaker===dBoss[z]?.[1]||speaker==='가시왕 모르칸'):speaker===family.name;
   px(x-16,61,32,2,'#050409d0');
   if(active){px(x-10,60,20,1,moon);px(x-5,61,10,1,'#ffead5')}
   c.save();c.translate(x,61);
   if(right&&foe)drawFoe(c,foe,.8,Math.PI,'idle',0);
   else{
    if(right&&!ending)c.globalAlpha=active?.88:.55;
    drawFigure(right?family.sprite:job||'warrior',c,right?2.47:.67)
   }
   c.restore()
  }
  actor(ending?102:70,false);actor(ending?148:182,true);
  for(let j=0;j<27;j++){
   const x=rng(w),y=18+rng(41);
   px(x,y,1,1,moon);
   if(j%6===0)px(x,y+1,1,2,moon+'55')
   if(ending&&j%3===0)px(x+1,y-1,2,1,'#ffdfcf')
  }
 }
 let panel,current=-1,line=0,replaying=false,returnFocus=-1;
 function button(act,label,cls=''){
  return '<button type="button" class="'+cls+'" data-scene="'+act+'">'+label+'</button>'
 }
 function open(){
  resetInput();mode='story';$('veil').hidden=true;
  if(!panel){
   panel=document.createElement('section');panel.id='storyStage';panel.setAttribute('role','dialog');
   panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','chronTitle');
   panel.onclick=e=>{
    let action=e.target.closest('button')?.dataset.scene;
    if(action)choose(action)
   };
   $('game').appendChild(panel)
  }
  panel.hidden=false;
  for(const el of $('game').children)if(el!==panel&&!el.inert){el.inert=true;el.setAttribute('data-story-inert','')}
 }
 function hide(){
  panel.hidden=true;panel.innerHTML='';
  for(const el of $('game').querySelectorAll('[data-story-inert]')){el.inert=false;el.removeAttribute('data-story-inert')}
  resetInput();mode='';persist();updateHud()
 }
 function show(id,again=false){
  current=id;line=0;replaying=again;open();
  const z=id>>1;
  panel.style.setProperty('--scene',colors[z]);
  panel.innerHTML='<article class="chronPage"><header><h2 id="chronTitle">'+chapter(z)+'</h2>'+
    button('skip',again?'목록':'건너뛰기','chronSkip')+'</header>'+
    '<canvas aria-hidden="true"></canvas><div class="chronDialogue" aria-live="polite"></div></article>';
  drawLine()
 }
 function drawLine(){
  const scriptLines=script(current),[actor,text,choice]=scriptLines[line],last=line===scriptLines.length-1;
  const z=current>>1,branch=choice&&!replaying&&!save.story.sound;
  paint(panel.querySelector('canvas'),current,actor);
  const steps=scriptLines.map((_,i)=>'<i'+(line>=i?' class="lit"':'')+'></i>').join('');
  panel.querySelector('.chronDialogue').innerHTML='<div class="chronCaption"><strong>'+actor+'</strong><span>'+places[z]+'</span></div>'+
   '<p>'+text+'</p><footer><span class="chronSteps" aria-label="'+(line+1)+' / '+scriptLines.length+'">'+steps+'</span>'+
   (branch?button('knock','식탁 두드리기')+button('song','노래 부르기'):
   button('next',!last?'다음':replaying?'목록으로':current===13?'결말 보기':current===0?'여정 시작':current===12?'결전 시작':'계속하기','chronNext'))+'</footer>';
  panel.querySelector('footer button').focus({preventScroll:true})
 }
 function finish(){
  if(replaying){journal();return}
  const finale=current===13;
  save.story.seen[current]=true;
  if(current===5&&!save.story.sound)save.story.sound='knock';
  current=-1;hide();
  if(finale)modal('win')
 }
 function journal(){
  const seen=save.story?.seen||{};
  open();current=-1;replaying=false;
  panel.style.setProperty('--scene','#e5ad93');
  let rows='';
  for(let z=0;z<=6;z++){
   const id=z*2;
   rows+='<li style="--scene:'+colors[z]+'"><strong>'+chapter(z)+'</strong><div>'+
    (seen[id]?button('read'+id,z===6?'결전':'시작'):'<span>미발견</span>')+
    (seen[id+1]?button('read'+(id+1),titlesB[z]):'')+'</div></li>'
  }
  panel.innerHTML='<article class="chronBook"><header><h2 id="chronTitle">여정의 기록</h2>'+button('close','닫기','chronSkip')+'</header><ol>'+rows+'</ol></article>';
  const focused=panel.querySelector('[data-scene="read'+returnFocus+'"]')||panel.querySelector('button');
  focused.focus()
 }
 function choose(action){
  sounds.unlock();fx('ui');
  if(action==='close'){hide();modal('pause');return}
  if(action==='skip'){finish();return}
  if(action.startsWith('read')){returnFocus=Number(action.slice(4));show(returnFocus,true);return}
  if(!replaying&&(action==='knock'||action==='song')){save.story.sound=action;persist()}
  if(++line===script(current).length)finish();else drawLine()
 }
 function keyboard(k){
  if(mode!=='story')return false;
  if(k==='Escape'){choose(current<0?'close':'skip');return true}
  if(k==='ArrowRight'||k==='ArrowLeft'||k==='ArrowUp'||k==='ArrowDown'){
   const all=[...panel.querySelectorAll(current<0?'button':'footer button')];
   let i=all.indexOf(document.activeElement);
   all[(i+all.length+(k==='ArrowRight'||k==='ArrowDown'?1:-1))%all.length].focus();
   return true
  }
  if(['KeyJ','Space','Enter','NumpadEnter'].includes(k)){
   const focus=document.activeElement;
   if(panel.contains(focus)&&focus.dataset.scene)focus.click();
   else panel.querySelector(current<0?'button':'footer button').click();
   return true
  }
  return false
 }
 function check(){
  if(!ready||mode||winTimer)return false;
  const id=area===54?(save.done[54]?13:12):2*zone+Number(!!save.done[9*zone+1]);
  if(!save.story){
   // A save from before the story update can replay earlier chapters immediately.
   const seen={};
   for(let z=0;z<6;z++){
    if(save.done[9*z+1]||Object.keys(save.visited).some(a=>Math.floor(a/9)===z))seen[2*z]=true;
    if(save.done[9*z+1])seen[2*z+1]=true
   }
   if(save.visited[54])seen[12]=true;
   if(save.done[54])seen[13]=true;
   if(!save.done[54])delete seen[id];
   save.story={seen};persist()
  }
  if(save.story.seen[id])return false;
  show(id);return true
 }
 return {check,journal,keyboard,chapter,script,paint,button,colors,places}
})();
function storyCheck(){return chronicle.check()}
function storyJournal(){chronicle.journal()}
function storyKey(k){return chronicle.keyboard(k)}
function episodeTitle(z=zone){return chronicle.chapter(area===54&&z===zone?6:z)}

// All readers see the same chapter. Each can advance at their own pace and
// keeps their hero's perspective, without touching a solo save or input mode.
const coopStory=(()=>{
 const {script,paint,button,chapter,colors,places}=chronicle
 let stage,partyNode,oldInert,keyId,line,choice,job,scene,leader,ready,sent,readyAt,send,painted
 function close(){
  if(!stage)return
  stage.remove();stage=null
  if(partyNode)partyNode.inert=oldInert
  partyNode=null;send=null
 }
 function open(room){
  close()
  const g=room.game
  job=g.players.find(p=>p.id===room.id).job
  scene=g.scene;line=0;choice='';sent=readyAt=0;painted=''
  partyNode=$('party')
  if(partyNode){oldInert=partyNode.inert;partyNode.inert=true}
  stage=document.createElement('section');stage.id='coopStage'
  stage.setAttribute('role','dialog');stage.setAttribute('aria-modal','true')
  stage.setAttribute('aria-labelledby','coopTitle');stage.tabIndex=-1
  stage.style.setProperty('--scene',colors[scene>>1])
  stage.innerHTML='<article class="chronPage"><header><h2 id="coopTitle">'+chapter(scene>>1)+'</h2>'+
   button('skip','건너뛰기','chronSkip')+'</header><canvas aria-hidden="true"></canvas>'+
   '<div class="chronDialogue"><div class="coopLine" aria-live="polite"></div>'+
   '<div class="coopReaders" role="status"></div></div></article>'
  stage.onclick=e=>{
   const act=e.target.closest('button')?.dataset.scene
   if(act)choose(act)
  }
  document.body.appendChild(stage)
 }
 function draw(){
  const now=Date.now(),waiting=ready||sent>0
  const timeLeft=leader&&ready?Math.max(0,20-Math.floor((now-readyAt)/1000)):null
  const retry=sent&&now-sent>=7000
  const lines=script(scene,job,choice),[name,text,branch]=lines[line],last=line===lines.length-1
  const waitChoice=branch&&!leader&&!choice
  const stamp=[line,choice,leader,!!waiting,ready,timeLeft,!!retry].join('/')
  if(stamp===painted)return
  const prevLine=painted.split('/')[0]
  painted=stamp
  const content=stage.querySelector('.coopLine')
  // Keep the tableau and dialogue still while the waiting counter changes.
  if(String(line)!==prevLine||!content.firstElementChild){
   paint(stage.querySelector('canvas'),scene,name,job)
   content.innerHTML='<div class="chronCaption"><strong>'+name+'</strong><span>'+places[scene>>1]+'</span></div><p>'+text+'</p><footer></footer>'
  }
  stage.querySelector('.chronSkip').hidden=!!waiting
  let controls=''
  if(waiting){
   if(ready){
    controls=leader&&timeLeft===0?button('force','먼저 진행하기','chronNext'):
     '<span class="coopWait">동료가 읽는 중'+(leader?' · '+timeLeft+'초 후 먼저 진행 가능':'')+'</span>'
   }else controls=retry?button('retry','다시 전송','chronNext'):'<span class="coopWait">준비 상태 전송 중…</span>'
  }else{
   const steps=lines.map((_,i)=>'<i'+(line>=i?' class="lit"':'')+'></i>').join('')
   controls='<span class="chronSteps" aria-label="'+(line+1)+' / '+lines.length+'">'+steps+'</span>'
   if(waitChoice)controls+='<span class="coopWait">파티장이 소리를 고르고 있습니다.</span>'
   else if(branch&&leader&&!choice)controls+=button('knock','식탁 두드리기')+button('song','노래 부르기')
   else controls+=button('next',last?'준비 완료':'다음','chronNext')
  }
  const footer=content.querySelector('footer')
  footer.innerHTML=controls
  if(!waiting||!stage.contains(document.activeElement)){
   const focus=footer.querySelector('button')||stage
   focus.focus({preventScroll:true})
  }
 }
 function sync(room,acknowledge){
  const g=room?.game
  if(!g?.campaign||!Number.isInteger(g.scene)||g.scene<0||g.scene>13||!g.players.some(p=>p.id===room.id)){
   close();return
  }
  const nextId=[room.code,room.round,g.scene,room.id].join('/')
  if(!stage||keyId!==nextId){open(room);keyId=nextId}
  send=acknowledge
  leader=room.host===room.id
  const readers=room.readers||[]
  ready=readers.includes(room.id)
  if(ready&&!readyAt)readyAt=Date.now()
  if(g.sound==='song'||g.sound==='knock')choice=g.sound
  const missing=room.members.filter(m=>!readers.includes(m.id))
  const progress='준비 '+(room.members.length-missing.length)+' / '+room.members.length
  const status=stage.querySelector('.coopReaders')
  const label=progress+'　·　'+(ready&&missing.length?missing.map(m=>m.name).join(', ')+' 대기 중':'모두 준비되면 함께 출발합니다.')
  if(status.textContent!==label)status.textContent=label
  draw()
 }
 function choose(act){
  if(!stage)return
  const force=act==='force'&&leader&&ready&&Date.now()-readyAt>=20000
  const retry=act==='retry'&&sent&&!ready&&Date.now()-sent>=7000
  if(!force&&!retry&&(sent||ready))return
  sounds.unlock();fx('ui')
  if(act==='skip'||retry||force||act==='next'&&line===script(scene,job,choice).length-1){
   sent=Date.now();draw()
   send(leader&&scene===5?choice||'knock':'',!!force)
   return
  }
  if(leader&&(act==='song'||act==='knock'))choice=act
  if(scene===5&&line===1&&!choice)return
  line++;draw()
 }
 function key(k){
  if(!stage)return false
  if(k==='Escape'){choose('skip');return true}
  const buttons=[...stage.querySelectorAll('footer button')]
  if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(k)){
   if(buttons.length){
    const dir=k==='ArrowRight'||k==='ArrowDown'?1:-1
    buttons[(buttons.indexOf(document.activeElement)+buttons.length+dir)%buttons.length].focus()
   }
   return true
  }
  if(['KeyJ','Space','Enter','NumpadEnter'].includes(k)){
   const focus=document.activeElement
   if(stage.contains(focus)&&focus.dataset.scene)focus.click()
   else if(!ready)buttons[0]?.click()
   return true
  }
  return false
 }
 return {sync,key,close}
})()
