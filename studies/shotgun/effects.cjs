// Original foley, timed to the two versions of Split Second.
const {execFileSync}=require('node:child_process')
const ffmpeg='output/drowning/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const {sin,PI,exp,sqrt,min,tanh}=Math
const rate=24000
function effects(shell){
  let seed=920
  const random=()=>((seed=seed*16807%2147483647)/2147483647)*2-1
  const mix=new Float32Array(6*rate*2)
  function source(at,len,pan,level,sample){
    const offset=Math.round(at*rate)
    for(let k=0;k<len*rate && offset+k<mix.length/2;k++){
      const t=k/rate,u=t/len,i=2*(offset+k)
      const v=level*min(1,t*660,(len-t)*160)*sample(t,u)
      mix[i]+=v*sqrt(1-pan)
      mix[i+1]+=v*sqrt(1+pan)
    }
  }
  function hiss(at,len,pan,level,cut,attack=.002){
    let low=0
    source(at,len,pan,level,(t,u)=>{
      low+=cut*(random()-low)
      return low*min(1,t/attack)*(1-u)**1.7
    })
  }
  function slide(at,len,pan,level,from,to,decay=3){
    let phase=0
    source(at,len,pan,level,(t,u)=>{
      phase+=2*PI*(from+(to-from)*u)/rate
      return sin(phase)*exp(-decay*u)
    })
  }
  function pump(at){
    for(const dt of [0,.163]){
      hiss(at+dt,.087,-.48,.7,.94)
      slide(at+dt,.12,-.48,.18,660,146,8)
      slide(at+dt+.012,.105,-.21,.081,1583,1498,6)
    }
    hiss(at+.02,.194,-.4,.38,.37,.052)
  }
  function blast(at){
    hiss(at,.117,-.44,1.27,.95)
    hiss(at,.687,-.13,1.33,.18)
    slide(at,.405,-.28,.67,122,31,4.7)
    hiss(at+.143,.52,.49,.66,.126)
    hiss(at+.35,.86,-.86,.35,.071)
  }
  // The crack stretches into a deep air rush as the camera swings round.
  for(const s of [1,-1])hiss(0,6,s,.127,.082,.24)
  pump(.552)
  blast(1.1)
  slide(1.173,1.83,0,.121,106,26,1.68)
  for(let j=0;j<8;j++){
    const start=1.4+j*.174
    const pan=-.81+j*.23
    hiss(start,.75,pan,.302,.13,.286)
    source(start,.72,pan,.029,(t,u)=>sin(6.28*t*(615+j*53-234*u))*sin(PI*u)**3)
  }
  if(shell===2){
    // Little self-congratulatory squeak, cut short by the pump.
    slide(3.31,.164,.29,.12,214,674)
    for(const at of [3.56,3.712]){
      slide(at,.114,.37,.113,679,384,1.5)
      slide(at,.114,.37,.044,1358,768,1.5)
    }
    pump(4.1)
    slide(4.432,.196,.32,.078,509,181)
    blast(4.8)
  }else{
    slide(3.011,.29,.17,.078,880,383)
    hiss(3.32,.307,.08,.34,.59,.13)
  }
  const hit=shell===1?3.6:4.9
  hiss(hit,.34,.32,.97,.55)
  slide(hit,.24,.2,.6,185,32,4.6)
  slide(hit+.054,.461,.63,.139,1145,174,2)
  for(let j=0;j<15;j++){
    const at=hit+.22+.376*random()**2
    hiss(at,.075,.42*random(),.24,.97)
  }
  for(const dt of [0,.18]){
    const at=hit+(shell===1?1.48:.79)+dt
    hiss(at,.144,.38,.38,.27)
    slide(at,.13,.38,dt?.085:.219,219,63)
  }
  for(let k=0;k<mix.length;k++)mix[k]=.82*tanh(mix[k]*1.38)
  return Buffer.from(mix.buffer)
}
for(const shell of [1,2]){
  execFileSync(ffmpeg,['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','-',
    '-c:a','pcm_s16le','assets/shell-'+shell+'.wav'],{input:effects(shell)})
}
