// All sounds are made locally, including the non-verbal character calls.
night.voice = (() => {
  let bus,noise,previous=-1,phase='',fuse=-1,tick=-1,direction=0
  function boot(){
    if(!sound||muted)return false
    if(bus)return true
    bus=sound.createDynamicsCompressor()
    bus.threshold.value=-19;bus.ratio.value=5
    bus.connect(masterGain)
    noise=sound.createBuffer(1,sound.sampleRate,sound.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
    return true
  }
  function note(wave,a,b,len,volume,delay=0){
    if(!boot())return
    const t=sound.currentTime+delay,v=sound.createGain()
    let src
    if(wave==='noise'){
      src=sound.createBufferSource();src.buffer=noise
      const f=sound.createBiquadFilter();f.type='bandpass';f.Q.value=.72
      f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+len)
      src.connect(f);f.connect(v)
    }else{
      src=sound.createOscillator();src.type=wave
      src.frequency.setValueAtTime(a,t);src.frequency.exponentialRampToValueAtTime(b,t+len)
      src.connect(v)
    }
    v.gain.setValueAtTime(.0001,t)
    v.gain.exponentialRampToValueAtTime(volume,t+.005)
    v.gain.exponentialRampToValueAtTime(.0001,t+len)
    v.connect(bus);src.start(t);src.stop(t+len+.01)
  }
  function call(i,up,delay=0){
    const pitch=[435,505,355,618,406,565][i]
    for(let j=0;j<2;j++){
      const f=pitch*(j?1.33:1),l=j?.21:.105
      note('triangle',f,f*(up?1.55:.59),l,.105,delay+.091*j)
      note('sine',2*f,f*(up?3.22:1.1),l,.043,delay+.091*j)
    }
  }
  function event(e,state){
    if(!boot())return
    const {k,v,player}=e
    if(k==='fire'&&v===0){
      // A short launch thump followed by the motor rushing away.
      note('noise',3100,260,.26,.45);note('sine',183,49,.25,.32)
      note('noise',1380,390,.69,.29,.045)
      note('triangle',550,230,.43,.052,.045)
    }else if(k==='fire'&&v===Tide.SHOTGUN){
      note('noise',7700,450,.145,.69);note('noise',970,100,.34,.43,.015)
      note('sine',215,46,.2,.48)
    }else if(k==='chip'){
      note('noise',4400,540,.14,.28);note('triangle',1270,360,.096,.07)
    }else if(k==='pump'){
      note('noise',790,4570,.124,.29);note('noise',3260,366,.13,.27,.116)
      note('triangle',525,97,.092,.11,.137)
    }else if(k==='fire'&&v===Tide.DYNAMITE){
      note('noise',4400,6000,.32,.19);note('triangle',262,93,.12,.21)
    }else if(k==='fire'&&v===Tide.AIRSTRIKE){
      note('square',900,1090,.111,.046);note('square',900,1340,.13,.05,.13)
      note('noise',490,1500,1.5,.24,.1);note('sawtooth',143,78,1.68,.075,.33)
      for(let i=0;i<5;i++)note('sine',1370-i*58,281,.81,.044,.66+i*.1)
    }else if(k==='fire'){
      note('sine',2060,2020,.095,.085);note('sine',3320,3150,.12,.06,.042)
      note('noise',680,1690,.23,.19,.023)
    }else if(k==='clear'){
      note('sine',680,745,.115,.08)
      note('triangle',965,1030,.19,.085,.065)
    }else if(k==='step'){
      note('noise',740,290,.071,.049)
      note('sine',v%2?174:201,93,.085,.045)
    }else if(k==='jump'){
      note('noise',905,181,.088,.085)
      if(v==='hop')note('triangle',300,515,.17,.08)
      else if(v==='flip')call(state.turn,true)
      else note('triangle',240,v==='up'?880:590,.245,.106)
    }
    else if(k==='hurt')call(player,false,.11)
    else if(k==='bounce'){
      const level=.28+.72*v
      note('triangle',370,129,.13,.16*level);note('noise',2690,530,.13,.13*level)
      note('sine',1210,1000,.09,.065*level)
    }else if(k==='pop'){
      const r=v/70
      note('noise',6700,142,.42,.55*r);note('noise',515,58,.85,.82*r,.029)
      note('sine',145,31,.57,.53*r);note('triangle',97,27,.68,.16,.03)
      for(let j=0;j<6;j++)note('noise',1300+j*450,470,.12,.08,.12+.045*j)
    }else if(k==='splash'){
      note('noise',1800,220,.53,.51)
      for(let j=0;j<5;j++)note('sine',250+21*j,630+31*j,.18,.11,.08+j*.08)
    }else if(k==='bump'){
      const level=Math.min(1,v/170)
      note('sine',285,78,.105,.21*level);note('triangle',610,265,.075,.085*level,.015)
    }else if(k==='rebound'){
      const level=Math.min(1,v/420)
      note('noise',820,220,.09,.09*level);note('sine',186,69,.11,.12*level)
    }else if(k==='land'){
      // A light shoe tap gives way to a lower thump and a short crunch.
      note('noise',1480-760*v,210,.05+.09*v,.045+.12*v)
      note('sine',212-70*v,106-60*v,.07+.13*v,.045+.17*v*v)
      if(v>.62)note('noise',3100,630,.095,.09*v,.042)
      if(v===1)note('triangle',128,39,.23,.11,.018)
    }else if(k==='bonus'||k==='blink'||k==='grow'){
      for(let j=0;j<4;j++)note('sine',415*1.27**j,830*1.27**j,.21,.1,.053*j)
    }
  }
  function sense(st){
    if(!boot())return
    if(st.n!==previous||phase!==st.phase){previous=st.n;phase=st.phase;tick=fuse=-1;direction=0}
    // A frame may straddle 100%. Still play the highest note at the reversal.
    const step=direction===1&&st.chargeDir===-1?14:Math.floor((st.power||0)*14)
    direction=st.chargeDir
    if(step>0&&step!==tick)note('triangle',195+step*28,215+step*28,.095,.056)
    tick=step
    const b=st.shots[0]
    if(b?.item===Tide.DYNAMITE){
      const beat=Math.floor(b.age*4)
      if(beat!==fuse){
        note('noise',5700,3760,.31,.082)
        if(beat%2===0||beat>=12)note('triangle',540+beat*30,344,.093,.125)
      }
      fuse=beat
    }else if(b?.item===1){
      const beat=Math.floor(1.65*b.age+1.15*b.age*b.age)
      if(beat!==fuse)note('square',870+beat*49,790+beat*40,.075,.036)
      fuse=beat
    }
  }
  function hush(){if(bus)bus.disconnect();bus=noise=null}
  return {event,sense,call,hush}
})()
