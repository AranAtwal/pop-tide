// Original cartoon sound effects for the six-second study.
const {execFileSync}=require('node:child_process')
const {sin,cos,PI,exp,min,max,tanh,sqrt}=Math
const rate=48000, tau=2*PI
const frames=rate*6
const mix=new Float32Array(frames*2)
let seed=367
function rand(){return (seed=seed*16807%2147483647)/2147483647}
function sound(start,length,gain,pan,fn){
  const offset=Math.round(start*rate)
  for(let k=0;k<length*rate && k+offset<frames;k++){
    const t=k/rate, u=t/length
    const v=fn(t,u)*gain*min(t*700,(length-t)*360,1)
    mix[2*(k+offset)]+=v*sqrt(1-pan)
    mix[2*(k+offset)+1]+=v*sqrt(1+pan)
  }
}
function burst(start,length,gain,pan,hi,lo,attack=.005){
  let a=0,b=0
  sound(start,length,gain,pan,(t,u)=>{
    a+=hi*(2*rand()-1-a)
    b+=lo*(a-b)
    return (a-b)*(1-u)**2*min(1,t/attack)
  })
}
function sweep(at,len,amp,pan,from,to,fade=3){
  let phase=0
  sound(at,len,amp,pan,(t,u)=>{
    phase+=tau*(from*(1-u)+to*u)/rate
    return sin(phase)*exp(-fade*u)
  })
}
// Moving car, a cheerful horn and layers of waving fans.
for(const side of [-1,1]){
  for(const at of [0,2.493]){
    const length=at? .73:1.42
    burst(at,length*1.1,.19,side,.275,.028,.137)
    for(let i=0;i<54;i++){
      const t=at+length*rand(),f=240+380*rand()
      let phase=0
      const bend=rand()*8
      sound(t,.18+.2*rand(),.018,side,(a,u)=>{
        phase+=tau*f*(1+.28*sin(u*3+bend)+.033*sin(88*a+bend))/rate
        return (sin(phase)+.36*sin(phase*2))*sin(u*PI)
      })
      burst(t,.039,.09,side,.51,.163,.001)
    }
    for(let j=0;j<3;j++)burst(at+length*j/3,.86,.164,side,.232,.023,.18)
  }
}
sound(0,1.395,.118,0,(t,u)=>sin(336*t+8*sin(7*t))+sin(671*t+3*sin(13*t))*.38)
for(const at of [.184,.386]){
  sound(at,.163,.082,-.47,(t,u)=>{
    const p=t*tau*(389-24*u)
    return tanh(2*sin(p)+sin(1.277*p)+.47*sin(p*2))*sin(u*PI)**.47
  })
}
burst(1.404,.32,.224,0,.17,.021,.11)
sweep(1.484,.243,.103,.2,117,386)
for(const dt of [0,.106]){
  burst(1.663+dt,.077,.54,.06,.86,.245)
  sweep(1.667+dt,.08,.08,.06,1280,628,5)
}
for(const ratio of [1,1.59,2.43])sweep(1.936,.274,.072/ratio,-.15,1732*ratio,1752*ratio,3)
// Blast, distant echo and the hat flying off.
const shot=2.216
burst(shot,.136,1.31,-.32,.97,.064,.001)
burst(shot,.65,1.04,0,.194,.009,.001)
sweep(shot,.31,.712,-.23,133,39,6)
burst(shot+.152,.43,.336,.42,.3,.039)
sweep(shot+.059,.206,.134,-.52,2213,466)
burst(2.582,.159,.705,0,.374,.046)
sweep(2.587,.091,.315,0,270,81)
sweep(2.641,.459,.11,-.21,657,1638,1.6)
burst(2.914,.263,.48,.27,.146,.004)
sweep(2.916,.154,.226,.23,161,34,4)
// A springy kick followed by the long tumble and the pan.
let p=0
sound(3.261,.658,.171,.25,(t,u)=>{
  p+=tau*(119+97*exp(-3*u)*sin(t*84)+146*u)/rate
  return (sin(p)+.37*sin(2*p))*exp(-2*u)
})
for(const t of [3.418,3.669])burst(t,.303,.41,.16,.176,.031,.11)
sweep(3.602,.502,.105,.46,1087,268,1.24)
burst(3.948,.25,.631,-.06,.224,.018)
burst(3.766,.886,.186,.63,.114,.002,.306)
sweep(4.433,.186,.218,.06,219,878,2.9)
// Mechanical shutter, flash charge, dry little quack, chunky title.
for(const at of [4.702,4.811,5.008,5.081]){
  burst(at,.066,.57,.2,.875,.087,.001)
  sweep(at,.076,.142,.18,585,191,6)
}
burst(5.008,.254,.53,.37,.731,.387)
sweep(5.042,.148,.062,.17,5124,2210)
let q=0
sound(5.245,.206,.164,0,(t,u)=>{
  q+=tau*(379+156*sin(PI*u)-120*u+16*sin(85*t))/rate
  return (tanh(2.12*sin(q)+1.7*sin(q*2))+.19*sin(q*5))*sin(u*PI)**.67
})
burst(5.362,.455,.61,0,.18,.012)
sweep(5.374,.367,.413,0,137,52,4.1)
for(const ratio of [1,1.418,2.167,3.183])sweep(5.409,.532,.079/ratio,.09,1191*ratio,1191*ratio,4.1)
for(let i=0;i<mix.length;i++)mix[i]=.55*tanh(mix[i]*1.68)
const audio=Buffer.from(mix.buffer,0,(Math.floor(frames/1024)-1)*1024*8)
const ffmpeg='output/drowning/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
execFileSync(ffmpeg,['-loglevel','error','-y','-i','output/knoll/silent.mp4','-f','f32le','-ar','48000','-ac','2','-i','-',
  '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','output/knoll/second-shooter.mp4'],{input:audio})
