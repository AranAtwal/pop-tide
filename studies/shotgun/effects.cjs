// Original foley, timed to the two versions of Split Second.
const {execFileSync}=require('node:child_process')
const ffmpeg='output/drowning/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const {sin,PI,exp,sqrt,min,tanh}=Math
const rate=24000
const beats=require('./beats.cjs')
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
  blast(beats.fire)
  slide(1.173,1.83,0,.121,106,26,1.68)
  for(let j=0;j<8;j++){
    const start=1.33+j*(shell===2?.074:.166)
    const pan=-.81+j*.23
    hiss(start,.75,pan,.302,.13,.286)
    source(start,.72,pan,.029,(t,u)=>sin(6.28*t*(615+j*53-234*u))*sin(PI*u)**3)
  }
  if(shell===2){
    // The second load cuts the celebration short.
    slide(2.209,.149,.29,.12,214,674)
    for(const at of [2.38,2.501]){
      slide(at,.114,.37,.102,679,384,1.5)
      slide(at,.114,.37,.044,1358,768,1.5)
    }
    pump(2.74)
    slide(3.012,.189,.32,.078,509,181)
    blast(beats.repeat)
    hiss(beats.repeat+.12,.77,.07,.285,.125,.196)
  }
  // A separate sharp contact, low thud and drawn-out air tail for each
  // compression. The launch comes after the last hit has settled.
  const {hits,launch,land}=beats[shell]
  for(const [i,at] of hits.entries()){
    const pan=.29-.085*i
    hiss(at-.132,.21,pan,.27,.28,.127)
    hiss(at,.083,pan,.72,.86)
    hiss(at,.46,pan,.58,.18)
    slide(at,.31,pan,.42,162-i*14,37,4.6)
    slide(at+.03,.19,pan,.115,419-i*36,92,4)
    for(let j=0;j<6;j++)hiss(at+.045+.234*random()**2,.071,.68*random(),.152,.87)
  }
  hiss(launch-.071,.49,.44,.74,.25,.15)
  slide(launch,.379,.24,.35,135,29,3.8)
  slide(launch+.12,.48,.64,.095,886,125,2)
  for(const dt of [0,.18]){
    hiss(land+dt,.144,.38,.38,.27)
    slide(land+dt,.13,.38,dt?.085:.219,219,63)
  }
  for(let k=0;k<mix.length;k++)mix[k]=.82*tanh(mix[k]*1.38)
  return Buffer.from(mix.buffer)
}
for(const shell of [1,2]){
  execFileSync(ffmpeg,['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','-',
    '-c:a','pcm_s16le','assets/shell-'+shell+'.wav'],{input:effects(shell)})
}
