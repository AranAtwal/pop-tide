import * as T from 'three'
import {mochi,cap,floatie,ball,group} from './cast.mjs'
import {bay} from './bay.mjs'
import {flexPose} from './flex.mjs'

// Offline cuts and the game share the same time-based poses.
const {PI,sin,cos,max,min}=Math
const clamp=x=>max(0,min(x,1))
const mix=(a,b,t)=>a+(b-a)*t
export function stage(canvas,showOff=false,live) {
  const renderer=live?.renderer ?? new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,16/9,.1,75)
  scene.background=new T.Color(0x240f4b)
  const sea=bay(scene)
  scene.add(new T.HemisphereLight(0xfff2fd,0x8d96ff,1.52))
  for(const [color,intensity,x,y,z] of [[0xffeee0,2.03,-4,7,5],[0xff83c6,3.8,3,3,-4],[0x65dbff,2,-4,0,-3]]){
    const light=new T.DirectionalLight(color,intensity)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const hero=mochi(scene),hat=cap(scene),ducks=[floatie(scene),floatie(scene)]
  const {body,arms,eyes,ants,mouth,smile}=hero
  const updateLook=live?.dress(hero,hat)
  const flex=showOff && flexPose(scene,hero,ducks)
  live?.prepare(scene,hero)
  const drops=[]
  function spray(x,z,start,count,height,speed) {
    for(let i=0;i<count;i++){
      const a=i*2.39996,v=speed*(.56+.44*cos(i*12.97)**2)
      const p=ball(scene,i%3?0x67eaff:0xeaffff,0,0,0,1)
      drops.push({p,x,z,start:start+.13*sin(i*4),vx:v*cos(a),vz:v*sin(a),
        vy:height*(.47+.53*sin(i*17.9)**2),size:.031+.069*cos(i*7.3)**2})
    }
  }
  if(showOff) {
    spray(-1.94,.43,1.39,15,2.91,1.26)
    spray(1.94,.43,2.38,15,2.91,1.26)
  }else{
    spray(-2.19,.17,1.965,21,3.85,1.45)
    spray(2.19,.17,2.32,21,3.85,1.45)
  }
  spray(0,0,2.965,80,6.25,3.28)
  spray(0,0,3.04,47,3.95,4.48)
  const sparkle=group(scene)
  for(let i=0;i<4;i++) ball(sparkle,0xffffff,0,0,0,.016,i%2?.11:.215,.018).rotation.z=i*PI/4

  return function frame(time,cut) {
    // Reserve an extra second for the flex. Keep the fall and hat reveal in sync.
    const t=showOff?time-1:time
    const step=(a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
    const beat=(a,b,c)=>step(a,b)*(1-step(b,c))
    const lift=step(.64,1.1),shock=step(1.62,1.79),panic=step(2.03,2.22)
    const drop=clamp((t-2.72)/.61),end=step(3.28,4.21)
    const bob=.058*sin(6*t)
    const hop=beat(2.52,2.7,2.98)
    const face=step(2.29,2.54)*(1-step(2.76,3.08))
    const creep=step(0,.62)
    const snug=1-lift
    const cock=beat(.09,.42,1.19)
    body.position.set(.043*sin(4*t),.781+bob+.17*hop-3.64*drop*drop,0)
    body.rotation.set(-.008+.043*lift-.116*cock-.12*hop,
      -.24*snug+.145*cock-.18*beat(1.47,1.77,2.08)+.18*beat(1.96,2.18,2.43),
      -.066*cos(5*t)+.1*cock+.095*beat(1.64,1.87,2.11)+.22*drop)
    body.scale.y=1-.065*beat(2.33,2.49,2.65)+.17*drop
    const blink=max(beat(.41,.49,.56),beat(2.34,2.394,2.45))
    const gaze=-beat(1.38,1.55,1.93)+beat(1.91,2.06,2.37)
    for(const [i,s] of [-1,1].entries()){
      const {eye,pupil,brow}=eyes[i]
      eye.scale.y=(.9+.105*shock)*(1-.97*blink)
      pupil.position.x=-s*.036+.105*gaze
      pupil.position.y=.007-.065*Math.abs(gaze)-.115*beat(2.34,2.48,2.65)+.097*hop
      pupil.scale.setScalar(1-.37*panic)
      brow.rotation.z=s*(.23-.64*shock)-cock*.22
      brow.position.y=.495+.103*shock+.06*s*cock
      ants[i].rotation.z=s*(.096*sin(7*t+i)+.236*hop-.18*drop)
      const release=step(1.45+.36*i,1.74+.36*i)
      arms[i].scale.x=1+.36*(1-step(1.5+.36*i,1.74+.36*i))
      arms[i].rotation.z=s*(.166+.055*sin(t*7)+release*(.75+.23*sin(21*t)+.59*drop))
    }
    smile.visible=t<1.72
    mouth.visible=!smile.visible
    mouth.scale.setScalar(.55+.67*panic-.47*face+.78*drop)
    const thief=cut==='hat'
    const gather=step(3.05,4.12)
    for(const [i,s] of [-1,1].entries()){
      const {root,tube,neck,eyes,beak}=ducks[i]
      const start=1.53+i*.36
      const fly=clamp((t-start)/.45)
      const launch=step(start,start+.47)
      const settle=max(0,t-start-.45)
      const x=mix(1.587,2.19,step(start,start+.32))+.067*settle-.127*sin(4*settle)
      const bobble=.11*sin(13*settle)*Math.exp(-3*settle)
      const rescue=thief&&i===1
      const dive=rescue?beat(3.01,3.39,3.88):0
      const y=mix(body.position.y-.27,.177+.06*sin(6*t+i)+bobble,launch)+2.48*fly*(1-fly)
      root.position.set(s*mix(x,rescue?.21:thief?1.33:1.63,gather),
        y-1.42*dive+.222*(rescue?beat(3.76,3.95,4.28):0),mix(.005,.17,launch)+gather*(rescue?.7:.18))
      const look=beat(start-.29,start-.11,start+.18)
      root.rotation.set(.015+.09*sin(8*t),s*(.12+.52*launch-.82*look-1.37*step(2.53,2.96)+
        (rescue?.87:.1)*end),s*(.07*sin(7*t)-.47*sin(PI*fly)+.66*dive))
      tube.rotation.z=s*(1-launch)*(1.41-.05*sin(7*t))
      neck.position.y=.14+.148*launch
      neck.rotation.z=s*(.09*sin(4*t)+.33*look+.22*step(3.17,3.46)-.25*end)
      beak.rotation.x=.75*(beat(start-.17,start-.083,start+.035)+beat(4.22+.15*i,4.33+.15*i,4.44+.15*i))
      eyes[0].scale.y=1-.96*max(beat(1.05,1.11,1.17),rescue?beat(4.36,4.51,4.69):0)
      eyes[1].scale.y=1-.96*beat(1.05,1.11,1.17)
    }
    if(t<3.39){
      hat.position.copy(body.localToWorld(new T.Vector3(0,.77,0)))
      hat.rotation.copy(body.rotation)
      hat.scale.setScalar(1)
    }else if(thief){
      const neck=ducks[1].neck
      hat.position.copy(neck.localToWorld(new T.Vector3(0,.306,.004)))
      hat.rotation.set(.095,ducks[1].root.rotation.y,-.152+.058*cos(7*t))
      hat.scale.setScalar(.433)
    }else{
      const rise=step(3.42,3.85)
      hat.position.set(-.12+.13*sin(4*t),-.94+rise+.32*beat(3.61,3.89,4.21)+bob,.15)
      hat.rotation.set(.066,sin(3.2*t)*.26,.15*sin(6*t))
      hat.scale.setScalar(1)
    }
    for(const {p,x,z,start,vx,vy,vz,size} of drops){
      const age=t-start,y=vy*age-7.6*age*age
      p.visible=age>0&&y>0
      if(!p.visible) continue
      p.position.set(x+vx*age,y,z+vz*age)
      p.scale.set(size,size*(1+Math.abs(vy-15.2*age)*.27),size)
      p.rotation.z=-Math.atan2(vx,vy-15.2*age)
    }
    const flash=beat(.14,.247,.408)+beat(4.43,4.59,4.84)
    sparkle.scale.setScalar(flash)
    sparkle.rotation.z=t*4
    sparkle.position.copy(t<1?body.localToWorld(new T.Vector3(.247,-.41,.948)):
      hat.localToWorld(new T.Vector3(.66,.085,.65)))
    const distance=6.58-(1.73+.4*creep)*snug-2.03*face-(thief?2.55:1.82)*end
    camera.position.set(.43*snug-.31*face+end*.51,1.78-.52*snug-.55*face-.63*end,distance)
    camera.lookAt(0,1.025-.13*snug-.12*face-.41*end,.18*end)
    camera.rotateZ(-.045*snug+.043*face+.017*sin(54*t)*beat(2.9,3,3.25))
    if(flex)flex(time,camera,hat,sparkle)
    updateLook?.(time)
    sea(t,ducks.map(d=>d.root))
    renderer.render(scene,camera)
  }
}
