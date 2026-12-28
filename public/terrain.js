/* Fields use a seeded ground plate and depth-sorted, independently culled props.
   Unit for sprite art = 3 world pixels. Roads and physics stay in world units. */
(() => {
  'use strict';
  const {min,max,floor,ceil,round,sqrt,hypot,sin,cos,abs,PI,imul} = Math;
  const clamp = (v,l,h)=>max(l,min(v,h));
  function rgb(s) { const n=parseInt(s,16); return (0xff000000 | ((n&255)<<16) | (n&65280) | (n>>>16))>>>0; }
  const colors = s=>s.split(' ').map(rgb);
  // Soil, trail, leaf, bark, stone, flower, edge, air.
  const palettes = [
    ['174f44 216c44 398645 52993e 73ae3b 95c83e b0d943 cce657 e0ef72',
     '845f37 b67e3b d99c4b eeb563 fac973 ffdd8d ffe8a1',
     '09283a 093e40 095344 0b6d44 19813b 319b37 5bb334 94d735 c5ec3d f2fa83',
     '231e30 382336 573236 75422e a05c35 cc8741 ffca63',
     '233041 364456 525e65 768277 9eab90 c6c7a0 f5deaa',
     'fffef1 ffe445 ff78a6 ffb4d1 f48c24','092d33 0c433a 186339 418439 7fa837 b7dd4a','fffbc3 fcf36b'],
    ['ad7349 c2874b d79950 e5ad59 efc46c f7d17b fbdc8a ffe59d ffeeb7',
     '9c5939 b77648 c98b4d d89d58 e2ac61 edbb70 fad17c',
     '0e3342 125451 126459 107e5c 199660 2fb05a 6ac653 a6df56 d9ec68 fff39c',
     '392735 60362d 885037 b66d38 cd9146 ecbb63 ffe596',
     '543645 714a48 9e6250 be865e dca365 efc581 fff0a8',
     'fffcd7 fa7057 ef395f ffa437 fb9ca5','096298 0086ab 0eb4bf 47d9ce 96f6db f4fff2','fff5ae fffff3'],
    ['602a3c 824036 a84f2e bc6128 ca7a28 da902f e69f34 f4b941 f7d25b',
     '8a4030 ae5b3d d7844c e79a58 f3b46e fbc67e ffe2a1',
     '361a34 5e1b31 861e2c a72b26 cc3220 e0441d f5631a ff9121 ffc737 fff389',
     '271d31 402238 632f33 883c26 a15025 cf7139 ffb949',
     '3b273d 513548 6d4d53 926462 b78269 dbab7c ffe1a1',
     'ffedd3 ffee79 e74731 ff9a39 d63a2a','3a1d31 682435 952c30 ba5926 ca862b df9929','ffec6b ff6731'],
    ['385791 537dc2 75a5d9 95bee6 abcfee c2e2f5 d9f2fe e8f9ff f7fcff',
     '3c6397 4a7aad 5992c9 71aee0 8dc7ec a4d9f8 caf7ff',
     '162649 1d3b63 22557f 1c7395 2496ae 5daccc 89c7ed b0e8ff e0fbff ffffff',
     '191f3d 2e2c4f 493957 745168 987287 ca9ea8 f8cede',
     '1c3159 284b7c 41639b 5988bc 78acd6 b4dbf6 f5fdff',
     'ff90b7 f9d0ff 8082ee 63edff fdfcff','203569 2b568d 3e7aad 6faacb a9dbf4 e5f8ff','ffffff d9f9ff'],
    ['24192d 332036 40283c 4b3042 56394a 624251 714b55 895757 a6695a',
     '371e31 562736 72343a 8a433e a25042 b9694d d28759',
     '260f24 441329 64182c 8d232b b43122 df401c ff6816 ff9820 ffcc3f fff4a0',
     '1e1328 311b30 462334 652939 8e3733 da592e ffac36',
     '190f24 29172f 3a213a 4b2c46 6a3e52 995158 db7259',
     'ff8d1e ffba26 ff5328 ffd94a ea4734','7d2031 be2621 f34210 ff7d1c ffc52d fff785','ff7120 ffcc39'],
    ['151b3b 202448 252c56 303664 36416e 3e507b 455f89 4c719a 558bac',
     '262545 38355f 484573 595687 63699d 7688b9 8cacc9',
     '130f33 211847 2d1a69 412880 57399f 6153c2 5e80da 58afd9 57e7ed b1fffc',
     '16112e 261842 3c245e 4a3074 654280 775daf bd95ee',
     '151832 27254e 35355e 454a79 5c6496 7788bb a4d6ed',
     '78ffef b98bff 70cdfd ff95f3 e7f5ff','100d2a 221a48 2d255e 394982 347eb0 5cbfe2','7efdeb a87eff']
  ].map(arr=>arr.map(colors));
  let zone,S,P,L,B,R,F,E,A,seed,state,W,H,unit,plate,props=[],motes=[],pool=[];
  function rng() { state = (imul(state,1664525)+1013904223)>>>0;return state/4294967296; }
  const ri=(a,b)=>a+floor(rng()*(b-a+1)), pick=a=>a[ri(0,a.length-1)];
  const mix=(a,b,t)=> (0xff000000 | (((a&255)+( (b&255)-(a&255))*t)&255)
    | (((a&65280)+((b&65280)-(a&65280))*t)&65280)
    | (((a&16711680)+((b&16711680)-(a&16711680))*t)&16711680))>>>0;
  function hash(x,y) {
    let h=imul(x,1597334677)^imul(y,3812015801)^seed;
    h=imul(h^(h>>>16),0x45d9f3b); h=imul(h^(h>>>16),0x45d9f3b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  // Each ground pixel uses three noise frequencies. Hash the shared
  // lattice nodes once per region rather than twelve times per pixel.
  function lattice(w,h,fx,fy){
    const stride=ceil(w*fx)+2,rows=ceil((h+3)*fy)+3;
    const cells=new Float64Array(stride*rows);
    for(let y=0;y<rows;y++)for(let x=0;x<stride;x++)cells[y*stride+x]=hash(x,y-1);
    const smooth=new Float64Array(w),cols=new Uint16Array(w);
    for(let i=0;i<w;i++){
      const x=i*fx,k=floor(x),d=x-k;
      cols[i]=k;smooth[i]=d*d*(3-2*d);
    }
    return function sample(col,row){
      const y=row*fy,j=floor(y),k=cols[col]+(j+1)*stride;
      const x=smooth[col],d=y-j,t=d*d*(3-2*d);
      return (cells[k]*(1-x)+cells[k+1]*x)*(1-t)+(cells[k+stride]*(1-x)+cells[k+stride+1]*x)*t;
    }
  }
  // Integer raster primitives avoid soft edges when magnifying the field.
  function surface(w,h) {
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;pool.push(canvas);
    const c=canvas.getContext('2d'), img=c.createImageData(w,h), p=new Uint32Array(img.data.buffer);
    function dot(x,y,k){x=round(x); y=round(y);if(x>=0&&x<w&&y>=0&&y<h)p[y*w+x]=k;}
    function rect(x,y,dx,dy,k){
      x=round(x); y=round(y);
      const a=max(0,x),b=min(w,x+dx);
      if(b>a)for(let j=max(y,0);j<min(h,y+dy);j++)p.fill(k,j*w+a,j*w+b);
    }
    function oval(x,y,a,b,k,opacity){
      x=round(x); y=round(y);
      for(let j=max(0,ceil(y-b));j<=min(h-1,floor(y+b));j++){
        let d=round(a*sqrt(max(0,1-((j-y)/(b+.4))**2)));
        let l=j*w+max(0,x-d),r=j*w+min(w,x+d+1);
        if(opacity){for(let i=l;i<r;i++)p[i]=mix(p[i],k,opacity);}
        else if(r>l)p.fill(k,l,r);
      }
    }
    function line(x,y,u,v,k,t=1) {
      let n=max(1,ceil(max(abs(u-x),abs(v-y))));
      for(let i=0;i<=n;i++){
        let a=x+(u-x)*i/n,b=y+(v-y)*i/n;
        if(t===1)dot(a,b,k);else rect(a-floor(t/2),b-floor(t/2),t,t,k);
      }
    }
    function poly(points,k){
      let y0=h,y1=0;
      for(let i=1;i<points.length;i+=2){y0=min(y0,points[i]);y1=max(y1,points[i]);}
      let xs=[];
      for(let y=ceil(y0);y<y1;y++){
        xs.length=0;
        for(let i=0,j=points.length-2;i<points.length;j=i,i+=2) {
          const a=points[i+1],b=points[j+1];
          if((a>y)!==(b>y)) xs.push(round(points[i]+(points[j]-points[i])*(y-a)/(b-a)));
        }
        xs.sort((a,b)=>a-b);
        for(let i=0;i+1<xs.length;i+=2)rect(xs[i],y,xs[i+1]-xs[i]+1,1,k);
      }
    }
    function finish(){c.putImageData(img,0,0);return canvas;}
    return {w,h,p,rect,line,poly,oval,dot,finish};
  }

  // Stamp a distance field around a winding spine. Blocker placement uses this
  // same field so every branch, including the bends, has a clear shoulder.
  function routes(exits) {
    const q=12,n=ceil(W/q)+2,m=ceil(H/q)+2,d=new Float32Array(n*m).fill(450);
    function stamp(x,y,k=0) {
      let col=round(x/q),row=round(y/q);
      for(let j=max(0,row-28);j<=min(m-1,row+28);j++){
        let dy=(j*q-y)**2;
        for(let i=max(0,col-28);i<=min(n-1,col+28);i++) {
          let a=j*n+i;
          d[a]=min(d[a],sqrt((i*q-x)**2+dy)-k);
        }
      }
    }
    stamp(W*.5,H*.5,68);
    for(const e of exits) {
      let dx=e.x-W/2,dy=e.y-H/2,len=max(1,hypot(dx,dy)),phase=rng()*PI*2;
      let count=ceil(len/14);
      for(let i=0;i<=count;i++){
        let t=i/count,k=sin(t*PI)*min(124,len*.13)*(sin(t*PI*2.45+phase)+.28*sin(t*PI*4.4));
        stamp(W/2+t*dx-k*dy/len,H/2+t*dy+k*dx/len);
      }
      let a=min(e.x,W-e.x,e.y,H-e.y),tx=e.x,ty=e.y;
      if(e.x===a)tx=0;else if(W-e.x===a)tx=W;else if(e.y===a)ty=0;else ty=H;
      for(let i=0;i<=12;i++)stamp(e.x+(tx-e.x)*i/12,e.y+(ty-e.y)*i/12,24);
    }
    return (x,y)=>{
      let a=clamp(x/q,0,n-1.01),b=clamp(y/q,0,m-1.01);
      let i=floor(a),j=floor(b),s=j*n+i;
      a-=i;b-=j;
      return (d[s]*(1-a)+d[s+1]*a)*(1-b)+(d[s+n]*(1-a)+d[s+n+1]*a)*b;
    };
  }
  function ground(g,road) {
    const {w,h,p}=g, ocean=zone===1, snow=zone===3, lava=zone===4, ruins=zone===5;
    const fine=lattice(w,h,.101,.169),middle=lattice(w,h,.021,.035),broad=lattice(w,h,.006,.009);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      let a=x*unit,b=y*unit,edge=min(a,b,W-a,H-b);
      let slope=sin(x*.039+y*.024)*3;
      let f=hash(x,y), v=fine(x,y+slope),u=middle(x,y),q=broad(x,y);
      let z=2*(q-.5)+1.95*(u-.5)+1.12*(v-.5)+.42*(f-.5);
      let d=road(a,b)+24*(u-.5)+23*(v-.5)+10*(f-.5);
      let level=clamp(floor(5.15+z*1.78-min(2,max(0,(215-edge)/95))),0,8);
      let k=S[level];
      if(d<76) {
        let l=clamp(floor(4.2+z*1.12-max(0,d-45)*.093+(f-.5)*1.05),0,6);
        k=P[l];
        if(d>66 && f<.48)k=P[max(0,l-1)];
      } else if(d<91) k=S[max(1,level-2)];
      else if(ruins && q>.43){
        // Broken blue flagstones submerged in moss.
        let row=floor(y/13),xx=x+row*12,col=floor(xx/25);
        let t=hash(col,row);
        if(t+v*.35>.42) {
          if(xx%25===0||y%13===0)k=S[max(0,level-2)];
          else if(y%13===1||xx%25===1)k=S[min(8,level+1)];
          else if(t>.78)k=mix(k,P[3],.33);
        }
      } else if(ocean&&v>.56&&u>.53) {
        if((y+round(sin(x*.09)*1.2))%6===0) k=S[min(8,level+1)];
      } else if(snow&&z<-.93) k=S[clamp(level+1,1,6)];
      if(d>89&&edge<130){
        const tide=edge+(u-.5)*38+(v-.5)*19+(f-.5)*6;
        if(ocean||lava){
          if(tide<83){
            let c=clamp(floor(tide/20+v*1.3-.5),0,5);
            if(ocean && (tide>73 || (tide>49 && tide<55 && f>.38)))c=5;
            if(lava && tide>72)c=0;
            k=E[c];
          } else if(tide<99)k=ocean?S[3]:S[0];
        }else if(tide<83) k=E[clamp(floor(tide/17+v-.3),0,5)];
      }
      p[i]=k;
    }
  }
  function flowers(g,x,y,num,col){
    const {dot,rect,line,oval}=g;
    for(let i=0;i<num;i++){
      let a=x+ri(-9,9),b=y+ri(-4,4),h=ri(2,6);
      oval(a,b,2,1,L[2],.37);
      line(a,b,a+1,b-h,L[3]);
      line(a,b-1,a-2,b-3,L[5]);
      line(a,b,a+2,b-2,L[6]);
      a++; b-=h;
      if(rng()<.75) {
        rect(a-1,b,3,2,mix(col,L[2],.52));
        rect(a-1,b,3,1,col); rect(a,b-1,1,3,col);dot(a,b,zone===5?F[4]:0xff22bbff);
      }else dot(a,b,col);
    }
  }
  function blades(g,x,y,n,big=0){
    let {line,dot,oval}=g;
    if(big)oval(x,y,6,2,L[1],.3);
    for(let j=0;j<n;j++){
      let a=x+ri(-4,4),b=y+ri(-1,1),s=a<x?-1:1,h=ri(1,2)+big*ri(2,6);
      let e=a+s*round(h*.55); 
      line(a,b-1,e,b-h,L[big?3:5]);line(a+1,b,e+1,b-h,L[big?5:6]);
      dot(e,b-h,L[8]);dot(e+s,b-h+1,L[7]);
      if(big)line(e,b-h,e+s*2,b-h+1,L[7]);
    }
  }
  function detail(g,road){
    const {p,w,h,dot,line,oval,rect}=g;
    let meadow=zone===0||zone===2, ocean=zone===1, snow=zone===3, lava=zone===4, ruins=zone===5;
    const area=w*h;
    for(let i=0;i<area/16;i++){
      let x=ri(2,w-3),y=ri(1,h-2),k=p[y*w+x],c=mix(k,rng()<.56?S[8]:S[1],ri(14,38)/100);
      rect(x,y,ri(1,3),1,c);
      if(rng()<.24)dot(x-1,y+1,c);
    }
    for(let i=0;i<area/98;i++) {
      const x=ri(4,w-5),y=ri(3,h-4),a=x*unit,b=y*unit,edge=min(a,b,W-a,H-b),d=road(a,b),t=rng();
      if(d<76) {
        if(t<.05 && edge>140){
          let col=ruins?R:P;
          let n=ri(1,4);
          for(let j=0;j<n;j++){
            let u=x+ri(-6,6),v=y+ri(-5,5),r=ri(2,6);
            oval(u,v+1,r,2,col[1]);oval(u,v,r,2,col[4]);
            rect(u-r+2,v-2,r,1,col[6]);rect(u-r,v,1,1,col[5]);
          }
        } else {
          rect(x,y,ri(1,3),1,P[ri(1,3)]);dot(x,y-1,P[6]); dot(x+3,y+1,P[2]);
        }
        continue;
      }
      if(edge<90){
        if(ocean||lava)rect(x,y,ri(2,7),1,E[ri(2,5)]);
        continue;
      }
      if(t<.034){
        let r=ri(1,3);
        oval(x,y+1,r+1,1,R[1],.35);oval(x,y,r,1,R[3]);rect(x-r+1,y-1,r,1,R[5]);dot(x-r,y,R[6]);
      } else if(meadow||ruins) {
        if(zone===2&&t<.39){
          let z=ri(3,8);
          rect(x,y,4,1,L[z-2]);rect(x+1,y-1,2,2,L[z]);dot(x,y-1,L[z+1]);dot(x+2,y-2,L[z+1]);
        } else if(t<.76){
          let k=p[y*w+x];
          for(let j=0;j<ri(1,4);j++){
            let u=x+ri(-4,4),v=y+ri(-2,2);
            const col=mix(k,rng()<.51?L[3]:L[8],.39);
            rect(u,v-1,1,2,col);dot(u-1,v-2,col);dot(u+1,v-1,col);
          }
        } else if(t<.85)blades(g,x,y,ri(1,3));
      } else if(ocean) {
        if(t<.07){
          // Cockles and starfish.
          let c=pick(F);oval(x,y+1,3,1,S[0],.3);
          if(rng()<.55) {
            line(x-2,y+2,x+2,y-2,c);line(x-2,y-1,x+2,y+2,c);line(x,y,x,y-3,c);dot(x,y,F[0]);
          } else {
            oval(x,y,2,1,F[0]);rect(x-1,y+1,3,1,F[4]);dot(x,y-1,F[4]);
          }
        } else if(t<.42) {
          let c=p[y*w+x];
          rect(x,y,ri(3,10),1,mix(c,S[1],.22));rect(x-1,y+1,ri(2,7),1,mix(c,S[8],.65));
        }
      } else if(snow) {
        if(t<.028) {
          let c=p[y*w+x];
          for(let j=0;j<3;j++){
            let u=x+ri(-9,9),v=y+ri(-4,4);
            line(x,y,u,v,mix(c,S[1],.35));line(x,y-1,u,v-1,S[8]);
          }
        }else if(t<.64)rect(x,y,ri(2,6),1,S[8]);
      } else if(lava && t<.09) {
        let u=x,v=y;
        for(let j=0;j<ri(2,6);j++){
          let a=u+ri(-5,9),b=v+ri(-2,5);
          line(u,v,a,b,S[0],2);line(u,v,a,b,t<.03?E[ri(1,3)]:S[2]);
          u=a;v=b;
        }
      }
    }
    for(let i=0;i<area/1090;i++){
      const x=ri(8,w-9),y=ri(10,h-8),a=x*unit,b=y*unit,d=road(a,b);
      if(d<85||min(a,b,W-a,H-b)<119)continue;
      if(lava) {
        if(rng()<.4){dot(x,y,E[4]);rect(x+2,y+1,2,1,E[2]);}
        continue;
      }
      if((ocean||snow)&&rng()<.82)continue;
      if(rng()<.37)flowers(g,x,y,ri(3,9),pick(F));
      else blades(g,x,y,ri(5,10),1);
    }
  }

  // Rounded, overlapping clumps with individually lit leaf sprays.
  function crown(g,x,y,r,lit) {
    const {oval,dot,line,rect}=g;
    const shade=l=>L[clamp(l+lit,0,9)];
    let lobes=[[x,y,r]];
    for(let i=0;i<10;i++){
      let a=i*.628,t=ri(4,6)*r*.1;
      lobes.push([round(x+cos(a)*r*.77),round(y+sin(a)*r*.52),t]);
    }
    for(let [a,b,t] of lobes)oval(a,b,t+1,t*.72+1,L[0]);
    for(let [a,b,t] of lobes)oval(a,b,t,t*.72,shade(2));
    for(let [a,b,t] of lobes){
      oval(a-1,b-1,t*.94,t*.62,shade(3));
      if(b<=y+1||a<x)oval(a-2,b-2,t*.83,t*.51,shade(5));
    }
    oval(x-2,y-2,r*.94,r*.59,shade(5));oval(x-3,y-4,r*.82,r*.42,shade(6));
    for(let i=0;i<r*r*.76;i++) {
      let a=rng()*2*PI,d=sqrt(rng()),u=round(cos(a)*r*1.18*d),v=round(sin(a)*r*.81*d);
      const h=clamp(round(4.97-(v*.9+u*.46)*5.9/r+ri(-2,1)),1,8);
      let m=x+u,n=y+v,t=ri(0,2);
      if(t===0){
        line(m-2,n,m+1,n-1,shade(h));dot(m,n-2,shade(h+1));
      } else {
        rect(m-1,n,3,2,shade(h-1));dot(m+1,n+2,shade(h-1));
        line(m-2,n-1,m-1,n,shade(h+1));line(m,n,m+2,n-2,shade(h));
        if(t===1)dot(m,n-2,shade(h+1));
      }
    }
  }
  function trunk(g,x,y,height){
    const {line,oval,dot,poly}=g;
    let turn=ri(-4,4);
    for(let i=-2;i<=2;i++){
      let d=x+i*6;
      line(x,y-9,d,y+ri(-2,1),B[0],6);line(d,y,d+i*2,y+2,B[0],3);
    }
    poly([x-10,y,x-6,y-15,x-6+turn,y-height,x+6+turn,y-height,x+8,y-11,x+11,y],B[0]);
    for(let j=0;j<5;j++) {
      let side=j%2?-1:1,m=x+side*ri(13,24),n=y-height+ri(-4,5),b=y-ri(13,27);
      line(x,b,m,n,B[0],7);line(x,b-1,m,n-1,B[2],5);line(x-1,b-2,m,n-2,B[4],2);
    }
    for(let i=-5;i<=6;i++){
      let col=B[(i+5)%4===2?1:i<-1?ri(3,5):ri(1,3)],u=x+i;
      line(u,y-5,u+turn,y-height,col);
      for(let j=0;j<5;j++){
        let v=ri(5,height-4);
        dot(u+turn*v/height,y-v,B[ri(1,4)]);
      }
    }
    for(let j of [-2,2,-1,1,0]){
      let a=x+j*6,b=y+ri(0,3);
      line(x+j*2,y-13,a,b-2,B[1],5);line(a,b-2,a+j*2,b,B[1],3);
      line(x+j*2-1,y-11,a-1,b-2,B[3],3);line(a,b-2,a+j*2,b,B[3]);
      line(x+j*2-2,y-10,a-2,b-2,B[5]);
    }
    oval(x-2,y-16,2,4,B[4]);oval(x-2,y-16,1,3,B[0]);dot(x-3,y-13,B[6]);
  }
  function oak(g,x,y){
    let tall=ri(34,45),h=y-tall;
    trunk(g,x,y,tall);
    const spread=ri(18,24),lean=ri(-4,4);
    for(const [a,b,t,l] of [[0,-6,19,-2],[-spread+1,-5,14,-1],[spread,-5,14,-2],[2,3,15,-1],
       [-spread-3,-13,11,0],[spread-1,-15,13,-1],[5,-10,14,0],[-10,-17,13,0],[lean,-26,14,1]]){
      crown(g,x+a+ri(-3,3),h+b+ri(-4,4),t+ri(-2,2),l);
    }
    for(let i=0;i<12;i++) {
      let u=x+ri(-24,24),v=h+ri(-30,5);
      if(g.p[u+v*g.w]===0)continue;
      for(let j=0;j<ri(3,7);j++){
        let a=u+ri(-4,4),b=v+ri(-3,3),k=ri(5,7);
        g.line(a-2,b-2,a,b,L[k]);g.line(a,b,a+2,b-2,L[k+1]);g.dot(a,b-2,L[k+2]);
      }
    }
    if(zone===5){
      for(let j=0;j<18;j++){
        let u=x+ri(-30,30),v=h+ri(-9,1),n=ri(5,16);
        for(let i=0;i<n;i++)g.dot(u+round(sin(i*.4)),v+i,L[ri(3,6)]);
        g.rect(u,v+n,1,2,F[0]);
      }
    }
  }
  function palm(g,x,y) {
    let s=pick([-1,1]),h=ri(46,62),tx=x+s*ri(11,19),ty=y-h;
    let {line,oval,dot,rect}=g;
    for(let i=0;i<h;i++) {
      let a=x+(tx-x)*(i/h)**1.8;
      let w=round(2.5+(1-i/h)*2+(i<5?2:0));
      rect(a-w-1,y-i,2*w+3,1,B[0]);rect(a-w,y-i,w*2,1,B[i%5?2:1]);
      rect(a-w,y-i,w+1,1,B[i%5?4:2]);dot(a-w,y-i,B[i%5?6:3]);
    }
    for(let j=0;j<15;j++){
      let sign=j%2?1:-1,len=j<3?ri(7,22):j<9?ri(26,38):ri(10,29),rise=ri(8,17),end=j<3?-16:j<6?-5:j<9?5:18;
      for(let i=0;i<len;i++){
        let t=i/len,u=tx+sign*i,v=ty+end*t-rise*sin(t*PI),b=(1-t*.9)*ri(9,14);
        let k=j<4?3:j<8?5:4;
        line(u,v,u+sign*4,v+b,L[1],2);
        line(u,v,u+sign*5,v+b-2,L[k+(i%4===0?1:0)],2);
        if(i%4===3)line(u,v+2,u+sign*6,v+b,L[k-1]);
        rect(u,v-1,2,2,L[k+2]);dot(u,v-2,L[k+3]);
      }
    }
    for(let i=0;i<3;i++){oval(tx-4+i*4,ty+i,3,4,B[0]);oval(tx-5+i*4,ty+i,2,3,B[3]);dot(tx-6+i*4,ty-1+i,B[6]);}
  }
  function fir(g,x,y){
    const {line,dot,oval,rect}=g;
    const h=ri(73,88),span=ri(26,33);
    line(x,y,x,y-28,B[0],9);line(x-2,y-1,x-2,y-25,B[4],3);
    for(let j=0;j<6;j++){
      let spread=round((6-j)*span/6+2),b=y-13-j*(h-30)/5;
      let phase=rng()*PI;
      for(let i=-spread;i<=spread;i++){
        let d=abs(i)/spread,u=x+i;
        let wave=sin(i*.55+phase)*1.45+cos(i*.27+phase)*1.7;
        let v=round(b-5*d+wave+ri(-1,1)),a=round(b-(1-d)*19-11+wave*.5);
        let side=i>0?1:-1,z=i>0?1:0;
        line(u,a,u,v+1,L[0]);line(u,a,u+side,v-1,L[2-z]);
        line(u,a,u+side,v-3,L[ri(3,4)-z]);
        let snow=v-5-ri(0,3);
        if(snow>=a){
          line(u,a,u,snow,L[6-z]);
          line(u,a,u,snow-2,L[8-z]);dot(u,snow+1,L[6-z]);
          if(i<4)line(u,a,u,snow-4,L[9]);
        }
      }
      for(let i=0;i<spread;i++){
        let u=ri(-spread,spread),d=abs(u)/spread,v=b-6-d*6+ri(-3,2);
        if(d<.72){
          rect(x+u,v,2,1,L[u>0?6:8]);
          dot(x+u,v+1,L[7]);
        }
      }
    }
    oval(x-4,y,4,1,S[8]);oval(x+4,y-1,3,1,S[7]);
  }
  function crag(g,x,y,r){
    const {poly,dot,line,rect,oval}=g;
    const h=ri(floor(r*.82),floor(r*1.55)),k=round(r*.57),a=ri(-4,4),b=y-h;
    poly([x-r-1,y-2, x-r+1,b+6, x-k,b, x+k,b-1, x+r-1,b+6, x+r+1,y-3, x+k+1,y+2, x-r+3,y+2],R[0]);
    poly([x-r,y-2, x-r+2,b+7, x-k,b+1, x+k,b, x+r-2,b+7, x+r,y-4, x+k,y+1, x-r+4,y+1],R[2]);
    poly([x-r,y-3,x-r+2,b+7,x-k,b+1,x+a,b+6,x+a-2,y-2,x-r+5,y],R[3]);
    poly([x-r,y-5,x-r+2,b+7,x-k,b+1,x-k-1,b+9,x-r+4,y-3],R[4]);
    poly([x-r+2,b+7,x-k,b+1,x+k,b,x+r-2,b+6,x+a,b+8,x-k,b+7],R[4]);
    poly([x-r+3,b+5,x-k,b+1,x+k,b,x+k+1,b+3,x+a,b+6],R[5]);
    line(x-k,b+1,x+k-1,b+1,R[6]);line(x-r+3,b+6,x-k,b+1,R[6]);
    line(x+a,b+8,x+a-2,y-3,R[1]);line(x+a-1,b+8,x+a-3,y-7,R[4]);
    line(x+k,b+6,x+r-3,b+5,R[1]);line(x+k,b+7,x+k-2,b+9,R[1]);
    for(let i=0;i<r;i++) {
      let u=x+ri(-k,k),v=ri(b+9,y-3);
      dot(u,v,R[ri(1,4)]);
    }
    if(zone===0||zone===2||zone===3){
      for(let i=0;i<r*1.8;i++){
        let u=x+ri(-k-1,0),v=b+ri(1,6);
        rect(u,v,2,ri(1,5),L[ri(2,5)]);
        rect(u-1,v-1,3,2,L[ri(6,9)]);
      }
    } else if(zone===4){
      line(x-4,b+1,x+1,b+6,E[3]);line(x+1,b+6,x-3,b+10,E[1]);line(x-3,b+10,x+1,b+15,E[2]);
    }
    oval(x+r-1,y-1,3,2,R[1]);oval(x+r-2,y-2,2,1,R[4]);dot(x+r-3,y-2,R[6]);
  }
  function crystals(g,x,y){
    let {line,poly,dot}=g;
    const glint=zone===4?E:zone===5?colors('251342 4b2885 6640bd 8767e3 ae9efa e4d7ff'):colors('27438b 266fb9 309ddd 56d5ec a4feff f8ffff');
    for(let j of [-1,1,0,2,-2]){
      let a=x+j*5,b=y+ri(-2,2),h=j===0?ri(37,51):abs(j)===1?ri(20,30):ri(9,16);
      let u=a+j*ri(4,6)+(j===0?ri(-3,3):0),v=b-h,r=j===0?ri(6,8):4;
      poly([a-r,b-3,u-r,v+7,u+1,v-1,u+r+1,v+7,a+r,b-2,a,b+2],R[0]);
      poly([a-r+1,b-3,u-r+1,v+7,u+1,v,u+r,v+7,a+r-1,b-2,a,b+1],glint[1]);
      poly([a-r+1,b-3,u-r+1,v+7,u+1,v,u,v+10,a,b],glint[3]);
      poly([u-r+1,v+7,u+1,v,u+r-1,v+7,u,v+10],glint[4]);
      line(u-r+1,v+7,u+1,v,glint[5]);line(u,v+10,a,b-6,glint[4]);
      line(u-r+2,v+8,(a+u)/2-r+2,b-h*.49,glint[5]);dot(a-2,b-6,glint[5]);
      if(h>20){
        let mid=round((a+u)*.5),m=round((v+b)*.5);
        poly([u+r-1,v+8,mid+1,m+1,a+r-2,b-6],glint[2]);
        poly([mid,m,a-1,b-4,mid-r+2,m+5],glint[2]);
        line(mid-r+2,m+1,mid,m-4,glint[4]);line(mid,m-4,mid+r-2,m-7,glint[3]);
        dot(mid-1,m+2,glint[5]);
      }
    }
  }
  function column(g,x,y){
    let {dot,line,rect,poly}=g,h=ri(31,49),b=y-h;
    function step(y,w,n){
      rect(x-w-1,y,2*w+3,n+1,R[0]);rect(x-w,y+1,2*w,n-1,R[2]);
      rect(x-w,y+1,w+3,n-1,R[4]);rect(x-w+2,y+1,2,n-1,R[5]);
      rect(x-w-1,y,2*w+2,1,R[6]);rect(x+4,y+1,2,n-1,R[1]);
    }
    step(y-5,15,7);step(y-9,13,5);step(b,10,h-10);step(b-5,13,6);
    poly([x-14,b-5,x-8,b-10,x+9,b-10,x+14,b-5],R[5]);
    line(x-8,b-10,x+9,b-10,R[6]);line(x-8,b-10,x-14,b-5,R[6]);
    for(let i=0;i<7;i++) {
      let a=ri(-9,8);rect(x+a,b-5,2,ri(1,12),L[3]);dot(x+a,b-5,L[7]);
    }
    let v=b+floor((h-10)*.5),u=x-2;
    for(let j of [-1,1]){
      line(u,v-6,u+j*4,v,A[0]);line(u+j*4,v,u,v+6,A[0]);
    }
    rect(u,v-2,1,5,A[0]);rect(u,v+6,1,3,A[0]);
  }
  function tent(g,x,y,index){
    const {line,rect,poly,oval,dot}=g;
    const cloth=(index%2?colors('2d1b38 512443 852534 c03532 e85535 ff8754 ffc57a'):colors('112236 13334b 145064 11707b 1d9b93 50c9ad 98f3d6'));
    const gold=colors('77362e b26332 e79632 ffcd58 fff1a0');
    const ivory=colors('a96742 d78e56 eab167 ffdb92 fff0bc');
    // Low pavilion, stitched canvas, ropes and a pennant.
    oval(x,y-2,32,6,cloth[0]);rect(x-28,y-30,57,30,cloth[0]);
    for(let i=-26;i<=26;i++){
      const k=abs(i);
      rect(x+i,y-30,1,30-floor(k/10),cloth[k<8?0:k<12?2:k<17?4:k<22?3:2]);
      if(k>=9)rect(x+i,y-6,1,2,k%8<3?gold[2]:gold[3]);
    }
    for(const j of [-1,1]){
      poly([x,y-29,x+j*18,y-29,x+j*13,y-14,x+j*10,y-8,x+j*11,y,x+j*6,y],ivory[2]);
      poly([x,y-29,x+j*13,y-28,x+j*9,y-13,x+j*6,y],ivory[3]);
      line(x+j*10,y-10,x+j*15,y-12,gold[1],2);
      line(x+j*10,y-11,x+j*15,y-13,gold[3]);
      line(x+j*30,y-27,x+j*37,y-1,cloth[0]);line(x+j*30,y-28,x+j*37,y-2,ivory[3]);
      rect(x+j*37-1,y-6,3,6,B[0]);rect(x+j*37-1,y-6,2,2,B[6]);
    }
    line(x,y-42,x,y-67,B[0],3);line(x-1,y-42,x-1,y-67,gold[3]);
    poly([x+1,y-66,x+10,y-64,x+20,y-65,x+15,y-61,x+20,y-56,x+9,y-55,x+1,y-57],cloth[3]);
    line(x+2,y-66,x+10,y-64,cloth[5]);line(x+10,y-64,x+19,y-65,cloth[6]);
    rect(x+5,y-62,5,1,gold[3]);rect(x+7,y-64,1,5,gold[3]);
    oval(x,y-68,2,2,gold[2]);dot(x-1,y-69,gold[4]);
    for(let i=-33;i<=33;i++) {
      const k=abs(i),a=x+i,v=y-55+round(k*.8),b=y-24-floor(k*.17)+round(sin(i*.62));
      const light=i<0?1:0;
      rect(a,v-1,1,b-v+3,cloth[0]);
      for(let j=v;j<b;j++){
        let ratio=k/max(1,j-y+56);
        let c=ratio<.28?ivory[2+light]:ratio<.72?cloth[3+light]:ratio<.97?ivory[1+light]:cloth[2+light];
        dot(a,j,c);
      }
      rect(a,b-5,1,4,cloth[3+light]);rect(a,b-2,1,2,gold[2+light]);
    }
    for(let j of [-1,1])line(x,y-55,x+j*33,y-29,ivory[3]);
    rect(x-4,y-56,9,3,gold[2]);rect(x-3,y-57,7,1,gold[4]);
    oval(x,y-28,5,5,gold[0]);oval(x,y-28,4,4,gold[3]);oval(x,y-28,3,3,cloth[2]);
    rect(x-2,y-28,5,1,gold[4]);rect(x,y-30,1,5,gold[4]);
  }
  const dimensions={tent:[88,82,68],tree:[128,108,39],rock:[52,52,39],bush:[56,43,0],spire:[56,75,36],pillar:[52,76,35]};
  function make(name,index){
    let [w,h,r]=dimensions[name],g=surface(w,h),x=w/2,y=h-7;
    if(name==='tent')tent(g,x,y,index);
    else if(name==='rock'){
      if(index===1){crag(g,x-2,y-1,17);crag(g,x+11,y+2,8);}
      else if(index===2){crag(g,x+4,y-2,14);crag(g,x-12,y,9);crag(g,x,y+2,8);}
      else {crag(g,x+6,y-2,ri(10,16));crag(g,x-6,y+1,ri(10,14));}
    }else if(name==='spire'){
      crystals(g,x,y);crag(g,x+10,y+2,7);
    }else if(name==='pillar') column(g,x,y);
    else if(name==='bush'){
      if(zone===4){crag(g,x,y,ri(11,16));}
      else {
        crown(g,x-6,y-8,12,-1);crown(g,x+8,y-7,10,0);
        if(rng()<.74)flowers(g,x,y-5,9,pick(F));
      }
    }else if(zone===1)palm(g,x,y);
    else if(zone===3)fir(g,x,y);
    else oak(g,x,y);
    if(name!=='bush'&&zone!==4){
      blades(g,x-12,y,8,1);blades(g,x+10,y+1,7,1);
      if(index%2===1)flowers(g,x-10,y-2,ri(4,7),pick(F));
    }
    if((name==='tree'||name==='bush')&&(zone===0||zone===2||zone===5)) {
      // Distinct shades keep neighboring trees from sharing an identical canopy.
      const tint=(zone===0?colors('d5ec25 00a77b e9fa39 4dd753'):zone===2?
        colors('ffd629 d41632 f9822f f25820'):colors('8749f1 2ca0c5 416fec 9f47d1'))[index%4];
      const tones=new Map(L.map((k,i)=>[k,mix(k,tint,.24*min(i/5,1))]));
      for(let i=0;i<g.p.length;i++)g.p[i]=tones.get(g.p[i])||g.p[i];
    }
    return {name,img:g.finish(),x,y,r};
  }
  function populate(g,road,exits,clearings,slot,sharedWalls){
    const types=[['tree','tree','rock'],['tree','tree','rock'],['tree','tree','rock'],['tree','tree','rock','spire'],['spire','spire','rock','pillar'],['tree','pillar','pillar','spire','rock']][zone];
    let sprites={};
    for(let key of new Set([...types,'bush'])) sprites[key]=Array.from({length:key==='tree'?6:4},(_,i)=>make(key,i));
    const walls=[];
    if(slot===4)sprites.tent=[make('tent',0),make('tent',1)];
    function add(x,y,name,solid=false,radius=0){
      const sprite=name==='tent'?sprites.tent[walls.length%2]:pick(sprites[name]),z=radius?radius*3/sprite.r:name==='tent'?3:solid?pick([2.7,3,3,3.3]):pick([2.7,3,3.3,3.6]);
      const w=round(sprite.img.width*z),h=round(sprite.img.height*z);
      const a=round(x-sprite.x*z),b=round(y-sprite.y*z);
      const r=round(sprite.r*z/3);
      props.push({x,y,name,img:sprite.img,a,b,w,h,solid});
      if(solid)walls.push({x,y,r});
      const cx=round(x/unit),cy=round(y/unit),scale=z/unit;
      if(name==='tree'){
        // Cool, stepped pools of leaf shadow with small breaks at their rim.
        g.oval(cx+13*scale,cy+1,32*scale,13*scale,R[0],.25);
        for(let i=0;i<25;i++) {
          let a=rng()*2*PI;
          g.oval(cx+(14+29*cos(a))*scale,cy+12*sin(a)*scale,ri(3,9)*scale,ri(2,5)*scale,R[0],.16);
        }
      }
      if(name==='spire'){
        for(let j=4;j>0;j--)g.oval(cx,cy-3,8*j*scale,4*j*scale,zone===4?E[2]:A[0],.09);
      }
      g.oval(cx+4,cy+1,(name==='tree'?65*z*.28:w*.28)/unit,6*scale,R[0],.34);
      g.oval(cx+2,cy,(name==='tree'?65*z*.19:w*.19)/unit,4*scale,R[0],.52);
      if(solid) {
        for(let i=0;i<ri(3,6);i++){
          let a=cx+ri(-32,32),b=cy+ri(-7,11);
          if(zone===4)g.oval(a,b,ri(1,3),1,R[2]);
          else if(rng()<.41)flowers(g,a,b,ri(2,7),pick(F));else blades(g,a,b,7,1);
        }
      }
    }
    // Co-op snapshots provide colliders. Use their exact centers and radii
    // across every client, including a teammate who reconnects mid-field.
    if(sharedWalls){
      for(const wall of sharedWalls){
        const name=sprites[wall.name]?wall.name:'rock';
        add(wall.x,wall.y,name,true,wall.r);
      }
    }else{
    // Place sparse blockers with guaranteed room to pass on either side.
    const limit=round(W*H/144000);
    const occupied=[...clearings,...exits.map(e=>({x:e.x,y:e.y,r:185})),{x:W/2,y:H/2,r:165}];
    if(slot===4)for(let sign of [-1,1]){
      for(let i=0;i<100;i++){
        let x=W*.5+sign*ri(347,653),y=H*.5+pick([-1,1])*ri(244,418);
        if(road(x,y)<224||road(x,y-85)<180)continue;
        if(occupied.some(e=>hypot(x-e.x,y-e.y)<(e.r||0)+146))continue;
        add(x,y,'tent',true);break;
      }
    }
    for(let i=0;i<limit*32 && walls.length<limit;i++) {
      let x=ri(204,W-204),y=ri(205,H-195),name=pick(types);
      let tall=name==='tree',r=tall?124:87;
      if(slot===8&&hypot(x-W*.5,(y-H*.5)*1.22)<650)continue;
      if(slot===2&&hypot(x-W*.5,(y-H*.5)*1.22)<472)continue;
      if(road(x,y)<173 || (tall&&road(x,y-126)<161))continue;
      if(occupied.some(e=>hypot(x-e.x,y-e.y)<(e.r||0)+r || (tall&&hypot(x-e.x,y-130-e.y)<(e.r||0)+96)))continue;
      if(walls.some(e=>hypot(x-e.x,y-e.y)<(tall?269:226)))continue;
      add(x,y,name,true);
    }
    }
    // Only scenery outside the combat bounds. Canopies may frame the corners.
    function border(x,y,side){
      if(road(x,y)<167||exits.some(e=>hypot(e.x-x,e.y-y)<242))return;
      if(zone===1&&rng()<.67)return;
      if(zone===4&&rng()<.56)return;
      const name=pick(types);
      if(side===0)add(x,ri(38,73),name);
      else if(side===1)add(x,H+(name==='tree'?222:name==='rock'?9:122),name);
      else {let pad=name==='tree'?(zone===1?109:76):8;add(side===2?-pad:W+pad,y+52,name);}
    }
    for(let x=0;x<W+70;x+=ri(67,129)) {
      border(x,0,0);border(x,H,1);
    }
    for(let y=0;y<H+100;y+=ri(88,158)) {
      border(0,y,2);border(W,y,3);
    }
    if(zone!==1&&zone!==4){
      for(let x=0;x<W;x+=ri(51,101)){
        if(road(x,60)>149)add(x,ri(44,84),'bush');
        if(road(x,H-44)>148)add(x,H+ri(2,30),'bush');
      }
      for(let y=0;y<H+40;y+=ri(39,85)){
        if(road(42,y)>147)add(ri(-9,18),y,'bush');
        if(road(W-42,y)>147)add(W-ri(-9,18),y,'bush');
      }
    }
    props.sort((a,b)=>a.y-b.y);
    return walls;
  }
  // Broken masonry and inlaid compass roses are flat, fully traversable marks.
  function landmark(g,slot){
    const town=slot===4,rune=slot===2,arena=slot===8;
    if(!town&&!rune&&!arena)return;
    const {line,dot,rect,oval,poly}=g;
    const x=round(W*.5/unit),y=round(H*.5/unit),size=round((town?350:rune?374:536)/unit);
    const tilt=town?.66:rune?.81:.82;
    const stone=R.map((c,i)=>mix(c,P[i],town?.48:.29)),bronze=zone===3?F[3]:zone===5?F[0]:rgb('f6cb72');
    function ring(r,n,w,damage){
      const rad=j=>j*PI*2/n;
      for(let i=0;i<n;i++){
        let t=rad(i),a=cos(t),b=sin(t),c=cos(rad(i+1)),d=sin(rad(i+1));
        if(rng()<damage)continue;
        let q=r+ri(-1,1),p=r-w+ri(-1,1),k=ri(3,5);
        const u=x+q*a,v=y+q*b*tilt,l=x+q*c,m=y+q*d*tilt;
        poly([u,v+2,l,m+2,x+p*c,y+p*d*tilt+2,x+p*a,y+p*b*tilt+2],stone[1]);
        poly([u,v,l,m,x+p*c,y+p*d*tilt,x+p*a,y+p*b*tilt],stone[k]);
        line(u,v,x+p*a,y+p*b*tilt,stone[2]);
        if(b<0)line(u,v,l,m,stone[6]);else line(x+p*a,y+p*b*tilt,x+p*c,y+p*d*tilt,stone[6]);
        if(rng()<.56){
          let j=ri(1,3);
          line(u,v,u+(b-a)*j,v-(a+b)*j,stone[2]);dot(u+1,v+1,stone[5]);
        }
        if(rng()<damage*4)oval(u+ri(-4,4),v+ri(-3,3),ri(1,4),1,stone[4]);
      }
    }
    function rose(r,n){
      for(let i=0;i<n;i++) {
        let a=cos(i*PI*2/n),b=sin(i*PI*2/n),q=i%2?r*.65:r,w=r*.11;
        let u=x+a*q,v=y+b*q*tilt;
        poly([x,y,x+a*w-b*w,y+(b*w+a*w)*tilt,u,v],stone[2]);
        poly([x,y,x+a*w+b*w,y+(b*w-a*w)*tilt,u,v],bronze);
        line(x,y,u,v,stone[5]);
      }
    }
    if(town){
      for(let j=-size*.66;j<size*.66;j+=8){
        for(let i=-size+ri(0,12);i<size;i+=16){
          if((i+8)**2+((j+4)/tilt)**2>(size-5)**2)continue;
          let u=x+i,v=round(y+j),k=ri(3,5);
          rect(u,v,16,8,stone[2]);rect(u,v,15,7,stone[k]);rect(u+1,v,13,1,stone[6]);
          for(let z=0;z<5;z++)dot(u+ri(1,13),v+ri(1,6),stone[ri(3,5)]);
        }
      }
      ring(size,52,12,.025);ring(36,16,8,0);rose(27,8);
    } else {
      ring(size,arena?68:48,arena?11:8,arena?.16:.07);
      ring(size-16,arena?56:40,4,.21);
      if(rune){
        rose(67,8);ring(77,32,6,.12);
        for(let j=0;j<8;j++){
          let a=j*PI/4,u=x+round((size-8)*cos(a)),v=y+round(tilt*(size-8)*sin(a));
          poly([u-7,v,u,v-8,u+7,v,u,v+9],stone[1]);poly([u-5,v,u,v-6,u+5,v,u,v+7],bronze);
          poly([u-3,v,u,v-4,u+3,v,u,v+5],stone[2]);rect(u-1,v-1,3,3,F[0]);
        }
      } else {
        ring(43,20,6,.07);rose(35,8);
      }
    }
  }
  function release(){
    for(const c of pool){c.width=1;c.height=1;}
    pool=[];props=[];motes=[];plate=null;
  }
  function init(biome,key,w,h,exits=[],clearings=[],slot=-1,sharedWalls) {
    release();
    zone=biome;seed=state=key|0;W=w;H=h;
    [S,P,L,B,R,F,E,A]=palettes[zone];
    unit=max(3,ceil(sqrt(W*H/1700000)),ceil(max(W,H)/3072));
    const g=surface(ceil(W/unit),ceil(H/unit)),road=routes(exits);
    ground(g,road);detail(g,road);landmark(g,slot);
    const walls=populate(g,road,exits,clearings,slot,sharedWalls);
    plate=g.finish();
    for(let i=0;i<min(850,W*H/(zone===3?14000:35000));i++)motes.push({x:rng()*W,y:rng()*H,f:rng(),t:rng()*PI*2});
    return walls;
  }
  function draw(c,x,y,w,h,t) {
    if(!plate)return;
    const a=max(0,floor(x/unit)-1),b=max(0,floor(y/unit)-1);
    const u=min(plate.width,ceil((x+w)/unit)+1)-a,v=min(plate.height,ceil((y+h)/unit)+1)-b;
    c.save();c.imageSmoothingEnabled=false;
    if(u>0&&v>0)c.drawImage(plate,a,b,u,v,a*unit,b*unit,u*unit,v*unit);
    for(const o of props) {
      if(o.a>x+w||o.b>y+h||o.a+o.w<x||o.b+o.h<y)continue;
      c.drawImage(o.img,o.a,o.b,o.w,o.h);
    }
    c.restore();
  }
  function air(c,x,y,w,h,t) {
    let cold=zone===3,hot=zone===4,maple=zone===2;
    if(zone===0||maple||zone===5){
      // A few broken shafts sweep across the crowns. Anchor to world space.
      c.fillStyle=zone===5?'#8beaff':maple?'#ffe87b':'#fff78c';
      for(let i=floor((x-H*.5)/1060)-1;i<=(x+w)/1060;i++){
        let u=i*1060+hash(i,41)*560+sin(t*.28+i)*30,v=hash(i,7)*H-320;
        if(u>x+w||u+860<x||v>y+h||v+1160<y)continue;
        let grad=c.createLinearGradient(u,v,u+540,v+1160),rgb=zone===5?'156,190,255':'255,247,146';
        grad.addColorStop(0,'rgba('+rgb+',0)');
        grad.addColorStop(.38,'rgba('+rgb+',.12)');
        grad.addColorStop(1,'rgba('+rgb+',0)');
        c.fillStyle=grad;
        for(let j of [0,76,101,188]){
          const a=u+j,b=a+(j===0?58:j===101?61:12);
          c.globalAlpha=j===101?.52:.88;
          c.beginPath();c.moveTo(a,v);c.lineTo(b,v);c.lineTo(b+550,v+1160);c.lineTo(a+510,v+1160);c.closePath();c.fill();
        }
      }
    }
    for(let m of motes) {
      let speed=m.f+.55,f=t*speed+m.t;
      let u=(m.x+sin(f*.69)*24+f*(cold?25:maple?29:9)+W)%W;
      let v=((m.y+cos(f)*14+f*(cold?64:maple?35:hot?-41:-9))%H+H)%H;
      if(u<x-6||v<y-6||u>x+w+6||v>y+h+6)continue;
      u=round(u);v=round(v);
      const a=.5+.45*sin(f*2.42),n=m.f>.69?5:3;
      if((zone===0||zone===1||zone===5)&&m.f>.94) {
        const flap=round(6+4*cos(t*15+m.t));
        c.globalAlpha=.88;
        c.fillStyle=zone===5?'#85fff1':m.t<3?'#fffca5':'#7affff';
        c.fillRect(u-flap,v-4,flap,7);c.fillRect(u+3,v-4,flap,7);
        c.fillStyle=zone===5?'#b899ff':'#f9ac42';c.fillRect(u-4,v+3,4,4);c.fillRect(u+3,v+3,4,4);
        c.fillStyle='#342448';c.fillRect(u,v,3,7);
        continue;
      }
      c.globalAlpha=a;
      c.fillStyle=zone===5?'#78ffee':hot?'#ffb232':maple?'#ffdd51':cold?'#fff':'#ffffa5';
      c.fillRect(u,v,n,n);
      if(maple){
        c.fillStyle='#e65019';c.fillRect(u+round(cos(f*4)*4),v+3,5,3);
      }else if(!cold){
        c.globalAlpha=a*.22;
        c.fillRect(u-3,v-3,n+6,n+6);
        if(a>.91){c.fillRect(u-6,v,n+12,2);c.fillRect(u,v-7,2,n+14);}
      }
    }
  }
  function front(c,x,y,w,h,t,px,py){
    if(!plate)return;
    c.save();c.imageSmoothingEnabled=false;
    for(let o of props){
      if(!o.solid||o.y<=py||o.a>x+w||o.b>y+h||o.a+o.w<x||o.b+o.h<y)continue;
      if(abs(o.x-px)>o.w*.5+72||py<o.b-78)continue;
      c.globalAlpha=.32;
      c.drawImage(o.img,o.a,o.b,o.w,o.h);
    }
    air(c,x,y,w,h,t);
    c.restore();
  }
  window.land={init,draw,front,release,get plate(){return plate},get props(){return props}};
})();
