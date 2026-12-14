'use strict';
const icons=(()=>{
 const pal={k:'#181426',d:'#533147',s:'#963434',r:'#d72036',R:'#ff4046',p:'#ff9585',w:'#fff6d2',g:'#ffca58',o:'#dc842c',b:'#7b4126',B:'#ac5324',l:'#fff1a0',c:'#9af9f3',C:'#38dec8',u:'#367d94',n:'#1a3a52',a:'#829698',v:'#485071',h:'#dddcd3',t:'#aa8053',m:'#e7b874',j:'#78452a'};
 function pix(str,extra={}){
 let rows=str.split('/'), el=document.createElement('canvas');el.width=Math.max(...rows.map(x=>x.length));el.height=rows.length;let p=el.getContext('2d');
 rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(pal[ch]){p.fillStyle=extra[ch]||pal[ch];p.fillRect(x,y,1,1)}}));return el}
 const heart='..kkkk...kkkk../.kppRRk.kpRRrk./kpwwpRRkRRRRrrk/kpwpRRRRRRRRrrk/kpRRRRRRRRRrrsk/kRRRRRRRRRrrrsk/.krRRRRRRrrrsk./..krRRRRrrrsk../...krrrrrrsk.../....krrrrsk..../.....ksssk...../......ksk....../.......k.......';
 const out={heart:pix(heart),empty:pix(heart,{p:'#5a5364',w:'#796b78',R:'#393044',r:'#2d2639',s:'#221c34'}),
 gem:pix('.....k...../....kck..../...kcwck.../..kccwCCk../.kcCcwCCuk./kcCCcCuuunk/.kCCcCuunk./..kCuCunk../...kuCnk.../....knk..../.....k.....'),
 map:pix('..........kkk.../..kkk...kkwwk.../kkwwwkkkllwmkk../kwllmgwwllwmkk../kwllmgwwllwmkk../kwuulgwlRRwmkk../kwculgwllRwmkk../kwlulgwllbwmkk../kwlulgwbbmwmkk../kwlubgbllmwmkk../kwllmglllmwmkk../kwmmmglllmwmkk../kmmkkglllmkkk.../kkk..kkmkk....../.......k........'),
 on:pix('......w......../.....ww....w.../....www..w..w../...wwww...w..w./wwwwwww....w..w/wwwwwww....w..w/wwwwwww....w..w/wwwwwww....w..w/...wwww...w..w./....www..w..w../.....ww....w.../......w........'),
 off:pix('......w......../.....ww......../....www......../...wwww..p...p./wwwwwww...p.p../wwwwwww....p.../wwwwwww....p.../wwwwwww...p.p../...wwww..p...p./....www......../.....ww......../......w........'),
 pause:pix('wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/wwww...wwww/llll...llll'),
 slash:pix('............kkk/...........kwwk/..........kwhck/.........kwhuk./........kwhuk../.......kwhuk.../..kk..kwhuk..../..kgkkwhuk...../...kogwuk....../....kgk......./...kbkogk....../..kbkkkok...../.kgk...kk...../kok.........../kk............'),
 dodge:pix('.......www....../.....wwwwwww..../....w......ww.../...w.........ww../..w..........w../.....w....w..ww./....www..ww..ww./...www..www..ww./..www..www...ww./...www..www..w../....www..ww.w.../.....w....ww..../..w.....www...../...wwwwww....../.....www.......'),
 use:pix('.....l...../.....l...../....lwl..../...lwwwl.../..lwwwwwl../llwwwwwwwll/..lwwwwwl../...lwwwl.../....lwl..../.....l...../.....l.....'),
 chest:pix('...kkkkkkkkkkkkkkkkkk.../..kllggggggggggggggglk../.klgggooooooooooooggogk./.kgoBBBbBBBBBBBBbBBgook./kglgRRRBRRRRRRRRBRRglgok/kglgBBBbBBBBBBBBbBBglgok/kgogbbbdbbbbbbbbdbbgogok/kollllllllllllllllllllok/koogggggggkkkkgggggggook/kkbkkkkkkkglgokkkkkkbkkk/kgogBBBbbkgkkokbbBBgogbk/kglgBBBbbkgkkokbbBBglgbk/kglgBBbbbkgookkbbbBglgbk/kgogbbbbbkkkkkbbbbbgogbk/kogggggggggggggggggggobk/kbbbbbbbbbbbbbbbbbbbbbbk/.kkkkkkkkkkkkkkkkkkkkkk.'),
 open:pix('..kkkkkkkkkkkkkkkkkkkk../.kggggggggggggggggggggk./.kgbbbbbbbbbbbbbbbbbbgk./.kgddddddddddddddddddgk./.kgddddddddddddddddddgk./.kgbbbbbbbbbbbbbbbbbbgk./kkkkkkkkkkkkkkkkkkkkkkkk/kgbddddddddddddddddddbgk/kgdkkkkkkkkkkkkkkkkkkdgk/kollllllllllllllllllllok/koogggggggkkkkgggggggook/kgogBBbbbkgkkokbbbBgogbk/kglgBBbbbkgookkbbbBglgbk/kgogbbbbbkkkkkbbbbbgogbk/kogggggggggggggggggggobk/kbbbbbbbbbbbbbbbbbbbbbbk/.kkkkkkkkkkkkkkkkkkkkkk.'),
 stone:pix('.....kkk...../....khhak..../...khhaavk.../..khaavvvnk../..kaaavvvnk../..kaavvvvnk../..kavvvvvnk../..kavvvvvnk../..kavvvvvnk../..kavvvvvnk../..kavvvvvnk../..kavvvvvnk../..kavvvvvnk../..kavvvvvnk../..kaavvvvnk../.khhaaavvvnk./.kvaavvvvnnk./kaaaavvvvvnnk/kvvvvvnnnnnnk/kkkkkkkkkkkkk')
 };
 for(const k of Object.keys(out))out[k+'URL']=out[k].toDataURL();return out;
})();
function icon(k){return '<img draggable="false" alt="" src="'+icons[k+'URL']+'">'}
for(const [id,k] of Object.entries({map:'map',pause:'pause',slash:'slash',dodge:'dodge'}))document.getElementById(id).innerHTML=icon(k)
