(() => {
  'use strict';
  const {abs,round,sin,cos,PI}=Math;
  const ink={
    k:'#15112f',d:'#241c4c',n:'#352761',m:'#4d3a8a',v:'#7553be',p:'#ab7fef',l:'#d9befc',
    o:'#8b472e',r:'#bf6638',g:'#f8ab45',y:'#ffe18b',w:'#fffdd5',W:'#fff',
    a:'#21507b',b:'#277a93',c:'#36b9bc',e:'#57e6d3',t:'#a3fff0',i:'#e0fff8',
    x:'#d27159',s:'#fdab79',f:'#ffdab0',h:'#ffe9c8',u:'#ff8c95',j:'#e454a5'
  };
  // Pre-rasterize individual pieces so each animated frame only composites sprites.
  function sprite(rows,outline=true) {
    const canvas=document.createElement('canvas');
    canvas.width=2+Math.max(...rows.map(row=>row.length));canvas.height=rows.length+2;
    const pen=canvas.getContext('2d');
    for(let pass=outline?0:1;pass<2;pass++)rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++){
        const col=ink[row[x]];if(!col)continue;
        pen.fillStyle=pass?col:ink.k;
        if(pass)pen.fillRect(x+1,y+1,1,1);
        else{pen.fillRect(x,y+1,3,1);pen.fillRect(x+1,y,1,3)}
      }
    });
    return canvas;
  }
  const hat=sprite([
    '......pmvvvvppp',
    '.....vnddmpppvmvn',
    '.....m..dnnvmmnmvv',
    '.......dndvvmnngnmp',
    '........mmvnnngwgnmv',
    '.......vvmnmmnngnnnmv',
    '.......mvnynmnnydnndm',
    '......pmmnnnndnddnjdnm',
    '.....vmmmmndddddnnunndn',
    '.....yggggroooooorrggygr',
    '...pvmmddrgyyyyyyggodnmmpv',
    '.ypvmnmmnnddddddnddnmnvvvpg',
    'gygvvvvmnnnnnnmmmmmvvvvvgggyg',
    '.nmgymvvvppppppppvvvvvgygmdn',
    '...ddnmggrryyyyyyrrggmnddd',
    '......ddnnmmmmmmmmmnnnd'
  ]);
  const crest=sprite([
    '..y','..w','.yeg','gwiey','.yeg','..g'
  ],false);
  const head=sprite([
    '..abccccccccccba',
    '.abceeeeeeeeeecba',
    '.bceeeeeeeeeeeeeb',
    'beeeettteetteeeccb',
    'cetttteeeecetttdeb',
    'bceeeeeeeccceeeccb',
    'bbceeceecccbceccbb',
    'abccccecbbcbecbcba',
    'abbcbccbaabcccbbba',
    'abbabcbbbaabbcbcb',
    '.aabbbbbbaabbbbbb',
    '.baabcbbbaabbabbb',
    '..abcbbaaaaabbcab',
    '..abcba....abcbba',
    '.abbba......abbba',
    '.bba..........abb',
    '.a..............a'
  ]);
  const face=sprite([
    '..xxxxxxxxxxx',
    '.xsssssssssssx',
    '.xsffffffffffs',
    '.xsffhhhhhhhfs',
    '.ssfhhhhhhhhff',
    'xsffhhhhhhhhffs',
    'ssffhhhhhhhhffs',
    '.sffhhhhhhhhff',
    '..suuffffffuus',
    '...sffffffffs',
    '.....sssss'
  ],false);
  const eyes=sprite([
    'kkk...kkk',
    '.Wk...Wk',
    '.nk...nk',
    '.vp...vp',
  ],false);
  const shut=sprite(['kkk...kkk'],false);
  const bangs=sprite([
    '.bccceeeeeeeeeebb',
    'ceeeettttteeetecb',
    'etietteteeetieeec',
    'ceeeceeeccceecceeb',
    'beccbcecbbcecbbceb',
    'becabecba.bba..bec',
    'bcc..cb...a.....cc',
    'bbb..a..........bc',
    'cb..............bb',
    'eb...............cb',
    'cba.............ab',
    'bba.............ba',
    'ab..............a'
  ],false);
  const braid=sprite([
    '.bcce','bceetc','bceecb','.bccb','.bcb',
    '.ygg','.gbb','bcec','btecb','becb','.bcb',
    '.gr','.yy','betc','cec','bec','.cb','..b'
  ]);
  const coat=sprite([
    '...ppvvvm...','..vmnmmnmv..',
    '.mmmnngnnmm.','.vmnnngnnmm.',
    '..mrdnddrm..','..rrrggrro..',
    '.vmmnygnnmv.','.vmmndddnmv.',
    'pvmnmdvmmnvv','vmnndvpvvnnm',
    'mnddmplpvmnd','gygygggyyggg',
    '..mnn..ddnm.'
  ]);
  const cape=sprite([
    '....vvvvmvvmv',
    '...vmnnnnnnnmv',
    '..vmnndddndddm',
    '..mmnngnnnnndmm',
    '.vvmngygndnddnmp',
    '.vmmnngdnnynddnm',
    '.mmnnndnnnndndmm',
    'pvmnnmndnndnddnmv',
    'vmmnmmnnnnndddnnmp',
    'mnnmmmnnyndddnnnmv',
    'mgnnnnngygnnnnnngm',
    'g.ygggggrggggggy.g',
    '...ddnnmvmnnddd'
  ]);
  const clasp=sprite([
    '.pvmmmmmmmmmp',
    'vmmmnnnndnnmmv',
    '.mgygggyggygm',
    '...mmgitgmn',
    '.....geg',
    '......r'
  ]);
  const sleeve=sprite(['.vpv','vmmmv','vmnnm','mnddn','mgyrg','.fff','.ss']);
  const boot=sprite(['.dnn','rggn','ommn','mndd','dnddd','ddddd']);
  const wand=sprite([
    'g','yr','nm','ng','dn','mv','mn','dn','yg','om','mn','mr','mm','nd','mr','mn','yv','gy','mn','gn','gy','yg','m'
  ]);
  const gems=['e','p','y'].map(color=>sprite([
    '....w',
    '...y'+color+'y',
    '...'+color+'i'+color,
    'g.'+color+'iW'+color+'c.g',
    'ry'+color+'i'+color+color+'byg',
    '.y.'+color+color+'c.y',
    '.gy.b.gy',
    '..gy.yg',
    '...gyg',
    '....r'
  ]));
  const hand=sprite(['.ss','fsfs','ssx'],false);
  const flutter=sprite(['.mmmp','..vmvmm...pvmmmp','...nvvvmmvvmnmmvv','.....mnmnmnmngmg','.......ddndddnd']);
  function shine(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'df');g.addColorStop(.42,col+'74');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function sparkle(c,x,y,s,col){
    c.fillStyle=col;
    x=round(x);y=round(y);
    c.fillRect(x-s,y,2*s+1,1);c.fillRect(x,y-s,1,2*s+1)
  }
  window.drawMage=function(c,t,dir,walk,swing,roll,level,hurt=0){
    const rolling=roll>=0,casting=swing>=0&&!rolling;
    const left=cos(dir)<-.18,back=sin(dir)<-.43,side=abs(cos(dir))>.64;
    const phase=t*(walk?14:3.4),step=walk&&!rolling?round(sin(phase)*2):0;
    const bob=rolling?2:walk?-(abs(step)===2?1:0):+(sin(phase)>.5);
    const extension=casting?Math.min(1,swing*7,(1-swing)*2.2):0;
    const turn=side?1:0,tilt=round(sin(t*(walk?10:3))*1);
    const put=(img,x,y)=>c.drawImage(img,round(x)-1,round(y)-1);
    c.save();c.imageSmoothingEnabled=false;
    if(left)c.scale(-1,1);
    if(rolling){
      c.translate(0,-17-round(4*sin(roll*PI)));c.rotate(2*PI*roll);c.translate(0,17)
    }
    if(hurt>0)c.translate(-1,-1);
    const idle=-1.29+.046*sin(phase);
    const aim=Math.atan2(sin(dir),left?-cos(dir):cos(dir));
    const angle=rolling?-.86:idle+(aim-idle)*extension;
    function staff(){
      c.save();
      c.translate(9+round(5*cos(angle)*extension),-10+bob+round(5*sin(angle)*extension));
      c.rotate(angle+PI/2);put(wand,-1,-15);
      const col=level===3?'#ffcc57':level===2?'#c784ff':'#4effef';
      shine(c,0,-17,7+sin(t*5)+extension*6,col);
      put(gems[level-1]||gems[0],-4,-21);
      if(extension>.1){
        for(let k=0;k<4;k++){
          const a=t*14+k*PI/2,r=3+extension*5;
          sparkle(c,r*cos(a),-17+r*sin(a),1,k%2?'#fffddd':col)
        }
      }
      if(sin(t*3)>.5)sparkle(c,-2,-19,1,'#ffffff');
      put(hand,-2,-1);c.restore()
    }
    if(back||rolling)staff();
    put(boot,-5+step,-6-(step<0?1:0));put(boot,1-step,-6-(step>0?1:0));
    c.translate(0,bob);
    if(!rolling)put(flutter,walk?-19:-16,-13+tilt);
    put(head,-9+turn,-27);
    put(sleeve,-9-step,-13);
    if(!back)put(cape,-9,-16);
    put(coat,-6,-16);
    put(sleeve,5+round(extension*3*cos(angle)),-13+round(extension*5*sin(angle)));
    if(back)put(cape,-9,-16);
    else put(clasp,-7,-16);
    c.translate(turn,0);
    if(!back){
      put(face,-7+turn,-25);
      const blink=hurt>0||rolling||(t+1.25)%4.75<.13;
      put(blink?shut:eyes,-4+turn,blink?-18:-20);
      put(bangs,-9,-28);
      put(braid,-11-(walk?1:0),-22+tilt);
      sparkle(c,-10,-16+tilt,1,'#ffe07a')
    }else{
      put(head,-9,-27);
      put(braid,-4+tilt,-24)
    }
    put(hat,-15,-40+(rolling?1:0));
    if(!back)put(crest,6,-34);
    c.fillStyle=ink.g;c.fillRect(-10,-37,1,4+tilt);
    sparkle(c,-10,-33+tilt,1,ink.y);
    if(cos(t*2.6)>.8)sparkle(c,back?-6:8,-31,1,'#fffde7');
    c.translate(-turn,-bob);
    if(!back&&!rolling)staff();
    c.restore()
  };
  window.drawMissile=function(c,s,t){
    const charged=!!s.charged,col=charged?'#ffbd46':'#4fffe4',rim=charged?'#ff7735':'#7765ff';
    c.save();c.rotate(s.a);if(charged)c.scale(1.28,1.28);
    shine(c,0,0,30+sin(t*19)*2,col);
    c.fillStyle=rim;
    c.beginPath();c.moveTo(-51,0);c.lineTo(-7,-9);c.lineTo(9,-6);c.lineTo(14,0);c.lineTo(9,6);c.lineTo(-7,9);c.closePath();c.fill();
    c.fillStyle=col;
    c.beginPath();c.moveTo(-41,0);c.lineTo(-4,-8);c.lineTo(8,-5);c.lineTo(13,0);c.lineTo(8,5);c.lineTo(-4,8);c.closePath();c.fill();
    c.fillStyle='#fff';c.fillRect(-18,-2,27,4);c.fillRect(-6,-5,11,10);
    for(let j=0;j<8;j++){
      const a=t*24+j*PI*.4;
      sparkle(c,-6-j*6,sin(a)*(charged?12:8),j<5?2:1,j%2?col:'#fff')
    }
    if(charged){
      c.strokeStyle='#fff4ac';c.lineWidth=2;c.beginPath();c.ellipse(-5,0,6,14,sin(t*18)*.36,0,PI*2);c.stroke()
    }
    c.restore()
  };
})();
