// The cuff expands on the flex, loses its plug, then collapses. Keep the
// nozzle and escaping air attached to the moving rubber, not the camera.
import * as T from 'three'
import {ball,group} from './cast.mjs'
const {sin,cos,PI,min,max}=Math
const mix=(a,b,k)=>a+(b-a)*k
const ease=(a,b,t)=>{
  const u=max(0,min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
function valve(root,scene,s){
  const stem=group(root)
  const cylinder=(parent,colour,r,h,y)=>{
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,28),
      new T.MeshPhongMaterial({color:colour,specular:0x556677,shininess:31}))
    mesh.position.y=y
    parent.add(mesh)
    return mesh
  }
  cylinder(stem,0xfff1be,.118,.135,.034)
  cylinder(stem,0xff7723,.15,.05,-.012)
  cylinder(stem,0x160f31,.087,.009,.102)
  const plug=group(scene)
  cylinder(plug,0x146aca,.071,.13,-.052)
  cylinder(plug,0x143ba2,.153,.09,.04)
  cylinder(plug,0x2ceaff,.164,.057,.109)
  const loop=new T.Mesh(new T.TorusGeometry(.079,.028,12,24),new T.MeshPhongMaterial({color:0x34eaff}))
  loop.position.y=.198
  plug.add(loop)
  const air=group(stem,0,.102,0)
  const jets=[]
  for(let j=0;j<11;j++){
    const streak=ball(air,0xffffff,0,0,0,.018,.14,.025)
    streak.material=new T.MeshBasicMaterial({color:j%2?0xffffff:0xacffff,transparent:true,depthWrite:false})
    jets.push(streak)
  }
  return (age,pressure,flat)=>{
    const vent=ease(0,.051,age)*(1-ease(.25,.73,age))
    const strain=pressure*(1-ease(0,.08,age))
    stem.position.set(-s*.043,.427+.186*pressure-.319*flat,.165)
    stem.rotation.set(.38+.3*flat,0,-s*(.18+vent*.116*sin(71*age)))
    const lift=.047*strain*(1+.6*sin(64*age))
    const flight=max(age,0)
    plug.visible=age<.58
    if(plug.visible){
      plug.position.copy(stem.localToWorld(new T.Vector3(0,.103+lift,0)))
      plug.position.y+=8*flight-7*flight**2
      plug.position.x+=s*1.38*flight
      plug.position.z+=1.9*flight
      plug.rotation.set(.38+flight*15,.23*pressure,s*(flight*16-.18))
    }
    air.visible=vent>0
    jets.forEach((p,j)=>{
      const u=(j*.371+max(age,0)*4.7)%1
      const angle=(j-5)*.103
      p.position.set(angle*u*.97,.045+u*(1.1-.3*flat),.16*u*cos(j*2.4))
      p.rotation.z=-angle
      p.scale.set(.014+.019*u,.07+.103*(1-u),.022)
      p.material.opacity=vent*(1-u*u)
    })
  }
}

export function flexPose(scene,hero,ducks) {
  const {body,arms,eyes,smile,mouth}=hero
  const sides=[-1,1]
  const valves=ducks.map(({root},i)=>valve(root,scene,sides[i]))
  const elbows=arms.map((arm,i)=>{
    const s=sides[i]
    const joint=group(arm,s*1.42,0,0)
    const elbow=group(joint)
    ball(arm,0xff8b00,s*.95,0,0,.612,.143,.145)
    ball(elbow,0xff9304,s*.355,0,0,.49,.153,.156)
    ball(elbow,0xff9304,0,0,0,.153)
    const glove=hero.gloves[i]
    elbow.add(glove)
    glove.position.x=s*.806
    const muscle=ball(arm,0xffa100,s*1.082,0,0,.344,.147,.207)
    return {joint,elbow,muscle}
  })
  return (time,camera,hat,sparkle)=>{
    const step=(a,b)=>ease(a,b,time)
    const beat=(a,b,c)=>step(a,b)*(1-step(b,c))
    const flex=step(.53,.97)
    const puff=step(.74,1.12)
    const smug=beat(.48,.96,1.84)
    const stare=step(1.71,1.91)
    const look=-beat(1.72,1.94,2.37)+step(2.18,2.36)*(1-step(2.82,3.18))
    const drop=step(3.25,3.59)
    const blink=max(beat(.51,.59,.67),beat(2.15,2.23,2.31))
    const back=1-drop
    body.position.y+=back*(.185*flex-.16*step(1.79,2.32)-.054*step(2.58,3.2))
    body.rotation.x=mix(-.105*smug,body.rotation.x,drop)
    body.rotation.y=mix(.21*look,body.rotation.y,drop)
    body.rotation.z=mix(-.043*cos(5*time)+.095*beat(1.74,2.05,2.54),body.rotation.z,drop)
    if(time<3.59) {
      smile.visible=time<1.85 || (time>=2.4 && time<2.73)
      mouth.visible=!smile.visible
      mouth.scale.setScalar(.63+.48*step(2.73,2.9)-.4*step(3.2,3.59))
      hat.position.copy(body.localToWorld(new T.Vector3(0,.77,0)))
      hat.rotation.copy(body.rotation)
      sparkle.scale.setScalar(beat(.93,1.07,1.26))
      sparkle.position.copy(body.localToWorld(new T.Vector3(.247,-.41,.948)))
    }
    for(const [i,s] of sides.entries()){
      const {eye,pupil,brow}=eyes[i]
      eye.scale.y=mix((.94-.167*smug+.104*stare)*(1-.95*blink),eye.scale.y,drop)
      pupil.position.x=mix(-s*.032+.138*look,pupil.position.x,drop)
      pupil.position.y=mix(-.032+.076*smug,pupil.position.y,drop)
      pupil.scale.setScalar(mix(1-.374*stare+.227*beat(2.31,2.5,2.79),pupil.scale.x,drop))
      brow.position.y=mix(.515-.086*smug+.093*stare,brow.position.y,drop)
      brow.rotation.z=mix(s*(.176+.256*smug-.56*stare),brow.rotation.z,drop)

      const age=time-(i?2.73:1.74)
      // Hold the bent elbow, then compress the inner edge of the cuff.
      const strain=ease(-.42,-.045,age)
      const pressure=(.54*puff+1.28*strain)*(1-ease(0,.32,age))
      const flat=ease(.035,.57,age)
      const flop=ease(.21,.74,age)
      const hiss=ease(0,.09,age)*(1-ease(.25,.7,age))
      const arm=arms[i],{joint,elbow,muscle}=elbows[i]
      arm.scale.x=1-.48*flop
      joint.scale.x=1/arm.scale.x
      elbow.scale.x=1-.22*flop
      hero.gloves[i].scale.x=1/elbow.scale.x
      arm.rotation.z=s*(.038+.14*flex-.29*flop+.073*hiss*sin(45*age)+.28*ease(.48,.69,age)+.55*step(3.26,3.69))
      elbow.rotation.z=s*((1.44*flex+.216*strain)*(1-flop)+.27*flop+.06*hiss*sin(41*age))
      muscle.scale.y=.145+.218*pressure
      muscle.position.y=.093*pressure
      const {root,tube,neck,beak,eyes:duckEyes}=ducks[i]
      const anchor=arm.localToWorld(new T.Vector3(s*.73,0,0))
      const loose=ease(.14,.73,age)
      const drift=1.97-.42*step(4.04,5.14)
      root.position.set(mix(anchor.x,s*drift,loose),
        mix(anchor.y,.083+.032*sin(6*time+i),loose),mix(anchor.z,.43,loose))
      root.rotation.set(.035*sin(time*5),s*(.1-.63*loose),
        s*(.14*flex-.14*flat+.115*hiss*sin(49*age)))
      tube.rotation.z=s*PI/2
      // The tube's local X becomes vertical as the cuff goes round the arm.
      tube.scale.set(1+.39*pressure-.78*flat,1-.19*pressure+.26*flat,1+.22*pressure-.13*flat)
      neck.position.set(0,.082+.074*pressure-.076*flat+.101*loose,.36)
      neck.scale.set(1+.11*pressure,1+.07*pressure-.4*flat,1)
      neck.rotation.set(.26*flat-.48*loose-.33*beat(5.13,5.29,5.53),0,s*(.23*flat+.176*hiss*sin(51*age)))
      beak.rotation.x=.74*hiss+.61*beat(5.13,5.28,5.43)
      for(const e of duckEyes)e.scale.y=1-.92*flat+.88*ease(.58,.88,age)-.86*beat(4.24,4.34,4.53)
      valves[i](age,pressure,flat)
    }
    if(time<3.41){
      const punch=step(3.16,3.41)
      const close=time>=1.31&&time<2.16
      const recoil=beat(1.73,1.81,2.11)
      const x=close?-1.344+.15*recoil:0
      camera.position.set(close?x:mix(0,camera.position.x,punch),close?1.56:mix(1.74,camera.position.y,punch),close?3.44+.41*recoil:mix(7.24-.36*flex,camera.position.z,punch))
      camera.lookAt(x,close?1.025+.13*step(1.32,1.69)+.11*recoil-.305*step(1.84,2.16):1.044-.135*punch,0)
      camera.rotateZ(close?.034-.083*recoil:-.03*smug)
    }
  }
}
