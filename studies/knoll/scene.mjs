import * as T from 'three'
import {group,ball,mochi,cap} from '../drowning/cast.mjs'
import {tint,dress} from '../drowning/looks.mjs'
import {convertible} from './car.mjs'
import {backdrop} from './sky.mjs'
import {box,rifle,photographer,hill} from './props.mjs'

const {sin,cos,PI,max,min}=Math
const clamp=x=>min(1,max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,u)=>a+(b-a)*u
const palette=[0xff3068,0xffbc00,0x24dc96,0xff764a,0x9163ee,0x339fea]
function actor(parent,player){
  const root=group(parent)
  const hero=mochi(root),hat=cap(root)
  dress(hero,hat,player)
  tint(hero,player.swatch)
  hat.position.y=.77
  return {...hero,root,hat}
}
function parade(scene){
  const road=group(scene)
  box(road,0x534e6c,0,-.14,0,100,.26,10)
  for(let i=-15;i<=15;i++){
    box(road,0xffef85,i*2.4,.009,1.86,1.52,.018,.12)
    box(road,i%2?0xff4370:0xffede6,1.2*i,.103,-2.46,1.2,.206,.48)
  }
  box(road,0xffc6ac,0,.065,-3.72,60,.23,2.19)
  const audience=[]
  for(let i=0;i<55;i++){
    const fan=group(road,((i*17)%55-27)*.52,0,-2.96-(i%2)*.84)
    ball(fan,palette[(i*5)%6],0,0,0,.395,.41,.38)
    for(const s of [-1,1]){
      ball(fan,0xffffff,s*.143,.04,.328,.132,.16,.066)
      ball(fan,0x21143a,s*.127,.067,.377,.071,.098,.03)
      ball(fan,palette[(i*5)%6],s*.377,.255,.058,.092,.128,.084)
    }
    ball(fan,0x3c123a,0,-.175,.358,.082,.07,.022)
    if(i%4===0){
      box(fan,0xfed581,.422,.72,.046,.031,1.1,.031)
      box(fan,i%8?0xff2280:0x507bfa,.637,1.113,.035,.47,.324,.025)
      ball(fan,0xffef42,.637,1.113,.065,.091,.093,.02)
    }
    ball(fan,palette[(i*5)%6],0,-.435,0,.285,.31,.222)
    audience.push(fan)
  }
  const paper=[]
  for(let i=0;i<155;i++){
    const p=box(road,palette[i%6],9*sin(i*784.42),0,2.8*cos(i*19.64)-1,.093,.188,.024)
    paper.push(p)
  }
  return (t,shock)=>{
    for(const [i,fan] of audience.entries()){
      fan.position.y=.744+.48*(i%2)+.22*(1+sin(i*79+t*12))+.17*shock
      fan.rotation.z=.14*sin(t*7+i)
    }
    for(const [i,p] of paper.entries()){
      p.position.y=5.8-((i*.713+t*1.55)%5.74)
      p.rotation.set(t*7+i,t*4+.3*i,i+t*7)
      p.scale.set(.093,.188,.024).multiplyScalar(1-.57*shock)
    }
  }
}

function headline(g,t){
  if(t<=0)return
  g.save()
  const u=clamp(t/.217)
  const scale=1-(1-u)**3+.11*sin(u*PI)
  g.translate(800,799)
  g.rotate(-.037)
  g.scale(scale,scale)
  g.transform(1,0,-.145,1,0,0)
  g.textAlign='center'
  g.lineJoin='round'
  g.font='165px Pop, sans-serif'
  const text='SECOND  SHOOTER?!'
  for(const [ink,depth,width] of [['#150f38',29,40],['#772080',21,25],['#2d093a',4,27],['#fff8bc',0,10]]){
    g.strokeStyle=ink
    g.lineWidth=width
    g.strokeText(text,0,depth,1400)
  }
  const fill=g.createLinearGradient(0,-117,0,3)
  for(const [u,color] of [[0,'#ffffff'],[.32,'#fff176'],[.57,'#ffa124'],[.59,'#ff661e'],[1,'#fff49a']])fill.addColorStop(u,color)
  g.fillStyle=fill
  g.fillText(text,0,0,1400)
  g.restore()
}

// A preview cast. Both slots accept the same seat, swatch and look fields as The Empty Hat.
const guest={seat:1,swatch:1,look:null}
const agent={seat:0,swatch:0,look:{hat:8,face:3,suit:1}}
export function stage(canvas,killer=agent,victim=guest){
  const view=document.createElement('canvas')
  view.width=canvas.width;view.height=canvas.height
  const renderer=new T.WebGLRenderer({canvas:view,antialias:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,16/9,.1,90)
  const g=canvas.getContext('2d')
  g.scale(canvas.width/1600,canvas.height/900)
  const sky=backdrop(scene)
  // Leave room for a little parallax without repeating the painted sun.
  scene.add(new T.HemisphereLight(0xfff9ee,0xc3afff,1.54))
  for(const [color,power,x,y,z] of [[0xffedcd,2.02,-4,7,5],[0xff9dcb,2.49,3,3,-3],[0x6aeaff,1.39,-5,1,-3]]){
    const light=new T.DirectionalLight(color,power)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const street=group(scene),park=group(scene)
  const updateParade=parade(street)
  const {root:car,wheels}=convertible(street)
  const shadow=ball(car,0x2d274d,.15,.014,0,3.49,.02,1.14)
  shadow.material=new T.MeshBasicMaterial({color:0x23213a})
  const rider=actor(car,victim)
  rider.root.scale.setScalar(.813)
  const shooter=actor(park,killer)
  const {gun,burst}=rifle(shooter.root)
  // Place the hands on the moving rifle and solve each arm from its shoulder.
  const holds=shooter.arms.map((arm,i)=>{
    const glove=shooter.gloves[i]
    shooter.root.add(glove)
    const start=new T.Vector3(i?.815:-.815,-.32,.18)
    const grip=new T.Vector3(i?.21:-1.01,-.049,.205)
    const axis=new T.Vector3(i?1:-1,0,0)
    arm.position.copy(start)
    arm.children[0].position.x=axis.x*.5
    return ()=>{
      const end=grip.clone().applyEuler(gun.rotation).add(gun.position)
      glove.position.copy(end)
      const delta=end.sub(start)
      arm.scale.x=delta.length()
      arm.quaternion.setFromUnitVectors(axis,delta.normalize())
    }
  })
  const boots=shooter.body.children.filter(obj=>obj.position.y< -1)
  const star=group(car)
  for(let k=0;k<15;k++){
    const angle=k*PI*2/15
    const ray=box(star,k%2?0xff4126:0xffd500,1.05*cos(angle),1.05*sin(angle),0,k%2?.413:.747,.078,.037)
    ray.rotation.z=angle
  }
  const offset=8.3
  hill(park,0)
  hill(park,offset)
  const {duck,camera:flashbox}=photographer(park)
  const glint=group(gun,-1.182,.437,.123)
  for(let i=0;i<4;i++)ball(glint,0xffffff,0,0,0,.024,i%2?.131:.326,.019).rotation.z=i*PI/4
  return function draw(t){
    const step=(a,b)=>ease((t-a)/(b-a))
    const beat=(a,b,c)=>step(a,b)*(1-step(b,c))
    const fire=2.216,hit=2.577
    const carShot=t<1.4 || (t>=2.49 && t<3.27)
    street.visible=carShot
    park.visible=!carShot
    if(carShot){
      const impact=step(hit,hit+.102)
      star.position.set(.615,2.117,-.316)
      star.scale.setScalar(beat(hit-.02,hit+.087,hit+.252))
      const fall=step(hit+.13,hit+.49)
      const bounce=beat(hit,hit+.106,hit+.25)
      const x=4.4-3.06*t
      sky.repeat.x=.885
      sky.offset.x=.114-.034*t
      car.position.set(x,.04*sin(11*t)-.083*bounce,0)
      for(const wheel of wheels)wheel.rotation.z=-x/.57
      updateParade(t,impact)
      const a=rider
      a.root.position.set(.643-.28*impact,2.046+.055*sin(6*t)+.207*bounce-1.837*fall,0)
      a.root.rotation.set(-.11-.28*bounce,-.167+.31*sin(4*t),.054*sin(6*t)+.711*impact)
      a.arms[0].rotation.z=-.106-.23*sin(6*t)-1.011*impact
      a.arms[1].position.set(.87,.088,.173)
      a.arms[1].rotation.z=1.017+.443*sin(t*15)+.33*impact
      a.arms[1].scale.x=1.15
      a.gloves[1].scale.set(1.07,1.2,1.18)
      const up=max(0,t-hit)
      a.hat.position.set(3.004*up,.77+9*up-2.35*up*up+.226*fall,.2*impact)
      a.hat.rotation.z=up*8
      a.smile.visible=t<hit
      a.mouth.visible=!a.smile.visible
      for(const {pupil,eye,brow} of a.eyes){
        eye.scale.y=1-.95*beat(.675,.739,.813)
        pupil.position.x=.09*sin(t*4)+.1*impact
        pupil.scale.setScalar(1-.61*impact)
        brow.position.y=.53+.137*impact
      }
      const push=step(.04,1.51)
      const reverse=t>hit-.1
      camera.position.set(x+mix(-3.57,-.67,push),reverse?2.38:mix(2.43,2.7,push),reverse?5.97:mix(9.51,5.28,push))
      camera.lookAt(x+mix(-.1,.494,push),reverse?2.27:mix(1.59,2.185,push),0)
      camera.rotateZ(-.025+.051*bounce)
    }else{
      const aim=step(1.41,1.78),recoil=step(fire,fire+.176)
      const flight=clamp((t-3.27)/.762)
      const pan=step(3.71,4.58),pop=step(4.36,4.67)
      sky.repeat.x=.845
      sky.offset.x=.018+.132*pan
      const s=shooter
      s.root.position.set(.632+.725*recoil+2.673*flight,.105+1.343*aim+.604*recoil+3.774*flight-8.3*flight*flight,-.28-flight)
      s.root.rotation.set(-.092-.19*recoil,-.62,.044+.19*recoil-6.66*flight)
      for(const boot of boots){
        boot.position.y=-1.037-.07*recoil
        boot.position.x=Math.sign(boot.position.x)*(.42+.26*recoil)
        boot.rotation.z=Math.sign(boot.position.x)*.51*recoil
      }
      s.smile.visible=t<fire
      s.mouth.visible=!s.smile.visible
      for(const [i,{eye,pupil,brow}] of s.eyes.entries()){
        eye.scale.y=i===0?1-.79*aim*(1-recoil):1
        pupil.position.x=-.073
        pupil.scale.setScalar(1-.4*recoil)
        brow.rotation.z=(i?1:-1)*(.32-.71*recoil)
      }
      gun.rotation.z=.066-.419*recoil+.771*clamp(flight*3)
      gun.position.set(-.24,-.55-.319*recoil-.18*clamp(flight*3),1.31)
      gun.rotation.y=.187
      burst.scale.setScalar(beat(fire-.015,fire+.041,fire+.143))
      glint.scale.setScalar(beat(1.82,2.006,2.15))
      for(const hold of holds)hold()
      const click=step(4.714,4.966)*(1-step(5.07,5.32))
      duck.position.set(offset,-.146+1.876*pop+.103*beat(4.536,4.68,4.85)-.101*click,-.34)
      duck.rotation.set(0,-.37+.493*pop-.123*click,-.086+.144*click)
      flashbox.position.set(.398-.318*click,-.734+.792*click,.732)
      flashbox.rotation.z=.064*(1-click)-.121*step(5.18,5.42)
      const tight=step(1.45,2.26)
      const pull=step(3.27,3.82)
      const zoom=step(4.52,4.975)
      const centre=mix(-.574+1.254*pull,offset,pan)
      camera.position.set(centre-.954*(1-pan),1.889+.44*pull, mix(7.044-1.387*tight+1.024*recoil+4.338*pull,6.79-1.18*zoom,pan))
      camera.lookAt(centre,mix(1.29+.297*tight+.267*recoil+.124*pull,1.694,pan),0)
      camera.rotateZ(-.064*sin(PI*pan))
    }
    renderer.render(scene,camera)
    g.drawImage(view,0,0,1600,900)
    const flash=.248*beat(2.206,2.249,2.316)+.95*beat(4.981,5.042,5.235)
    if(flash>0){
      g.fillStyle='rgba(255,251,217,'+flash+')'
      g.fillRect(0,0,1600,900)
    }
    headline(g,t-5.226)
  }
}
