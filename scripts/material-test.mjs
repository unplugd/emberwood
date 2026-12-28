import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

export function testMaterials(test,assert){
 const make=()=>{
  const window={}
  runInNewContext(readFileSync('public/materials.js','utf8'),{window,Math,Float32Array,Uint8Array})
  return window.emberMaterials
 }
 const generator=make()
 test('materials: independent boots produce identical 256px maps and reuse them between levels',()=>{
  const maps=generator(),second=make()()
  assert.equal(maps.size,256)
  assert.equal(maps,generator())
  for(const id of ['surface','weather']){
   assert.ok(maps[id] instanceof Uint8Array)
   assert.equal(maps[id].length,256*256*4)
   assert.deepEqual(maps[id],second[id])
  }
 })
 test('materials: normals follow elevation across wrapped edges and cavities receive less light',()=>{
  const {size,surface,weather}=generator(),mask=size-1
  const at=(x,y)=>((y&mask)*size+(x&mask))*4
  let min=255,max=0,cavity=0,crest=0,n=0,m=0,tilt=0
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=at(x,y)
   const [l,r,t,b]=[at(x-1,y),at(x+1,y),at(x,y-1),at(x,y+1)].map(j=>surface[j+3])
   const dx=surface[i]-127.5,dy=surface[i+1]-127.5
   const mag=Math.sqrt(dx*dx+dy*dy)/127.5
   if(mag>=1||(l-r)*dx<0||(t-b)*dy<0)assert.fail('inconsistent normal at '+x+','+y)
   tilt+=mag
   min=Math.min(min,surface[i+2]);max=Math.max(max,surface[i+2])
   const concavity=(l+r+t+b)/4-surface[i+3]
   if(concavity>6){cavity+=weather[i+1];n++}
   if(concavity< -6){crest+=weather[i+1];m++}
  }
  assert.ok(tilt/(size*size)>.16&&tilt/(size*size)<.38)
  assert.ok(min<110&&max>230)
  assert.ok(n>100&&m>100&&cavity/n+10<crest/m)
 })
 test('materials: both cloud scales and height tile seamlessly with smoother broad weather',()=>{
  const {size,surface,weather}=generator()
  function variation(tile,channel){
   let seam=0,inside=0
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4+channel
    if(x===0)seam+=Math.abs(tile[i]-tile[i+(size-1)*4])
    else inside+=Math.abs(tile[i]-tile[i-4])
    if(y===0)seam+=Math.abs(tile[i]-tile[i+(size-1)*size*4])
    else inside+=Math.abs(tile[i]-tile[i-size*4])
   }
   const ratio=seam*(size-1)/inside
   assert.ok(ratio>.55&&ratio<1.5)
   return inside/(size*2*(size-1))
  }
  assert.ok(variation(surface,3)>1)
  assert.ok(variation(weather,0)>variation(weather,2)*1.5)
 })
}
