(() => {
  "use strict";
  const previous = window.drawFoe;
  const sprites = Object.create(null);
  // Each letter is one painted pixel. The one-pixel keyline joins neighboring runs.
  function part(name, palette, pixels) {
    const rows = pixels.trim().split(/\s+/);
    const width = Math.max(...rows.map(row => row.length)) + 2;
    const height = rows.length + 2;
    const grid = Array.from({length: height}, () => Array(width).fill(""));
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        if (rows[y][x] === ".") continue;
        for (const [dx, dy] of [[0,-1],[-1,0],[0,1],[1,0]]) grid[y+1+dy][x+1+dx] = palette.k;
      }
    }
    rows.forEach((row,y) => [...row].forEach((c,x) => {
      if (c !== ".") {
        if (!palette[c]) throw Error(name + " palette " + c);
        grid[y+1][x+1] = palette[c];
      }
    }));
    const runs = [];
    grid.forEach((row, y) => {
      for (let x = 0; x < width;) {
        const color = row[x];
        let end = x + 1;
        while (end < width && row[end] === color) end++;
        if (color) runs.push([color, x, y, end - x]);
        x = end;
      }
    });
    let canvas;
    if (typeof document !== "undefined") {
      canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const pen = canvas.getContext("2d");
      for (const [color,x,y,w] of runs) {
        pen.fillStyle = color;
        pen.fillRect(x,y,w,1);
      }
    }
    sprites[name] = {canvas,runs};
  }
  function ink(dark, shades, accents) {
    const values = [dark, ...shades.split(" "), ...accents.split(" "), "#f8eccc", "#fffbe5"];
    return Object.fromEntries([..."kabcdeuvwgi"].map((c,i) => [c,values[i]]));
  }
  function put(ctx, name, x, y, flip = false) {
    const art = sprites[name];
    if (flip) { ctx.save(); ctx.translate(x,y); ctx.scale(-1,1); x = y = 0; }
    if (art.canvas) ctx.drawImage(art.canvas,x-1,y-1);
    else for (const [color,dx,dy,w] of art.runs) {
      ctx.fillStyle = color;
      ctx.fillRect(x+dx-1,y+dy-1,w,1);
    }
    if (flip) ctx.restore();
  }
  function dot(ctx, color, x,y,w=1,h=1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  const steel = ink("#1d2235","#34394b #4e586b #748596 #a5b9bd #d9e5df","#885f40 #e88a52 #ffd48b");
  const teal = ink("#122b3a","#244457 #305e70 #347b82 #57aea8 #a3ebe1","#087c86 #29c8bc #a5ffdf");
  const flame = ink("#292032","#493345 #705064 #997185 #c7a09a #f5d8b6","#a43c42 #f57342 #ffd16d");
  const green = ink("#1c2830","#344840 #506044 #748650 #9eab65 #d2d98c","#593b34 #946749 #d4a666");
  const shell = ink("#331f32","#573146 #823c46 #ae4946 #df6551 #ffad73","#6b5361 #a18c95 #ecd09e");
  const wood = ink("#291e2c","#51303c #744537 #a36741 #cc9357 #eabe75","#553246 #ad4d64 #ff9d91");
  const ice = ink("#172d46","#2e465f #3c647f #518999 #76b6c0 #b4e4df","#287898 #5bd9e2 #d3fff5");
  const venom = ink("#251b34","#40304f #583a69 #85538c #b67bb7 #e1aadc","#846332 #d7b749 #fff18b");
  const black = ink("#181c2c","#2c3043 #404459 #595d72 #87899b #b7c1c6","#743448 #b94358 #f77d71");
  const lava = ink("#291d30","#443044 #604052 #805058 #a66965 #d99a7b","#b54439 #f78043 #ffcf67");
  const moon = ink("#221c39","#393151 #514169 #74588b #a47baa #d3add6","#947348 #dcaa61 #ffe29b");
  const ghost = ink("#182739","#293e53 #35576b #47788a #76a5aa #b0d4c8","#4b8d9b #76d1c5 #cffce0");
  part("wolfBody",steel,`
..................ddc
...............dccced.
dd...........dceeeeec.
cedd.....cccdeedddccd
.cedc..bccdddccceeeec
..cddccddddeeddddcccb
...cddcccddddccddccbb
....bcccccbbccddccabb
.....abbbccccccbbbaab
......abbbaaabbbbaaa
.......aaa...abbaaa`);
  part("wolfHead",steel,`
....d.....d
....ed...dc
....edc.ddc
...cdeedcca
.dddeeeeecc
..cdeedddccc
.cdeeeecaawcc
..cdecccbgwdda
.cceddcccccdeeea
..cddcceeeeeedaa
..ccbccdeeddaaa
...b.cccbag.g
.....cb..aa`);
  part("wolfLeg",steel,`
.cccc
.cddc
.bccb
..bc
..ac
..bc
.cdda
.ccee`);
  function wolf(c,m) {
    put(c,"wolfLeg",-8-m.step,-8);
    put(c,"wolfLeg",5+m.step,-8);
    put(c,"wolfBody",-18,-15+m.bob);
    put(c,"wolfLeg",-11+m.step,-8);
    put(c,"wolfLeg",3-m.step,-8);
    put(c,"wolfHead",2+m.strike,-22+m.bob+m.crouch);
  }

  part("mothWing",teal,`
..........eee
........edwwd
......edwwvvd
....edwwvvvud
...dwwvvvwvud
..dwvuvwwvud
.dwvukkkwuud
dwwukvwekuud
dwvukigvkuc
.wvuukvkuc
..wvvukuc
...wvvudu
....wuvvud
...dvvwwvud
..dvwwuvvuc
.dvwuuvvvuc
.dwuvwwuvc
..wvwvcuc
...wvuuc
....wuuc
.....wud
......wc`);
  part("mothCore",teal,`
d....d
.d..d
..dd
.eddc
.cwwa
.cgwg
..dda
.cddc
.dwec
..wva
..dva
..dva
...v`);
  function moth(c,m) {
    const fold = Math.sin(m.t*(m.warn?24:12)) > 0.15;
    c.save();
    c.translate(0,-16+m.hover);
    c.scale(fold ? 0.74 : 1.1,fold ? 1.06 : 0.86);
    put(c,"mothWing",1,-12);
    put(c,"mothWing",-1,-12,true);
    c.restore();
    put(c,"mothCore",-3,-20+m.hover);
    if (m.active) for(let i=0;i<4;i++) dot(c,teal.w,8+i*3,-17+Math.round(Math.sin(m.t*9+i)*3));
  }

  part("mageRobe",flame,`
......cc
....dcccb
...dddcbb
..ccddcbb
..dwwwwbc
..cduvubb
..cddccbb
.bcdccdbba
.ccdccddbb
.cddcucdbaa
.ccdcuwdbcba
.ccbcvvwbcbb
.bbabbvuvcbb
.ba.aaabvvba
.a...aa.abba
...........a`);
  part("mageHood",flame,`
.....dccc
...cdddccbb
..cddddcc.b
..cddcccc
.cddcbbccc
.cddbaaaacc
.ddcaaaakab
.ddbaaawkwb
.cdcaaagkgb
..cddbaaaab
...cdccbbb
....cdwwc`);
  part("orb",flame,`
...v
.v.wv
.vvwwv
uvwwwv
uvwigwu
.uvwwv
..uvu`);
  function mage(c,m) {
    put(c,"mageRobe",-6,-17+m.hover);
    put(c,"mageHood",-6,-27+m.hover);
    const hand=-12+m.hover-m.raise;
    dot(c,flame.c,5,hand,6,3); dot(c,flame.e,10,hand,3,2);
    put(c,"orb",8+m.strike,hand-7);
    dot(c,flame.w,10+m.strike,hand-10-(m.phase>0?1:0));
  }

  part("imp",green,`
....vwwv
...vvuuvv
..vvvvwvvv
.vvvwwwwwvv
..vwwwvvvvv
d..cddeeedcc
edccddeccddww
.ddddddaawgda
..dcccdccddcc
...bccddcedec
....bcdddaag
...uccdwwcab
..uccwvwwwub
.uvuwwvwuvuc
.ubvccuvuvcb
..cccwwwwucd
..abbvuuvcbb
..uvvwwvvuu
..bbacccbcb
..bbba.acbb
..bbba..bba
..bcca..ccb
.cccca..cccd
.uuuu...uuuu`);
  part("bow",green,`
w
.dw
..dw
.d.dv
.d..v
.d..w
d...w
d...w
d...v
.d..v
.d.v
..vw
.wv
w`);
  function archer(c,m) {
    put(c,"imp",-10,-24+m.bob);
    const bowX=6+(m.active?2:0);
    put(c,"bow",bowX,-18+m.bob);
    dot(c,green.d,3,-12+m.bob,6,2);
    const arrow=m.attack?m.strike*2:0;
    dot(c,green.w,2+arrow,-12+m.bob,11,1);
    dot(c,steel.e,12+arrow,-13+m.bob,2,3);
  }

  part("crabCarapace",shell,`
.......d......d
......ed.....ed
....dcddcccdddc
..cddddddeeddddc
.cddeddeeedddddcc
.cdeccddeeedcccdb
cddcccdddddcccddb
cdccccccddccccccb
.bcccddccccddccba
..bceeddddddecb
...bbgwgwwgwbb
.....bbabbabb`);
  part("claw",shell,`
...dd....e
..deed..de
.ddeec..dc
.dddcc..db
.ccdcc.ddb
..cddddcc
..ccdddcb
...bcccb
....bba
....ccb`);
  part("crabLeg",shell,`
....ed
...dcc
..dc.b
.cd..b
.c...a
b....a`);
  function crab(c,m) {
    for (const side of [-1,1]) {
      put(c,"crabLeg",side*(8+m.step),-7,side>0);
      put(c,"crabLeg",side*12,-6,side>0);
      put(c,"claw",side*(7+m.strike),-16-m.raise+m.bob,side<0);
    }
    put(c,"crabCarapace",-8,-16+m.bob);
    dot(c,shell.g,-3,-15+m.bob,2,2); dot(c,shell.g,5,-15+m.bob,2,2);
  }

  part("wisp",flame,`
...........v
..........vv
........vvwv
.......vvwv
...v..vvwwu....v
...vv.vwwvu...vv
...vvwwwwwv..vwv
...vwwwgwwvvvvwv
..vwwwggwwvwwwv
.vwwggggwwwwwwv
.vwggggggwwwwv
vwwggggggggwwv
vwwgggggggggwv
vwwguaaggguagw
vwwguakwggkagw
.vwguuuwgguugv
.vwwggggggggv
..vwwggauggwv
...vwwggggwv
....vvwwwwv
.....uvvvv
......uvvv
.......uvv
......vvv
.....vu`);
  function wisp(c,m) {
    put(c,"wisp",-7+m.strike,-25+m.hover);
    for(let i=0;i<3;i++){
      const age=(m.t*(m.active?11:6)+i*3)%10;
      dot(c,i===0?flame.w:flame.v,-7+i*6+Math.round(Math.sin(age)), -17-Math.round(age)+m.hover);
    }
  }

  part("lid",wood,`
...aaaauuuuuuuaaaa
..bwwbcddeeeeddwwbc
.bwwgcddeeeeedcwgwcb
.bwwbcddddddddcwwbcb
.bwwbcddccccddcwwbcb
.bwwbcdcccccddcwwbcb
.bwwbcduwwwwudcwwbcb
.bwwbcdwggggwdcwwbcb
..vwwwvwguugwvwwwwv
..aggggawggwagggaa
...ggi..awwa.igg
....g....aa...g`);
  part("box",wood,`
..a....a......a..a
..ga..gg....agg.ga
..gg.gigg..ggig.gg
.uwgggggggggggggwu
.bwwwccccccccwwwwb
.bwwbcdddccddcbwwb
.bwwbccccccbbcbwwb
.bwwbcccbbbcccbwwb
.uvwwwvvvwwwvvwwvu
..bbbaaaaaaaabbbb`);
  function mimic(c,m) {
    const gape=m.warn?2:m.attack?5:Math.round((m.phase+1)*0.5);
    const y=-11+m.bob;
    dot(c,wood.k,-8,y-gape,16,7+gape);
    dot(c,wood.v,-5,y+1,3,2); dot(c,wood.g,3,y,2,2);
    if(m.attack){dot(c,wood.v,3,y+3,10+m.strike,2);dot(c,wood.w,10+m.strike,y+2,4,2);}
    put(c,"box",-10,-10);
    put(c,"lid",-10,-19-gape+m.bob);
  }

  part("icebody",ice,`
......w
.....ww..e
...weww.de
...deddeec
..cdeedcdd
..cdccccdc
..cbawwkww
...ccbcba
...bcccbb
..deddcddcc
.cdeweeeedcc
cdeweeedddcdc
cdeedcduwdccc
.cddccwgwvccb
.cccccvwwuccb
..bcccuuvudcb
...bccdcccbc
...bbccccbb
...acbacba`);
  part("iceLeg",ice,`
.eddc
ddedcc
.dcccb
.bbbcb
.cddcc
.ccccb
deeddc
ddddcc`);
  part("iceFist",ice,`
....e
..ded
.deedc
ddedcc
cdcccb
.bccba
..bcba
.cdeed
.deddc
.ddccb
.bcbcb`);
  function golem(c,m) {
    put(c,"iceLeg",-7+m.step,-8);
    put(c,"iceLeg",1-m.step,-8);
    put(c,"iceFist",-13,-20+m.bob);
    put(c,"icebody",-7,-26+m.bob);
    put(c,"iceFist",6+m.strike,-20+m.bob-m.raise);
  }

  part("spiderLeg",venom,`
......dc
.....dcd
....dc.b
...cc..c
..cc...b
.cc....b
cc.....c
b......b
.......a`);
  part("abdomen",venom,`
....cccc
..dccddccc
.cdddeeddcc
cddwwccwwdc
cdcwvuuvwdcc
cdccwvvwcccb
cccbbwubbccb
.bcccuucccb
.bccuuuuccb
..bbcuucbb
...bbbbbb`);
  part("fangs",venom,`
...dcccc
.ccdedcccc
cddccddcccb
cckwkwkwkwb
.bwgwgwgwab
..bbccbbab
..eddbbdde
..dgb..bgd
...g....g`);
  function spider(c,m) {
    for(const side of [-1,1]) for(let i=0;i<3;i++) {
      const stride=(i%2?m.step:-m.step);
      put(c,"spiderLeg",side*(6+i*2+stride),-13+i*2+(i===0?-m.raise:0),side<0);
    }
    put(c,"abdomen",-8,-18+m.bob);
    put(c,"fangs",-3+m.strike,-11+m.bob);
    if(m.attack)dot(c,venom.w,8+m.strike,-4,1,2);
  }

  part("helm",black,`
.....uuuvv
...uvvwwwvv
.uvvwwvvvvvv
uvvvu..uu.vv
uu.......vu
........v
.....cdddc
...cdeeedcc
..cdddcddccc
..cdcccccddc
..ccbaaaakkk
..cbbwwvwwww
..bcbaaakccc
...bcbbbcddc
...bbcbccbc
....bbcbbb`);
  part("mail",black,`
..ccddcc
.ccdwwddcc
cdccuvuccbb
cdddcccddcc
.ccddddcccb
..ccddccbbb
..vwwwwwvbb
..uvvwvvub
.bcbccccccb
.bbbcbbcccb
.bcbba.bccb
.cccba..bccb
.cccca..bccb
.dddcc..cdddc`);
  part("blade",steel,`
..e
.de
.de
.de
.de
.de
.de
.de
.de
.de
.de
wcddw
..u
..u
..w`);
  part("shield",black,`
..eeecc
.eddcccc
eddccddcc
edcwwwwcc
dcbawwacc
dcbawwcbb
.ccawwbcb
.ccawwbcb
..ccwwbc
...cwwb
....cb`);
  function knight(c,m) {
    put(c,"mail",-6,-14+m.bob);
    put(c,"helm",-8,-29+m.bob);
    put(c,"shield",-12,-16+m.bob);
    c.save(); c.translate(7,-10+m.bob);
    c.rotate(m.warn ? -0.8 : m.attack ? -0.65+2.6*m.progress : 0.27);
    put(c,"blade",-2,-13); c.restore();
  }

  part("dragonWing",lava,`
..........g
.........wg
........vwd
.......vdcd
......vdccd
.....vdcccd
....vdcvvvd
...vdcvvvvcd
..vdcvvvuvcd
.vdcvvuuuvcd
vdwvvuuuuvcd
dwwvuuuuvucd
dwvvuuuvvucd
dv.vuuvvuucdc
d..vuuvuuuccc
...vuvuuucccd
...vvuuuc.ccd
...vuuuc..ccd
...v..c...ccd
...v.......cd
...........cd`);
  part("dragonBody",lava,`
.......................w
..................w...wd
.............w...wd..wdd
............wd..wdd.dcddc
w......w...wdddcdddcdddcc
wv....wd..cdddddccddddccc
.vv..wdccddddeeedddccdcccb
..vvdcddddddeeddcccccddcbb
...vddddddddcccccddcccddbc
....cdddcccccddddeedccdwvc
.....ccccccdeeedddddccvvvc
......bbbcddddddccccccvwwc
.........bcddcccbbcccvwwvb
.........bcccccbbbccvwwvb
..........bcddccccbvwwvb
...........bcdddbbvwwvb
............bccbbvwwvb
.............bbabbbbb`);
  part("dragonHead",lava,`
g.........g
eg.....g.eg
.de....eeg
..de...ee...g
...deeddd..eg
..cdedddcdeg
.ddddddeeedc
..dccdddddcccc
..dcdcckkwwcdc
.cddccckgwccddc
.ccbccdddccdddeedd
..bcccbcccdddddeda
...bccbbbaaaaaaaab
....bccbbbgg..g.g
.....bcdcccbbbba
......bcccccccb`);
  part("dragonLeg",lava,`
..dddccc
.cddcccb
.cddccbb
.cccccba
..ccccba
...bccc
...bbcb
...bccc
..cddded
.cddgegeg`);
  function wyrm(c,m) {
    put(c,"dragonLeg",-6+m.step,-10);
    put(c,"dragonLeg",5-m.step,-10);
    put(c,"dragonWing",-16,-36+m.bob+(m.phase>0?-2:0));
    put(c,"dragonWing",-7,-36+m.bob+(m.phase>0?1:-2));
    put(c,"dragonBody",-23,-22+m.bob);
    put(c,"dragonHead",2+m.strike,-29+m.bob-m.raise);
    if(m.active){
      const len=m.attack?3+m.strike:1;
      for(let i=0;i<len;i++) {
        const x=20+m.strike+i*2, y=-16+m.bob-m.raise+(i%3===0?0:1);
        dot(c,lava.v,x,y,3,i%2+2); dot(c,lava.w,x,y+1,2);
      }
    }
  }

  part("shroud",ghost,`
.........dccc
.......cdddcccc
.....ccddcddcccb
...ccdddcccddcccb
..cddddccbcccddcb
..dcdccbbccbcddcc
..dcccbcccdbbcdcc
.ccccbbcddccbbcccb
.ccbcbbcdddcbbcccb
.ccbcbbcddddcbbccbb
.bcbcbbcdccdcbbccbb
.bcbcbcddccdcbbccbb
.ccbcccdccbbccbcccb
.ccbccddcbbbccbcccb
.ccbccdcbbbbccbbccb
.cbbcddcbbbbbccbccc
.cbccdccbbbbbcdbccc
.cbccdccbabbccdbcccb
.bbccdccaaabccdbcccb
.bccddcbaaabccdbcccb
.bccdcbaa.abbcdcbbcc
.ccccaab...abccdbbcc
.cccb.ab...abbcdbbcc
.ccc..a......bbcbbbc
.ccb.........abbb.bc
.cb...........abb..b
.b.............ab`);
  part("skullHood",ghost,`
.........dcc
.......cdddcc
.....cddddddcc
....cdddccdddcc
...cddcccccddccb
..cddccbbcccccdb
..ddccbaabbbcccb
.ccccbegggedbccc
.cccbeigggggedcc
.cccbdakgkkagdbb
..ccbawkgkwvgcbb
..cbbeegaggedcbb
...cbbegdgddccbb
...ccbegegeccb
....ccbddddbb
.....ccbbbb`);
  part("scythe",ghost,`
..........eeddd
.......eeeeeeddcc
.....eeedccbbbddcc
...eeedcc....bbcddc
..eedcc.......bcddc
.edcc..........ccddb
edc..........w.cccdd
dc..........ww...ccd
c...........w....bcc
...........ww.....bc
...........w.......b`);
  function reaper(c,m) {
    put(c,"shroud",-9,-27+m.hover);
    put(c,"skullHood",-7,-38+m.hover);
    c.save(); c.translate(7,-18+m.hover);
    c.rotate(m.warn?-0.28:m.attack?-0.3+1.15*m.progress:0.10);
    dot(c,ghost.k,0,-13,3,31); dot(c,ghost.c,1,-13,1,30);
    put(c,"scythe",-11,-22);
    dot(c,ghost.e,0,0,3,3);
    c.restore();
    dot(c,ghost.v,-10,-5+m.hover);dot(c,ghost.w,-12,-7+m.hover);
  }

  part("gown",moon,`
.......ccdc
......cdddcc
...ccdddedddcc
..cddddeeedddcc
.ccdddcwwccdddcc
.ccdcddaadddcdcc
.ccdcdddwwddcdcc
.cdc.bbwwwwbcccdb
.cd..bccwwcbb.ccb
.cd..cddwwddc.bcb
.cb..ddwwwddc.bcb
.cb.cddcwccddc.bb
.cb.cddcwccddc.bb
.cb.cddcwcccddc.b
.b.cddccwcccddc.b
...cddccwccccddc
..cddccvwvcccddc
..cddccvwvccccddc
..cdcccvwvccccddc
.cddccvwuwvcccddc
.cddccvwcwvccccddc
.cdccvwwcwwvcccddc
.cdccwwcccwwvccddc
cddcvwvcccvcwvccddc
cddwwvccccccvwvcddc
dcwvccbbbcbbccvwwdc
cwvccccbbabbbcccvwc
wvccccbaaaabbbcccvw
.bbbaaa....aaabbbb`);
  part("queenHead",moon,`
.w.......w
.wv..w..vw
.wwvwwwvww
..wwgvggw
..ddwwwwd
.cdeedddcc
.ddggggedc
.dgakkakgc
.dgwwgwwgc
.cdgggggdc
.cddgvggdc
ccddgggedcc
cdbdceecbdc
cbcddddcbbcc
cb.ccddc..bb
b...cccb...b`);
  part("crescent",moon,`
....w
..ww
.wg
wg
wg
wg
wgw...w
.wwwww
..vww`);
  function queen(c,m) {
    put(c,"gown",-9,-29+m.hover);
    put(c,"queenHead",-5,-41+m.hover);
    const lift=m.raise;
    dot(c,moon.k,12,-25-lift,3,23); dot(c,moon.v,13,-25-lift,1,23);
    put(c,"crescent",9,-33-lift);
    dot(c,moon.e,9,-17-lift,5,2);
    if(m.active)for(let i=0;i<4;i++){
      const a=m.t*6+i*Math.PI/2;
      dot(c,moon.w,13+Math.cos(a)*8,-30-lift+Math.sin(a)*6,2);
    }
  }

  part("basalt",lava,`
.........cccdeccc
.......ccdddeedddcc
.....ccddcdddddddddcc
...ccdddddcccddddcdddcc
..cdddeeddccvcccccddeddc
.cdddddcccddwvcccccddeddc
cddcccccddcvwwvccdddcccddc
cddccbbcccvwwwvccddccbccdc
.cddcbbccvwwggwvccdcbbcccc
.ccccbbcvwwggwwvccdcbbcccb
..ccbbbcvwwwwwvcccdbbcbcb
...bbbcddvvwvvccccbbbccc
....cdddccvwvcccddccccc
....ccdbccvwvccddddcccc
.....ccbbcvuvcccbccccb
.....bcbbccuccccbbbcc
......bcbbcvccccbbcc
......bccbbvcccbcccc
.....ccdccvvcccccddcc
....cdddccvcccddcdddcc
....cddcccvcdcccdccdcc
.....ccbbbccbbccbbbcc`);
  part("titanMask",lava,`
...e........e
..ed....d...de
..dd..dded..dd
..dcddeeedddcd
..ccddddeedccc
...cddccddcccb
..cdeecddccddcb
..ccddbbbbbbdcb
..ccbwwwbbwwwwb
...cbbgwccwggb
...ccbbdccdbcb
....ccdvwwvdcb
....cdcvuvvccb
.....cccddcccb
......bbcccbb`);
  part("basaltFist",lava,`
.....ddcc
...cdeedcc
..cdcdddddcc
.cddcvccddcc
cddccwvvcccc
cddccbvwcccb
.cccbbbwcccb
..bcbbbcvcb
...bbbccvcb
..cccddvwccc
..cdddeedddcc
.cdeddddccddc
.ddccccvcccdb
.ccbbvcwvcccb
.cccbvcvbvcbb
..bbacbabcba`);
  part("basaltLeg",lava,`
.ccdddddcc
.cdedddccc
.ccdcccvcc
..cccbbvbb
..ccbbbvc
..bccccvc
.cccdcvvcc
cdddcdvdddc
ddcddcccddc
ccbccbbcccbb`);
  function titan(c,m) {
    put(c,"basaltLeg",-12+m.step,-10);
    put(c,"basaltLeg",3-m.step,-10);
    put(c,"basaltFist",-21,-28+m.bob-(m.warn?2:0));
    put(c,"basalt",-13,-29+m.bob);
    put(c,"titanMask",-8,-40+m.bob);
    put(c,"basaltFist",9+m.strike,-28+m.bob-m.raise);
    if(m.active)for(let i=0;i<4;i++) {
      const age=(m.t*9+i*3)%9;
      dot(c,lava.w,9+(i*3),-24-Math.round(age)-m.raise);
    }
  }

  const painters = Object.freeze({wolf,moth,mage,archer,crab,wisp,mimic,golem,spider,knight,wyrm,reaper,queen,titan});
  window.drawFoe = function drawFoe(ctx,kind,time,dir,state,progress=0) {
    if(!Object.hasOwn(painters,kind)) return previous?.apply(this,arguments);
    const t=Number.isFinite(time)?time:0;
    const phase=Math.sin(t*4);
    const walk=state==="walk", warn=state==="warn", attack=state==="attack";
    const strike=attack?Math.round(Math.sin(Math.PI*Math.max(0,Math.min(1,progress)))*4):0;
    const step=walk?Math.round(Math.sin(t*10)*2):0;
    ctx.save();
    ctx.scale(Math.cos(dir)<0?-1:1,1);
    if(state==="stun") ctx.translate(Math.round(Math.sin(t*68)),0);
    if(warn) ctx.translate(-1,0);
    const bob=walk?-Math.min(1,Math.abs(step)):phase>0.6?-1:0;
    painters[kind](ctx,{
      t,phase,walk,warn,attack,active:warn||attack,progress,strike,step,bob,
      hover:Math.round(Math.sin(t*3.5)*1.5)-1,
      raise:warn?2:attack?strike:0,
      crouch:warn?2:attack?-1:0,
    });
    ctx.restore();
  };
})();
