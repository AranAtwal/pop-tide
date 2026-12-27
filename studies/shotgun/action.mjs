// Split Second. The camera, pellet spread and both reactions are sampled
// from match time so even a late observer can see the correct punchline.
import * as T from 'three'
import {group,ball,cap,mochi} from '../drowning/cast.mjs'
import {dress,tint} from '../drowning/looks.mjs'
import {box,cylinder} from '../knoll/props.mjs'
import {roof} from './roof.mjs'

const {sin,cos,PI,max,min,exp}=Math
const unit=x=>min(1,max(x,0))
function step(t,a,b){
  const f=unit((t-a)/(b-a))
  return f*f*(3-2*f)
}
const pulse=(t,a,b,c)=>step(t,a,b)-step(t,b,c)
const fire=1.1,repeat=4.8
const hitTime=second=>second?4.9:3.6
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
  return (t,second)=>{
    const load=pulse(t,.506,.703,.885)+(second?pulse(t,4.07,4.21,4.36):0)
    const aim=step(t,.43,.922),walk=second?step(t,3.34,4.44):0
    const lower=second?step(t,4.36,4.665):0
    const kick=pulse(t,fire,1.194,1.91)+(second?pulse(t,repeat,4.897,5.32):0)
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
    gun.rotation.set(0,.13,-.25+.539*aim+.305*kick-.429*lower-(second?.12:.48)*step(t,hitTime(second)+.38,hitTime(second)+.85))
    for(const grip of grips)grip()
  }
}

function dodge(hero){
  const {root,hat,shoes,arms,eyes,mouth,smile}=hero
  const flyingHat=group(root.parent)
  flyingHat.add(hat)
  return (t,second,hit)=>{
    const after=max(0,t-hit),land=hit+(second?.79:1.48)
    const lean=step(t,1.26,2.43)+(second?step(t,4.42,4.8)-step(t,3.16,3.5):0)
    const brag=second?pulse(t,3.21,3.53,4.41):0
    const hop=second?.38*sin(PI*unit((t-3.28)/.46)):0
    const fear=second?step(t,4.32,4.64):step(t,2.87,3.25)
    const tilt=-1.19*lean+.105*brag
    root.position.set(2.55+.857*lean+after*16,1.36-.396*lean+hop+after*(8-6*after),-.18-after*3)
    root.rotation.set(-.125-.046*lean,-.57+.61*brag,tilt-after*9,'ZXY')
    root.scale.set(1+.048*lean,1-.109*lean,1)
    root.visible=after<.8
    shoes.position.y=hop
    shoes.rotation.z=.08*sin(PI*unit(after/.34)*2)
    hero.pool.position.x=2.55+.33*lean*(1-step(after,0,.29))
    for(const [i,e] of eyes.entries()){
      const side=i?1:-1
      arms[i].position.y=-.32+.54*brag+.26*lean
      arms[i].rotation.set(0,-side*.24,side*(-.65+1.89*brag+.17*fear)+(i?3.11:.93)*lean)
      e.eye.scale.y=1-.46*brag-.15*lean+.36*fear
      e.pupil.position.set(-.103+.115*brag,.034+.071*lean-.183*fear,.25)
      e.brow.position.y=.53+.104*fear+.1*side*brag
      e.brow.rotation.z=side*(.17-.4*fear)
    }
    smile.visible=fear<.23
    smile.scale.setScalar(1+.36*brag)
    mouth.visible=!smile.visible
    mouth.scale.setScalar(.76+.87*fear)
    // A wide spread or the follow-up blast knocks the player clean out
    // of their shoes. The real hat falls back onto the empty pair.
    if(after===0){
      flyingHat.position.copy(root.position)
      flyingHat.rotation.copy(root.rotation)
      flyingHat.scale.copy(root.scale)
    }else{
      const u=unit(after/(land-hit)),bounce=max(t-land,0)
      const y=-.4+1.364*(1-u)+9.15*u*(1-u)+.37*Math.abs(sin(17*bounce))*exp(-6*bounce)
      flyingHat.scale.setScalar(1)
      flyingHat.position.set(3.41-.86*u,y,-.18+.18*u)
      flyingHat.rotation.set(-.125*(1-u),-.57*(1-u),-1.19-5.093*u+.16*sin(21*bounce)*exp(-7*bounce),'ZXY')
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
function volley(scene){
  const pellets=[]
  const ringGeo=new T.TorusGeometry(.185,.012,6,30)
  const shine=new T.MeshBasicMaterial({color:0xfff8ad})
  const ringMat=new T.MeshBasicMaterial({color:0x99fff3,transparent:true,opacity:.225,depthWrite:false})
  for(let i=0;i<9;i++){
    const orb=group(scene)
    ball(orb,0xf59014,0,0,0,.125,.099,.099)
    ball(orb,0xffe285,.035,.046,.069,.066,.024,.035).material=shine
    ball(orb,brass,-.418,0,0,.411,.018,.018).material=shine
    for(let j=0;j<3;j++){
      const ring=new T.Mesh(ringGeo,ringMat)
      ring.rotation.y=PI/2
      ring.position.x=-.21-.455*j
      ring.scale.setScalar(.64+j*.43)
      orb.add(ring)
    }
    pellets.push(orb)
  }
  const flame=rays(scene,18,0xffc43a),core=rays(flame,14,0xfffde2)
  core.scale.setScalar(.62)
  const burst=rays(scene,26,0xffed82)
  const glow=new T.PointLight(0xffb149,0,6)
  scene.add(glow)
  const sparks=Array.from({length:31},(_,i)=>{
    const p=box(scene,brass,0,0,0,.075,.24,.047)
    if(i%3)p.material=shine
    return p
  })
  const smoke=Array.from({length:9},()=>{
    const p=ball(scene,0,0,0,0,.1)
    p.material=new T.MeshBasicMaterial({color:0xb1ffec,transparent:true,depthWrite:false})
    return p
  })
  return (t,second,hit)=>{
    const again=second && t>=repeat
    const age=t-(again?repeat:fire),since=t-hit
    const x=again?1.26:-1.11,y=again?.986:1.87
    flame.visible=age>=0 && age<.18
    flame.position.set(x,y,.58)
    flame.scale.setScalar(1.21*(1-step(age,0,.18)))
    glow.position.copy(flame.position)
    glow.intensity=flame.visible?17*(1-step(age,0,.18)):0
    burst.visible=since>=0 && since<.229
    burst.position.set(3.1,.99,.21)
    burst.scale.setScalar(1.95*(1-step(since,.02,.229)))
    for(const [i,p] of pellets.entries()){
      const low=i===8 && !second
      const move=again?age/.095:low?age/(hit-fire):age/(1.54+.045*i)
      p.visible=move>=0 && move<1.96 && (low||again?since<0:true)
      const height=again?.11*sin(i*6.9):low?-.95:1.088+.44*sin(i*1.412)**2
      const travel=low?.69*move+.31*step(move,.926,1):move+(again?0:8.2*max(0,move-.949)**2)
      p.position.set(x+travel*(again?1.55:low?3.75:4.61),y+height*move,.58+move*(low?-.59:1.056*cos(i*4.36)-.49))
      p.rotation.z=Math.atan2(height,again?1:4.61)
    }
    const u=max(0,since)
    for(const [i,s] of sparks.entries()){
      const speed=1+(i%7)
      s.visible=since>=0 && u<.83
      s.position.set(3+u*speed*cos(2.4*i),1+u*(3+sin(i)*speed)-10*u*u,.19+u*speed*sin(2.4*i))
      s.visible&&=s.position.y>.02
      s.rotation.set(u*7,i,u*18+i)
    }
    for(const [i,p] of smoke.entries()){
      const a=since-.023*i
      p.visible=a>0 && a<1.16
      p.position.set(2.56+.33*sin(i*4+a*3),.265+a*(1.3+i*.053),.223*cos(i*3))
      p.scale.setScalar(.07+.29*max(0,a))
      p.material.opacity=.55*(1-step(a,0,1.16))
    }
  }
}

function lens(camera,t,second,hit){
  const shot=(x,y,z,tx,ty,fov,roll=0)=>{
    camera.position.set(x,y,z)
    camera.lookAt(tx,ty,0)
    camera.rotateZ(roll)
    camera.fov=fov
    camera.updateProjectionMatrix()
  }
  if(t<.5)return shot(1.6-t*1.5,1.2,12.2-t*2,-.37,1.44,32,.027)
  if(t<1)return shot(.3,1.39,4.35,-2.49,1.51,37,-.072)
  if(t<1.61){
    const kick=pulse(t,fire,1.18,1.48)
    return shot(-1.81,1.72+.29*kick,11.04,-.18,1.58,32+.75*kick,.028*kick)
  }
  if(t<3.33){
    // The world slows down, the camera carries on around the pellet fan.
    const orbit=step(t,1.54,3.37),a=-1.01+1.44*orbit
    const x=2.37+.52*orbit
    return shot(x+sin(a)*5.58,1.6+1.83*sin(orbit*PI),cos(a)*5.58,x,1.739-.25*orbit,38.2+.96*orbit,-.115*sin(orbit*PI))
  }
  if(second && t<4.18)return shot(1.32,1.33,5.21,2.55,1.63,39,-.07)
  const shake=sin(82*t)*pulse(t,hit,hit+.036,hit+.268)
  if(second)return shot(1.23,1.39+.195*shake,7.99,1.41,1.46,35,.043*shake)
  const drift=step(t,hit+.16,hit+1.02)
  return shot(2.6,1.93+.22*shake,6.3+5.49*drift,2.81-3.22*drift,1.53+.12*drift,34.8,.038*shake)
}

export function stage(renderer,shooter,rider,prepare){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.05,120)
  const city=roof(scene)
  scene.add(new T.HemisphereLight(0xbfffea,0x9297f2,1.38))
  for(const [color,power,x,y,z] of [[0xfff5d6,2.46,-3,5,5],[0x40ffc3,4.2,3,3,-4],[0x67c6ff,1.67,-3,1,-3]]){
    const lamp=new T.DirectionalLight(color,power)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  const hero=cast(scene,shooter,-3.72,1)
  const target=cast(scene,rider,2.55,-1)
  const aim=shotgun(scene,hero),evade=dodge(target),spread=volley(scene)
  prepare(scene)
  return (t,shell)=>{
    const second=shell===2,hit=hitTime(second)
    city(t)
    aim(t,second)
    evade(t,second,hit)
    spread(t,second,hit)
    lens(camera,t,second,hit)
    renderer.render(scene,camera)
  }
}
