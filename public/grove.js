// Geometry uses the same x,y anchors as the field colliders. Up is +z.
// Each face carries its own linear normal and a subtly varied sRGB tint.
(() => {
 'use strict'
 const {cos,sin,PI,max,min,abs,imul}=Math,T=PI*2
 const palettes=[
  [0x18423d,0x266449,0x519656,0x91ae58,0x4d3941,0x686c70,0x677b62],
  [0x123849,0x176460,0x32957c,0x85bd6d,0x684344,0x928080,0xbfa276],
  [0x64263b,0xa53e2d,0xe36730,0xf4b943,0x4e3340,0x89645c,0x975546],
  [0x173654,0x245478,0x377995,0x74b3c3,0x393451,0x60799c,0x7894ac],
  [0x481f32,0x8c3433,0xb7482e,0xe45e28,0x392238,0x543c4b,0x8a4942],
  [0x261c42,0x41326d,0x54489f,0x5f9aa7,0x32243e,0x4a5073,0x4d4f79]
 ]
 function build({area,zone=0,W,H,field,props,preview,seed}){
  let state=(seed||27183)+zone*5003+(area||0),used=0
  const rnd=()=>((state=imul(state,1664525)+1013904223>>>0)>>>8)/16777216
  const range=(a,b)=>a+(b-a)*rnd()
  const [deep,leaf,fern,lime,bark,rock,moss]=palettes[zone]||palettes[0]
  const cold=zone===3,snow=0xe0f3ff,gold=0xd7a563,iron=0x353348,wood=0x765346
  const light=zone===5?0x98eaff:0xffbd63,fire=zone===5?4:3
  const buf=new Float32Array((preview||field?50000:14600)*30)
  function tri(a,b,c,color,mat=0,f=1){
   if(used>=buf.length)return
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
   const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
   let nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
   const norm=Math.sqrt(nx*nx+ny*ny+nz*nz)
   if(norm<1e-6)return
   nx/=norm;ny/=norm;nz/=norm
   f/=255
   const r=min(1,(color>>>16)*f),g=min(1,(color>>8&255)*f),bl=min(1,(color&255)*f)
   for(let i=0;i<3;i++){
    const p=i===0?a:i===1?b:c
    buf[used++]=p[0];buf[used++]=p[1];buf[used++]=p[2]
    buf[used++]=nx;buf[used++]=ny;buf[used++]=nz
    buf[used++]=r;buf[used++]=g;buf[used++]=bl;buf[used++]=mat
   }
  }
  function quad(a,b,c,d,color,mat=0,f=1){
   tri(a,b,c,color,mat,f);tri(a,c,d,color,mat,f)
  }
  function ring(x,y,z,rx,ry,n,phase=0,jitter=0,rough=0){
   const pts=[]
   for(let i=0;i<n;i++){
    const a=phase+i*T/n,scale=1+(jitter?range(-jitter,jitter):0)
    pts.push([x+cos(a)*rx*scale,y+sin(a)*ry*scale,z+(rough?range(-rough,rough):0)])
   }
   return pts
  }
  function skirt(base,top,col,mat=0,tone=1){
   for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length,f=tone*range(.89,1.075)
    tri(base[i],base[j],top[i],col,mat,f)
    tri(top[i],base[j],top[j],col,mat,f*1.04)
   }
  }
  function fan(base,tip,col,mat=0,tone=1){
   for(let i=0;i<base.length;i++)tri(base[i],base[(i+1)%base.length],tip,col,mat,tone*range(.92,1.06))
  }
  function shaft(x,y,z,h,r,s,n,col,mat=0,dx=0,dy=0,phase=0,closed=true){
   const a=ring(x,y,z,r,r,n,phase)
   const X=x+dx,Y=y+dy,Z=z+h
   if(!s){fan(a,[X,Y,Z],col,mat);return}
   const b=ring(X,Y,Z,s,s,n,phase)
   skirt(a,b,col,mat)
   if(closed)fan(b,[X,Y,Z],col,mat)
  }
  function box(x,y,z,w,d,h,col,mat=0,cap=col){
   const l=x-w/2,r=x+w/2,t=y-d/2,b=y+d/2
   const base=[[l,t,z],[r,t,z],[r,b,z],[l,b,z]],top=base.map(([x,y])=>[x,y,z+h])
   skirt(base,top,col,mat)
   quad(...top,cap,cap===snow?2:mat)
  }
  // Splayed slate and tilted caps, also used at cliff and lake level.
  function crag(x,y,z,r,h,base=rock,cap=(cold?snow:rock),n=6,depth=.76){
   const a=rnd()*T
   const p=ring(x,y,z,r,r*depth,n,a,.16)
   const q=ring(x+r*range(-.15,.15),y,z+h*.76,r*.69,r*depth*.69,n,a+.12,.19,h*.18)
   skirt(p,q,base)
   fan(q,[x+r*.09,y-r*.06,z+h],cap,cap===snow?2:0)
  }
  function grasses(x,y,z,r,num,c=fern,flowers=false){
   for(let i=0;i<num;i++){
    const a=rnd()*T,h=range(.45,1.35)*r,ox=range(-r,r),oy=range(-r*.5,r*.5)
    const u=x+ox,v=y+oy,dx=cos(a)*h*.18,dy=sin(a)*h*.18
    const tip=[u+ox*.77,v+oy*.72,z+h]
    tri([u-dx,v-dy,z],[u+dx,v+dy,z],tip,i%4?c:lime,1,range(.7,1.3))
    if(flowers&&i%3===0){
     const [X,Y,Z]=tip
     fan(ring(X,Y,Z,r*.22,r*.18,4),[X,Y,Z+r*.38],i%2?0xff8e73:0xffdba6)
    }
   }
  }
  function bush(x,y,z,r,n=3){
   if(zone===4){crag(x,y,z,r,r,rock,moss);return}
   for(let i=0;i<n;i++){
    const a=i*T/n,u=x+cos(a)*r*.46,v=y+sin(a)*r*.34
    const b=ring(u,v,z-r*.1,r*.48,r*.42,5,a,.14)
    const d=ring(u,v,z+r*range(.28,.58),r*.56,r*.47,5,a+.29,.2,r*.1)
    skirt(b,d,i?leaf:deep,1)
    fan(d,[u,v,z+r*range(.71,1)],cold?snow:i?fern:leaf,cold?2:1)
   }
  }
  // Three levels of branch detail. Drooping tips make broken silhouettes.
  function pine(x,y,z,h,lod=1,tone=1){
   const radius=h*range(.17,.255),phase=rnd()*T
   const levels=lod===0?2:lod===1?4:7
   const n=lod===0?5:lod===1?9:13
   if(lod)shaft(x,y,z-h*.035,h*.83,h*.036,h*.01,lod===1?5:8,bark,0,0,0,phase,false)
   for(let i=0;i<levels;i++){
    const m=i/levels,r=radius*(1-.75*m),sz=lod?.16:0
    const floorZ=z+h*(sz+(.91-sz)*m),topZ=min(z+h,floorZ+h*(lod===2?.36-.18*m:.57-.23*m))
    const tip=[x,y,topZ],edge=ring(x,y,floorZ,r,r,n,phase+i*1.1,.23,h*.027)
    const col=i===0?deep:i===levels-1?fern:leaf
    if(!lod){fan(edge,tip,cold?0x63839a:deep,1,tone);continue}
    for(let j=0;j<n;j++){
     const a=edge[j],b=edge[(j+1)%n],f=range(.73,1.08)*tone
     const mx=(a[0]+b[0])*.5-x,my=(a[1]+b[1])*.5-y
     const span=lod===2?range(1.13,1.47):1.1
     const p=[x+mx*span,y+my*span,min(a[2],b[2])-h*range(.018,.066)]
     // Near boughs fold over a central rib with a raised cap of snow.
     function bough(l,r,end,peak,tint,mat,shade){
      if(lod===2){
       const mid=[x+mx*.78,y+my*.78,floorZ+h*(.088-.033*m+.037*(mat===2))]
       tri(l,end,mid,tint,mat,shade*.96);tri(end,r,mid,tint,mat,shade*.79)
       tri(l,mid,peak,tint,mat,shade);tri(mid,r,peak,tint,mat,shade*.82)
      }else{
       tri(l,end,peak,tint,mat,shade);tri(end,r,peak,tint,mat,shade*.82)
      }
     }
     bough(a,b,p,tip,col,1,f)
     if(cold){
      const cap=v=>[v[0]*.92+x*.08,v[1]*.92+y*.08,v[2]+h*.036]
      const peak=[x,y,topZ+h*.017]
      bough(cap(a),cap(b),cap(p),peak,snow,2,1)
     }
    }
   }
  }
  function oak(x,y,z,h,detailed){
   const phase=T*rnd(),r=h*.14
   shaft(x,y,z-7,h*.64,r*.46,r*.22,6,bark)
   for(let i=0;i<(detailed?6:4);i++){
    const a=phase+2.4*i,dx=h*cos(a)*.236,dy=h*sin(a)*.182,base=z+h*range(.49,.65)
    const b=ring(x+dx,y+dy,base,r*1.3,r*1.23,7,a,.22,r*.24)
    const crown=ring(x+dx,y+dy,base+r*1.17,r*1.13,r*1.09,7,a+.37,.23,r*.35)
    if(detailed)shaft(x,y,z+h*.2,base-z-h*.13,r*.25,r*.14,4,bark,0,dx,dy,0,false)
    skirt(b,crown,i%2?leaf:deep,1)
    fan(crown,[x+dx,y+dy,base+r*2.1],i%2?fern:leaf,1)
    if(detailed)for(let j=0;j<7;j+=2){
     const p=crown[j],q=crown[(j+1)%7],tip=[(p[0]+q[0])*.55-x*.10,(p[1]+q[1])*.55-y*.1,p[2]+r*.54]
     tri(p,q,tip,lime,1,range(.86,1))
    }
   }
   bush(x,y,z+h*.68,h*.36,3)
   if(detailed)grasses(x,y+4,z,25,14,leaf,true)
  }
  function palm(x,y,z,h){
   const dx=h*range(-.15,.15)
   shaft(x,y,z-8,h,h*.036,h*.026,6,wood,0,dx)
   x+=dx;z+=h
   for(let i=0;i<9;i++){
    const a=i*2.4,l=h*range(.39,.63),u=cos(a)*l,v=sin(a)*l
    const apex=[x+u*.5,y+v*.5,z+l*range(.14,.42)]
    const end=[x+u,y+v,z-range(0,.56)*l]
    for(const sign of [-1,1]){
     const b=[apex[0]-v*.16*sign,apex[1]+u*.16*sign,apex[2]-l*.12]
     if(sign===1)quad([x,y,z],apex,end,b,fern,1)
     else quad([x,y,z],b,end,apex,leaf,1)
    }
   }
  }
  function shards(x,y,z,h){
   const a=zone===4?0xfb662d:cold?0x5fcff2:0xa46de5
   for(let i=-2;i<=2;i++){
    const k=h*(1-.28*abs(i)),r=k*.125,u=x+i*h*.078,v=y+range(-8,8),dx=i*h*.124
    shaft(u,v,z-8,k*.79,r,r*.9,5,a,0,dx,0,0,false)
    shaft(u+dx,v,z-8+k*.79,k*.31,r*.9,0,5,zone===4?0xff9844:0xa4ebff,i===0?(zone===4?3:4):0,dx*.15)
   }
  }
  function pillar(x,y,z,h){
   const r=h*.22
   for(const [bottom,top,a,b] of [[-.05,.08,1.4,1.4],[.08,.16,1.3,1],[.16,.84,.94,.86],[.84,.92,1,1.31],[.92,1,1.35,1.35]]){
    shaft(x,y,z+bottom*h,h*(top-bottom),r*a,r*b,8,rock)
   }
   if(cold)shaft(x,y,z+h,h*.05,1.36*r,r,8,snow,2)
   for(const level of [.16,.80])shaft(x,y,z+level*h,h*.034,r*1.05,r*1.05,8,iron)
   function lozenge(scale,offset,col,mat){
    const Y=y+offset*r,Z=z+.51*h,a=h*scale
    quad([x,Y,Z-a],[x-a*.39,Y,Z],[x,Y,Z+a],[x+a*.39,Y,Z],col,mat)
   }
   lozenge(.248,.945,iron,0)
   lozenge(.191,.954,light,fire)
   lozenge(.112,.965,iron,0)
   lozenge(.052,.975,light,fire)
  }
  function flag(x,y,z,h){
   shaft(x,y,z,h,h*.022,h*.02,4,iron)
   quad([x,y,z+h*.97],[x+h*.58,y+7,z+h*.9],[x+h*.58,y+7,z+h*.56],[x,y,z+h*.62],0xac2339)
   tri([x+h*.58,y+7,z+h*.9],[x+h*1.09,y-5,z+h*.77],[x+h*.58,y+7,z+h*.56],0xe24a38)
  }
  function tent(x,y,z,h){
   const r=.57*h,n=10,skin=range(0,1)>.5?0xa43a30:0x25637a
   const base=ring(x,y,z-6,r*.89,r*.89,n,PI*.4)
   const side=ring(x,y,z+h*.42,r*.82,r*.82,n,PI*.4)
   const brim=ring(x,y,z+h*.41,r,r,n,PI*.4)
   const peak=[x,y,z+h]
   for(let i=0;i<n;i++){
    const j=(i+1)%n
    quad(base[i],base[j],side[j],side[i],i?skin:0x1c1926)
    tri(brim[i],brim[j],peak,i%2?skin:0xf8ce8c)
    const a=brim[i],b=brim[j]
    tri(b,a,[(a[0]+b[0])*.5,(a[1]+b[1])*.5,a[2]-h*.09],gold)
   }
   flag(x,y,z+h*.95,h*.36)
  }
  function lantern(x,y,z,h){
   const r=.095*h
   shaft(x,y,z-6,h*.23+6,r*1.14,r*.85,6,rock)
   shaft(x,y,z+h*.23,h*.43,r*.57,r*.36,6,iron)
   shaft(x,y,z+h*.63,h*.06,r*.8,r*1.2,6,gold)
   shaft(x,y,z+h*.69,h*.17,r*.89,r*.89,6,light,fire)
   shaft(x,y,z+h*.86,h*.12,r*1.47,r*.22,6,iron)
   shaft(x,y,z+h*.97,h*.09,r*.22,0,5,gold)
   for(let i=0;i<4;i++){
    const a=i*PI*.5
    shaft(x+cos(a)*r*.91,y+sin(a)*r*.91,z+h*.66,h*.22,r*.082,r*.082,3,iron,0,0,0,0,false)
   }
  }
  const spans=[]
  function fields(){
   // Blocking scenery is built first so decorative borders can shed detail.
   for(const solid of [true,false])for(const o of props||[]){
    if(!!o.solid!==solid)continue
    const start=used,{name,x,y}=o,z=-1,h=o.h||280
    if(name==='tree'){
     if(zone===1)palm(x,y,z,h*.66)
     else if(cold||zone===0&&rnd()<.48)pine(x,y,z,h*range(.8,1.02))
     else oak(x,y,z,h*range(.7,.86),solid)
    }
    if(name==='rock'){
     crag(x,y,z,o.w*.31,h*range(.29,.49),rock,cold?snow:moss)
     crag(x+o.w*.22,y+8,z,o.w*.18,h*.22)
    }
    if(name==='pillar')pillar(x,y,z,h*.65)
    if(name==='spire')shards(x,y,z,h*.7)
    if(name==='bush')bush(x,y,z,o.w*.34,used>950000?1:2)
    if(name==='tent')tent(x,y,z,h*.66)
    if(solid&&name!=='tree'&&!cold)grasses(x-27,y+10,z,17,10,leaf,zone!==4)
    if(used===start)continue
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
    for(let k=start;k<used;k+=10){
     const u=buf[k],v=buf[k+1]-.88*buf[k+2]
     x0=min(u,x0);x1=max(u,x1);y0=min(v,y0);y1=max(v,y1)
    }
    spans.push({start:start/10,end:used/10,x0,y0,x1,y1})
   }
  }
  function sanctum(){
   if(area===7){
    for(const [x,y,h] of [[31,310,272],[193,367,202],[33,765,243],[246,842,218],[1518,297,270],[1647,400,222],[1510,879,213],[1633,952,326],[408,955,135],[290,242,172],[1390,246,184]]){
     if(x===1518||x===246||x===408)oak(x,y,0,h,true)
     else pine(x,y,0,h,2)
    }
    for(const [x,y] of [[694,292],[1006,292],[273,428],[273,610],[1465,609]]){
     lantern(x,y,0,range(89,114));grasses(x,y+4,0,21,11,fern,true)
    }
    for(let i=0;i<38;i++){
     const y=range(65,971),x=i%2?range(1506,1668):range(180,235)
     if(y<592&&y>390)continue
     crag(x,y,-12,range(15,40),range(23,54),rock,moss)
     grasses(x-11,y+12,-3,17,9,fern,true)
    }
    for(let i=0;i<48;i++){
     const x=range(-20,W+40),y=range(H+15,H+40)
     if(abs(x-W*.5)<205)continue
     bush(x,y,-1,range(40,103))
    }
   }else{
    for(const x of [735,959])lantern(x,314,0,105)
    for(const side of [-1,1])for(let i=0;i<17;i++){
     const x=side===1?range(1540,1700):range(-28,117),y=range(128,951)
     if(cold||zone>=4)shards(x,y,0,range(71,169))
     else if(zone===1&&i%5===0)palm(x,y,0,range(156,242))
     else crag(x,y,0,range(29,71),range(42,94),rock,moss)
    }
   }
  }

  function peaks(){
   // Fold each mountain range into irregular ridges. The saddle left of
   // centre leaves room for the low sun to cast its reflection on the lake.
   for(let k=0;k<3;k++){
    const y=[-3100,-1910,-920][k],d=1810-y
    const span=d*1.87,steps=86
    const row=[[],[],[],[]]
    for(let i=0;i<=steps;i++){
     const t=i/steps,x=1000+(t-.5)*span,axis=(x-1000)/d
     const ledge=min(1,abs(axis+.21)*3.2,.39+abs(axis-.058)*4.8)
     const peak=.026+(.15+.065*sin(t*34+5*k)+.07*sin(t*61+7*k)+range(.0,.099))*ledge
     const h=max(40,d*peak*(1-.22*k))
     const u=x+range(-1,1)*d*.022
     row[0].push([u,y+range(-150,150),h])
     row[1].push([x,y+range(130,287),h*range(.45,.86)])
     row[2].push([u,y+range(310,546),h*range(.05,.35)])
     row[3].push([x,y+range(590,717),-30])
    }
    for(let j=0;j<3;j++)for(let i=0;i<steps;i++){
     const a=row[j][i],b=row[j][i+1],c=row[j+1][i],d=row[j+1][i+1]
     const cap=j===0&&(cold||a[2]>735)
     const shade=[0x625477,0x414564,0x293b51][k]
     tri(a,b,c,cap?snow:shade,cap?2:0,range(.88,1.15))
     const patch=cap&&rnd()<.31
     tri(b,d,c,patch?snow:shade,patch?2:0,range(.8,1))
    }
   }
  }
  function isle(x,y,rx,ry,h,n=20,turf=cold?snow:moss){
   const base=ring(x,y,-12,rx,ry,n,0,.094)
   const middle=ring(x,y,h*.45,rx*.92,ry*.89,n,.07,.095,h*.23)
   const top=ring(x,y,h,rx*.76,ry*.77,n,0,.1)
   skirt(base,middle,rock,0,.84)
   skirt(middle,top,rock)
   fan(top,[x,y,h+4],turf,cold?2:0)
   for(let i=0;i<n;i++){
    const v=base[i],r=range(.032,.128)*rx
    crag(v[0],v[1],-9,r,min(r*.8,h*.81)+6,rock,turf)
   }
  }
  function lancet(x,y,z,w,h,angle,col,material){
   const ux=-sin(angle)*w/2,uy=cos(angle)*w/2
   const a=[x-ux,y-uy,z],b=[x+ux,y+uy,z]
   const c=[b[0],b[1],z+h*.71],d=[a[0],a[1],c[2]]
   quad(a,b,c,d,col,material)
   tri(d,c,[x,y,z+h],col,material)
  }
  function lilies(x,y,r,bloom){
   const pad=ring(x,y,.71,r,r*.84,9,T*rnd(),.07)
   for(let i=0;i<8;i++)tri(pad[i],pad[i+1],[x,y,.44],i%3?leaf:fern,1)
   if(!bloom)return
   for(let i=0;i<8;i++){
    const a=i*T/8,u=r*cos(a),v=r*sin(a)
    const l=[x+u*.27-v*.21,y+v*.27+u*.21,1+r*.19]
    const p=[x+u*.27+v*.21,y+v*.27-u*.21,1+r*.19]
    const col=zone===1?0xb4faff:i%2?0xffb3b3:0xe46d92
    tri([x,y,.7],p,l,col);tri(l,p,[x+u*.57,y+v*.57,1+r*.62],col)
   }
   shaft(x,y,.7,r*.46,r*.21,0,5,gold,zone===1?4:3)
  }
  function turret(x,y,z,r,h,major,roof=true,pennant=false){
   const phase=PI/8,wall=cold?0x7887a6:0x766578,roofTint=zone===1?0x2a3863:0x432e46
   const y0=z+h
   shaft(x,y,z-5,h+5,r*1.05,r,8,wall,0,0,0,phase)
   for(const sign of [-1,1])if(major)shaft(x+sign*r*.81,y+r*.55,z,h*.94,r*.17,r*.11,5,rock)
   for(let j=0;j<(major?3:1);j++){
    const top=y0-r*(.61+j*1.2)
    shaft(x,y,top-r*.68,r*.114,r*1.1,r*1.04,8,iron,0,0,0,phase)
    for(let k=0;k<5;k++){
     const a=k*PI/4,dx=cos(a)*r,dy=sin(a)*r
     const lit=(!k||k===4)?rnd()<.47:rnd()<.81
     lancet(x+dx*.995,y+dy*.995,top-r*.51,r*.246,r*.76,a,lit?0xffaf4b:0x241832,lit?3:0)
    }
   }
   shaft(x,y,y0-r*.27,r*.24,r*1.12,r*1.18,8,wall,0,0,0,phase)
   if(roof){
    const s=r*(major?3.18:2.44)
    shaft(x,y,y0,s*.38,r*1.38,r*.69,8,roofTint,0,0,0,phase,false)
    shaft(x,y,y0+s*.31,s*.7,r*.82,0,8,roofTint,0,0,0,phase)
    shaft(x,y,y0+s*.93,r*.57,r*.08,0,5,gold)
    if(pennant)flag(x,y,y0+s,r*.94)
    if(cold)shaft(x,y,y0+s*.3,r*.121,r*.85,r*.76,8,snow,2)
    if(major)for(let i=0;i<4;i++){
     const a=(i+.5)*PI/2,u=x+cos(a)*r,v=y+sin(a)*r
     shaft(u,v,y0-r*.49,r*.98,r*.22,r*.19,5,rock)
     shaft(u,v,y0+r*.49,r*.89,r*.26,0,5,iron)
    }
   }else for(let i=0;i<8;i++){
    const a=i*PI*.25
    box(x+r*cos(a),y+r*sin(a),y0-r*.12,r*.29,r*.29,r*.35,wall)
   }
  }
  function keep(){
   const x=1060,y=673
   isle(x,y,241,154,42,32)
   const wall=0x736476
   box(x,y,34,274,107,77,wall)
   box(x+14,y+21,82,155,96,97,wall)
   // The tallest tower sits off the axis of the gate, with a broken skyline.
   turret(x+13,y-9,129,34,136,true,true,true)
   turret(x+72,y-34,126,17,139,true)
   turret(x-51,y-4,94,23,114,true)
   turret(x-93,y+12,91,15,77,false)
   turret(x-123,y+23,42,23,98,true)
   turret(x+124,y+15,42,25,111,true,true,true)
   turret(x+159,y+8,39,16,72,false,false)
   for(let i=-6;i<=6;i++){
    const a=x+i*10
    lancet(a,y+69.6,131,5.5,30,PI/2,i%4?0xffaa57:iron,i%4?3:0)
   }
   for(let i=-4;i<=4;i++)box(x+i*17,y+72,73,3.8,8,112,rock)
   box(x,y+81,35,190,39,55,wall)
   for(let i=-6;i<=6;i++)box(x+i*15,y+99,89,7,7,9,wall,0,cold?snow:rock)
   for(let j of [-1,1]){
    turret(x+j*52,y+69,43,17,94,false)
    turret(x+j*103,y+74,42,18,53,false,false)
    turret(x+j*25,y+106,41,14,60,false,true)
   }
   lancet(x,y+101,38,29,44,PI/2,0x160f21,0)
   lancet(x,y+102,40,21,37,PI/2,0xffad54,3)
   for(let i=0;i<10;i++)box(x,y+102+6*i,0,38+i*.55,8,41-i*3.89,rock,0,cold?snow:rock)
   for(const j of [-1,1])for(let i=0;i<14;i++){
    const px=x+j*range(124,162),py=y+range(-61,53)
    pine(px,py,39,range(32,82),1)
   }
  }
  function vista(){
   peaks()
   // Far tree line, then darker rocky headlands on either side.
   for(let j=0;j<11;j++){
    const x=-830+366*j,y=range(-34,165),h=range(32,73)
    isle(x,y,316,193,h,14)
    for(let i=0;i<39;i++){
     const radius=range(-197,197)
     pine(x+radius,y+range(-62,49),h-8,range(38,159)-abs(radius)*.12,0)
    }
   }
   keep()
   for(const side of [-1,1]){
    const x=1000+side*696,y=893+side*73
    isle(x,y,337,242,58)
    if(side===1){
     turret(x-139,y+32,51,25,113,true,true)
     turret(x-72,y+19,54,19,83,false,false)
     box(x-90,y+24,51,111,31,48,rock)
    }
    for(let i=0;i<62;i++)pine(x+range(-183,183),y+range(-91,85),47,range(65,193),i%2?0:1)
    for(let i=0;i<11;i++)pine(x+range(-168,168),y+109,51,range(64,137),1)
   }
   // The near shore is staggered to leave the castle and its reflection clear.
   for(const side of [-1,1]){
    const x=1000+side*291,y=side<0?1370:1487
    isle(x,y,175,163,43,22)
    for(let i=0;i<11;i++)pine(x+side*range(-11,132),y+range(-89,75),34,range(153,328),i%3===1?2:1)
    for(let i=0;i<17;i++){
     const u=x-side*range(19,100),v=y+range(-70,75)
     if(i%3===0)crag(u,v,38,range(11,35),range(15,54),rock,cold?snow:moss)
     else bush(u,v,39,range(15,35))
    }
    const u=x-side*86
    if(side<0){
     pillar(u,y+20,43,84)
     pillar(u-40,y+25,43,55)
     pine(u+19,y-66,40,244,2)
    }else{
     lantern(u-12,y+11,44,52)
     pillar(u+34,y-24,43,91)
    }
    for(let i=0;i<19;i++)grasses(u+range(-23,16),y+range(-58,67),43,range(7,17),9,leaf,!cold)
    for(let i=0;i<11;i++)crag(x-side*range(172,211),y+range(-65,132),-5,range(8,32),range(9,29),rock,cold?snow:moss)
   }
   for(let i=0;i<6;i++){
    const x=1000+(i%2?1:-1)*range(58,102),y=range(1300,1570)
    crag(x,y,-3,range(4,13),range(4.6,7.3),rock,cold?snow:rock)
   }
   if(!cold)for(const side of [-1,1])for(let k=0;k<3;k++){
    const cx=1000+side*range(68,102),cy=1445+k*48
    for(let j=0;j<6;j++)lilies(cx+range(-19,19),cy+range(-17,17),range(3.1,8.3),j===1||j===4)
   }
  }
  if(preview)vista()
  else if(field)fields()
  else sanctum()
  const vertices=buf.subarray(0,used)
  if(field)vertices.spans=spans
  return vertices
 }
 window.grove={build}
})()
