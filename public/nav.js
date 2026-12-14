'use strict';

// Terrain generation spaces solids well apart. Follow the near obstacle's
// tangent until the local path clears, keeping the same side across frames.
const mobNavigation=(()=>{
 const turns=new WeakMap();
 function blocker(e,x,y,pad){
  if(!field)return null;
  const dx=x-e.x,dy=y-e.y,length2=dx*dx+dy*dy;
  let first=null,best=Infinity;
  for(const a of rocks){
   const u=a.x-e.x,v=a.y-e.y,r=a.r+pad;
   const dot=u*dx+v*dy;
   if(dot<=0||dot>=best)continue;
   const t=Math.min(1,dot/length2);
   if((u-t*dx)**2+(v-t*dy)**2<r*r){first=a;best=dot}
  }
  return first
 }
 function steer(e,x,y,speed,dt){
  if(field){
   x=Math.max(100,Math.min(W-100,x));
   y=Math.max(100,Math.min(H-100,y))
  }
  let dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);
  const step=Math.min(d,speed*dt);
  if(!(step>0))return;
  // Distant rocks must not divert a mob into a closer obstacle.
  const scan=Math.min(1,120/d);
  const a=blocker(e,e.x+dx*scan,e.y+dy*scan,17);
  if(a){
   const u=a.x-e.x,v=a.y-e.y,h=Math.hypot(u,v);
   let turn=turns.get(e);
   if(turn?.rock!==a){
    turn={rock:a,side:u*dy-v*dx<0?-1:1};
    turns.set(e,turn)
   }
   // Leave extra clearance for move()'s independent X and Y collision tests.
   const radius=a.r+24;
   const theta=Math.atan2(v,u)+turn.side*(h>radius?
    Math.asin(radius/h):Math.PI/2+Math.min(.42,(radius-h)*.06));
   dx=Math.cos(theta);dy=Math.sin(theta);d=1
  }else turns.delete(e);
  dx*=step/d;dy*=step/d;
  const ox=e.x;
  move(e,dx,dy);
  // A grazing step can require the Y axis to clear the rock first.
  if(dx&&e.x===ox)move(e,dx,0)
 }
 return {steer,blocker}
})();
function steerMob(e,tx,ty,speed,dt){mobNavigation.steer(e,tx,ty,speed,dt)}
function clearSight(a,b){return !mobNavigation.blocker(a,b.x,b.y,0)}
