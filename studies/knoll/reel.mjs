import * as T from 'three'
import {group,ball,mochi,cap} from '../drowning/cast.mjs'
import {tint,dress} from '../drowning/looks.mjs'
import {convertible} from './car.mjs'
import {box,rifle,cylinder} from './props.mjs'
import {film,random} from './film.mjs'

const {sin,cos,PI,max,min}=Math
const step=(t,a,b)=>{
  const x=min(1,max(0,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
const fire=60/18,hit=62/18
function actor(parent,player){
  const root=group(parent),hero=mochi(root),hat=cap(root)
  // Apply the starting look only. A bare head stays bare on dry land.
  dress(hero,hat,player)?.(0)
  tint(hero,player.swatch)
  hat.position.y=.77
  hero.mouth.visible=false
  return {...hero,root,hat}
}

function ground(scene,live){
  const rand=random(723)
  function surface(y,z,depth,color,roughness){
    const tile=document.createElement('canvas')
    tile.width=1024;tile.height=256
    const g=tile.getContext('2d')
    g.fillStyle=color;g.fillRect(0,0,1024,256)
    for(let i=0;i<42000;i++){
      const r=1+rand()**6*18
      g.fillStyle=rand()<.5?'#ffffb4':'#212510'
      g.globalAlpha=(.24/r+.025)*roughness
      g.fillRect(rand()*1024,rand()*256,r,r*.72)
    }
    const map=new T.CanvasTexture(tile)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=T.RepeatWrapping
    map.repeat.x=3
    const p=new T.Mesh(new T.PlaneGeometry(80,depth),new T.MeshLambertMaterial({map}))
    p.rotation.x=-PI/2
    p.position.set(0,y,z)
    p.receiveShadow=true
    scene.add(p)
    return p
  }
  surface(0,0,9,'#908a7e',.42)
  surface(.13,10,11,'#888835',1.25)
  surface(.13,-5,2,'#c5bbaa',.42)
  surface(.14,-6.2,2.2,'#79852c',1.5)
  const slope=surface(1.23,-14.8,16,'#748331',1.6)
  slope.rotation.x+=.143
  for(let i=-11;i<=11;i++){
    box(scene,0xe9dfc6,i*3.4,.004,2.28,1.73,.008,.108)
    box(scene,0xe9dfc6,i*3.4,.004,-2.38,1.73,.008,.108)
    for(const s of [-1,1])box(scene,0xd6cbb4,i*3.4,.068,s*(s<0?4:4.55),3.38,.136,.23)
  }
  const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(1,live?0:1),
    new T.MeshLambertMaterial({flatShading:true}),19*9*54)
  scene.add(leaves)
  let leaf=0
  function foliage(x,y,z,size){
    const pose=new T.Object3D()
    for(let k=0;k<54;k++){
      const r=size*(.14+.34*rand())
      pose.scale.set(r,r*.76,r*.8)
      pose.rotation.set(rand(),rand(),rand())
      pose.position.set(x+size*(rand()-.5)*1.67,y+(rand()-.5)*size,z+size*(rand()-.5)*1.6)
      pose.updateMatrix()
      leaves.setMatrixAt(leaf,pose.matrix)
      leaves.setColorAt(leaf++,new T.Color().setHSL(.193+rand()*.055,.38,.02+rand()*.082))
    }
  }
  for(let i=0;i<19;i++){
    const x=i*2.8-25
    const tree=group(scene,x,0,-12-rand()*6)
    cylinder(tree,0x403a29,0,3,0,.17+rand()*.25,6).rotation.z=rand()*.28-.14
    for(let k=0;k<8;k++)
      foliage(x+rand()*5-2.5,5+rand()*3,tree.position.z+rand()*3,1+rand()*2)
    foliage(x,1.42,tree.position.z-1,1.3+rand()*.64)
  }
  for(let i=0;i<35;i++){
    box(scene,[0x795d41,0x866e4c,0x6b5039][i%3],i*.32-5.4,.96,-7.8,.308,1.65+rand()*.065,.12)
  }
  for(let i=0;i<6;i++)box(scene,0x604c36,i*1.92-5.24,.99,-7.72,.15,1.78,.2)
  // A nearby traffic sign briefly crosses the moving line of sight.
  const post=group(scene,4.94,.13,6.6)
  post.rotation.y=-.28
  for(const x of [-.71,.71]){
    cylinder(post,0x827e6a,x,1.76,0,.058,3.52)
    box(post,0x494a3f,x,3.35,0,.105,1.47,.099)
  }
  box(post,0x797f73,0,3.35,-.065,2.19,1.64,.065)
  for(const y of [2.82,3.91])box(post,0xaaa99b,0,y,.007,2.16,.049,.071)
}
function bystanders(scene){
  const rand=random(2205)
  const people=[-16,-15,-14.4,-12,-9,-8.1,-7.25,-5.4,-3.9,3.8,4.8,6.9,7.62,8.3,9.4,12.4,13.1,14.4,16.6].map((x,i)=>{
    const height=.32+rand()*.26
    const root=group(scene,x,.13+height,-4.26-rand()*2.13)
    root.scale.setScalar(height)
    const color=[0xd25137,0x3f6589,0xffcc81,0x5d533c,0x80a685,0xf2e2bf,0xad5356][i%7]
    ball(root,color,0,0,0,1)
    for(const s of [-1,1]){
      ball(root,0xfff8de,s*.34,.03,.84,.32,.4,.17)
      ball(root,0x211d1d,s*.34,.04,.976,.17,.22,.086)
    }
    if(i%3!==0){
      const hat=i%2?0xdad9bc:0x34322b
      ball(root,hat,0,.69,0,1.08,.079,1)
      ball(root,hat,0,.84,0,.78,.45,.7)
    }
    const hand=ball(root,color,1.05,0,.13,.25,.31,.25)
    return {root,hand}
  })
  return (t,x)=>people.forEach(({root,hand},i)=>{
    const shock=step(t,hit+.25+i%3*.11,hit+.55+i%3*.11)
    root.rotation.y=Math.atan2(x-root.position.x,6)*.8
    hand.position.y=(i%3?.4+.28*sin(t*9+i):-.2)*(1-shock)-.3*shock
    root.rotation.z=.04*sin(i+t*4)+shock*.16
  })
}
function stakeout(scene,player){
  if(!player)return ()=>{}
  const shooter=actor(scene,player)
  const {gun,burst}=rifle(shooter.root)
  shooter.root.scale.setScalar(.64)
  shooter.root.rotation.y=-.24
  shooter.smile.visible=false
  for(const part of shooter.body.children)if(part.position.y < -1)part.visible=false
  gun.position.set(-.07,-.33,1.26)
  gun.rotation.y=.81
  shooter.arms.forEach((arm,i)=>{
    arm.rotation.y=i?-1.95:1.26
    arm.position.z=.29
  })
  return t=>{
    const lift=step(t,2.36,2.91)-step(t,fire+.16,fire+.59)
    const kick=step(t,fire,fire+.09)*(1-step(t,fire+.09,fire+.28))
    shooter.root.position.set(3.8+.1*kick,.31+2.23*lift,-8.69-.14*kick)
    gun.rotation.y=-.32+1.13*step(lift,.815,1)
    gun.position.z=.55+.71*step(lift,.8,1)
    gun.rotation.z=.25-.18*kick
    burst.visible=Math.abs(t-fire)<.031
    burst.scale.setScalar(1.37)
  }
}

function procession(scene,victim){
  const {root:car,wheels}=convertible(scene,true)
  car.scale.x=1.14
  const rider=victim && actor(car,victim)
  rider?.root.scale.set(.568,.65,.65)
  const driver=actor(car,{seat:2,swatch:2,look:{hat:1,face:0,suit:0}})
  driver.root.scale.set(.39,.44,.44)
  driver.root.position.set(-.56,1.83,-.18)
  driver.root.rotation.y=-1.36
  driver.arms.forEach((arm,i)=>arm.rotation.y=i?-1.22:1.22)
  const shadow=ball(car,0x171313,.02,.007,0,3.37,.012,1.01)
  shadow.material=new T.MeshBasicMaterial({color:0x191614})
  return (t,x)=>{
    car.position.x=x
    for(const wheel of wheels)wheel.rotation.z=-x/.57
    const startle=step(t,hit,hit+.1),drop=step(t,hit+.08,hit+.44)
    driver.root.rotation.y=-1.06+2.26*(step(t,hit+.32,hit+.71)-step(t,hit+.94,hit+1.25))
    if(!rider)return
    rider.root.position.set(.69+.39*startle-.14*drop,2.02+.011*sin(21*t)+.09*startle-.73*drop,.25-.21*drop)
    rider.root.rotation.set(-.12-.29*drop,-.02+.29*sin(t*1.5),.041*sin(t*6)-.83*startle-.71*drop)
    rider.smile.visible=t<hit
    rider.mouth.visible=t>=hit
    rider.arms[0].rotation.z=.72
    rider.arms[1].position.y=.05
    rider.arms[1].rotation.z=.82+.41*sin(11*t)-drop*1.95
    for(const {eye} of rider.eyes)eye.scale.y=1-.94*startle
  }
}

const guest={seat:1,swatch:1,look:null}
const agent={seat:0,swatch:0,look:{hat:8,face:3,suit:1}}
export function stage(canvas,killer=agent,victim=guest,live){
  const renderer=live?.renderer ?? new T.WebGLRenderer({antialias:true})
  renderer.setSize(canvas.width,canvas.height,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(21,4/3,.1,90)
  scene.background=new T.Color(0x505b32)
  scene.add(new T.HemisphereLight(0xfff5e8,0xb8a589,.91))
  const sun=new T.DirectionalLight(0xfff5dd,2.74)
  sun.position.set(-10,17,7)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.1,far:65})
  sun.shadow.mapSize.setScalar(live?1024:2048)
  sun.shadow.normalBias=.025
  scene.add(sun)
  ground(scene,live)
  const crowd=bystanders(scene),aimRifle=stakeout(scene,killer),drive=procession(scene,victim)
  scene.traverse(obj=>{if(obj.isMesh&&!obj.receiveShadow&&!obj.material.transparent)obj.castShadow=true})
  live?.prepare(scene)
  const develop=film(canvas,renderer.domElement)
  camera.position.set(0,7.62,22)
  return function draw(t){
    const rush=max(t-4.46,0)**2
    const x=12.5-3.92*t-1.82*rush
    drive(t,x)
    crowd(t,x)
    aimRifle(t)
    const flinch=step(t,hit+.08,hit+.42)-step(t,hit+.42,hit+.86)
    const loss=step(t,4.83,6)
    const pan=x+.33*sin(4*t)+.072*cos(11*t)+.026*sin(28*t)+flinch*1.87+loss*5.8-.49*(step(t,4.14,4.4)-step(t,4.4,4.71))
    const aim=1.51+.193*sin(t*3.2)+.09*cos(9*t)+.053*sin(19*t)-flinch*.83+loss*.68
    camera.lookAt(pan,aim,0)
    camera.rotateZ(.021*sin(t*3)+.005*cos(t*11)+flinch*.054)
    renderer.render(scene,camera)
    develop(t,1.1+flinch*2.1+loss)
  }
}
