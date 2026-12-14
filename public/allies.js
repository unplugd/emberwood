(() => {
  'use strict';
  const {round,sin,cos,abs,PI,atan2,min,max}=Math;
  // Each layer is painted at native pixel scale once. Limbs, cloth and equipment
  // keep their own pivots so a portrait and a moving party member use the same art.
  const colors={
    k:'#121023',d:'#232140',n:'#30324e',b:'#394365',t:'#55668a',
    s:'#819ab8',h:'#c3d3de',w:'#fff9db',W:'#ffffff',
    u:'#6b392c',o:'#985330',g:'#ce8436',y:'#ffce60',z:'#fff0ab',
    r:'#6f2831',R:'#a93e27',a:'#d85a2b',A:'#ff9442',B:'#ffd083',
    x:'#c5755d',f:'#ffa878',F:'#ffd49b',H:'#ffe9c6',
    v:'#102f3a',e:'#154e46',m:'#1b755e',l:'#39ac7a',j:'#83e792',J:'#d4fa98',
    p:'#382262',P:'#523090',q:'#7b49ca',Q:'#ad74ff',L:'#dcbdff',
    i:'#292360',I:'#3e3e85',V:'#686abb',D:'#6d1a55',M:'#ba2474',N:'#f3538c',Z:'#ff9ab2',
    c:'#214585',C:'#306ec0',S:'#46b6ed',E:'#80f4ff',U:'#d7ffff'
  };
  function piece(rows,edge=true){
    const canvas=document.createElement('canvas');
    canvas.width=max(...rows.map(s=>s.length))+2;
    canvas.height=rows.length+2;
    const pen=canvas.getContext('2d');
    for(let pass=edge?0:1;pass<2;pass++)rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++){
        const color=colors[row[x]];if(!color)continue;
        pen.fillStyle=pass?color:colors.k;
        if(pass)pen.fillRect(x+1,y+1,1,1);
        else{pen.fillRect(x+1,y,1,3);pen.fillRect(x,y+1,3,1)}
      }
    });
    return canvas
  }
  const ranger={
    hood:piece([
      '.....mljjjjjllllm',
      '...emljllllllllllmm',
      '..emllllmmljjjllllmm',
      '.eelllmmljjyyjjjlllm',
      'eemmlmmljyggrgyjjllmm',
      'vmmmmmlyggrraaggyjlmm',
      'vemmmlyoRraaAAarRogjmm',
      '.veemjoraaAAaaaarRoglm',
      '..vejyraAaaarraaaarogl',
      '..vegRrraarrrrrrraarom',
      '..veorraarrxkxxrrraare',
      '.vemoraarr......rraare',
      '.vegoabr.........rrage',
      '.vegoar..........raroe',
      '.vegoar..........raroe',
      'vmegraR..........rRgoe',
      'vemgorR..........Rrgev',
      'veemgor.........rogev',
      '.vvemgo.........ogev',
      '...vvemg.......gmev'
    ]),
    rear:piece([
      '.....mljjjjjllllm',
      '...emljllllllllllmm',
      '..emllllmmljjjllllmm',
      '.eelllmmljjllllmlllm',
      'eemmlmmljlllllmllmlmm',
      'vmmmmmlllllllllmmmmlm',
      'vemmmmmlmmllmlmmmmmlmm',
      '.veemmlmmmmmmlmmmemmmm',
      '..veemmmemmmmmmmeemmmm',
      '..veemmeeeemmmmeeeemmm',
      '..veeemmeeeeeeeeeeeemm',
      '.veeeeemmmeeevveeeeemm',
      '.veeeeeeemmvvveeeeemme',
      '.vmeeeeeeveeeeveeemmme',
      '.vmeeeeevvveeeeeemmmme',
      'vmeeeevvvvveeeeeeemmme',
      'vemmmmeeeeeeeeemmmmeev',
      'veemmmmmeeeeemmmmeeev',
      '.vvemmmlmmmllmmmeev',
      '...vvemmmmmmmmmeev'
    ]),
    face:piece([
      '..xxxxxxxxxxx',
      '.xfffFFFFfffx',
      '.xfFFFFFFFFFf',
      '.xFFFFFFFFFFF',
      'xfFFFFFFFFFFf',
      'xfFkkkFFFkkkF',
      'xfFFwkFFFFwkF',
      '.fFFemFFFFemF',
      '.ffffFFFFFfff',
      '..ffFFFFHFFf',
      '...xffFFFFf'
    ],false),
    fringe:piece([
      '...aAAAAAAaaRR',
      '..aaBBAAAaRAAaaR',
      '.aAAaaaARaaAaaaRR',
      '.RaaRaRRaarrRarra',
      'RaARrRRaarr.rrRra',
      'RaR..rRar.....rRa',
      'Rar...r.......rRa',
      'Rr.............Ra',
      'rr.............Rr'
    ],false),
    feather:piece([
      'W','wyw','zwyy','.zwy','.gywy','..gyz','..ogg','...oy','....g'
    ]),
    braid:piece([
      '..RAa','.RABar','RaAar','rRaar','.aRAar','.RaAar','rAaRr','raArr',
      '.gyg','.ogo','RaAa','rRar','rRa','r'
    ]),
    cloak:piece([
      '.....lllllll','...ljmmmlmmlmm','..mlmmljjjlmlll',
      '..emmlmgygmmlmm','.emmmeeoyoeemlmm','.elmeeeegeeeemlme',
      '.emeveeeeeeveemmme','eemeveeeeeeveemmme','emeevevvveevevemmme',
      'ememmgyeveegymemllm','mmgygovvvvvvogygmmm','gygo...vvvv...ogygg'
    ]),
    torso:piece([
      '.mmmlmmmlm','.elmlgymlme','eemmogyommme','emmogmymmeem','.mogueeemmm',
      '.ogvooyguuu','.uubugyguuu','.emveeommmme','emeevvvveemm','goov....voog'
    ]),
    arm:piece(['.lym','jmlmm','mmmee','goggo','uRorr','rroor','.ggo','.xfx']),
    boot:piece(['.evv','omem','gooo','oruR','uurrR','duuuu']),
    quiver:piece(['wh..w','hh..hh','.og.go','.yo.oo','.uogou','ygggoou','ogouuuo','uoRruuo','uoRruuo','oygggoo','.ouuuo']),
    bows:['j','E','y'].map(gem=>piece([
      'g','yy','.og.g','..yyg','...ogy','....oyg','.....oge','......og','......og',
      '......gy','.....og'+gem,'.....uu','.....go','.....uu','.....og'+gem,
      '......gy','......og','......og','.....oge','....oyg','...ogy','..yyg','..og.g','.og','yy','g'
    ]))
  };
  const rogue={
    hair:piece([
      '......q..QV..V',
      '....p.QVqVVVQ..V',
      '...qqVVVVVVVqVVVq',
      '..qVVIqVVqqVIVqqVq',
      '.pIVIqVVVqVqIIVIqq',
      '.pIIIIVqVIIVIIqIIIq',
      'pIiiIIVIIIIIIiiIIqI',
      'pIidiiiIIiIIiiiiiII',
      'piiddiidiIiiididiiI',
      '.iiddidiiiiiidiidii',
      '.iiddiidiidiidiiidi',
      '.iid...........idii',
      'piid...........idii',
      'piid...........idii',
      '..id...........idi',
      '.iid...........idi',
      '.id.............ii',
      '.i'
    ]),
    back:piece([
      '....IIIVVVIIVVII',
      '..qIVIIIVVqIIVIII',
      '.IIIiiiVVIiVIIiIII',
      'iIiiIiIiiiiIiIiIiiI',
      'iiiiiIiiiIiiiiIiiIi',
      'iIiIiiiiiIiiiiiiiiI',
      'iIiiiidiiIiiidiiiIi',
      'diiiiddiidiiddiiiid',
      '.iiidiidiidiidiiiid',
      '..idiiddiddiddiiid',
      '.iddiddddiiiddd.di',
      '.id.d.iiidi.di...i',
      '.i.....di...d'
    ]),
    tail:piece([
      '.....qqQQq','...qQqVqVIV','.qVVIIIIIIIi','qVIIiIiiiIIIi',
      'VIiIiidii.iIi','iiiiddi...ii','iiiidd.....i','iidiid','iid.i','id','i'
    ]),
    band:piece([
      'PMNNNNNNNNNNNNNMM',
      'DMMMMMMMyMMyMMMMD',
      'DDDDDDDyWWzWyDDDD',
      '....DDDMzyzyMDD'
    ],false),
    mask:piece([
      '..xfffhhhfff',
      '.xxffffFfffff',
      'ffkkkfffffkkkF',
      'ffFwykFFFkywfF',
      'xfFAokFFFkoAfF',
      'pndddkkknddddp',
      'dpnnbbbbnndppi',
      '.dpnnnnnnnpid',
      '.ddppnnnnppdd',
      '...dddddddd'
    ]),
    torso:piece([
      '.pnppPPpqpp','.pnnpppppnn','pPPnnpgyonnP','.qpnnognnnp',
      '.ppnognnppp','.uuggygguoo','.uudogouuud','.pnnndddnpp',
      'qpnnpdddpnpq','ppqp.....pPP'
    ]),
    coat:piece([
      '...qPQQQQQqP','..qPpppppppPq','..qPppqpPpppq','..PpqqPPpqppP',
      '.qPppqpqpPppPq','.PpppPPqpppppP','qpppppppppppppq',
      'PPpppdpppdppppP','ppppdpppppdpppp','qqpppdddddpppqq','..PP.......PP'
    ]),
    scarf:piece([
      '..NNNNNNNNNNNNM','MNNNNNMMMMMMNNNM','NNMMMDMMMMMMMNMM',
      '.MMDDMNNMMMMMMD','..DDMMMMMMMMDD','....DDDDDDD'
    ]),
    ribbon:piece([
      'NN............NN',
      '.MNNNN.....MNNNNM',
      '..MMNNNNNNNNMMMD',
      '...MMMNNNNMMMDD',
      '..MMDDMMMMMDD',
      '.MD....DDDD'
    ]),
    sash:piece(['...MMMN','..MNMMN','.MNMM','MMM','MD']),
    boot:piece(['.pip','.pnd','bdbd','dnnb','dpnpp','kdddk']),
    arm:piece(['.qPP','qPpdp','pppdd','ddndn','gogoo','nnndd','bbnnd','.ddd']),
    blades:['Q','E','N'].map(gem=>piece([
      '......i...........W',
      '......g.........WWh',
      '......yo...WWWWWsh',
      'gupqp'+gem+'gyWhhhhhhst',
      '......yo'+gem+'bbtttt',
      '......g',
      '......i'
    ]))
  };
  const knight={
    crest:piece([
      '...CEEEESSSC','..SESSSSSSCCc','.ESSSCCSCCccCc','SSCCCccCCccic',
      'CCcccccicciii','Ccciii..ciiC','cci.....icC','ci......ic','i.......o'
    ]),
    helm:piece([
      '.......shyysst',
      '.....shWWyyhhhst',
      '....shhhWyyhhhsst',
      '...shhhsWyzhsshsst',
      '..thhhsssygsssssstb',
      '..shsssttygttsssstb',
      '.tttsttttzgtttttttb',
      '.btttttogyzgottttbb',
      '.btboogyWzzzygoobtb',
      '.oggyyyggEEggyyyggo',
      '.yyoobnncWWcnnbgooy',
      '.gokkkkkkSSkkkkkkog',
      '.gotkUEEkCCkEEUktog',
      '.gotbkCSkCCkSCkbtog',
      '.gsttbkkkyykkkbttsg',
      '.ghsttbtsyystbttshg',
      '.gshsstksygsktsshsg',
      '..gtsttksygskttstg',
      '...gbbtstygtstbbg',
      '....ogbtsyystbgo',
      '......ggyygygg'
    ]),
    back:piece([
      '.......shyysst',
      '.....shWWyyhhhst',
      '....shhhWyyhhhsst',
      '...shhhsWyzhsshsst',
      '..thhhsssygsssssstb',
      '..shsssttygttsssstb',
      '.tttsttttzgtttttttb',
      '.btttttttygttttttbb',
      '.btbbbbbbygbbbbbbtb',
      '.oggyyyggyyggyyyggo',
      '.yyooobbnobbbbooooy',
      '.gotbtssstttssstbog',
      '.goshhsssttsshhstog',
      '.gotsssttttttssstog',
      '.gstttbbbbbbbbtttsg',
      '.ghstnbbbbbbbnntshg',
      '.gshsstttttttttshsg',
      '..gtsttbbbbbbttstg',
      '...gbbttttttttbbg',
      '....ogbbbbbbbbgo',
      '......gggggggg'
    ]),
    wing:piece(['z','wz','hyz','shyz','.ssyg','yyshg','.oysy','..go','.oo']),
    cape:piece([
      '....SSSSSSSCSSSS','...SCCCSSSSCccCCS','..SCCCcCzygCcCCCCS',
      '..CCCccCCyCCccCCCc','..CCccCCgogCCccCCc','..CcccCCgogCCcccCc',
      '.CCcccCCCgCCCcccCCc','.CCcccCcccccccccCcc','.CcccCccicccciCCCcc',
      'cCcccCccicccciCCCccc','cCcccCcciicciicCCccc','cccccCcciicciicCcccc',
      'gggggggggggggggggggo','ooooo.ooooooo.oooooo'
    ]),
    torso:piece([
      '..sygtttttgys','..hygysssygyh','.shhyyyyyyyhhs','.shhssygssshhs',
      '.tshhsygsshhsb','.btsshygsssttb','..nbtsygsttbb','..uuggCgguuuu',
      '..oogoEgooogo','.ostttgtttttso','oghssbybbsshgo','tttbb..bbttt'
    ]),
    arm:piece(['..yygg','.ywhhsgo','ghhhssgo','gsssttgo','yygggggo','.ttbttb','.shhssb','..tttb','..gooo','..bbbn']),
    boot:piece(['.gooo','.tstt','thhss','stttb','bstsss','nntttt']),
    shield:['S','E','N'].map(gem=>piece([
      '......yzg','...yyyzWyggg','yyzyhhsysssyyy','yhsssttottsshy',
      'ysbCCCCgCCCbsy','gtcCcccycccCtg','gtcCccyyyccCtg',
      'gtcccygygycctg','gtccygg'+gem+'ggyctg','gggyyg'+gem+'W'+gem+'gyygg',
      'gtccygg'+gem+'ggyctg','gtcccygygycctg','gtcCccyyyccCtg',
      '.gtcCccyccCtg','.gstcccgcctsg','..gttcoyottg','...gstcytsg','....ggtygg',
      '......ogo','.......g'
    ])),
    hammers:['S','E','N'].map(gem=>piece([
      '...............gyyyyg',
      '..............gyWhhhgg',
      '..............gysshtgg',
      '...............goooggo',
      'ogyoyoyoyoyogogthyyttg',
      'gogogogogogogyhty'+gem+gem+'ghtg',
      'ououououououoogthyyttg',
      '...............goooggo',
      '..............gyssstgg',
      '..............gyhtttgg',
      '...............gggggo'
    ]))
  };
  const fist=piece(['.tg','sbnn','bnnn','.dd']);
  const eyeShut=piece(['kkk...kkk'],false);
  const bracers=[
    piece(['mmmeoguuuo','eevvggoorg','veeeoguuuo','vvvvuouuuu']),
    piece(['qqPpiqiqiq','PPpiiPPPPi','pppiiiiiip','dddddddddd']),
    piece(['gsshysshtg','yhhhysshsg','gsstgssttg','obtbooboob'])
  ];
  window.drawAlly=function(job,c,t,dir,walk,sw=-1,roll=-1,tier=1,hurt=0){
    if(job==='summoner')return window.drawSeobi(c,t,dir,walk,sw,roll,tier,hurt);
    const archer=job==='archer',shade=job==='rogue',guard=job==='guardian';
    const parts=archer?ranger:shade?rogue:knight;
    const flip=cos(dir)<-.18,back=sin(dir)<-.43,side=abs(cos(dir))>.64;
    const aim=atan2(sin(dir),flip?-cos(dir):cos(dir));
    const rolling=roll>=0,attack=sw>=0&&!rolling;
    const tick=t*(walk?15:3.2),step=walk&&!rolling?round(sin(tick)*2):0;
    const bob=rolling?1:walk?-Number(abs(step)===2):Number(sin(tick)>.42);
    const twitch=round(sin(t*(walk?11:4))),turn=side?1:0;
    const rank=min(2,max(0,(tier|0)-1));
    const blink=hurt>0||(t+.7)%4.8<.11;
    const put=(s,x,y)=>c.drawImage(s,round(x)-1,round(y)-1);
    c.save();c.imageSmoothingEnabled=false;
    if(flip)c.scale(-1,1);
    if(rolling){c.translate(0,-15-round(4*sin(roll*PI)));c.rotate(roll*PI*2);c.translate(0,15)}
    if(hurt>0)c.translate(-1,-1);
    function forearm(sign,x,y){
      const start=sign*(guard?10:6),dy=y+11-bob;
      c.save();c.translate(start,-11+bob);c.rotate(atan2(dy,x-start));
      c.scale(max(.3,Math.hypot(x-start,dy)/10),1);
      put(bracers[archer?0:shade?1:2],0,-2);
      c.restore()
    }
    function armament(other){
      c.save();
      const reach=attack?sin(sw*PI):0;
      const sign=other?-1:1;
      if(archer){
        const a=attack?aim:back?-.3:-.22+.055*sin(tick);
        const x=10+round(cos(a)*(4+reach*3)),y=-10+bob+round(sin(a)*(4+reach*4));
        forearm(1,x,y);c.translate(x,y);
        c.rotate(a);
        c.strokeStyle='#ffe7a9';c.lineWidth=.65;
        c.beginPath();c.moveTo(-6,-12);c.lineTo(attack?-6-max(0,6-sw*22):-7,0);c.lineTo(-6,12);c.stroke();
        put(ranger.bows[rank],-6,-13);
        if(!attack||sw<.18){
          c.fillStyle='#ffc876';c.fillRect(-8,-1,15,1);c.fillStyle='#bffff6';c.fillRect(6,-2,2,3);c.fillRect(8,-1,2,1)
        }
        put(fist,-2,-2)
      }else if(other&&guard){
        c.translate(-11+round(reach*2),-13+bob+round(.5*step));
        c.rotate(-.09+sin(tick)*.025);put(knight.shield[rank],-7,-8)
      }else{
        const sweep=attack?(flip?-1:1)*sign*(sw*3.4-1.7):0;
        const a=attack?aim+sweep:other?PI-.27:shade?-.87:-1.02;
        const x=sign*(guard?12:9)+round((attack?cos(a)*5:-step*.55)*reach);
        const y=-9+bob+round(7*sin(a)*reach);
        if(attack)forearm(sign,x,y);
        c.translate(x,y);
        c.rotate(a+.025*sin(tick));
        if(guard)put(knight.hammers[rank],-4,-5);
        else put(rogue.blades[rank],-4,-3);
        put(fist,-2,-1)
      }
      c.restore()
    }
    const behind=rolling||(attack?sin(aim)<-.35:back);
    if(behind){armament(false);if(!archer)armament(true)}
    if(!back)put(parts.cloak||parts.coat||parts.cape,guard?-10:-9,(guard?-16:-14)+bob);
    put(parts.boot,guard?-6+step:-5+step,-6-Number(step<0));
    put(parts.boot,1-step,-6-Number(step>0));
    c.save();c.translate(0,bob);
    if(archer)put(ranger.quiver,-12,-24+twitch);
    if(shade){put(rogue.ribbon,walk?-24:-21,-15+twitch);put(rogue.sash,-16,-12-twitch)}
    put(parts.arm,(guard?-12:-9)-step,-14);
    put(parts.torso,guard?-7:-6,-15);
    put(parts.arm,(guard?5:4)+step,-14);
    if(back)put(parts.cloak||parts.coat||parts.cape,guard?-10:-9,guard?-18:-15);
    if(shade)put(rogue.scarf,-8,-17);
    c.translate(turn,0);
    if(archer){
      if(!back){
        put(ranger.face,-7,-25);
        if(blink)put(eyeShut,-4,-19);
        put(ranger.hood,-11,-35);
        put(ranger.fringe,-8,-30);
        put(ranger.braid,-10-twitch,-21);
      }else{
        put(ranger.rear,-11,-35);
        put(ranger.quiver,-9,-19);
        put(ranger.braid,-3+twitch,-22)
      }
      put(ranger.feather,-12,-37+twitch)
    }else if(shade){
      put(rogue.tail,-15,-36+twitch);
      put(rogue.hair,-10,-33);
      if(back)put(rogue.back,-9,-28);
      else{
        put(rogue.mask,-7+turn,-25);
        if(blink)put(eyeShut,-4,-21)
      }
      put(rogue.band,-9,-26)
    }else{
      put(knight.crest,-10+twitch,-41);
      put(back?knight.back:knight.helm,-10,-34);
      put(knight.wing,-13,-30);
      c.save();c.scale(-1,1);put(knight.wing,-13,-30);c.restore()
    }
    c.restore();
    if(!behind){if(!archer)armament(true);armament(false)}
    c.restore()
  };
  window.drawArrow=function(c,s,t){
    c.save();c.rotate(s.a);if(s.charged)c.scale(1.2,1.2);
    const hue=s.charged?'#ffb336':'#88ffc6';
    const tail=c.createLinearGradient(-84,0,5,0);
    tail.addColorStop(0,hue+'00');tail.addColorStop(1,hue+'aa');
    c.fillStyle=tail;c.fillRect(-84,-4,85,8);
    c.lineWidth=2;c.strokeStyle='#161732';c.fillStyle=hue;
    c.beginPath();c.moveTo(14,0);c.lineTo(-3,-9);c.lineTo(0,-3);c.lineTo(-28,-3);
    c.lineTo(-35,-8);c.lineTo(-42,-8);c.lineTo(-37,0);c.lineTo(-42,8);
    c.lineTo(-35,8);c.lineTo(-28,3);c.lineTo(0,3);c.lineTo(-3,9);c.closePath();c.fill();c.stroke();
    c.fillStyle='#fff8d7';c.fillRect(-32,-2,40,2);
    if(s.charged)for(let n=0;n<6;n++)c.fillRect(-11*n-7,round(sin(n*2+t*21)*7),3,3);
    c.restore()
  };
})();
