// The two repeating RGBA tiles are shared by every biome. No map-size texture
// allocation and no per-frame noise synthesis are needed on the CPU.
window.emberMaterials=(()=>{
  'use strict';
  const size=256,mask=size-1,count=size*size;
  const {abs,floor,max,min,round,sin,sqrt,imul}=Math;
  const directions=Float32Array.from({length:32},(_,i)=>sin(i*Math.PI/16));
  const blend=Float32Array.from({length:size},(_,i)=>{
    const t=i/size;
    return t*t*t*(t*(6*t-15)+10);
  });
  const byte=x=>round(255*min(1,max(0,x)));
  const at=(x,y)=>(y&mask)*size+(x&mask);

  // Gradient noise on a periodic lattice. Wrap lattice indices, not the sample
  // positions, so that slopes and values agree across a repeating texture.
  function fbm(cells,gain,seed){
    const field=new Float32Array(count);
    const gx=new Float32Array(128*128),gy=new Float32Array(128*128);
    let amplitude=1;
    for(;cells<=128;cells*=2){
      for(let i=0;i<cells*cells;i++){
        seed=(imul(seed,1664525)+1013904223)>>>0;
        const dir=seed>>>27;
        gx[i]=directions[(dir+8)&31];gy[i]=directions[dir];
      }
      for(let y=0;y<size;y++){
        const j=(y*cells)>>8,dv=(y*cells)&mask,v=dv/size,b=blend[dv];
        const top=j*cells,bottom=(j+1===cells?0:j+1)*cells;
        for(let x=0;x<size;x++){
          const i=(x*cells)>>8,du=(x*cells)&mask,u=du/size,a=blend[du];
          const next=i+1===cells?0:i+1;
          const l=top+i,r=top+next,m=bottom+i,n=bottom+next;
          const north=(gx[l]*u+gy[l]*v)*(1-a)+(gx[r]*(u-1)+gy[r]*v)*a;
          const south=(gx[m]*u+gy[m]*(v-1))*(1-a)+(gx[n]*(u-1)+gy[n]*(v-1))*a;
          field[y*size+x]+=amplitude*(north+(south-north)*b);
        }
      }
      amplitude*=gain;
    }
    return field;
  }

  function horizon(height,x,y,l,j,h){
    const slope=max(0,height[at(x+l,y+j)]-h-.008,
      (height[at(x+l*3,y+j*3)]-h-.012)/3,
      (height[at(x+l*9,y+j*9)]-h-.018)/9)*8;
    return slope/sqrt(1+slope*slope);
  }

  function build(){
    const surface=new Uint8Array(count*4),weather=new Uint8Array(count*4);
    const rock=fbm(7,.61,18331),cloud=fbm(5,.56,71887),bank=fbm(3,.46,9941);
    const height=new Float32Array(count);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x,k=4*i;
      // Displace erosion channels by a low-frequency field. Bilinear sampling
      // keeps sub-texel offsets from producing stair steps in the normal map.
      const tx=x+bank[i]*12,ty=y+bank[at(x+98,y-62)]*12;
      const l=floor(tx),t=floor(ty),u=tx-l,v=ty-t;
      const channel=(1-v)*((1-u)*rock[at(l,t)]+u*rock[at(l+1,t)])
                    +v*((1-u)*rock[at(l,t+1)]+u*rock[at(l+1,t+1)]);
      const seam=max(0,1-abs(channel)*8);
      const h=height[i]=.526+.52*rock[at(x-51,y+26)]-.135*seam*seam;
      surface[k+2]=byte(min(.96,max(.36,.68+.45*(h-.5)+.42*bank[at(x-45,y+87)]+.1*seam)));
      surface[k+3]=byte(h);
      weather[k]=byte(.5+.83*cloud[i]);
      weather[k+2]=byte(.5+.88*bank[i]);
      // Interleaved gradient dithering with integer periods on a 256 px tile.
      const d=((17*x+2*y)&mask)*(52.982/size);
      weather[k+3]=byte(d-floor(d));
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x,k=4*i,h=height[i];
      const dx=(height[at(x-1,y)]-height[at(x+1,y)])*4;
      const dy=(height[at(x,y-1)]-height[at(x,y+1)])*4;
      const length=sqrt(1+dx*dx+dy*dy);
      surface[k]=byte(.5+.5*dx/length);
      surface[k+1]=byte(.5+.5*dy/length);

      // Approximate the occluded hemisphere by the highest elevations on
      // both axes. A small bias keeps grain on exposed faces from going dark.
      const blocked=horizon(height,x,y,1,0,h)+horizon(height,x,y,-1,0,h)
        +horizon(height,x,y,0,1,h)+horizon(height,x,y,0,-1,h);
      weather[k+1]=byte(1-.62*blocked/4);
    }
    return {size,surface,weather};
  }
  let cached;
  return ()=>cached??=build();
})();
