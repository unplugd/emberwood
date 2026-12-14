(() => {
  'use strict';
  const pal = {
    k:'#17162c', d:'#30273d', b:'#533443', l:'#925442', o:'#d58049',
    n:'#242644', m:'#384268', u:'#53698c', v:'#8cacc1',
    a:'#777598', s:'#b9bdcf', h:'#ece8e0', w:'#fffbe6',
    f:'#ffe2a1', g:'#f2ad42', c:'#e26e49', p:'#ffa867', e:'#ffce85',
    r:'#891938', R:'#d92539', T:'#ff5040', Y:'#ff9061', q:'#50e8da',
    i:'#5d81ab', j:'#a0cde0', z:'#e2ffff', W:'#ffffff'
  };
  function sprite(rows,openTop=false) {
    let canvas=document.createElement('canvas');
    canvas.width=Math.max(...rows.map(l=>l.length))+2;
    canvas.height=rows.length+2;
    const C=canvas.getContext('2d');
    for(let pass=0;pass<2;pass++) rows.forEach((row,y)=>{
      [...row].forEach((key,x)=>{
        if(!pal[key]) return;
        C.fillStyle=pass?pal[key]:pal.k;
        if(pass) C.fillRect(x+1,y+1,1,1);
        else { C.fillRect(x,y+1,3,1); C.fillRect(x+1,y+(openTop?1:0),1,openTop?2:3); }
      });
    });
    return canvas;
  }
  const hair=sprite([
    '............w',
    '......w....wh..w',
    '.......wwwwwhhwh',
    '...w..wwwwwwwhhh',
    '....wwwwwwwwwwhhh',
    '..wwwwwwwwwwwwwhhhh',
    '...wwwwwhwwwwwwhhh',
    '..whwwwhhwwwwhhwhhh',
    '.hhhwhwwhwwwhhhhhhhs',
    '...hhhhshwwhhshhhhs',
    '..hhhhhshwhhsshhshsh',
    '.hshhhsshhhsashhass',
    '...shs..hhs..s...hs',
    '..ss....hs.......ssh',
    '...s....s.........s',
    '...s'
  ]);
  const rear=sprite([
    '...hhhhhhwwwhhhhh',
    '..hhhhhhhhhwhhhhhh',
    '...hhhshhhhhhhshh',
    '..shhsshshhhshshhs',
    '..shhsashshhssasss',
    '.saassaasshsaassass',
    '...as..asassaa.sa',
    '.......a..sa'
  ],true);
  const face=sprite([
    '..ccccccccccc',
    '.cpppppppppppc',
    '.cpeeeeeeeeeep',
    '.cpeeeeeeeeeep',
    'pcpeekkpeeekke',
    'ecpeeWkeeeeWke',
    'pcpeekkeeeekke',
    '.cpeeuueeeeeuue',
    '..cpppeeeeeppp',
    '...cppeeeeeeep',
    '.....cpppppp'
  ]);
  const tunic=sprite([
    '.ummmmmmmu',
    'ummmumnmumm',
    'mmnnngnnnmm',
    'mnmmngnmmnn',
    '.nmmngnmmn',
    '.llbbggbbl',
    '.bbddfgddb',
    '.ummnknnmmu',
    'ummnnkknnmm',
    'ggnn...nngg'
  ]);
  const boot=sprite(['.mmn','.nnn','olll','bbbl','dbbll','ddddb']);
  const sleeve=sprite(['.ggl','gumm','ummn','mnnn','olll','bddd','.bbd']);
  const hand=sprite(['.olb','llbb','bddb']);
  const scarf=sprite([
    '.TTTTTTTTTTTR',
    'TYTTTRRRRRTTTR',
    'TRRRRRrrRRTTR',
    '.RrrrRRRRTTR',
    '...rrrRRRrr',
    '.....rrr'
  ]);
  const tails=[
    sprite(['.TTTT','..RRRTTT....TTT','RRRRRRRRTTTTTTRR','..rrrrRRRRRRRRrr','......rrrrrrr']),
    sprite(['..TTTTTT','...RRRRRTTTT.TT','RRRRRRRRRRTTTTRR','..rrrrrrRRRRRRrr','........rrrrrr']),
    sprite(['......TTTTTTTT','..TTTTTRRRRTTTRR','...RRRRRRRRRRRrr','RRRRRRrrrrrrrr','...rrr'])
  ];
  const swords=['j','q','g'].map(gem=>sprite([
    '........f',
    '.......gf',
    '.......gg.WWWWWWWWWWWWWWWWWWW',
    'f......fgfzzzzzzzzzzzzzzzzzzzzW',
    'gldldlf'+gem+gem+'g'+gem+gem+'jjjjjjjjjjjjjjjjjjzzzW',
    'o......ggliiiiiiiiiiiiiiiiiijjW',
    '.......og.uuuuuuuuuuuuuuuuuuu',
    '.......lg',
    '........g'
  ]));
  const {sin,cos,round,PI}=Math;
  window.drawHero=function(ctx,t,dir,walk,swing,roll,level){
    const rolling=roll>=0, slash=swing>=0&&!rolling;
    const left=cos(dir)<-.18, back=sin(dir)<-.43, side=Math.abs(cos(dir))>.64;
    const tick=t*(walk?15:3.5);
    const step=walk&&!rolling?round(sin(tick)*2):0;
    const bob=rolling?1:walk?-Number(Math.abs(step)===2):Number(sin(tick)>.42);
    const turn=side?1:0;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    if(left)ctx.scale(-1,1);
    if(rolling){
      ctx.translate(0,-14-round(4*sin(roll*PI)));
      ctx.rotate(roll*PI*2);
      ctx.translate(0,14);
    }
    function put(img,x,y){ctx.drawImage(img,x-1,y-1);}
    const angle=slash?(left?PI-dir:dir)+(left?-1:1)*(3*swing-1.5):
      rolling?-.5:back?-1.05:side?-.75:-.98;
    const behind=slash?sin(angle)<-.22:back||rolling;
    function sword(){
      ctx.save();
      const x=slash?round(7*cos(angle)):9;
      const y=slash?round(8*sin(angle))-12:-8;
      ctx.translate(x,y+bob);
      ctx.rotate(angle+(slash||rolling?0:.035*sin(tick)));
      put(swords[level-1]||swords[0],-5,-4);
      put(hand,-2,-1);
      ctx.restore();
    }
    if(behind)sword();
    put(boot,-5+step,-7+(step<0?-1:0));
    put(boot,1-step,-7+(step>0?-1:0));
    ctx.translate(0,bob);
    const tail=()=>put(tails[[0,1,2,1][Math.floor(t*(walk?12:6))%4]],-18-(walk?2:0),-15+(walk?-1:0));
    if(!back)tail();
    put(sleeve,-8-step,-12);
    put(tunic,-5,-14);
    put(sleeve,5,-13);
    if(back)tail();
    put(scarf,-7,-17);
    ctx.translate(turn,0);
    if(!back)put(face,-7+turn,-24);
    put(hair,-10,-35);
    if(back)put(rear,-10,-24);
    ctx.translate(-turn,-bob);
    if(!behind)sword();
    ctx.restore();
  };
})();
