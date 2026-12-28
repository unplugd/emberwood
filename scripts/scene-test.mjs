import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

export function testScenes(test,assert){
 const box={window:{},Math,Float32Array,Uint8Array,width:393,height:852,devicePixelRatio:3}
 for(const name of ['sky','grove','materials','shaders','lighting','raster']){
  runInNewContext(readFileSync('public/'+name+'.js','utf8'),box,{filename:name+'.js'})
 }
 const {emberSky,grove,emberLighting,emberRaster}=box.window
 test('environment: all six HDR skies have finite radiance and match the software light direction',()=>{
  for(let zone=0;zone<6;zone++){
   const sky=emberSky(zone,false)
   assert.equal(emberSky(zone,false),sky)
   assert.equal(sky.pixels.length,4*sky.width*sky.height)
   assert.ok(sky.pixels.every(n=>n>=0&&Number.isFinite(n)))
   assert.ok(sky.pixels.some(n=>n>1))
   assert.ok(Math.abs(Math.hypot(...sky.sun)-1)<1e-5)
   assert.deepEqual(sky.sun,emberSky.lights(zone).sun)
  }
 })
 test('environment: three vista meshes and offline fallback views are complete',()=>{
  for(const zone of [0,1,3]){
   const data=grove.build({zone,area:-1,W:2000,H:2000,preview:true})
   assert.equal(data.length%30,0)
   assert.ok(data.length>300000&&data.length<=1500000)
   assert.ok(data.every(Number.isFinite))
   let highest=0
   for(let i=0;i<data.length;i+=30){
    assert.ok(Math.abs(Math.hypot(data[i+3],data[i+4],data[i+5])-1)<.001)
    highest=Math.max(highest,data[i+2])
   }
   assert.ok(highest>300)
   const file=readFileSync('public/vista'+zone+'.webp')
   assert.equal(file.subarray(8,12).toString(),'WEBP')
   assert.equal(file.readUInt32LE(4),file.length-8)
  }
 })
 const props=[{x:320,y:240,w:125,h:218,solid:true,name:'tree'},{x:2060,y:1870,w:110,h:140,solid:true,name:'rock'}]
 const scene={zone:0,area:4,W:3000,H:2000,x:0,y:0,w:420,h:1000,props,field:true,
  source:{},player:{x:220,y:340},t:1,quality:1,preview:false,blur:true}
 test('environment: the culling bounds include overhanging crowns and every projected vertex',()=>{
  const data=grove.build(scene)
  assert.deepEqual(data,grove.build(scene))
  assert.equal(data.spans.length,2)
  let cursor=0
  for(const span of data.spans){
   assert.equal(cursor,span.start)
   for(let k=span.start*10;k<span.end*10;k+=10){
    const x=data[k],y=data[k+1]-.88*data[k+2]
    assert.ok(span.x0<=x&&x<=span.x1&&span.y0<=y&&y<=span.y1)
   }
   cursor=span.end
  }
  assert.equal(cursor*10,data.length)
 })
 test('environment: frame caching, offscreen rejection, quality changes and resource release',()=>{
  // Record the renderer API calls. Pixel output is checked separately on a GLES device.
  const live=new Set(),calls=[]
  const gl=new Proxy({
   canvas:{},TEXTURE0:0,getParameter:()=>4096,getExtension:()=>true,
   getShaderParameter:()=>true,getProgramParameter:(p,k)=>k==='ACTIVE_UNIFORMS'?0:true,
   getError:()=>'NO_ERROR',checkFramebufferStatus:()=>'FRAMEBUFFER_COMPLETE'
  },{get(o,key){
    if(key in o)return o[key]
    if(/^[A-Z]/.test(key))return key
    if(key.startsWith('create'))return ()=>{const handle={};live.add(handle);return handle}
    if(key.startsWith('delete'))return handle=>assert.ok(live.delete(handle))
    return (...args)=>calls.push([key,...args])
  }})
  const renderer=emberLighting(gl)
  renderer.draw(scene)
  const triangles=calls.filter(([cmd,mode])=>cmd==='drawArrays'&&mode==='TRIANGLES').map(a=>a[3])
  assert.equal(triangles[0],grove.build(scene).length/10)
  assert.ok(triangles.includes(grove.build(scene).spans[0].end))
  const full=gl.canvas.width
  calls.length=0
  renderer.draw({...scene,t:1.016})
  assert.equal(calls.filter(a=>a[0]==='drawArrays').length,3)
  assert.ok(!calls.some(a=>['bufferData','texImage2D'].includes(a[0])))
  renderer.draw({...scene,x:890,t:1.032,quality:.64})
  assert.ok(gl.canvas.width<full)
  renderer.draw({...scene,zone:1,area:11,t:1.05})
  renderer.dispose()
  assert.equal(live.size,0)
 })
 test('environment: CPU fallback shades terrain, shadows and objects without mutating the input',()=>{
  const raw=new Uint8ClampedArray(544*425*4).fill(160)
  let image
  box.document={createElement:()=>({getContext:()=>({
   drawImage(){},getImageData(){return {data:raw.slice()}},putImageData(img){image=img.data}
  })})}
  const canvas=emberRaster.bake({...scene,W:640,H:500,props:[props[0]]})
  assert.equal(canvas.width*canvas.height*4,raw.length)
  assert.notEqual(image[0],160)
  assert.ok(new Set(image).size>60)
  assert.ok(raw.every(a=>a===160))
 })
}
