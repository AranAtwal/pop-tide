// Original, procedurally generated effects. No backing track.
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const out=path.resolve('output/drowning')
const ffmpeg=path.join(out,'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe')
const rate=48000
const {sin,PI,exp,min,max}=Math
function effects(ending){
  const flex=ending==='flex'
  const duration=flex?6:5
  const stereo=new Float32Array(rate*duration*2)
  let seed=17
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  function play(time,duration,gain,pan,wave) {
    const offset=Math.round(time*rate)
    for(let k=0;k<duration*rate&&offset+k<stereo.length/2;k++){
      const t=k/rate,u=t/duration,i=2*(offset+k)
      const v=gain*wave(t,u)*min(1,t*550,(duration-t)*270)
      stereo[i]+=v*Math.sqrt(1-pan)
      stereo[i+1]+=v*Math.sqrt(1+pan)
    }
  }
  function noise(at,duration,volume,pan,width,attack) {
    let low=0,mid=0
    play(at,duration,volume,pan,(t,u)=>{
      low+=width*(random()*2-1-low)
      mid+=.018*(low-mid)
      return (low-mid)*min(1,t/attack)*(1-u)**2
    })
  }
  function chirp(at,duration,volume,pan,from,to) {
    let p=0
    play(at,duration,volume,pan,(t,u)=>{
      p+=2*PI/rate*(from+(to-from)*u)
      return (sin(p)+.24*sin(p*2))*exp(-u*3.4)
    })
  }
  function glint(at,pan) {
    for(const ratio of [1,1.516,2.43,3.23]){
      play(at,.47,.069/ratio,pan,t=>sin(2*PI*1740*t*ratio)*exp(-10*t*ratio))
    }
  }
  function squeak(at,pan,scale) {
    let p=0
    play(at,.174,.157,pan,(t,u)=>{
      p+=2*PI/rate*scale*(425+355*sin(PI*u)+27*sin(81*t))
      return (sin(p+.51*sin(p*2))+.45*sin(p*2)+.18*sin(4*p))*sin(PI*u)**.69
    })
  }
  function splash(at,pan,size) {
    noise(at,.58*size,.55*size,pan,.46,.025)
    noise(at+.014,.76*size,.88*size,pan,.064,.043)
    chirp(at,.198*size,.39*size,pan,156,42)
    for (let i=0;i<74*size;i++) {
      const delay=random()**1.62*.73*size
      const f=180+random()**2*1880
      chirp(at+delay,.046+.056*random(),(.026+.043*random())*(1-delay),pan+.26*(random()-.5),f,f*1.73)
    }
  }
  for(const s of [-1,1]){
    for(let t=0;t<duration;t+=1.14)noise(t+.14*s+.14,1.44,.034,s*.86,.09,.38)
  }
  if(flex){
    // Wind up, show off, then two rubber stoppers and a sputtering leak.
    noise(.53,.48,.19,0,.14,.21)
    chirp(.925,.154,.21,0,190,65)
    glint(1.033,.04)
    for(const [t,pan] of [[1.74,-.46],[2.73,.46]]){
      let phase=0
      play(t-.335,.326,.059,pan,(x,u)=>{
        phase+=2*PI*(306+490*u*u+21*sin(143*x))/rate
        return (sin(phase)+.35*sin(3*phase))*u**.44
      })
      chirp(t,.084,.41,pan,430,2021)
      chirp(t,.156,.358,pan,320,54)
      noise(t+.03,.73,.331,pan,.64,.086)
      let flutter=0
      play(t+.072,.611,.155,pan,(x,u)=>{
        flutter+=2*PI*(103+493*(1-u)**2+28*sin(91*x))/rate
        return (sin(flutter)+.29*sin(3*flutter))*(.67+.32*sin(123*x))*(1-u*u)
      })
      splash(t+.65,pan,.283)
    }
  }else{
    glint(.198,.04)
    noise(.67,.42,.113,0,.096,.19)
    for(const i of [0,1]){
      const t=1.52+i*.36,pan=i?.56:-.56
      squeak(t-.123,pan,1.25-i*.21)
      chirp(t+.023,.15,.32,pan,268,1032)
      splash(t+.437,pan,.42)
    }
  }
  const lag=flex?1:0
  noise(2.32+lag,.22,.15,0,.182,.11)
  chirp(2.445+lag,.118,.148,0,390,127)
  chirp(2.542+lag,.122,.104,0,162,504)
  chirp(2.773+lag,.265,.143,0,748,95)
  splash(2.971+lag,0,1.1)
  for (const t of [3.31,3.46,3.535])chirp(t+lag,.159,.106,.16,176,537)
  if (ending==='hat'){
    splash(3.73,.29,.46)
    chirp(3.801,.167,.137,.24,438,1072)
    squeak(4.233,-.28,1.17)
    squeak(4.381,.21,.90)
    glint(4.523,.23)
  }else{
    chirp(3.671+lag,.204,.237,.04,226,908)
    splash(3.725+lag,0,.34)
    squeak(4.226+lag,-.37,flex?.64:.8)
    glint(4.543+lag,.05)
  }
  for(let i=0;i<stereo.length;i++)stereo[i]=.86*Math.tanh(stereo[i]*1.45)
  // Leave one AAC packet of headroom so the video sets the end time.
  return Buffer.from(stereo.buffer,0,(Math.floor(rate*duration/1024)-1)*1024*2*4)
}
if(process.argv.includes('--game')){
  execFileSync(ffmpeg,['-loglevel','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','-',
    '-ar','24000','-ac','2','assets/empty-hat.wav'],{input:effects('flex')})
  // Static pose when the device cannot create a WebGL2 context.
  require('node:fs').copyFileSync(path.join(out,'flex-132.jpg'),'assets/empty-hat.jpg')
  return
}
const files={hat:'finders-keepers.mp4',bob:'the-empty-hat.mp4',flex:'the-empty-hat-flex.mp4'}
for (const cut of process.argv.includes('--flex')?['flex']:['hat','bob']) {
  const name=path.join(out,files[cut])
  execFileSync(ffmpeg,['-loglevel','error','-y','-i',path.join(out,cut+'-silent.mp4'),'-f','f32le','-ar',String(rate),'-ac','2','-i','-','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',name],{input:effects(cut)})
  console.log(name)
}
