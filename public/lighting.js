// Static mesh and shadow buffers are shared by solo, party, and the title vista.
window.emberLighting=(gl)=>{
 'use strict'
 const {min,max,hypot,round,sin,cos}=Math, canvas=gl.canvas, code=window.emberShaders
 const hdr=!!gl.getExtension('EXT_color_buffer_float')
 const attributes=[3,3,3,1], maxSide=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 const textureSlots=['envMap','relief','noiseMap','paint','shadowMap','reflection','sceneMap','depthMap','airMap']
 const settings={},samplers=new Set(textureSlots),release=[]
 const textures=textureSlots.map(()=>resource('Texture'))
 function resource(type){
  const object=gl['create'+type]()
  release.push(()=>gl['delete'+type](object))
  return object
 }
 function shader(type,source){
  const s=gl.createShader(type)
  gl.shaderSource(s,source);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  return s
 }
 function program(v,f){
  const p=resource('Program')
  const a=shader(gl.VERTEX_SHADER,code[v]),b=shader(gl.FRAGMENT_SHADER,code[f])
  gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p)
  gl.deleteShader(a);gl.deleteShader(b)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  const apply=[]
  for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){
   const {name,type}=gl.getActiveUniform(p,i),loc=gl.getUniformLocation(p,name)
   if(samplers.has(name))gl.uniform1i(loc,textureSlots.indexOf(name))
   else{
    const set=type===gl.FLOAT_VEC2?'uniform2fv':type===gl.FLOAT_VEC3?'uniform3fv':
     type===gl.FLOAT_VEC4?'uniform4fv':type===gl.FLOAT?'uniform1f':'uniform1i'
    apply.push(()=>gl[set](loc,settings[name]))
   }
  }
  return ()=>{gl.useProgram(p);for(const send of apply)send()}
 }
 const drawShadow=program('shadow','empty'),drawLight=program('mesh','lit')
 const drawSky=program('quad','backdrop'),drawFog=program('quad','scatter')
 const drawMotes=program('particles','fleck'),drawFilm=program('quad','film')
 function bind(i,repeat=false,mips=false,depth=false){
  gl.activeTexture(gl.TEXTURE0+i)
  gl.bindTexture(gl.TEXTURE_2D,textures[i])
  const wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE
  const param=(k,v)=>gl.texParameteri(gl.TEXTURE_2D,k,v)
  param(gl.TEXTURE_WRAP_S,i===0?gl.REPEAT:wrap);param(gl.TEXTURE_WRAP_T,wrap)
  param(gl.TEXTURE_MIN_FILTER,depth?gl.NEAREST:mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
  param(gl.TEXTURE_MAG_FILTER,depth?gl.NEAREST:gl.LINEAR)
 }
 function reserve(i,w,h,depth=false,float=false){
  bind(i,false,false,depth)
  gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:float?gl.RGBA16F:gl.RGBA8,w,h,0,
   depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:float?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null)
 }
 const {surface,weather,size}=window.emberMaterials()
 for(let i=1;i<=2;i++){
  bind(i,true,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,i===1?surface:weather)
  gl.generateMipmap(gl.TEXTURE_2D)
 }
 reserve(3,1,1)
 // The mirror is a real, clipped second camera. It needs depth testing, but no
 // texture readback of its depth. The main view depth drives the fog integrator.
 function target(rgb,z){
  const f=resource('Framebuffer'), r=z===-1?resource('Renderbuffer'):null
  let w=0,h=0
  return {
   size(x,y){
    if(x===w&&y===h)return false
    w=x;h=y;gl.bindFramebuffer(gl.FRAMEBUFFER,f)
    const attach=(index,attachment)=>{
     reserve(index,w,h,attachment===gl.DEPTH_ATTACHMENT,hdr&&index!==8)
     gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,textures[index],0)
    }
    if(rgb)attach(rgb,gl.COLOR_ATTACHMENT0)
    else{gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
    if(r){
     gl.bindRenderbuffer(gl.RENDERBUFFER,r)
     gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)
    }else if(z)attach(z,gl.DEPTH_ATTACHMENT)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('조명 버퍼 생성 실패')
    return true
   },
   use(){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h)}
  }
 }
 const shadow=target(0,4),mirror=target(5,-1),main=target(6,7),air=target(8,0)
 function geometry(){
  const vao=resource('VertexArray'),buf=resource('Buffer')
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  let offset=0,count=0,spans=null
  attributes.forEach((width,index)=>{
   gl.vertexAttribPointer(index,width,gl.FLOAT,false,40,offset)
   gl.enableVertexAttribArray(index);offset+=width*4
  })
  gl.bindVertexArray(null)
  return {
   upload(array){
    gl.bindBuffer(gl.ARRAY_BUFFER,buf)
    gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW);count=array.length/10;spans=array.spans
   },
   draw(view){
    if(!count)return
    gl.bindVertexArray(vao)
    if(!view||!spans)gl.drawArrays(gl.TRIANGLES,0,count)
    else{
     // Cull in projected space so a treetop stays visible after its base leaves
     // the screen. Merge adjacent ranges without rebuilding or copying the VBO.
     const [x,y,w,h]=view
     let first=-1,last=0
     for(const box of spans){
      if(box.x1<x||box.y1<y||box.x0>x+w||box.y0>y+h)continue
      if(first<0)first=box.start
      else if(box.start!==last){gl.drawArrays(gl.TRIANGLES,first,last-first);first=box.start}
      last=box.end
     }
     if(first>=0)gl.drawArrays(gl.TRIANGLES,first,last-first)
    }
    gl.bindVertexArray(null)
   }
  }
 }
 const landMesh=geometry(),decor=geometry()
 function floorMesh(W,H){
  // The apron continues naturally beyond the board in portrait and co-op.
  const dx=W/72,dy=H/48,verts=new Float32Array(84*68*60)
  let k=0
  for(let y=-10;y<58;y++)for(let x=-6;x<78;x++){
   for(const i of [0,1,2,1,3,2]){
    verts[k++]=(x+(i&1))*dx;verts[k++]=(y+(i>>1))*dy;verts[k++]=-1.3
    k+=2;verts[k++]=1;verts[k++]=1;verts[k++]=1;verts[k++]=1;verts[k++]=5
   }
  }
  return verts
 }
 function screen(fn){fn();gl.drawArrays(gl.TRIANGLES,0,3)}
 function upload(s){
  const {area,zone,W,H,preview,field,source}=s
  const sky=window.emberSky(zone,preview)
  bind(0)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,sky.width,sky.height,0,gl.RGBA,gl.FLOAT,sky.pixels)
  if(!preview){
   bind(3,false,true)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source)
   gl.generateMipmap(gl.TEXTURE_2D)
   landMesh.upload(floorMesh(W,H))
  }else reserve(3,1,1)
  decor.upload(window.grove.build(s))
  Object.assign(settings,{
   biome:zone,areaId:area,vista:preview?1:0,field:field?1:0,
   region:[W,H,0,0],sun:sky.sun,keyLight:sky.key,ambient:sky.ambient,haze:sky.haze,
   lightBox:preview?[1000,980,80+W*.91,648]:[W/2,H/2,.62*W+.28*H,.24*W+.33*H+190],
   packScale:hdr?1:.25
  })
 }
 function depth(){
  shadow.use();gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,2)
  drawShadow();decor.draw()
  gl.disable(gl.POLYGON_OFFSET_FILL)
 }
 function drawScene(fbo,reflected){
  fbo.use();gl.clearColor(.006,.009,.018,1)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  settings.mirror=reflected?-1:1
  gl.disable(gl.DEPTH_TEST)
  if(settings.vista||reflected)screen(drawSky)
  gl.enable(gl.DEPTH_TEST)
  drawLight()
  if(!settings.vista&&!reflected)landMesh.draw()
  decor.draw(reflected?null:settings.view)
  gl.disable(gl.DEPTH_TEST)
 }
 let last=null,lastView='',lastScale=0,frameWidth=0,frameHeight=0
 const norm=(x,y,z)=>{const n=hypot(x,y,z);return [x/n,y/n,z/n]}
 function draw(s){
  const {W,H,w,h,x,y,t,area,preview,zone,source,player,quality,blur,yaw=0,pitch=0}=s
  const changed=!last||last.area!==area||last.zone!==zone||last.source!==source||last.preview!==preview
  const aspect=width/height,scale=min(quality*min(devicePixelRatio||1,2),Math.sqrt((preview?1590000:1200000)/(width*height))*quality,
   maxSide/width,maxSide/height)
  const fw=max(2,round(width*scale)),fh=max(2,round(height*scale))
  const resized=fw!==frameWidth||fh!==frameHeight||lastScale!==quality
  if(resized){
   canvas.width=frameWidth=fw;canvas.height=frameHeight=fh;lastScale=quality
   main.size(fw,fh);air.size(round(fw*.48),round(fh*.48))
  }
  const hasWater=preview||area===7||zone===1||zone===3
  if(changed)upload(s)
  const resolution=quality<.8?768:preview?1536:1280
  if(shadow.size(resolution,resolution)||changed)depth()
  const px=player?.x||0,py=player?.y||0
  const angle=-.11943+pitch,dir=norm(sin(yaw),-cos(yaw),Math.tan(angle))
  const dt=last?t-last.t:0
  let dx=0,dy=0
  if(blur&&!changed&&!resized&&dt>0&&dt<.16){
   const shutter=min(1,.018/dt)
   if(preview){dx=(last.yaw-yaw)/aspect;dy=last.pitch-pitch}
   else{
    const rush=player?.roll>0||player?.spin>0
    dx=((last.x-x)*.5+(last.px-px)*(rush?.82:.08))/w
    dy=((y-last.y)*.5+(py-last.py)*(rush?.82:.08))/h
   }
   const samples=min(shutter,15/max(1,hypot(dx*fw,dy*fh)))
   dx*=samples;dy*=samples
  }
  const viewId=[round(x*4),round(y*4),round(w*4),round(h*4),yaw,pitch,round(px*.125),round(py*.125)].join('/')
  Object.assign(settings,{eye:[1000,1810,144],forwardDir:dir,sideDir:[cos(yaw),sin(yaw),0],
   upDir:[-sin(angle)*sin(yaw),sin(angle)*cos(yaw),cos(angle)],
   view:[x,y,w,h],aspect,pixels:[fw,fh],time:t,focus:[px,py],velocity:[dx,dy],detail:quality})
  const invalid=changed||resized||viewId!==lastView
  if(hasWater&&(changed||resized||preview&&invalid)){
   if(preview)mirror.size(max(2,round(fw*.62)),max(2,round(fh*.62)))
   else mirror.size(quality<.8?576:896,quality<.8?338:544)
   settings.view=[0,0,W,H]
   drawScene(mirror,true)
   settings.view=[x,y,w,h]
  }else if(!hasWater&&changed)mirror.size(1,1)
  if(invalid)drawScene(main,false)
  air.use();gl.disable(gl.DEPTH_TEST);screen(drawFog)
  const count=[114,95,183,1270,330,175][zone]
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
  drawMotes();gl.drawArrays(gl.POINTS,0,round(count*quality*min(1,aspect+.25)*(preview?1:zone===3?.34:.79)))
  gl.disable(gl.BLEND)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,fw,fh);screen(drawFilm)
  if(changed||resized){
   const error=gl.getError()
   if(error!==gl.NO_ERROR)throw Error('GPU '+error)
  }
  last={area,zone,source,preview,x,y,px,py,yaw,pitch,t};lastView=viewId
 }
 function dispose(){
  gl.useProgram(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  for(const disposeOne of release)disposeOne()
  canvas.width=canvas.height=1;last=null
 }
 return {draw,dispose}
}
