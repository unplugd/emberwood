// The world uses +Z up, +Y towards the near shore. All passes shade in linear light.
window.emberShaders=(()=>{
 const common=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec3 sun, keyLight, ambient, haze, eye, forwardDir, sideDir, upDir;
uniform vec4 view, region, lightBox;
uniform vec2 pixels, focus, velocity;
uniform float time, aspect, mirror, packScale, detail;
uniform bool vista, field;
uniform int biome, areaId;
uniform sampler2D envMap, relief, noiseMap, paint, shadowMap, reflection, sceneMap, depthMap, airMap;
const float PI=3.14159265359;
vec3 toLight(vec3 p){
 vec3 s=normalize(cross(vec3(0,0,1),sun));
 vec3 d=p-vec3(lightBox.xy,vista?80.:0.);
 return vec3(dot(d,s)/lightBox.z,dot(d,cross(sun,s))/lightBox.w,-dot(d,sun)/7200.);
}
vec4 project(vec3 p){
 p.z*=mirror;
 if(vista){
  vec3 d=p-eye;
  float w=dot(d,forwardDir);
  return vec4(dot(d,sideDir)*2./aspect,dot(d,upDir)*2.,(9004.*w-72000.)/8996.,w);
 }
 vec2 xy=((p.xy-vec2(0.,p.z*.88)-view.xy)/view.zw-.5)*vec2(2.,-2.);
 return vec4(xy,(region.y*.5-p.y-1.13636*p.z)/4200.,1.);
}
vec3 ray(vec2 uv){
 if(!vista)return normalize(vec3(0.,-.88,-1.));
 return normalize(forwardDir+(uv.x-.5)*aspect*sideDir+(uv.y-.5)*upDir);
}
vec3 sky(vec3 r){
 return texture(envMap,vec2(.5+atan(r.x,-r.y)/(2.*PI),.5+asin(clamp(r.z,-1.,1.))/PI)).rgb;
}
`
 const quad=common+`
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`
 const mesh=common+`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in float surface;
out vec3 pos, norm, albedo;
flat out int material;
void main(){
 material=int(surface+.5);
 pos=position;
 if(material==5){
  float valley=textureLod(relief,pos.xy/512.,2.).a-.5;
  pos.z+=valley*(field?12.:4.);
 }
 norm=normal;
 albedo=tint;
 gl_Position=project(pos);
}`
 const shadow=common+`
layout(location=0) in vec3 position;
void main(){gl_Position=vec4(toLight(position),1.);}`
 const empty=common+`
void main(){}`
 const backdrop=common+`
in vec2 uv;
out vec4 color;
void main(){
 vec3 dir=ray(uv);
 vec3 light=sky(dir*vec3(1.,1.,mirror));
 float water=1.-smoothstep(-.042,-.016,dir.z);
 color=vec4(light*packScale,1.-water);
}`
 const lit=common+`
in vec3 pos, norm, albedo;
flat in int material;
out vec4 color;
float shade(vec3 p,float ndl){
 vec3 q=toLight(p)*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.498))))return 1.;
 vec2 texel=1./vec2(textureSize(shadowMap,0));
 float b=mix(.0006,.00013,max(ndl,0.));
 float v=0.;
 // Percentage-closer taps with a wider footprint on the forest floor.
 float radius=material==5?1.52:1.02;
 if(detail<.8||mirror<0.){
  for(int i=0;i<4;i++){
   vec2 tap=vec2(i%2,i/2)-.5;
   v+=step(q.z-b,texture(shadowMap,q.xy+tap*texel*radius).r);
  }
  return v*.25;
 }
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 tap=vec2(float(i)+.31*float(j),float(j)-.31*float(i));
  v+=step(q.z-b,texture(shadowMap,q.xy+tap*texel*radius).r);
 }
 return v/9.;
}
void main(){
 if(vista&&pos.z<0.)discard;
 vec3 V=vista?normalize(eye-pos):normalize(vec3(0.,.88,1.));
 if(mirror<0.)V.z*=-1.;
 bool ground=material==5;
 vec2 st=pos.xy/region.xy;
 vec2 tile=(pos.xy+pos.z*vec2(.51,.82))/(ground?214.:136.);
 vec4 maps=texture(relief,tile);
 vec4 weather=texture(noiseMap,tile);
 vec3 N=normalize(norm);
 vec3 S=abs(N.z)<.96?normalize(cross(vec3(0,0,1),N)):vec3(1,0,0);
 vec2 bump=(maps.xy*2.-1.)*(ground?(field?.63:.35):.39);
 N=normalize(N+S*bump.x+cross(N,S)*bump.y);
 vec3 base=albedo;
 float water=0., edge=1.;
 if(ground){
  vec2 border=abs(st-clamp(st,0.,1.))*region.xy;
  edge=exp(-length(border)*.012);
  vec2 uv=1.-abs(mod(st,2.)-1.);
  base=texture(paint,uv).rgb;
  if(areaId==7){
   float river=(1.-smoothstep(184.,242.,pos.x))*smoothstep(.04,.25,base.b-base.r);
   float bridge=1.-smoothstep(30.,41.,abs(pos.y-485.));
   water=river*(1.-bridge)*smoothstep(.19,.58,base.b)*.64;
  }else if(biome==1){
   water=smoothstep(.04,.25,base.b-base.r)*smoothstep(.1,.34,base.g);
  }else if(biome==3){
   water=(field?.39:.22)*smoothstep(.52,.71,weather.b)*smoothstep(.17,.46,base.b);
  }
  // Pearl Cove and Snowflower Lake have shallow, traversable shorelines.
  if(areaId==11||areaId==29){
   vec2 delta=(pos.xy-region.xy*.5)/vec2(553.,377.);
   float beach=length(delta)+(texture(noiseMap,pos.xy/712.).b-.5)*.26;
   float wet=1.-smoothstep(.83,1.05,beach);
   water=max(water,wet*(biome==3?.54:.76));
   base=mix(base,biome==3?vec3(.38,.71,.84):vec3(.13,.51,.56),wet*.78);
   base+=vec3(.25,.27,.21)*(1.-smoothstep(.0,.051,abs(beach-.98)));
  }
  if(!field)base=mix(base,base*vec3(.75,.82,1.),.46);
  else base*=vec3(.87,.88,.97);
 }
 vec3 dye=pow(max(base,vec3(0.)),vec3(2.12));
 vec3 H=normalize(sun+V);
 float nl=dot(N,sun);
 float litness=shade(pos,nl);
 float rough=clamp(maps.b+(material==1?.1:0.),.24,1.);
 float ao=weather.g*(.88+.22*weather.b);
 vec3 indirect=ambient*(.72+.28*max(N.z,0.));
 if(!ground&&mirror>0.){
  vec3 env=sky(reflect(-V,N));
  indirect+=min(env,vec3(1.5))*.20*(1.-rough);
 }
 float spec=pow(max(dot(N,H),0.),mix(112.,5.,rough*rough))*(1.-rough);
 float snow=material==2?1.:(ground&&biome==3?smoothstep(.18,.66,base.b):0.);
 float diffuse=mix(max(nl,0.),clamp((nl+.58)/1.58,0.,1.),snow);
 vec3 radiance=dye*(indirect*ao+keyLight*litness*diffuse);
 radiance+=keyLight*litness*spec*(ground?.08:.26);
 // Single-scattering approximation. Thin backlit snow transmits blue skylight.
 if(snow>0.){
  float thin=clamp(1.25-maps.a,0.,1.);
  float back=pow(max(dot(-V,sun),0.),4.);
  vec3 transmittance=exp(-vec3(2.4,1.1,.48)*(1.15-thin));
  radiance+=snow*thin*transmittance*keyLight*(.12+.38*back)*(.26+.74*litness)*(1.-max(nl,0.));
 }
 if(material==1)radiance+=dye*keyLight*litness*.32*max(-nl,0.);
 if(material==3)radiance+=vec3(3.85,1.21,.19);
 if(material==4)radiance+=vec3(.34,1.57,2.56);
 if(vista){
  float dist=length(pos-eye),mist=smoothstep(260.,3650.,dist);
  float fog=1.-exp(-dist*(biome==3?.00024:.000115)*mist*2.7);
  radiance=mix(radiance,haze*(.78+.22*weather.r),fog);
 }else{
  float pool=exp(-length((pos.xy-focus)/vec2(270.,209.)));
  // Keep attacks readable at dusk. The local pool of light stays on the player.
  float canopy=texture(noiseMap,(pos.xy-pos.z*sun.xy)/840.).r;
  float penumbra=smoothstep(.19,.77,canopy);
  if(ground){
   radiance*=mix(vec3(.094,.115,.218),vec3(.36,.32,.53),penumbra);
   radiance+=dye*vec3(.016,.026,.053);
   radiance+=pool*dye*vec3(.38,.205,.13);
   if(areaId==7){
    vec2 torch=vec2(abs(pos.x-850.)-113.,(pos.y-279.)*1.27);
    radiance+=vec3(1.,.31,.038)*.27*exp(-length(torch)/53.);
   }
  }else if(material!=3&&material!=4)radiance*=vec3(.73,.77,.95);
  radiance*=edge*(biome>=4?1.23:1.);
 }
 color=vec4(radiance*packScale,1.-water);
}`
 // Integrate light shafts along the actual view ray, stopping at scene depth.
 const scatter=common+`
in vec2 uv;
out vec4 color;
void main(){
 float z=texture(depthMap,uv).r*2.-1.;
 vec3 dir=ray(uv);
 float farHit=72000./max(8.,9004.-8996.*z)/max(.1,dot(dir,forwardDir));
 float span;
 vec3 start;
 if(vista){
  span=min(2100.,min(farHit,dir.z<-.001?-eye.z/dir.z:9999.));
  start=eye;
 }else{
  vec2 p=view.xy+vec2(uv.x,1.-uv.y)*view.zw;
  float h=(region.y*.5-p.y-z*4200.)/2.01636;
  span=max(0.,(280.-clamp(h,0.,275.))*1.33);
  start=vec3(p+vec2(0,246.4),280.);
 }
 float rnd=.25+.5*texture(noiseMap,gl_FragCoord.xy/256.).a;
 float density=0.,power=0.,count=detail<.8?4.:7.;
 float phase=pow(max(0.,dot(dir,sun)),6.);
 vec3 dp=toLight(start+dir*span)-toLight(start);
 for(int j=0;j<7;j++){
  if(float(j)>=count)break;
  float s=(float(j)+rnd)/count;
  vec3 p=start+dir*span*s,q=(toLight(start)+dp*s)*.5+.5;
  float cloud=texture(noiseMap,(p.xy-p.z*sun.xy/max(.13,sun.z))/vec2(1220.,942.)+vec2(-time*.006,time*.002)).r;
  float beam=smoothstep(.32,.72,cloud);
  float visible=step(q.z-.00023,texture(shadowMap,clamp(q.xy,.001,.999)).r);
  float dens=(.18+beam*.82)*(1.-smoothstep(190.,590.,p.z));
  density+=dens;
  power+=visible*dens*beam;
 }
 float len=span/(vista?1800.:360.)/count;
 float dust=biome==3?1.45:1.;
 vec3 shafts=(haze*density*(vista?.055:.026)*dust+keyLight*power*(vista?(.028+phase*.18):.049))*len;
 // Diffusion halo around emissive windows, moon and the bright edges of clouds.
 vec3 bloom=vec3(0.);
 for(int i=0;i<5;i++){
  float a=float(i)*2.4;
  vec2 delta=vec2(cos(a),sin(a))*(2.+float(i)*1.9)/pixels;
  bloom+=max(texture(sceneMap,uv+delta).rgb/packScale-.7,vec3(0.));
 }
 color=vec4(shafts+min(bloom*.031,vec3(.55)),1.);
}`
 const particles=common+`
out float opacity;
float hash(float n){return fract(sin(mod(n,723.)*6.732)*4375.367);}
void main(){
 float id=float(gl_VertexID);
 bool ice=biome==3;
 vec2 seed=vec2(hash(id+.18),hash(id+534.46));
 float d=hash(id+51.23),gust=sin(time*.67+d*2.1);
 float t=time*(.08+.18*d);
 vec2 travel=ice?vec2(t*.75+gust*.19,-t*.71):vec2(t*.12+sin(t*2.+seed.y*132.)*.032,t*(biome==2?-.26:.145));
 vec2 parallax=vista?vec2(sideDir.y*.63,0.):view.xy/view.zw*vec2(-1.,1.)*(.28+.62*d);
 vec2 xy=fract(seed+travel+parallax);
 gl_Position=vec4((xy*2.-1.)*1.03,0.,1.);
 gl_PointSize=max(1.5,(ice?2.4:2.)+(ice?5.3:3.1)*d*d*min(1.4,pixels.y/850.)*(vista?1.:.57));
 opacity=(ice?.68:.53)*(vista?1.:.72)*(.27+.73*d)*(.72+.28*sin(time*2.+id));
}`
 const fleck=common+`
in float opacity;
out vec4 color;
void main(){
 vec2 d=gl_PointCoord-.5;
 float r=biome==3?length(vec2(d.x-d.y*.83,d.y*.51)):length(d);
 vec3 glow=biome==3?vec3(.73,.9,1.):biome==1||biome==5?vec3(.17,.74,1.):vec3(1.,biome==4?.23:.61,.13);
 color=vec4(glow*opacity*(1.-smoothstep(.03,.49,r)),1.);
}`
 const film=common+`
in vec2 uv;
out vec4 color;
vec3 lake(vec3 dir,vec2 coord){
 vec2 p;
 if(vista)p=eye.xy+dir.xy*eye.z/max(-dir.z,.016);
 else p=view.xy+vec2(uv.x,1.-uv.y)*view.zw;
 vec2 map=p/vec2(410.,180.);
 vec2 w1=texture(relief,map+vec2(-.024,.033)*time).xy-.5;
 vec2 w2=texture(relief,map*1.81+vec2(.013,-.061)*time).xy-.5;
 vec2 ripple=(w1*.72+w2*.44);
 vec2 refl=coord;
 if(!vista)refl=vec2(p.x/region.x,1.-p.y/region.y);
 float depth=vista?smoothstep(.025,.52,-dir.z):.52;
 vec2 distorted=clamp(refl+ripple*vec2(.019,.078)*(.42+depth),.002,.998);
 vec3 image=texture(reflection,distorted).rgb/packScale;
 if(!vista&&(areaId==11||areaId==29)){
  vec2 wave=texture(noiseMap,map*vec2(.63,.34)+vec2(-.019,.053)*time).rb;
  float ripples=sin(map.y*25.+time*1.62+wave.r*14.+ripple.x*4.);
  float shine=smoothstep(.81,.98,ripples)*smoothstep(.48,.72,wave.g);
  image+=vec3(.048,.089,.121)*shine;
 }
 vec3 n=normalize(vec3(ripple*.32,1.));
 float fresnel=pow(clamp(1.+dot(n,dir),0.,1.),4.);
 vec3 tint=biome==3?vec3(.041,.136,.21):vec3(.005,.048,.059);
 float glint=pow(max(dot(reflect(dir,n),sun),0.),350.);
 return mix(tint,image*vec3(.81,.92,1.),.58+.39*fresnel)+keyLight*glint*1.64;
}
vec3 aces(vec3 v){
 return clamp(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14),0.,1.);
}
void main(){
 vec4 tap=texture(sceneMap,uv);
 vec3 base=tap.rgb/packScale;
 if(dot(abs(velocity),pixels)>.67){
  for(int i=-2;i<=2;i++){
   if(i!=0)base+=texture(sceneMap,uv+velocity*float(i)*.24).rgb/packScale;
  }
  base*=.2;
 }
 if(tap.a<.998)base=mix(lake(ray(uv),uv),base,tap.a);
 vec3 air=texture(airMap,uv).rgb;
 vec3 v=max(vec3(0.),base+air);
 float light=dot(v,vec3(.2126,.7152,.0722));
 if(!vista){
  v=mix(vec3(light)*vec3(.83,.91,1.13),v,.72);
  float height=uv.y;
  if(biome==0||biome==2)v+=vec3(.058,.008,.016)*pow(height,4.);
  v*=.84+.16*sin(PI*height);
 }
 vec3 shade=biome==3?vec3(.9,1.,1.08):vec3(.86,.96,1.12);
 vec3 high=biome==0||biome==2||biome==4?vec3(1.09,.99,.93):vec3(1.01);
 v*=mix(shade,high,smoothstep(.01,.48,light));
 v=mix(vec3(light),v,vista?1.05:.92);
 vec2 q=(uv-.5)*1.42;
 v*=1.-(vista?.52:.66)*dot(q,q);
 v=aces(max(vec3(0.),v)*(vista?1.06:.97));
 float grain=texture(noiseMap,gl_FragCoord.xy/256.).a-.5;
 color=vec4(pow(v,vec3(.454545))+vec3(.013,.01,.022)+grain*.009,1.);
}`
 return {quad,mesh,shadow,empty,backdrop,lit,scatter,particles,fleck,film}
})()
