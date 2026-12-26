import * as T from 'three'

const navy=0x190f37, lemon=0xffbb05, mango=0xff7a02, white=0xfff9ef, blue=0x1564e7, aqua=0x3fe7ff
const globe=new T.SphereGeometry(1,36,24)
const paints=new Map()
function part(parent,geometry,color,x,y,z) {
  if (!paints.has(color)) paints.set(color,new T.MeshPhongMaterial({
    color, specular:color===navy?0x363455:0x9b8a7a,shininess:54
  }))
  const p=new T.Mesh(geometry,paints.get(color))
  parent.add(p)
  p.position.set(x,y,z)
  return p
}
export function group(parent,x=0,y=0,z=0){
  const p=new T.Group()
  parent.add(p)
  p.position.set(x,y,z)
  return p
}
export function ball(parent,color,x,y,z,w,h=w,d=w){
  const p=part(parent,globe,color,x,y,z)
  p.scale.set(w,h,d)
  return p
}
function hoop(parent,color,x,y,z,r,tube){
  const p=part(parent,new T.TorusGeometry(r,tube,16,56),color,x,y,z)
  p.rotation.x=Math.PI/2
  return p
}
function arc(parent,color,r,pts) {
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
  const m=part(parent,new T.TubeGeometry(curve,20,r,8),color,0,0,0)
  for(const p of [pts[0],pts.at(-1)]) ball(m,color,...p,r)
  return m
}
export function cap(parent) {
  const hat=group(parent)
  ball(hat,blue,0,.08,0,.82,.47,.73)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    arc(hat,0x1861ce,.013,Array.from({length:9},(_,j)=>{
      const u=j*.183
      return [.817*Math.cos(u)*Math.sin(a),.08+.47*Math.sin(u),.728*Math.cos(u)*Math.cos(a)]
    }))
  }
  hoop(hat,aqua,0,0,0,.78,.114).scale.y=.89
  ball(hat,0x2aa6f2,0,-.017,0,.815,.116,.735)
  ball(hat,white,0,.595,0,.202)
  for(let i=0;i<13;i++){
    const a=i*2.4,y=i/6-1,d=Math.sqrt(1-y*y)
    ball(hat,white,.142*Math.cos(a)*d,.595+.142*y,.142*Math.sin(a)*d,.084)
  }
  ball(hat,0x19388e,0,.025,.785,.137,.136,.027)
  ball(hat,white,0,.025,.812,.075,.07,.013)
  return hat
}
export function mochi(parent) {
  const body=group(parent)
  ball(body,lemon,0,0,0,1.04,.97,.94)
  const eyes=[],arms=[],ants=[],gloves=[]
  for(const s of [-1,1]){
    const eye=group(body,s*.378,.026,.799)
    eye.rotation.y=s*.25
    ball(eye,navy,0,0,0,.39,.492,.236)
    ball(eye,white,0,.003,.024,.359,.462,.24)
    const pupil=group(eye,0,0,.251)
    ball(pupil,0x2a1749,0,0,0,.186,.256,.053)
    ball(pupil,0x100d25,0,.035,.018,.167,.204,.047)
    ball(pupil,0xffffff,-.06,.118,.066,.059,.072,.016)
    ball(pupil,0xbbeeff,.072,-.076,.061,.028)
    const brow=ball(body,navy,s*.379,.515,.97,.226,.043,.046)
    eyes.push({eye,pupil,brow})
    ball(body,0xff6341,s*.68,-.306,.645,.15,.077,.056).rotation.y=s*.55
    const arm=group(body,s*.78,-.406,0)
    ball(arm,mango,s*.426,0,0,.516,.139,.149)
    const glove=group(arm,s*.923,0,0)
    ball(glove,lemon,0,0,0,.204,.187,.191)
    ball(glove,lemon,-s*.075,.116,.095,.113,.159,.11).rotation.z=s*.38
    arms.push(arm)
    gloves.push(glove)
    const ant=group(body,s*.52,.67,-.37)
    arc(ant,navy,.036,[[0,0,0],[s*.12,.46,0],[s*.48,.74,.05]])
    ball(ant,lemon,s*.48,.74,.05,.134)
    ants.push(ant)
    ball(body,mango,s*.42,-1.198,-.06,.32,.16,.33)
  }
  const smile=group(body,0,-.489,.85)
  arc(smile,navy,.033,[[-.263,.035,-.05],[-.129,-.05,0],[.065,-.08,0],[.284,.07,-.05]])
  ball(smile,white,.029,-.021,0,.146,.049,.027)
  const mouth=group(body,0,-.556,.797)
  ball(mouth,navy,0,0,0,.17,.195,.073)
  ball(mouth,0xff4d64,0,-.096,.055,.116,.059,.031)
  return {body,eyes,arms,ants,mouth,smile,gloves}
}
export function floatie(scene) {
  const root=group(scene)
  // Two welded chambers and a duck's head. The hand sticks out the far side.
  const tube=group(root)
  for(const i of [-1,1]){
    hoop(tube,0xff4022,0,i*.115,0,.323,.157)
    hoop(tube,0xffdc66,0,i*.115,0,.466,.019)
  }
  ball(tube,0xfff395,0,.277,.31,.065)
  const neck=group(root,0,.14,.31)
  ball(neck,0xffcf0a,0,.07,.015,.307,.289,.281)
  ball(neck,0xffb600,0,.327,-.088,.079,.116,.06).rotation.x=-.65
  const bill=group(neck,0,.009,.269)
  ball(bill,0xff5b08,0,.022,.058,.184,.058,.155)
  const beak=ball(bill,0xef3206,0,-.038,.047,.168,.046,.127)
  const eyes=[]
  for(const s of [-1,1]){
    const eye=group(neck,s*.141,.126,.247)
    ball(eye,navy,0,0,0,.035,.054,.018)
    ball(eye,white,-.007,.021,.014,.011)
    eyes.push(eye)
  }
  return {root,tube,neck,beak,eyes}
}
