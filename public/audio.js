(function () {
  'use strict';
  // Original scores. The left digit is the chord degree, + indicates a major
  // dominant. The line to its right is in eighths, 8 = octave, a..e = 10..14,
  // H = raised 7th in minor, 0 = leading degree below the tonic, - = tie.
  const major=[0,2,4,5,7,9,11], minor=[0,2,3,5,7,8,10];
  function score(name, tonic, scale, bpm, groove, solo, reply, notes) {
    const bars=notes.trim().split(/\s+/).map(token=>{
      const [chord, line]=token.split(':');
      const root=Number(chord[0]);
      const pitch=d=>tonic+12*Math.floor((d-1)/7)+scale[(d-1+7)%7];
      const bass=pitch(root)-24+(pitch(root)<60?12:0);
      // Keep each part of the string section in a narrow register through inversions.
      const triad=[pitch(root),chord.endsWith('+')?pitch(root)+4:pitch(root+2),pitch(root+4)];
      const strings=triad.map(n=>n>68?n-12:n);
      const harp=triad.map(n=>n<60?n+12:n).sort((a,b)=>a-b);
      harp.push(harp[0]+12,harp[1]+12);
      const melody=Array.from(line,(symbol,i)=>{
        if(symbol==='-'||symbol==='.')return null;
        let length=1;
        while(line[i+length]==='-')length++;
        return {note:symbol==='H'?tonic+11:pitch(parseInt(symbol,16)),length};
      });
      return {bass,fifth:triad[2]-triad[0],strings,harp,melody};
    });
    return {name,groove,solo,reply,bars,step:30/bpm,meter:bars[0].melody.length};
  }
  const album=[
    score('핏빛 수풀',57,minor,90,'trail','reed','strings',`
      1:3--5652- 4:4-6-8--6 6:5---3-12 5:2---.012
      1:3--5658- 3:7-5-3--5 2:4-243-12 5:5----.65
      4:6--89-a- 1:5-358--- 2:9-8-6542 6:3---.123
      4:4-6-8-9- 3:a--9875- 2:6-423-1- 5:2----.50
    `),
    score( '죽은 나무의 기도',60,minor,76,'hymn','horn','flute',`
      1:3---5652 4:4-6-8--- 6:a---9-85 5:7----.55
      1:8--59-a- 3:c---a-95 4:6-4-3568 5:9----.a9
      6:8--53-56 2:4---.246 4:8--469a- 5:7--5789-
      1:a---9-8- 4:b---a-6- 5:9--8757- 1:8------.
    `),
    score('칼날 위의 맹세',57,minor,154,'rush','brass','saw',`
      1:5.558-95 6:6-3.4568 3:a--98953 7:4-242-34
      1:5.558-9a 4:b--a8654 2:2-464-21 5+:H-5.H-95
      6:8---68ac 7:9--b9874 1:a---5-8a 3:c--a9-a5
      4:6-8.b-a9 6:8-635-43 5+:2-5-H-95 5+:H-95.245
    `),
    score('익사자의 노래',57,minor,89,'sail','glass','reed',`
      1:5-3123 2:4-26-- 5:7-5987 1:8---35
      4:6-48-6 3:5-37-5 2:426-32 5:2---45
      6:8-3568 4:b-a86- 1:589a-8 5:7---25
      2:6-4268 4:6--4-3 5:2-5023 1:1---.3
    `),
    score('핏물 든 편지',59,minor,111,'waltz','reed','strings',`
      1:3-5253 4:4---68 7:7-42-4 3:5---35
      6:6-8-9a 4:b--a86 2:4-62-1 5+:H--5.2
      1:3-5358 7:9---b9 6:a-86-8 3:5---.3
      4:4-6864 1:3-1358 5+:H-5-92 1:1---.2
    `),
    score('백야의 종',59,minor,78,'snow','glass','flute',`
      1:8----.95 6:6---.386 3:5--3.2-3 7:2------.
      4:4--6.8-9 1:a---5--3 2:4-6-2--1 5+:H----.55
      6:8--a.cba 3:5----.35 4:6-4-68-9 1:a------.
      7:9--8.7-4 6:6---.543 5+:2--5.H-9 1:8-----..
    `),
    score('불씨의 행진',60,minor,137,'march','horn','brass',`
      1:1.315--3 1:5.358-9a 7:7--442-4 6:6---.543
      1:1.315--3 3:5.37a-98 4:6-4-8-64 5+:5----.35
      6:8-688-9a 4:b--86-4- 1:a--5.835 7:4--2.457
      6:8-8.a-b- 7:9--74-27 5+:H-59H-52 5+:5--2H.52
    `),
    score('달이 잠든 성',57,minor,87,'moon','organ','reed',`
      1:5--8-5 7:4--.24 6:3--6-3 5+:2----.
      4:4--684 6:8--a-8 2:6-4-21 5+:H---.5
      1:a--c-a 7:9--.b9 6:8-6-35 4:4----6
      2:9-6-42 1:3--5.8 5+:H--95H 1:8----.
    `),
    score('잿더미의 자장가',60,minor,78,'camp','lute','reed',`
      1:3---12 6:3-56-3 4:4-3-21 5:2---.0
      1:1---53 2:4-62-4 5:5--.02 1:3---.5
      6:6--835 3:7-5-3- 2:426--4 5:2---.2
      4:4-6-84 1:5-31-3 5:2-5-02 1:1----.
    `),
    score('왕좌를 감싼 가시',59,minor,161,'crown','organ','brass',`
      1:8-535-8a 6:6.68a-86 7:9-742-47 5+:H--959H5
      1:8-535-8a 4:b.86b-a8 6:6--3.586 5+:5-25H-95
      4:4-686-48 3:a---7-5a 7:b-974-29 1:c---a-9a
      6:8.8a8.65 4:4-6b8-a6 5+:H-25H9H5 5+:H--59.H5
      6:8---.35a 7:9---.47b 1:a-95c-a8 3:7---.357
      4:8---6-4- 6:6a8.65-3 2:4-6-9-64 5+:H-95H.95
    `),
    score('붉은 월식의 서곡',57,minor,81,'overture','organ','strings',`
      6:3---5652 4:4-6-8--6 1:5--3.123 5:2----.25
      6:8--53-56 4:4--68-9- 2:6--42-12 5:5------.
      1:8--59-a- 3:7-5-3--5 4:6--48-ab 6:a----.85
      2:6-429-86 4:4---6-8- 5:9--8757- 1:8-----..
    `),
    score('밤의 사냥',59,minor,148,'rush','organ','brass',`
      1:13-535-3 6:6-553.23 4:4.654321 5+:2-H-H.55
      1:8-535-89 3:a-9.853- 4:4-686-42 5+:5--H.235
      6:8-6-3868 7:9-7-4579 1:a-9-8535 3:7---.567
      4:8-64b-86 6:5-38a-86 2:9-642-4- 5+:H---.H23
    `)
  ];
  // Short wavetable instruments, one shared ambience bus and reusable drum samples.
  // Harmonics are relative to the fundamental. No network fetches or audio files.
  const partials={
    flute:   [1,.12,.08,.024,.015],
    reed:    [1,.12,.42,.09,.13,.034,.07,.025],
    strings: [1,.54,.31,.18,.14,.08,.05,.034,.025],
    horn:    [1,.67,.37,.11,.047,.023],
    brass:   [1,.63,.48,.43,.25,.16,.1,.05,.03,.02],
    saw:     [1,.26,.47,.23,.17,.09,.14,.02,.06,.05],
    organ:   [1,.78,.11,.56,.02,.14,0,.13],
    glass:   [1,.38,.046,.15,0,0,0,.065],
    lute:    [1,.55,.32,.22,.14,.08,.05],
    bass:    [1,.42,.21,.087,.036,.01],
    harp:    [1,.31,.18,.06,.031,.016]
  };
  let ctx,master,music,effects,reverb,delay,currentBus,noisePool,drums,waves;
  let area=0,enabled=true,musicOn=true,paused=false,timer=null,nextBeat=0,beat=0;
  const lastFx=Object.create(null);
  const hz=n=>440*Math.pow(2,(n-69)/12);
  const visible=()=>!document.hidden;
  let seed=239;
  function randomNoise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/2147483648-1;
  }
  function sample(length,fn) {
    const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate);
    const data=b.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=fn(i/ctx.sampleRate);
    return b;
  }
  function percussion() {
    const tau=2*Math.PI;
    let last=0,color=0;
    return {
      kick:sample(.33,t=>{
        const click=randomNoise()*.14*Math.exp(-t*475);
        return Math.sin(tau*(51*t+2.7*(1-Math.exp(-t*60))))*.82*Math.exp(-t*17)+click;
      }),
      snare:sample(.29,t=>{
        color=.5*color+.5*randomNoise();
        return (.34*Math.sin(tau*186*t)*Math.exp(-t*37)+.7*color*Math.exp(-t*19));
      }),
      hat:sample(.117,t=>{
        const n=randomNoise(),v=n-last;last=n;
        return .48*v*Math.exp(-t*46);
      }),
      cymbal:sample(.89,t=>{
        const n=randomNoise(),v=n-last;last=n;
        return .45*v*Math.exp(-t*6.2);
      }),
      tom:sample(.37,t=>.74*Math.sin(tau*(96*t+1.02*(1-Math.exp(-t*46))))*Math.exp(-t*15))
    };
  }
  function init(){
    if(ctx)return true;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return false;
      ctx=new Audio();
      master=ctx.createGain();master.gain.value=.74;
      const compressor=ctx.createDynamicsCompressor();
      compressor.threshold.value=-14;compressor.ratio.value=3;
      master.connect(compressor);compressor.connect(ctx.destination);
      music=ctx.createGain();music.gain.value=0;music.connect(master);
      effects=ctx.createGain();effects.gain.value=.72;effects.connect(master);
      waves=Object.create(null);
      for(const [id,series] of Object.entries(partials)){
        waves[id]=ctx.createPeriodicWave(new Float32Array(series.length+1),new Float32Array([0,...series]));
      }
      noisePool=sample(.64,randomNoise);
      drums=percussion();
      reverb=ctx.createConvolver();
      const len=Math.round(ctx.sampleRate*1.4),impulse=ctx.createBuffer(2,len,ctx.sampleRate);
      for(let c=0;c<2;c++){
        const data=impulse.getChannelData(c);
        for(let j=0;j<len;j++)data[j]=randomNoise()*Math.pow(1-j/len,3.1)*.36;
      }
      reverb.buffer=impulse;
      const wet=ctx.createGain();wet.gain.value=.19;
      reverb.connect(wet);wet.connect(music);
      delay=ctx.createDelay(1);delay.delayTime.value=.29;
      const echo=ctx.createGain();echo.gain.value=.105;
      delay.connect(echo);echo.connect(music);
      return true;
    }catch(_){
      if(ctx&&ctx.close)ctx.close().catch(()=>{});
      ctx=null;
      return false;
    }
  }
  function newBus(){
    const t=ctx.currentTime;
    if(currentBus){
      const old=currentBus;
      old.gain.cancelScheduledValues(t);
      old.gain.setTargetAtTime(.0001,t,.047);
      window.setTimeout(()=>old.disconnect(),360);
    }
    currentBus=ctx.createGain();
    currentBus.gain.value=.0001;
    currentBus.gain.linearRampToValueAtTime(1,t+.18);
    for(const dest of [music,reverb,delay])currentBus.connect(dest);
  }
  function route(src,volume,pan,bus){
    src.connect(volume);
    let out=volume;
    if(pan&&ctx.createStereoPanner){
      out=ctx.createStereoPanner();out.pan.value=pan;volume.connect(out);
    }
    out.connect(bus);
    src.onended=()=>{src.disconnect();volume.disconnect();if(volume!==out)out.disconnect()};
  }
  function play(id,n,t,d,v,pan=0,cents=0){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),g=gain.gain;
    osc.setPeriodicWave(waves[id]);
    osc.frequency.value=hz(n);
    const pluck=['glass','lute','harp'].includes(id),bow=id==='strings';
    const attack=Math.min(d*.4,bow?.083:pluck?.005:id==='flute'?.034:.012);
    const release=pluck?.23:bow?.21:.065;
    osc.detune.setValueAtTime(cents-(pluck?0:14),t);
    osc.detune.linearRampToValueAtTime(cents,t+attack);
    if(!pluck&&id!=='bass'&&d>.4){
      for(let i=0;t+.24+i*.091<t+d;i++){
        osc.detune.linearRampToValueAtTime(cents+(i%2?6:-6),t+.24+i*.091);
      }
    }
    g.setValueAtTime(.0001,t);
    g.linearRampToValueAtTime(v,t+attack);
    g.exponentialRampToValueAtTime(v*(pluck?.12:bow?.8:.64),t+d);
    g.exponentialRampToValueAtTime(.0001,t+d+release);
    route(osc,gain,pan,currentBus);
    osc.start(t);osc.stop(t+d+release+.01);
  }
  function drum(id,t,v,rate=1){
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=drums[id];src.playbackRate.value=rate;
    gain.gain.value=v;
    route(src,gain,id==='hat'?.36:id==='tom'?-.27:0,currentBus);
    src.start(t);
  }
  function arrange(song,b,s,t){
    const {step:u,meter:m,groove:g,bars}=song;
    const index=b%bars.length,bar=bars[index],reprise=b>=bars.length;
    const {melody,strings:chord,bass,harp,fifth}=bar;
    const last=index%4===3,up=index%8>=4,half=m/2;
    const fight=g==='rush'||g==='crown',march=g==='march',hard=fight||march;
    const waltz=g==='waltz'||g==='camp',quiet=g==='snow'||g==='moon'||g==='camp';
    const accent=s===0||s===half,swing=g==='sail'&&s%3===1?.075*u:0;
    // Every second pass exchanges soloists and adds an octave response.
    const line=melody[s],swap=up!==reprise;
    if(line){
      const lead=swap?song.reply:song.solo;
      const gate=line.length>1?.96:hard?.79:waltz?.84:.91;
      const v=(hard?.158:quiet?.112:.131)*(accent?1:.9);
      const d=line.length*u*gate;
      play(lead,line.note,t+swing,d,v,swap?-.12:.12);
      if((reprise||g==='overture'||fight)&&line.length>=2){
        play(hard?'horn':'flute',line.note-12,t+.017,d,.053,.28,-4);
      }
      if((g==='snow'||g==='overture')&&line.length>2)
        play('glass',line.note+12,t+.043,.83,.032,-.47);
    }
    if(s===0){
      if(!hard||up||reprise){
        chord.forEach((note,j)=>play('strings',note,t,u*m*.97,hard?.042:.038,(j-1)*.56,j*4-4));
      }
      if((index===0||index%8===0)&&!quiet)drum('cymbal',t,hard?.13:.067);
      if((g==='overture'||g==='hymn')&&index%2===0)drum('tom',t,.123,.69);
    }
    if(hard){
      // Off-beat chord stabs, articulated bass, second-half fills.
      const pattern=fight?[0,12,0,fifth,0,0,12,fifth]:[0,null,fifth,0,12,null,fifth,12];
      if(pattern[s]!==null)play('bass',bass+pattern[s],t,u*.87,accent?.161:.12);
      if((s===1||s===4||s===7)&&(!last||s<5)){
        for(let j=0;j<2;j++)play('brass',chord[j],t,u*.68,.061,j?-.4:.4);
      }
      if(s===0||s===4||(s===3&&fight)||(s===7&&up))drum('kick',t,.28);
      if(s===2||s===6)drum('snare',t,.27);
      drum('hat',t,s%2?.084:.041);
      if(fight&&up&&s%2)drum('hat',t+u*.5,.044,.93);
      if(last&&s>=5){
        drum('tom',t+u*.5,.21,1.4-(s-5)*.24);
        if(s===7)drum('snare',t+u*.5,.17);
      }else if(march&&(s===2||s===6))drum('snare',t+u*.75,.09);
      if((reprise||g==='crown')&&(s%2||s===4)){
        play('harp',harp[[0,1,2,3,4,3,2,1][s]],t+u*.5,u*.8,.052,-.44);
      }
      return;
    }
    if(waltz){
      if(!s)play('bass',bass,t,2.85*u,.109);
      if(s===2||s===4){
        for(let j=1;j<=2;j++)play(g==='camp'?'lute':'harp',harp[j],t+(j-1)*.025,1.44*u,.049,j===1?.38:-.33);
      }
      if(g==='waltz'){
        if(!s)drum('kick',t,.134);
        if(s===2||s===4)drum('hat',t,.055);
        if(last&&s===5)drum('snare',t,.094);
      }
    }else{
      if(accent)play('bass',bass+(s&&(up||index%2)?fifth:0),t,(half-.2)*u,quiet?.093:.116);
      const picking=m===6?[0,2,3,1,2,4]:up?[1,2,3,2,4,3,2,0]:[0,1,2,3,2,1,3,2];
      if(!quiet||s%2||reprise){
        play(g==='moon'?'glass':'harp',harp[picking[s]],t+swing,1.5*u,s%2?.051:.042,s%2?.46:-.45);
      }
      if(g==='sail'||g==='trail'){
        if(accent)drum('kick',t,.151);
        if(m===8?s===2||s===6:s===3)drum('snare',t,.117);
        if(!accent)drum('hat',t,.05);
        if(last&&s===m-1)drum('tom',t,.119,.84);
      }
    }
    // Responses fill rests and held tones, with a turnaround into a new phrase.
    if(last&&s>=m-3&&(!line||line.length>1)){
      play('lute',harp[m-s],t+u*.33,u,.06,-.37);
    }else if((reprise||up)&&s===half&&(!line||line.length>1)){
      play('reed',harp[0],t+u*.38,u*1.56,.046,-.31);
      play('reed',harp[1],t+u*1.95,u*.85,.043,-.31);
    }
  }
  function schedule(){
    if(!ctx||ctx.state!=='running'||!enabled||!musicOn||paused||!visible())return;
    if(!currentBus)newBus();
    const song=album[area],now=ctx.currentTime;
    if(nextBeat<now)nextBeat=now+.032;
    while(nextBeat<now+.19){
      arrange(song,Math.floor(beat/song.meter),beat%song.meter,nextBeat);
      beat=(beat+1)%(song.meter*song.bars.length*2);
      nextBeat+=song.step;
    }
  }
  function sync(){
    if(!ctx)return;
    const active=enabled&&visible()&&!paused;
    master.gain.setTargetAtTime(active?.74:0,ctx.currentTime,.035);
    music.gain.setTargetAtTime(musicOn?.72:0,ctx.currentTime,.07);
    if(active&&musicOn){
      if(timer==null)timer=window.setInterval(schedule,60);
      schedule();
    }else if(timer!=null){
      window.clearInterval(timer);timer=null;
    }
  }
  function unlock(){
    if(!enabled||!visible()||!init())return;
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().then(sync).catch(()=>{});
    if(timer==null||!currentBus)sync();
  }
  const positions=[];
  function setArea(n){
    n=Math.max(0,Math.min(album.length-1,Math.floor(Number(n)||0)));
    if(n===area)return;
    positions[area]=beat;area=n;beat=positions[n]||0;
    if(ctx){
      if(currentBus)newBus();
      nextBeat=ctx.currentTime+.056;
      schedule();
    }
  }
  function tone(note, time, duration, volume, type, pan, destination) {
    if (!ctx) return;
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.value = hz(note);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.015);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.38), time + Math.min(duration * 0.35, 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    var output = gain;
    if (ctx.createStereoPanner) {
      var stereo = ctx.createStereoPanner(); stereo.pan.value = pan || 0;
      gain.connect(stereo); output = stereo;
    }
    output.connect(destination || music);
    osc.start(time); osc.stop(time + duration + 0.03);
    osc.onended = function () { osc.disconnect(); gain.disconnect(); if (output !== gain) output.disconnect(); };
  }
  function noise(time,duration,volume,frequency){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=noisePool;
    filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.7;
    gain.gain.setValueAtTime(volume,time);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
    src.connect(filter);filter.connect(gain);gain.connect(effects);
    src.start(time,0,duration);
    src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()};
  }
  function pulse(note, endNote, duration, volume, type) {
    var time = ctx.currentTime, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(hz(note), time);
    osc.frequency.exponentialRampToValueAtTime(hz(endNote), time + duration);
    gain.gain.setValueAtTime(volume, time); gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain); gain.connect(effects); osc.start(time); osc.stop(time + duration + 0.01);
    osc.onended = function () { osc.disconnect(); gain.disconnect(); };
  }
  function fx(name) {
    if (!enabled || paused || !visible()) return;
    unlock(); if (!ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime;
    if (lastFx[name] !== undefined && t - lastFx[name] < 0.045) return;
    lastFx[name] = t;
    function notes(sequence, spacing, vol, type) {
      sequence.forEach(function (n, i) { tone(n, t + i * spacing, 0.42, vol, type || 'sine', (i % 2 ? 0.15 : -0.15), effects); });
    }
    switch (name) {
      case 'paper': noise(t,.08,.045,3600); notes([84,91],.035,.035); break;
      case 'call': notes([74,81,86,93],.082,.073); tone(62,t,.65,.062,'triangle',0,effects);break;
      case 'hunt': pulse(49,26,.23,.2,'triangle');noise(t,.2,.12,640);break;
      case 'hong': pulse(49,24,.45,.22,'triangle');noise(t,.39,.16,560);
        notes([38,45,50,57,62,69],.09,.12,'triangle'); notes([81,86,93],.24,.064);break;
      case 'missile': pulse(66,84,.105,.082,'triangle'); tone(88,t+.04,.18,.039,'sine',.19,effects); break;
      case 'guard': noise(t,.086,.17,3800); pulse(53,42,.127,.15,'triangle'); notes([79,86],.016,.051); break;
      case 'swing': noise(t, 0.13, 0.19, 1700); pulse(67, 43, 0.10, 0.045, 'triangle'); break;
      case 'hit': noise(t, 0.11, 0.25, 700); pulse(48, 25, 0.13, 0.23, 'triangle'); break;
      case 'hurt': pulse(64, 35, 0.23, 0.15, 'sawtooth'); noise(t, 0.14, 0.12, 420); break;
      case 'roll': noise(t, 0.19, 0.105, 460); break;
      case 'pickup': notes([83, 90], 0.075, 0.085); break;
      case 'heal': notes([67, 71, 74, 79, 83], 0.08, 0.065); break;
      case 'chest': notes([60, 67, 72, 76, 79, 84], 0.095, 0.085, 'triangle'); break;
      case 'level': notes([72, 76, 79, 84, 88, 91, 96], 0.085, 0.09); break;
      case 'switch': notes([64, 76], 0.04, 0.06, 'triangle'); break;
      case 'portal': notes([64, 71, 78, 83, 90, 95], 0.085, 0.07); noise(t, 0.55, 0.05, 2300); break;
      case 'boss': notes([40, 47, 52, 55, 59], 0.13, 0.12, 'triangle'); break;
      case 'win': notes([64, 67, 71, 76, 79, 83, 88], 0.13, 0.1); break;
      case 'lose': notes([71, 67, 64, 59, 52], 0.22, 0.08, 'triangle'); break;
      case 'ui': notes([79], 0, 0.04); break;
      case 'spin': notes([67, 71, 74, 79, 83, 86], 0.065, 0.045); break;
      case 'nova': notes([60, 67, 72, 76, 79, 84], 0.09, 0.065); break;
      case 'bolt': notes([76, 72, 69], 0.055, 0.055, 'triangle'); break;
      case 'bloom': notes([60, 64, 67, 72, 76], 0.12, 0.05); break;
      case 'inferno': pulse(60, 67, 0.34, 0.075, 'sine'); notes([64, 67, 72], 0.11, 0.035); break;
      case 'dash': notes([69, 74, 78], 0.055, 0.04, 'triangle'); break;
      case 'equip': notes([55, 62, 67], 0.1, 0.045, 'triangle'); break;
      case 'buy': notes([60, 67, 72, 76], 0.09, 0.055); break;
      case 'map': notes([60, 64, 67], 0.14, 0.04); break;
    }
  }
  document.addEventListener('visibilitychange',sync);
  window.sounds={
    unlock,fx,setArea,
    trackName:()=>album[area].name,
    tracks:album.map(song=>song.name),
    music(on){
      if(on!==undefined){musicOn=!!on;if(musicOn)unlock();sync()}
      return musicOn;
    },
    toggle(){enabled=!enabled;if(enabled)unlock();sync();return enabled},
    pause(value){paused=!!value;sync()}
  };
})();
