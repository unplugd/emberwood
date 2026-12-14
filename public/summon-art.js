// Native-pixel layers, drawn from the feet like the other heroes.
(()=>{
 'use strict';
 const {sin,cos,round,abs,max,PI}=Math;
 const inks={
  k:'#0e0b20',d:'#1a1738',i:'#29275a',b:'#3e4184',u:'#6463a9',l:'#aaa4ec',v:'#d6d0ff',
  e:'#103448',t:'#10606b',m:'#0f9792',a:'#38dacc',s:'#a0fff3',w:'#f1fffc',
  h:'#632d29',o:'#a4522a',g:'#e19339',y:'#ffcb5a',z:'#fff2b0',
  x:'#b8604a',f:'#f19963',F:'#ffce95',H:'#ffeabf',
  B:'#430e26',D:'#70172b',R:'#a31930',r:'#db2637',P:'#ff5639',A:'#ff9657',
  p:'#773cad',q:'#a970ec',S:'#bb8bd7'
 };
 function part(rows,edge=true){
  const sprite=document.createElement('canvas');
  sprite.width=max(...rows.map(r=>r.length))+2;sprite.height=rows.length+2;
  const c=sprite.getContext('2d');
  for(let pass=edge?0:1;pass<2;pass++)rows.forEach((row,y)=>{
   for(let x=0;x<row.length;x++){
    const col=inks[row[x]];if(!col)continue;
    c.fillStyle=pass?col:inks.k;
    if(pass)c.fillRect(x+1,y+1,1,1);
    else{c.fillRect(x+1,y,1,3);c.fillRect(x,y+1,3,1)}
   }
  });
  return sprite
 }
 const put=(c,img,x,y)=>c.drawImage(img,round(x)-1,round(y)-1);
 function pair(c,img,x,y){
  put(c,img,x,y);c.save();c.scale(-1,1);put(c,img,x,y);c.restore()
 }
 // Seobi's beaded gat, bronze ritual bell and paper seals.
 const hat=part([
  '..............zy','.............gyzg','............tassmt',
  '...........uibbbbid','...........bibbidid','...........bibbidid',
  '...........iibbidid','..........ommaaasmmg','.........iiygyzygyyid',
  '......bbbudddogoddddiibb','...buuubiidddddddddddiibbbb',
  'gzyyyggggggyyyyyyyyyggggggyyyg','..ooiiiiibbbbbbbbbbiiiiiiiioo'
 ]);
 const hair=part([
  '...ibbbuuubbbii','..ibbbibbbbiibbi','.ibbidbiibbiidibb',
  '.ibdidbiibiiidibi','ibiddibibididddibi','ibiddiiibdddddddbi',
  'diddddiiddddddddid','didddddddddddddddi','iddddddddddddddddi',
  'iddddddddddddddddi','diiddddddddddddidd','diiidddiidddddiidd',
  '.diiiddiddddddiid','.diiddiddddddiidd','.diiiddddddiidd',
  '.diiidddddiidd','..iiddddddidd','..iddddddidd'
 ]);
 const face=part([
  '..xxxiixxixxix','..xfFidffdiFFx','.xfFFdFFFFdFFfx',
  '.ffFFFFFFFFFFfx','.ffkkkFFFFkkkFx','.xfFwkFFFFwkFfx',
  '..fFmaFFFFmaFf','..xffFFFFFfff','...xffFFHFFf','....xxfFFfx'
 ],false);
 const beads=part(['.yo','.go','.m','.a','.o','.gy','.go','.t','.m','as','.a','.m','.t'],false);
 const coat=part([
  '...ubuuszzmuu','..ibbewwammesb','.ubibeasmmseibu','.biidettastebii',
  '.ibibddmeddtbii','ibdibiiedibibidi','ibbgyyyzmyyygibi','ibiogggssgggoibi',
  'bidiittgmtteidib','bidittammtteeiib','bidbtmaemtmtibib','iiibtameemtmbiii',
  'iiiitmt.eetmiiii','oyyyyt...ttyyyyo'
 ]);
 const arm=part(['.mauu','msmbbi','mmbibi','tbibii','tiibii','myyygo','asaamt','.ftFx']);
 const bell=['a','s','z'].map(ch=>part([
  '...yg','..g.og','...yg','..gzyg','.oyyggg','.gzgyoo','.gy'+ch+ch+'og','.go'+ch+ch+'og','gzyyyyyg','..ohho','...yo'
 ]));
 const seal=part(['zzzy','yryy','zRRy','zyRy','yrry','gyRy','ygoy']);
 const boot=part(['.bii','yggg','tiid','ttdd','iddii','kkddd']);
 const band=part(['..abuuubb...am','...maaaaasssm','....tmmmmmtm','......eeee']);
 const tails=part(['.aa','...sm........a','...masmaaaasm','....mtmmmmmt','..mmtteee','.aam']);
 window.drawSeobi=(c,t,dir,walk,sw,roll,tier,hurt)=>{
  const step=walk?round(2*sin(t*15)):0,bob=walk?-abs(step)*.5:.6*sin(3*t);
  const back=sin(dir)<-.44,look=abs(cos(dir))>.6?1:0;
  const cast=sw>=0&&roll<0?sin(sw*PI):0;
  const drift=sin(5*t),rise=sin(dir)*4*cast;
  c.save();c.imageSmoothingEnabled=false;
  if(cos(dir)<-.18)c.scale(-1,1);
  if(roll>=0){c.translate(0,-16-5*sin(roll*PI));c.rotate(roll*PI*2);c.translate(0,16)}
  put(c,boot,-6+step,-6-Number(step<0));put(c,boot,1-step,-6-Number(step>0));
  c.translate(0,round(bob)-Number(hurt>0));
  put(c,tails,-19+drift,-17+step);
  put(c,coat,-8,-17);
  put(c,arm,-11+step*.5,-15);put(c,arm,5+cast*2,-15+rise);
  put(c,seal,-13+step*.5,-11+drift);
  put(c,band,-8,-17);
  const ring=()=>{
   c.save();c.translate(round(11+3*cast),round(-14-5*cast+rise));
   c.rotate(drift*.08+cast*.5);put(c,bell[tier-1]||bell[0],-3,0);c.restore()
  };
  if(back)ring();
  c.translate(look,0);
  put(c,hair,-9,-31);
  if(!back){
   put(c,face,-8+look,-25);
   if(hurt>0||t%4.5<.13){c.fillStyle=inks.f;c.fillRect(-5+look,-20,10,2);c.fillStyle=inks.k;c.fillRect(-5+look,-20,3,1);c.fillRect(2+look,-20,3,1)}
  }
  put(c,hat,-15,-38);put(c,beads,-10+drift,-26);put(c,beads,8+drift,-26);
  c.translate(-look,0);
  if(!back)ring();
  c.restore()
 };
 // Hong: split crimson pennants, lamellar pauldrons, a gilded mask and a fire crest.
 const banner=part([
  '...........y','..........gzg','...........y','ggyygggggggyg',
  'PrrRRrrrRrDg','..DRrrPrRRDo','...RRygyRrDo','..DrrRzRrrDo',
  'RrrRyyzyyRDo','..RRRgygRRDo','...RRyyyrRDo','...RRyRyRRDo',
  '..RrRRRRRDDo','RRrRRDDDDDDo','...DD..DDDDo','........DDDo',
  '.........DDo','..........Do','...........o','...........o','...........o',
  '...........o','...........o','...........o','...........o','...........o'
 ]);
 const plume=part([
  '....P...PAAAAPP','.....rPAYzzAAAAPr','...rPAyyAPPPPrPPPr',
  '..rPPPPPrRRRrrrPPrR','.rPPrrRRRRDDDRrrPrRD','rrRRRDDDD...DDrrPrR',
  'R..D...........DrPrR','...............DrrR','................RR'
 ]);
 const helmet=part([
  '...........y','..........gzg','.........ogygo',
  '.......rryyzyyrR','......rRRogygoRRR','.....PrrRRgzgRRrrR',
  '....PrrRDDDygDDDRrR','...PrrRRDDgygDDDRrrR','..PrrRgyDDgzgDDygRrrR',
  '.PrRRgooygzyzygoogyRRR','PrrgyyzggyoaoyggzyygRRR',
  'gyyzgooyyyasayyyoogzyyg','oggRDDDDgygsgygDDDDRggo',
  'gRRogoiikggygkkiiogoRRg','oRrogyygkkogokkgyygoRro',
  'oRrogkyzwgkkkgwzykgoRro','gRRoggiiyyogoyyiiggoRRg',
  'oRRogyygioyyyoigyygoRRo','oggygoyggykkygggyogyggo',
  'gRRoggioogggoooggigoRRg','oRrogggigyyyyygigggoRro',
  'oggyoDgoiiigiiigoDoyggo','RrRDoDggodddddoggDoDRrR',
  'oRRDo..gooidiioog..oDRo','gyygo...goiidiiog...gyg','ooog.....goiiog.....goo',
  '..........oidio','...........dd'
 ]);
 const fin=part(['z','yy','gyz','oyyz','ogyyz','gygyyz','.yogygg','..ggyg','...oog']);
 const mantle=part([
  '.....RRrPPPPPrrrRRRR','...RrrrRRRRRRRRRrrrrRRR',
  '..RrrRRRDoooDDDDRRrrrRrR','.RrrRRDDoooggoDDDRRrrRrRR',
  'RrrRRDDDgoooyggDDDRRrrRrRR','rRRRDDDDDDDDDDDDDDDRRrrRrRR',
  'RRRDDDBBBBBDDDDDDDBDRRrrRrR','RRDDDDBBBBBBBDDDDBBDDRrrRrR',
  'RRDDDDBBBBBBBDDDDBBDDRrrRrR','RDDDDDBBBBBBBDDDDBBDDRrrRrR',
  'RDDDDDBBBBBBBDDDDBBDDRrrRrRR','RDDDDDBBBBBBBDDDDBBDDRrrRrRR',
  'RDDDDDBBBBBBBDDDDBBDDRrrRrRR','DDDDDBBBBBBBBDDDDBBDDDRrRRRR',
  'DDDDDBBBBBBBBDDDDBBDDDRrRRRR','DDDDDBBBBBBBBDDDDBBDDDRrRRRR',
  'DDDDDBBBBBBBBDDDDBBDDDDRRRR','DDDDDBBBBBBBBDDDDBBDDDDDRRR',
  'ooogggooooooDDDDDooogggggooo','ggg....ooooDDDDDDooo....g'
 ]);
 const armor=part([
  '.gRRRryigyyyygiRrrRRg','.ogrrgybiizziibygrrgo',
  '.gogggybiiyyiibygggog','.giooggiigyygiiggoog',
  '.igiyygyoaasoygyyigi','.dggiiiggywyyggiiiggd',
  '.RrrRDDiigyygiiDDRrrR','.ooygoooogyzgoooogyoo',
  '.diddiidigoogidiiddid','.gooogggggyygggggooog',
  '.ogyygoogyzzygoogyygo','.RrRRRRooggygooRRRrrR',
  'RRDDDDiyyaaayyiDDDDRR','ggiiggiigyzygiiggiigg',
  'RrRRRRiiggyggiiRRRrrR','RRDDDDiiogygoiiDDDDRR',
  'ogggggiiiyzyiiigggggo','RRrRrRiiimymiiiRrRrRR',
  'RRDDDDiiiasaiiiDDDDRR','gggogyiiioyoiiiygoggg','.....gyyygggyyyg'
 ]);
 const shoulder=part([
  '...gzyygg','..yzrPPrryg','.yzrRrrRrryg','gzyygRRRRRgg',
  'gyRgzyggggyg','ogrrRRRrrRgo','gyygggRRRrgo','orrRgyyyygyo',
  'ggrRRrRRRrgo','.gyyyyyyygo','..RRRDDBDo','...oyygyg','...iiiid',
  '...gyyygo','...bbiidd','...ibiidd','....iddd'
 ]);
 const greave=part(['.yyygg','RrRRRRD','gggyygo','iiibiii','igggooo','iibbiii','ddiibbbib','kddddiiii']);
 const mace=part(['...yy','..gyzy','..ogyg','...yg','..gyyy','..oygo','..gyyo','..oygo','..oygo','...go','..gyyo','...go','...go','...go','...go','...go','...go','...go','...go','..gyyo','..oggo','...go']);
 const fan=part([
  '......y','.....yzy','....yzazg','...gyasayg','..ggyysyggg',
  '.gyrRgygRryg','gyrrRoyoRrryg','oRRRrgygrRRRo','ogyyyyzyyyygo',
  '..ogggggggo','.....ogo'
 ]);
 function general(c,t,walk,attack){
  const step=walk?round(2*sin(t*11)):0,breath=round(sin(t*3)),wave=round(sin(t*7));
  const hit=sin(attack*PI);
  put(c,greave,-10+step,-8-Number(step<0));put(c,greave,2-step,-8-Number(step>0));
  c.translate(0,breath-abs(step)+round(2*hit));
  c.save();c.rotate(-.26+.04*wave);put(c,banner,-20,-43);c.restore();
  c.save();c.scale(-1,1);c.rotate(-.26-.04*wave);put(c,banner,-20,-43);c.restore();
  put(c,mantle,-14+wave,-24);
  put(c,armor,-10,-24);
  pair(c,shoulder,-19,-25);
  c.save();c.translate(18,-13);c.rotate(.12+1.25*hit);
  put(c,mace,-4,-12);put(c,fan,-7,-22);c.restore();
  put(c,plume,-18+wave,-52);
  put(c,helmet,-11,-44);
  pair(c,fin,-15,-38);
 }
 const tail=part([
  '..a','..ma','.ama','..saa..m','...smamtt','..aamsmate','...mttasmtet','.....etaamtttee',
  '......ettmmttttt','........eeetttte','...........eeee'
 ]);
 const pelt=part([
  '...............s..a','...........a..amams','.....buuubbummaasmmm',
  '...ibuubbbumttsamemee','..ibbbibimaetmtbtmbii','.ibibbiditmbibbiubibi',
  'bibiiiddiibbbuububiii','biiiiddiidiiubbiiidii','iiiddddddiiibiiidiidi',
  'iiiddddiiiiiddddiddd','idd...ddddddiddddii','id........dd...did'
 ]);
 const muzzle=part([
  '..a...........a','..su.........sm','..mbu......astt','..tqbbuuubuuptt',
  '.smibblbububbit','aaittbualuamtimm','..etiibiabiibttma',
  '.mtekkksmskkkete','asmtkswkikwsktma','..tttmsubusmttm','.aetbiivvvibtem',
  '...tbiwkkkwibe','....ibvkkkvbi','....iibvvvbii','.....ibbbbi','......ibi'
 ]);
 const paw=part(['.ibi','ibiid','ddid','ddii','..te','..ta','..mass']);
 function wolf(c,t,walk,attack){
  const time=t*(walk?16:4),step=walk?round(2*sin(time)):0;
  const lunge=round(4*sin(attack*PI));
  c.translate(lunge,0);
  put(c,paw,-9+step,-8);put(c,paw,7-step,-8);
  c.save();c.translate(-7,-13);c.rotate(sin(t*6)*.18);put(c,tail,-14,-10);c.restore();
  c.translate(0,-abs(step)*.5);
  put(c,pelt,-12,-17);
  put(c,paw,-12-step,-7-Number(step>0));put(c,paw,3+step,-7-Number(step<0));
  put(c,muzzle,2,-24+round(sin(time))+lunge*.5);
 }
 const wing=part([
  'v.','ll...l','qul..ql..l','pqul..qu.bu','bpuuuqpuubu','ibuqubqbquuu',
  '.bbiuubububiuu','..biibbubbibbiu','...ibibbiubbibuq','..ibbbiiibbbbiibu','.....idibidibbiibb',
  '....dddbiididbbiib','......dididdiidiib','..........idddiidd','..............ddd'
 ]);
 const crow=part([
  '.....qulu','...pqulubb','..ibbbbuubi','..iidiwskiyg','..ididkkioggy','..dibbiibbb',
  '.bbibububii','ibiiiqiqii','ibidiipii','idiidiiid','ididiiid','iidiiddi','bdi..d','ii'
 ]);
 function raven(c,t,walk,attack){
  const f=sin(t*(walk?14:10)),dive=sin(PI*attack);
  c.translate(round(dive*6),round(-23+3*f+11*dive));
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.rotate(-.28+f*.79-dive*.28);
   put(c,wing,-20,-13);c.restore()
  }
  put(c,crow,-5,-7)
 }
 window.drawSpirit=(c,kind,t,dir,walk,attack=0)=>{
  c.save();c.imageSmoothingEnabled=false;
  if(cos(dir)<-.1)c.scale(-1,1);
  if(kind==='hong')general(c,t,walk,attack);
  else if(kind==='wolf')wolf(c,t,walk,attack);
  else if(kind==='raven')raven(c,t,walk,attack);
  c.restore()
 };
})();
