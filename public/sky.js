// Linear radiance, Z up. Longitude zero points down the -Y axis.
// Keep the solar core above display white for reflections and the lighting pass.
(()=>{
 'use strict'
 const {sin,cos,atan2,PI,sqrt,max,min,floor,log1p}=Math
 const palettes=[
  { // Sunset through the old forest
   top:[.006,.026,.059],middle:[.265,.054,.064],edge:[1.09,.292,.107],
   shadow:[.022,.013,.036],rim:[1.45,.378,.089],star:[16,5.8,1.35],
   key:[1.49,.725,.315],ambient:[.221,.259,.355],haze:[.38,.172,.126]},
  { // Moonlit lake
   top:[.003,.008,.032],middle:[.018,.069,.185],edge:[.31,.249,.194],
   shadow:[.009,.014,.046],rim:[.129,.308,.511],star:[.69,1.68,3.05],
   key:[.77,1.01,1.43],ambient:[.15,.221,.348],haze:[.113,.176,.244]},
  { // The amber highlands
   top:[.056,.019,.055],middle:[.322,.067,.079],edge:[1.05,.366,.071],
   shadow:[.059,.019,.043],rim:[1.78,.431,.084],star:[18,5.9,1.25],
   key:[1.64,.777,.232],ambient:[.277,.235,.298],haze:[.437,.18,.084]},
  { // Ice and spindrift
   top:[.029,.064,.146],middle:[.124,.244,.377],edge:[.724,.78,.871],
   shadow:[.052,.093,.176],rim:[.737,.863,1.08],star:[4.1,4.4,5.1],
   key:[1.05,1.22,1.44],ambient:[.254,.338,.456],haze:[.337,.491,.692]},
  { // Volcanic ash
   top:[.018,.005,.018],middle:[.134,.019,.025],edge:[1.06,.081,.009],
   shadow:[.027,.009,.018],rim:[1.82,.174,.024],star:[17,1.8,.21],
   key:[1.55,.39,.163],ambient:[.294,.145,.189],haze:[.349,.058,.02]},
  { // The eclipse
   top:[.009,.005,.027],middle:[.096,.034,.146],edge:[.535,.063,.168],
   shadow:[.022,.01,.048],rim:[.684,.072,.209],star:[11,1.45,2.64],
   key:[1.12,.428,.824],ambient:[.261,.171,.34],haze:[.241,.051,.128]}
 ]
 const mix=(a,b,t)=>a+(b-a)*t
 const smooth=t=>t*t*(3-2*t)
 const step=(a,b,x)=>smooth(min(1,max(0,(x-a)/(b-a))))
 // The noise is periodic at the longitude seam, including the warped octaves.
 const table=new Float32Array(16*256)
 let state=129007
 for(let i=0;i<table.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  table[i]=state/4294967296
 }
 function noise(u,v){
  const x=floor(u),y=floor(v),a=x&15,b=(x+1)&15,c=(y&255)<<4,d=((y+1)&255)<<4
  const f=smooth(u-x)
  return mix(mix(table[c+a],table[c+b],f),mix(table[d+a],table[d+b],f),smooth(v-y))
 }
 function vapor(u,v){
  const warp=noise(u+11.4,v-8.6)-.5
  const x=u+warp*.45,y=v+noise(u+4.8,v+7.1)*.58+warp*.35
  return .46*noise(x,y)+.25*noise(x*2+2,y*2.08)+.15*noise(x*4+4,y*4.13)+
         .09*noise(x*8+3,y*8.7)+.05*noise(x*16,y*17.1)
 }
 let cached
 function lights(zone,preview=false){
  const sx=preview?-.19:-.45,sz=preview?.17:.49
  const il=1/sqrt(1+sx*sx+sz*sz)
  const {key,ambient,haze}=palettes[zone]||palettes[0]
  return {sun:[sx*il,-il,sz*il],key,ambient,haze}
 }
 function build(zone=0,preview=false){
  if(cached&&cached.zone===zone&&cached.preview===preview)return cached
  const width=preview?1024:512,height=width/2,angle=PI/height
  const pixels=new Float32Array(width*height*4)
  const p=palettes[zone]||palettes[0]
  const snow=zone===3,moon=zone===1
  const {sun}=lights(zone,preview)
  const bearing=atan2(sun[0],-sun[1]),direction=new Float32Array(width)
  for(let x=0;x<width;x++)direction[x]=cos((x+.5)*angle-PI-bearing)*sqrt(1-sun[2]*sun[2])
  // Store density once. Neighboring samples toward the sun estimate how much
  // light reaches the edge of each cloud and which portions lie in shadow.
  const vaporMap=new Float32Array(width*(height/2))
  for(let y=0;y<height/2;y++){
   const z=sin((y+.5)*angle),v=5.4*log1p(3.6*z)+39+zone*19
   if(z>.98)break
   for(let x=0;x<width;x++)vaporMap[x+y*width]=vapor((x+.5)*16/width,v)
  }
  let rng=52347+zone*997
  const radius=moon?.042:.038
  for(let row=0;row<height;row++){
   const y=row-height/2,lat=(y+.5)*angle,z=sin(lat),ct=cos(lat)
   const wall=1-step(.003,moon?.118:.157,z),high=step(.053,snow?.374:.29,z)
   const clouds=step(0,.05,z)*(1-step(.72,.96,z))
   const south=.13+.87*step(-.37,.003,z)
   const yShift=sun[2]>z?1:-1
   const stride=width/512,dy=yShift*stride
   const rowColor=p.edge.map((k,i)=>south*mix(mix(p.middle[i],p.top[i],high),k,wall))
   for(let x=0;x<width;x++){
    const pos=row*width+x,index=pos*4
    const dist2=max(0,2-2*(ct*direction[x]+z*sun[2]))
    const glow=1/(1+dist2*37),aureole=1/(1+dist2*507)
    const disc=1-step((radius-.62*angle)**2,(radius+.62*angle)**2,dist2)
    const halo=glow*(.068+glow*.316)+aureole*1.12
    let density=0,rim=0
    if(clouds>0){
     const k=x+y*width,n=vaporMap[k]
     const dx=((x+.5)*angle-PI<bearing?1:-1)*stride
     const edge=vaporMap[((x+dx)&(width-1))+(y+dy)*width]
     const sunward=vaporMap[((x+dx*3)&(width-1))+(y+2*dy)*width]
     const d=n+(snow?.116:zone===4?.091:0)-glow*.092
     density=clouds*step(.433,.652,d)
     const opening=step(.006,.225,n-.64*edge-.36*sunward)
     rim=clouds*step(.412,.52,d)*(.22*(1-step(.492,.67,d))+.98*opening)*
         (.016+glow*1.22+.19*wall+.157*(1-high))
    }
    rng=(Math.imul(rng,1664525)+1013904223)>>>0
    const stars=rng>4277000000&&z>.146&&!snow?(rng-4277000000)*.000000031*ct*high*high:0
    const diskLight=disc*(1-density*.94)*(moon&&disc>0 ? .53+noise(.39*x/stride,.47*y/stride)*.56 : 1)
    const opacity=density*(.988-wall*.29)
    for(let i=0;i<3;i++){
     const clear=rowColor[i]+p.rim[i]*halo*south+stars
     const covered=p.shadow[i]*(1+wall*1.2)+rowColor[i]*.044
     pixels[index+i]=mix(clear,covered,opacity)+p.rim[i]*rim+p.star[i]*diskLight
    }
    pixels[index+3]=1
   }
  }
  return cached={zone,preview,width,height,pixels,sun,key:p.key,ambient:p.ambient,haze:p.haze}
 }
 build.lights=lights
 window.emberSky=build
})()
