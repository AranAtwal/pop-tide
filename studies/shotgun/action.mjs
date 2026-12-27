// Split Second. The camera, pellet spread and both reactions are sampled
// from match time so even a late observer can see the correct punchline.
import * as T from 'three'
import {group,ball,cap,mochi} from '../drowning/cast.mjs'
import {dress,tint} from '../drowning/looks.mjs'
import {box,cylinder} from '../knoll/props.mjs'
import {roof} from './roof.mjs'
import {grade} from './grade.mjs'
import beats from './beats.cjs'

const {sin,cos,PI,max,min,exp}=Math
const unit=x=>min(1,max(x,0))
function step(t,a,b){
  const f=unit((t-a)/(b-a))
  return f*f*(3-2*f)
}
const pulse=(t,a,b,c)=>step(t,a,b)-step(t,b,c)
const {fire,repeat}=beats
function reaction(t,hits){
  // A short compression followed by a slower recoil for each pellet.
  let crush=0,push=0
  for(const impact of hits){
    const age=t-impact
    crush+=pulse(age,0,.077,.282)
    push+=step(age,0,.24)
  }
  return {crush,push}
}
const near=0x192238,brass=0xffb533,wood=0xa43725
function shadow(scene,x,z,size){
  const pool=ball(scene,0,x,.016,z,size,.013,size*.54)
  pool.material=new T.MeshBasicMaterial({color:0x001323,opacity:.58,transparent:true,depthWrite:false})
  return pool
}
function cast(scene,player,x,side){
  const root=group(scene,x,1.36,0),hero=mochi(root),hat=cap(root)
  dress(hero,hat,player)?.(0)
  tint(hero,player.swatch)
  hat.position.y=.77
  const shoes=group(scene,x,0,0)
  for(const foot of [...hero.body.children]){
    if(foot.position.y> -1)continue
    shoes.add(foot)
    foot.position.y=.16
  }
  const pool=shadow(scene,x,0,1.18)
  root.rotation.y=shoes.rotation.y=side*.53
  hero.mouth.visible=false
  return {...hero,root,hat,shoes,pool}
}

function shotgun(scene,hero){
  const gun=group(scene),slide=group(gun)
  const trim=0xffd264
  box(gun,wood,-.3,-.088,0,.86,.305,.31).rotation.z=.21
  box(gun,near,-.73,-.182,0,.1,.4,.349)
  box(gun,wood,.027,-.28,0,.21,.46,.26).rotation.z=-.31
  box(gun,brass,.293,0,0,.722,.412,.403)
  box(gun,trim,.293,.156,0,.74,.063,.417)
  for(const s of [-1,1]){
    cylinder(gun,0x48516d,1.342,.098,s*.116,.119,1.491,'x')
    cylinder(gun,0xb3ecec,1.34,.157,s*.156,.055,1.416,'x')
    cylinder(gun,near,2.046,.096,s*.13,.158,.22,'x')
    cylinder(gun,0x070816,2.16,.096,s*.13,.11,.019,'x')
    box(gun,near,.33,.017,.214*s,.386,.138,.027)
    box(gun,brass,.34,.014,.231*s,.239,.068,.025)
  }
  box(gun,0xf52b24,1.982,.286,0,.091,.108,.09)
  cylinder(gun,near,1.2,-.134,0,.1,1.19,'x')
  box(slide,wood,1.265,-.144,0,.824,.297,.39)
  for(let i=0;i<5;i++)box(slide,brass,.977+.15*i,-.136,0,.05,.266,.414)
  const grips=hero.arms.map((arm,i)=>{
    const hand=hero.gloves[i],axis=new T.Vector3(i?1:-1,0,0)
    scene.add(hand)
    arm.position.y=-.22
    arm.children[0].position.x=axis.x*.5
    return ()=>{
      const pos=(i?slide:gun).localToWorld(new T.Vector3(i?1.13:.07,-.237,.202))
      hand.position.copy(pos)
      const delta=hero.body.worldToLocal(pos).sub(arm.position)
      arm.scale.x=delta.length()
      arm.quaternion.setFromUnitVectors(axis,delta.normalize())
    }
  })
  return (t,second,{launch})=>{
    const load=pulse(t,.506,.703,.885)+(second?pulse(t,2.72,2.86,2.98):0)
    const aim=step(t,.43,.922),walk=second?step(t,2.17,3.01):0
    const lower=second?step(t,2.965,3.26):0
    const kick=pulse(t,fire,1.194,1.91)+(second?pulse(t,repeat,3.51,4.39):0)
    const x=-3.72+2.3*walk
    const stepHeight=.144*Math.abs(sin(walk*PI*3))
    hero.pool.position.x=hero.shoes.position.x=x
    hero.shoes.position.y=stepHeight*.75
    hero.root.position.set(x-.22*kick,1.36+stepHeight+.04*sin(t*5),0)
    hero.root.rotation.z=-.083*aim+.27*kick+.058*sin(walk*PI*6)
    for(const [i,e] of hero.eyes.entries()){
      e.brow.rotation.z=(i?1:-1)*(.18+.29*aim)
      e.pupil.position.set(.087,.02-.128*lower,.245)
      e.eye.scale.y=1-.66*kick
    }
    slide.position.x=-.382*load
    gun.position.set(x+.58-.34*kick,.944+.225*aim+stepHeight,.867)
    gun.rotation.set(0,.13,-.25+.539*aim+.305*kick-.429*lower-(second?.12:.48)*step(t,launch+.38,launch+.85))
    for(const grip of grips)grip()
  }
}

function dodge(hero){
  const {root,hat,shoes,arms,eyes,mouth,smile}=hero
  const flyingHat=group(root.parent)
  flyingHat.add(hat)
  return (t,second,{hits,launch,land})=>{
    const after=max(0,t-launch)
    const {crush,push}=reaction(t,hits)
    const lean=second?pulse(t,1.17,1.95,2.33)+step(t,3.055,4.08):step(t,1.26,2.91)
    const brag=second?pulse(t,2.17,2.45,2.975):0
    const hop=second?.34*sin(PI*unit((t-2.22)/.48)):0
    const fear=step(t,hits[0]-.47,hits[0]-.074)
    const tilt=-1.03*lean+.105*brag-.073*push-.105*crush
    const x=2.55+.81*lean+.13*push
    const y=1.36-.325*lean+hop+.095*push
    const flight=after*(.12+.88*step(after,0,.42))
    root.position.set(x+flight*14+.086*crush,y+flight*(7-6*flight)+.04*crush,-.18-flight*2.5)
    root.rotation.set(-.125-.046*lean,-.57+.61*brag+.034*push,tilt-flight*7,'ZXY')
    root.scale.set(1+.048*lean+.115*crush,1-.09*lean-.213*crush,1+.065*crush)
    root.visible=after<.8
    shoes.position.y=hop
    shoes.rotation.z=.08*sin(PI*unit(after/.34)*2)
    hero.pool.position.x=2.55+(.33*lean+.06*push)*(1-step(after,0,.29))
    for(const [i,e] of eyes.entries()){
      const side=i?1:-1
      arms[i].position.y=-.32+.54*brag+.26*lean
      arms[i].rotation.set(0,-side*.24,side*(-.65+1.89*brag+.17*fear)+(i?3.11:.93)*lean)
      e.eye.scale.y=(1-.46*brag-.15*lean+.36*fear)*(1-.87*crush)
      e.pupil.position.set(-.103+.115*brag,.034+.071*lean-.183*fear,.25)
      e.brow.position.y=.53+.104*fear+.1*side*brag
      e.brow.rotation.z=side*(.17-.4*fear)
    }
    smile.visible=fear<.23
    smile.scale.setScalar(1+.36*brag)
    mouth.visible=!smile.visible
    mouth.scale.setScalar(.76+.87*fear+.48*crush)
    // A wide spread or the follow-up blast knocks the player clean out
    // of their shoes. The real hat falls back onto the empty pair.
    if(after===0){
      flyingHat.position.copy(root.position)
      flyingHat.rotation.copy(root.rotation)
      flyingHat.scale.copy(root.scale)
    }else{
      const u=unit(after/(land-launch)),bounce=max(t-land,0)
      const arc=7.36*u*(1-u)+.37*Math.abs(sin(17*bounce))*exp(-6*bounce)
      flyingHat.scale.set(1+.048*(1-u),1-.09*(1-u),1)
      flyingHat.position.set(x+(2.55-x)*u,y-(y+.4)*u+arc,-.18+.18*u)
      flyingHat.rotation.set(-.171*(1-u),-.434*(1-u),tilt*(1-u)-2*PI*u+.16*sin(21*bounce)*exp(-7*bounce),'ZXY')
    }
  }
}

function rays(parent,count,color){
  const flash=group(parent)
  const mat=new T.MeshBasicMaterial({color})
  for(let i=0;i<count;i++){
    const spoke=group(flash)
    spoke.rotation.set(i*1.24,0,i*2.4)
    const shard=ball(spoke,color,.6,0,0,.52+.33*sin(i*3.7),.062,.061)
    shard.material=mat
  }
  return flash
}
// Each contact gets an expanding pressure ring and its own spray of
// bright fragments. The near side of the face stays readable throughout.
function contact(scene,index){
  const root=group(scene)
  const ring=new T.Mesh(new T.TorusGeometry(1,.028,6,40),
    new T.MeshBasicMaterial({color:0xfffaac,transparent:true,depthWrite:false}))
  root.add(ring)
  ring.rotation.y=-.81
  const flecks=Array.from({length:12},(_,i)=>{
    const piece=ball(root,0xffcc72,0,0,0,.117,.027,.018)
    piece.material=new T.MeshBasicMaterial({color:i%3?0xffcd64:0xffffff,transparent:true,depthWrite:false})
    return piece
  })
  return (t,x,y,z)=>{
    root.visible=t>=0 && t<.72
    if(!root.visible)return
    root.position.set(x,y,z)
    const u=t/.72
    ring.scale.setScalar(.07+.63*step(t,0,.36))
    ring.material.opacity=.86*(1-step(t,.11,.36))
    for(const [i,p] of flecks.entries()){
      const angle=2.4*i+index
      const r=(.05+1.1*u)*(1+.46*sin(i*4.8))
      p.position.set(-r*Math.abs(cos(angle)),r*sin(angle)-u*u*.57,.05+.45*r*cos(i*7))
      p.rotation.z=-angle
      p.material.opacity=1-step(t,.22,.72)
    }
  }
}
function volley(scene){
  const pellets=[]
  const ringGeo=new T.TorusGeometry(.146,.009,5,28)
  const shine=new T.MeshBasicMaterial({color:0xfff4b7})
  const ringMat=new T.MeshBasicMaterial({color:0xe1ffcb,transparent:true,opacity:.24,depthWrite:false})
  for(let i=0;i<9;i++){
    const orb=group(scene)
    ball(orb,0xa0662e,0,0,0,.112,.084,.084)
    ball(orb,0xffe285,.014,.035,.063,.082,.016,.019).material=shine
    ball(orb,brass,-.225,0,0,.175,.009,.009).material=shine
    for(let j=0;j<5;j++){
      const ring=new T.Mesh(ringGeo,ringMat)
      ring.rotation.y=PI/2
      ring.position.x=-.16-.234*j
      ring.scale.setScalar(.63+j*.26)
      orb.add(ring)
    }
    pellets.push(orb)
  }
  const contacts=Array.from({length:4},(_,i)=>contact(scene,i))
  const flame=rays(scene,18,0xffc43a),core=rays(flame,14,0xfffde2)
  core.scale.setScalar(.62)
  const glow=new T.PointLight(0xffbc72,0,6)
  scene.add(glow)
  const smoke=Array.from({length:11},()=>{
    const p=ball(scene,0,0,0,0,.1)
    p.material=new T.MeshBasicMaterial({color:0xccdfbd,transparent:true,depthWrite:false})
    return p
  })
  return (t,second,{hits,launch})=>{
    const again=second && t>=repeat
    const age=t-(again?repeat:fire)
    const x=again?1.26:-1.11,y=again?.986:1.87
    const {crush,push}=reaction(t,hits)
    flame.visible=age>=0 && age<.15
    flame.position.set(x,y,.58)
    flame.scale.setScalar(1.12*(1-step(age,0,.15)))
    if(push>0 || crush>0){
      glow.position.set(2.11+.13*push,1.26,.58)
      glow.intensity=2.92*crush
    }else{
      glow.position.copy(flame.position)
      glow.intensity=flame.visible?17*(1-step(age,0,.15)):0
    }
    for(const [i,p] of pellets.entries()){
      if(i<4 && (!second || again)){
        const endX=2.53+.145*i+(second&&i===0?-.11:0)
        const endY=[1.23,.78,1.68,1.36][i]
        const endZ=[.29,.19,.246,.331][i]
        const u=age/(hits[i]-(again?repeat:fire))
        p.visible=u>=0 && u<1
        p.position.set(x+(endX-x)*u,y+(endY-y)*u,.58+(endZ-.58)*u)
        p.rotation.z=Math.atan2(endY-y,endX-x)
        contacts[i](t-hits[i],endX,endY,endZ)
      }else{
        if(i<4)contacts[i](-1)
        const u=age/((again?.6:second?.736:1.68)+.046*i)
        p.visible=u>=0 && u<1.65
        const dy=again?1.48+.12*i:1.04+.088*i
        const dx=again?3.24:4.85
        p.position.set(x+dx*u,y+dy*u,.58+u*(1.19*cos(i*4.36)-.58))
        p.rotation.z=Math.atan2(dy,dx)
      }
    }
    for(const [i,p] of smoke.entries()){
      const a=t-launch-.025*i
      p.visible=a>0 && a<1.16
      p.position.set(2.56+.33*sin(i*4+a*3),.265+a*(1.3+i*.053),.223*cos(i*3))
      p.scale.setScalar(.07+.29*max(0,a))
      p.material.opacity=.46*(1-step(a,0,1.16))
    }
  }
}

function lens(camera,t,second,{hits,launch}){
  const shot=(x,y,z,tx,ty,fov,roll=0)=>{
    camera.position.set(x,y,z)
    camera.lookAt(tx,ty,0)
    camera.rotateZ(roll)
    camera.fov=fov
    camera.updateProjectionMatrix()
  }
  if(t<.5)return shot(1.6-t*1.5,1.2,12.2-t*2,-.37,1.44,32,.027)
  if(t<1)return shot(.3,1.39,4.35,-2.49,1.51,37,-.072)
  if(t<1.51){
    const kick=pulse(t,fire,1.18,1.48)
    return shot(-1.81,1.72+.29*kick,11.04,-.18,1.58,32+.75*kick,.028*kick)
  }
  if(second && t<2.82){
    const f=step(t,1.51,2.82)
    return shot(-.4+2.16*f,2.23-.84*f,5.19,2.77,1.51+.15*f,41,-.053)
  }
  if(second && t<3.62)return shot(1.18,1.5,7.67,1.38,1.49,36,.029)
  // Travel around the recoil as the heels stay put. The final sweep
  // pulls out to the empty shoes and shooter in one continuous motion.
  const start=second?3.57:1.48
  const orbit=step(t,start,launch+.26)
  const a=(second?-.41:-.97)*(1-orbit)+.24*orbit
  const {crush,push}=reaction(t,hits)
  const out=step(t,launch+.11,launch+(second?.74:1.07))
  const target=2.53+.57*orbit+.093*push-(second?2.21:3.76)*out
  const radius=5.5-.60*sin(PI*orbit)+(second?2.98:6.37)*out
  const rise=sin(PI*orbit)
  return shot(target+sin(a)*radius,1.46+1.46*rise+.29*out+.041*crush,cos(a)*radius,
    target,1.49-.29*rise+.13*out,38.2-1.5*rise+.43*crush,-.153*rise+.011*crush)
}

export function stage(renderer,shooter,rider,prepare){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.05,120)
  const city=roof(scene)
  scene.add(new T.HemisphereLight(0xe0ffdd,0x7a9288,1.18))
  for(const [color,power,x,y,z] of [[0xfffce2,2.18,-3,5,5],[0xe4ffe2,4.5,3,3,-4],[0xbdffef,1.34,-3,1,-3]]){
    const lamp=new T.DirectionalLight(color,power)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  const hero=cast(scene,shooter,-3.72,1)
  const target=cast(scene,rider,2.55,-1)
  const aim=shotgun(scene,hero),evade=dodge(target),spread=volley(scene)
  const expose=grade(scene,renderer)
  prepare(scene)
  return (t,shell)=>{
    const second=shell===2,beat=beats[shell]
    expose(t)
    city(t)
    aim(t,second,beat)
    evade(t,second,beat)
    spread(t,second,beat)
    lens(camera,t,second,beat)
    renderer.render(scene,camera)
  }
}
