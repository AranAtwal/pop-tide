// Procedural effects and non-verbal character calls. The cinema has its own recorded sting.
night.voice = (() => {
  const {SHOTGUN,DYNAMITE,AIRSTRIKE}=Tide
  let bus,noise,reflections,previous=-1,phase='',fuse=-1,tick=-1,direction=0,lastDrop=-1
  let flight=null
  function boot(){
    if(!sound||muted)return false
    if(bus)return true
    bus=sound.createDynamicsCompressor()
    bus.threshold.value=-19;bus.ratio.value=5
    // Leave headroom for simultaneous bombs, voices and the turn chime.
    bus.attack.value=.001
    const trim=sound.createGain()
    trim.gain.value=.76
    bus.connect(trim).connect(masterGain)
    noise=sound.createBuffer(1,sound.sampleRate,sound.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
    // Short, uneven echoes in each ear give the shots some space. Keep
    // character calls, countdowns and the flight loops clear of the echo.
    reflections=sound.createConvolver()
    const room=sound.createBuffer(2,Math.round(sound.sampleRate*.36),sound.sampleRate)
    for(let channel=0;channel<2;channel++){
      const tail=room.getChannelData(channel)
      let low=0
      for(let i=0;i<tail.length;i++){
        const t=i/sound.sampleRate
        low+=.36*(Math.random()*2-1-low)
        if(t>.035)tail[i]=low*(1-t/.36)**3
      }
    }
    reflections.buffer=room
    const wet=sound.createGain()
    wet.gain.value=.24
    reflections.connect(wet).connect(bus)
    return true
  }
  function source(wave,t){
    const level=sound.createGain()
    level.gain.value=0
    let src,freq
    if(wave==='noise'||wave==='low'){
      src=sound.createBufferSource();src.buffer=noise
      src.loop=true
      const f=sound.createBiquadFilter()
      f.type=wave==='low'?'lowpass':'bandpass';f.Q.value=.72
      src.connect(f).connect(level);freq=f.frequency
      src.start(t,Math.random())
    }else{
      src=sound.createOscillator();src.type=wave
      src.connect(level);freq=src.frequency
      src.start(t)
    }
    level.connect(bus)
    return {src,freq,gain:level.gain,level}
  }
  function note(wave,a,b,len,volume,delay=0){
    if(!boot())return
    const t=sound.currentTime+delay,{src,freq,gain}=source(wave,t)
    freq.setValueAtTime(a,t);freq.exponentialRampToValueAtTime(b,t+len)
    gain.setValueAtTime(.0001,t)
    gain.exponentialRampToValueAtTime(volume,t+.005)
    gain.exponentialRampToValueAtTime(.0001,t+len)
    src.stop(t+len+.01)
  }
  // Weapon layers have a quick pitch sweep and a longer, softer decay.
  function hit(wave,from,to,len,volume,delay=0,rise=.002){
    const t=sound.currentTime+delay,{src,freq,gain,level}=source(wave,t)
    level.connect(reflections)
    freq.setValueAtTime(from,t)
    freq.exponentialRampToValueAtTime(to,t+len*.55)
    gain.setValueAtTime(0,t)
    gain.linearRampToValueAtTime(volume,t+rise)
    gain.exponentialRampToValueAtTime(volume*.007,t+len)
    gain.linearRampToValueAtTime(0,t+len+.01)
    src.stop(t+len+.012)
  }
  function clink(hz,level,delay=0){
    hit('noise',5200,1300,.058,.29*level,delay)
    hit('sine',hz,hz*.96,.24,.121*level,delay)
    hit('sine',hz*2.42,hz*2.38,.13,.065*level,delay)
    hit('sine',hz*3.87,hz*3.84,.093,.031*level,delay)
  }
  function launch(item){
    if(item===0){
      hit('noise',3700,550,.16,.36)
      hit('sine',196,58,.21,.34)
      hit('low',4300,360,.53,.58,.018,.038)
      hit('triangle',273,685,.32,.075,.025,.03)
    }else if(item===1){
      clink(1530,1)
      clink(2160,.65,.052)
      hit('noise',470,1950,.28,.36,.025,.045)
      hit('triangle',216,460,.21,.09,.043,.031)
    }else if(item===Tide.BAT){
      // Air rush peaks just before contact, even when the bat misses.
      hit('noise',420,2340,.19,.38,0,.096)
      hit('noise',1480,320,.17,.34,.085,.032)
    }else if(item===Tide.GOLF){
      hit('noise',360,3400,.21,.42,0,.106)
      hit('sine',520,1570,.192,.075,.014,.087)
      hit('noise',2200,470,.16,.25,.111,.016)
    }else if(item===Tide.KATANA){
      // A short blade whistle, audible even when cutting empty air.
      hit('noise',7200,740,.18,.45,0,.012)
      hit('noise',1800,300,.13,.34,.018,.02)
      hit('sine',2470,830,.095,.054)
    }else if(item===Tide.SNIPER){
      // A single sharp report, a distant reply, then a metallic bolt.
      hit('noise',10900,2300,.071,.62)
      hit('low',6500,360,.23,.62,.005)
      hit('triangle',580,73,.11,.16)
      hit('sine',142,49,.29,.33,.01)
      hit('noise',2600,440,.36,.29,.158)
      hit('low',1600,195,.36,.27,.274)
      hit('noise',620,3800,.074,.19,.34)
      clink(1235,.46,.39)
    }else if(item===SHOTGUN){
      hit('noise',7400,860,.104,.52)
      hit('low',6400,240,.34,.65,.006)
      hit('sine',187,54,.22,.33)
      hit('noise',900,140,.54,.66,.032)
      hit('low',2400,330,.32,.31,.114,.012)
    }else if(item===DYNAMITE){
      hit('triangle',214,62,.17,.2)
      hit('noise',860,250,.12,.34)
      hit('noise',2200,7900,.23,.24,.048,.035)
    }else if(item===AIRSTRIKE){
      note('square',900,1090,.111,.046);note('square',900,1340,.13,.05,.13)
    }
  }
  function detonate(item){
    const heavy=item===DYNAMITE,raid=item===AIRSTRIKE,frag=item===1
    const level=raid ? .54 : heavy ? 1.14 : frag ? .95 : 1
    const duration=heavy ? 1.08 : raid ? .44 : frag ? .47 : .63
    // Sharp leading crack, low pressure wave and a rolling noise tail.
    hit('noise',frag?8200:5200,630,.15,.45*level)
    hit('low',4600,240,duration*.7,.57*level,.008,.012)
    hit('sine',heavy?113:165,heavy?38:56,duration*.56,.34*level,.006,.009)
    hit('noise',590,94,duration,.78*level,.026,.035)
    hit('low',1280,140,duration,.47*level,.08,.04)
    if(heavy){
      hit('triangle',123,52,.68,.19,.072,.031)
      hit('low',2500,155,.74,.48,.163,.022)
      hit('sine',71,41,.75,.145,.157,.076)
      // Little stones rattling down into the new crater.
      for(let i=0;i<9;i++){
        const delay=.25+.066*i+Math.random()*.053
        const pitch=360+Math.random()*940
        hit('noise',pitch*3,pitch,.09,.18-i*.014,delay)
        hit('triangle',pitch,pitch*.41,.083,.056-i*.004,delay)
      }
    }else if(frag){
      hit('noise',6800,2400,.34,.39,.018)
      hit('sine',2910,770,.26,.053,.082)
      hit('sine',1850,520,.31,.039,.183)
      hit('noise',3800,730,.27,.19,.12,.015)
    }else if(!raid){
      hit('noise',2800,220,.52,.39,.036,.045)
      hit('triangle',267,87,.23,.105,.018)
    }
  }
  const pitches=[435,505,355,618,406,565]
  function call(i,up,delay=0){
    const pitch=pitches[i]
    for(let j=0;j<2;j++){
      const f=pitch*(j?1.33:1),l=j?.21:.105
      note('triangle',f,f*(up?1.55:.59),l,.105,delay+.091*j)
      note('sine',2*f,f*(up?3.22:1.1),l,.043,delay+.091*j)
    }
  }
  let lastGrunt=-1
  function smack({k,player,weight,hurt}){
    const body=k==='bump',level=.16+.84*weight
    hit('sine',body?282:184,86-34*weight,.103+.105*weight,.31*level)
    hit('noise',body?4800:2660,470,body?.073:.129,.37*level)
    if(body)hit('triangle',460,135,.12,.12*level,.009)
    else hit('low',1320,220,.23,.32*level,.012)
    // One short, pitched grunt on release. Leave space for the damage
    // call on long falls and for the next smack in a pile-up.
    if(weight<.48||hurt||!pitches[player]||sound.currentTime-lastGrunt<.19)return
    lastGrunt=sound.currentTime
    const pitch=pitches[player]*(.66+.25*weight),duration=.078+.088*weight
    note('triangle',pitch*.63,pitch,.046,.105*level,.043)
    note('triangle',pitch,pitch*.45,duration,.16*level,.067)
    note('sine',pitch*2.1,pitch*.89,duration,.079*level,.068)
  }
  function event(e,state){
    if(!boot())return
    const {k,v,player}=e
    if(k==='fire')launch(v)
    else if(k==='ghost'){
      hit('sine',345,1020,.34,.115)
      hit('triangle',680,870,.27,.062,.12)
    }else if(k==='release'){
      hit('noise',170,1450,.22,.23)
      hit('sine',670,240,.26,.085)
    }else if(k==='delivered'){
      hit('low',1900,110,.14,.22)
      clink(980,.55,.04)
    }else if(k==='wash')hit('noise',2500,195,.35,.26)
    else if(k==='pop')detonate(state.item)
    else if(k==='smack'&&e.item===Tide.KATANA){
      hit('low',4100,390,.092,.56)
      hit('sine',198,64,.125,.34)
      hit('sine',3030,2940,.37,.083,.009)
      hit('sine',4560,4380,.23,.04,.013)
    }
    else if(k==='smack'&&e.item===Tide.GOLF){
      // A bright ping with a longer ringing overtone on a clean strike.
      clink(1820,1.16)
      hit('sine',2890,2840,.42,.091)
      hit('triangle',458,120,.12,.21)
      hit('sine',183,77,.19,.33,.004)
    }else if(k==='smack'){
      // Short wooden crack, hollow knock and a low body thump.
      hit('noise',7700,1500,.061,.57)
      hit('sine',1230,1110,.092,.17)
      hit('triangle',522,445,.145,.23,.004)
      hit('sine',176,67,.21,.35,.008)
    }
    else if(k==='chip'){
      hit('noise',4900,450,.12,.23)
      hit('triangle',1050,270,.106,.074)
    }else if(k==='pump'){
      hit('noise',820,4900,.131,.48,0,.025)
      clink(753,.87,.065)
      hit('noise',4100,470,.135,.54,.148,.022)
      hit('low',1800,230,.12,.44,.206)
      clink(528,.67,.208)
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
      clink(1270-v*420,level)
      hit('triangle',320,93,.131,.21*level)
      hit('sine',1640,1530,.14,.049*level,.033)
    }else if(k==='splash'){
      note('noise',1800,220,.53,.51)
      for(let j=0;j<5;j++)note('sine',250+21*j,630+31*j,.18,.11,.08+j*.08)
    }else if(k==='bump'||k==='rebound'){
      smack(e)
    }else if(k==='skid'){
      hit('noise',e.snow?4200:1550,e.snow?950:360,.194,.13*v,0,.021)
      if(!e.snow)note('noise',2800,910,.076,.088*v,.056)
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
  function stopFlight(){
    if(!flight)return
    const t=sound.currentTime
    for(const {src,gain} of flight.voices){
      gain.cancelScheduledValues(t)
      gain.setTargetAtTime(0,t,.009)
      src.stop(t+.052)
    }
    flight=null
  }
  // Renew a short fade-out while frames arrive, so a pause or hidden tab
  // can't leave a motor or fuse playing indefinitely.
  function track(index,wave,hz,volume){
    const t=sound.currentTime
    if(!flight.voices[index]){
      flight.voices[index]=source(wave,t)
      flight.voices[index].freq.value=hz
    }
    const {src,freq,gain}=flight.voices[index]
    freq.setTargetAtTime(hz,t,.028)
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(volume,t,.014)
    gain.setTargetAtTime(0,t+.095,.03)
    src.stop(t+.31)
  }
  function fly(st){
    const b=st.shots[0]
    if(!b||b.item===1||b.item===SHOTGUN||b.item===Tide.SNIPER)return stopFlight()
    const {item,age,vy}=b,t=sound.currentTime
    if(flight&&(flight.item!==item||age<flight.age||t-flight.time>.27))stopFlight()
    flight??={item,voices:[]}
    flight.time=t;flight.age=age
    if(item===0){
      const dive=clamp(vy/770,0,1)
      const rush=clamp(Math.hypot(b.vx,vy)/1050,0,1)
      track(0,'noise',600+1230*rush,.023+.11*rush)
      track(1,'sine',1450-1030*dive+13*Math.sin(age*32),.004+.041*dive)
    }else if(item===DYNAMITE){
      track(0,'noise',5800+590*Math.sin(age*42),.027+.008*age)
    }else if(item===AIRSTRIKE){
      // Use release times from the actual flight across this island.
      const pass=age-b.release
      const level=1/(1+pass*pass*3.5)
      const motor=106-35*Math.tanh(4*pass)
      track(0,'triangle',motor,.087*level)
      track(1,'sawtooth',motor*1.98,.021*level)
      track(2,'noise',420+760*level,(.16+.04*Math.sin(age*94))*level)
      for(const bomb of st.shots){
        if(bomb.release<=lastDrop||bomb.age<bomb.release)continue
        lastDrop=bomb.release
        if(bomb.age-bomb.release<.12){
          hit('sine',1600-310*(bomb.release%1),355,1,.048,0,.19)
        }
      }
    }
  }
  function sense(st){
    if(!boot())return stopFlight()
    if(st.n!==previous||phase!==st.phase){
      stopFlight()
      previous=st.n;phase=st.phase;tick=fuse=lastDrop=-1;direction=0
    }
    // A frame may straddle 100%. Still play the highest note at the reversal.
    const step=direction===1&&st.chargeDir===-1?14:Math.floor((st.power||0)*14)
    direction=st.chargeDir
    if(step>0&&step!==tick)note('triangle',195+step*28,215+step*28,.095,.056)
    tick=step
    fly(st)
    const b=st.shots[0]
    if(b?.item===DYNAMITE){
      const beat=Math.floor(b.age*4)
      if(beat!==fuse){
        for(let i=0;i<4;i++)hit('noise',6300,2400,.038,.046+Math.random()*.074,i*.058+Math.random()*.033)
        if(beat%2===0||beat>=12)note('triangle',540+beat*30,344,.105,.15)
      }
      fuse=beat
    }else if(b?.item===1){
      const beat=Math.floor(1.65*b.age+1.15*b.age*b.age)
      if(beat!==fuse)note('triangle',870+beat*49,790+beat*40,.087,.087)
      fuse=beat
    }
  }
  function hush(){
    stopFlight()
    if(bus)bus.disconnect()
    bus=noise=reflections=null;previous=lastGrunt=-1
  }
  return {event,sense,call,hush}
})()
