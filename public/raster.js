// Compatibility path for devices without WebGL 2. Rasterize the same field
// mesh and its projected shadow once per map. Each frame only blits the
// visible crop, player lantern and weather. Vistas use a still from the GPU pass.
window.emberRaster=(()=>{
 'use strict'
 const {min,max,floor,ceil,round,sin,cos,sqrt,abs,exp}=Math
 function bake(s){
  const {zone,W,H,source,quality}=s
  const scale=min(.85,sqrt((quality<.8?700000:1340000)/(W*H)))
  const width=round(W*scale),height=round(H*scale)
  const sheet=document.createElement('canvas')
  sheet.width=width;sheet.height=height
  const ctx=sheet.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(source,0,0,width,height)
  const image=ctx.getImageData(0,0,width,height),pixels=image.data
  const {surface,weather}=window.emberMaterials(),{sun,key,ambient}=window.emberSky.lights(zone)
  const mesh=window.grove.build(s),size=height*width
  const mask=new Uint8Array(size),depth=new Float32Array(size)
  const castX=-sun[0]/sun[2],castY=-sun[1]/sun[2]
  // Orthographic z-buffer. The first pass looks down the light direction.
  function triangles(shadow){
   const ax=shadow?castX:0,ay=shadow?castY:-.88
   for(let i=0;i<mesh.length;i+=30){
    const za=mesh[i+2],zb=mesh[i+12],zc=mesh[i+22]
    const x0=(mesh[i]+za*ax)*scale,y0=(mesh[i+1]+za*ay)*scale
    const x1=(mesh[i+10]+zb*ax)*scale,y1=(mesh[i+11]+zb*ay)*scale
    const x2=(mesh[i+20]+zc*ax)*scale,y2=(mesh[i+21]+zc*ay)*scale
    const xl=max(0,ceil(min(x0,x1,x2))),xr=min(width-1,floor(max(x0,x1,x2)))
    const yt=max(0,ceil(min(y0,y1,y2))),yb=min(height-1,floor(max(y0,y1,y2)))
    const det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
    if(yt>yb||xl>xr||abs(det)<.008)continue
    const ux=(y2-y0)/det,uy=(x0-x2)/det,vx=(y0-y1)/det,vy=(x1-x0)/det
    const mat=mesh[i+9],nl=mesh[i+3]*sun[0]+mesh[i+4]*sun[1]+mesh[i+5]*sun[2]
    const power=mat===2?.22+.67*max(0,nl+.3):max(0,nl)+(mat===1?.24*max(0,-nl):0)
    const r=mesh[i+6]*sqrt(ambient[0]+key[0]*power)*248
    const g=mesh[i+7]*sqrt(ambient[1]+key[1]*power)*249
    const b=mesh[i+8]*sqrt(ambient[2]+key[2]*power)*265
    for(let y=yt;y<=yb;y++){
     let u=(xl-x0)*ux+(y-y0)*uy,v=(xl-x0)*vx+(y-y0)*vy
     for(let x=xl,k=y*width+x;x<=xr;x++,k++,u+=ux,v+=vx){
      if(u<-.0001||v<-.0001||u+v>1.0001)continue
      if(shadow){mask[k]=1;continue}
      const z=za+(zb-za)*u+(zc-za)*v
      if(z<depth[k])continue
      depth[k]=z
      const j=k*4
      pixels[j]=mat===3?255:mat===4?103:r+6
      pixels[j+1]=mat===3?206:mat===4?230:g+5
      pixels[j+2]=mat===3?105:mat===4?255:b+13
     }
    }
   }
  }
  triangles(true)
  // The same tiled relief, roughness and cavity maps light the board.
  for(let y=0;y<height;y++){
   const row=(floor(y/scale*1.2)&255)*256,bank=(floor(y/scale*.31)&255)*256
   for(let x=0,k=y*width;x<width;x++,k++){
    const m=(row+(floor(x/scale*1.2)&255))*4,j=k*4
    const a=weather[(bank+(floor(x/scale*.31)&255))*4]/255
    const n=(surface[m]-128)*sun[0]+(surface[m+1]-128)*sun[1]
    const ao=weather[m+1]/255,rough=surface[m+2]/255
    const shadow=(mask[k]*2+(mask[k-3]||0)+(mask[k+3]||0)+(mask[k-width*3]||0)+(mask[k+width*3]||0))/6
    const light=max(.01,sun[2]+n/213)*(1-shadow*.89)*(.43+.89*a)
    const shine=(1-rough)*light*29
    const snow=zone===3?.12:0,veil=.63+.36*a
    let r=pixels[j],g=pixels[j+1],b=pixels[j+2]
    if(s.area===11||s.area===29){
     const beach=sqrt(((x-width/2)/scale/553)**2+((y-height/2)/scale/377)**2)+(a-.5)*.26
     const wet=max(0,min(1,(1.05-beach)/.22))
     r+=((zone===3?78:16)-r)*wet;g+=(136-g)*wet;b+=((zone===3?219:174)-b)*wet
    }
    const l=(r+g+b)/3
    pixels[j]=(.84*r+.16*l)*sqrt((ambient[0]*ao+key[0]*light+snow))*.79*veil+8+shine
    pixels[j+1]=(.84*g+.16*l)*sqrt((ambient[1]*ao+key[1]*light+snow))*.8*veil+6+shine
    pixels[j+2]=(.76*b+.24*l)*sqrt((ambient[2]*ao+key[2]*light+snow*1.3))*.97*veil+18+shine
   }
  }
  triangles(false);ctx.putImageData(image,0,0)
  return sheet
 }
 function create(canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  let last,plate,zone=-1,picture,prev
  function draw(s){
   const {t,preview,quality,player,area}=s
   const ratio=min(1.45,devicePixelRatio||1,sqrt((preview?1330000:950000)/(width*height)))*quality
   const w=round(width*ratio),h=round(height*ratio)
   if(canvas.width!==w)canvas.width=w
   if(canvas.height!==h)canvas.height=h
   ctx.setTransform(1,0,0,1,0,0)
   if(preview){
    last=null;plate=null
    if(zone!==s.zone||!picture){
     zone=s.zone;picture=new Image();picture.src='./vista'+zone+'.webp'
    }
    if(!picture.complete||!picture.naturalWidth)return false
    const scale=max(w/picture.naturalWidth,h/picture.naturalHeight)*1.09
    const a=picture.naturalWidth*scale,b=picture.naturalHeight*scale
    const dx=min(0,max(w-a,(w-a)*(.5+s.yaw*1.17))),dy=(h-b)*(.5-s.pitch*2.3)
    ctx.drawImage(picture,dx,dy,a,b)
    // Only the narrow highlights in the middle of the lake move.
    ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=zone===0?'#ffca7d':'#c0edff'
    for(let i=0;i<64;i++){
     const y=(i*59%65)/65
     ctx.globalAlpha=.19*(.5+.5*sin(t*1.7+i*6.13))
     ctx.fillRect(dx+a*(.39+(i*43%64)/300+sin(i+t)*.006),dy+b*(.55+y*.43),a*(.003+(i%11)*.00096),1)
    }
    ctx.restore()
   }else{
    const fresh=last!==s.source||s.zone!==zone||!plate||prev?.low!==(quality<.8)
    if(fresh){zone=s.zone;picture=null;plate=bake(s);last=s.source;prev=null}
    const sx=plate.width/s.W,sy=plate.height/s.H
    const crop=(x,y)=>ctx.drawImage(plate,x*sx,y*sy,s.w*sx,s.h*sy,0,0,w,h)
    ctx.fillStyle='#100e1b';ctx.fillRect(0,0,w,h);crop(s.x,s.y)
    if(prev&&s.blur&&t>prev.t&&t-prev.t<.09){
     const dx=prev.x-s.x,dy=prev.y-s.y
     if(dx*dx+dy*dy>14&&dx*dx+dy*dy<2500){
      ctx.globalAlpha=.21;crop(s.x+dx*.31,s.y+dy*.31);ctx.globalAlpha=.11;crop(s.x+dx*.61,s.y+dy*.61);ctx.globalAlpha=1
     }
    }
    prev={x:s.x,y:s.y,t,low:quality<.8}
    const x=(player.x-s.x)*w/s.w,y=(player.y-s.y)*h/s.h
    if(area===11||area===29||area===7){
     ctx.fillStyle='#92eaff'
     for(let i=0;i<86;i++){
      const u=area===7?134+43*cos(i):s.W*.5+390*cos(i)*((i*31)%80)/80
      const v=area===7?((i*79+t*32)%941):s.H*.5+263*sin(i)*((i*31)%80)/80
      if(area===7&&abs(v-480)<60)continue
      ctx.globalAlpha=.28*(.5+.5*sin(t*2.7+i))
      ctx.fillRect((u-s.x+8*sin(i+t))*w/s.w,(v-s.y)*h/s.h,5+i%10,1.1)
     }
     ctx.globalAlpha=1
    }
    const torch=ctx.createRadialGradient(x,y,0,x,y,max(w,h)*.66)
    torch.addColorStop(0,'#ffc0702b');torch.addColorStop(.38,'#f3ae7604');torch.addColorStop(1,'#04062477')
    ctx.fillStyle=torch;ctx.fillRect(0,0,w,h)
    const dusk=ctx.createLinearGradient(0,0,0,h)
    dusk.addColorStop(0,zone===3?'#7ec3ff47':'#69193557');dusk.addColorStop(.31,'#0b101400');dusk.addColorStop(1,'#090e192b')
    ctx.fillStyle=dusk;ctx.fillRect(0,0,w,h)
   }
   // Streaks are depth-layered and driven by gusts, independent of frame rate.
   const snowy=zone===3,n=(snowy?preview?690:265:preview?78:52)*quality*min(1,w/h+.14)
   ctx.fillStyle=snowy?'#fbfdff':zone===1||zone===5?'#9efbff':zone===4?'#ff793e':'#ffd482'
   for(let i=0;i<n;i++){
    const z=.2+.8*(i*71%103)/103,dt=t*z
    const x=w*((i*.31781+(snowy?.186:.013)*dt+.064*sin(i+t*.52))%1)
    const y=h*((i*.76344+(snowy?.238:-.047)*dt)%1)
    const r=(.46+z*z*2.4)*min(1.65,h/630)
    ctx.globalAlpha=(snowy?.74:.62)*z*(.78+.22*sin(i+dt*2.9))
    ctx.beginPath();ctx.ellipse(x<0?x+w:x,y<0?y+h:y,r*(snowy?1.84:1),r*.92,.77,0,6.29);ctx.fill()
   }
   ctx.globalAlpha=1
   return true
  }
  return {draw}
 }
 return {create,bake}
})()
