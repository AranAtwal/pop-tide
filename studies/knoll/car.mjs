import * as T from 'three'

// Model space is the road plane, nose to -X. The cast sits at the root.
export function convertible(parent,vintage=false) {
  const root=new T.Group(), wheels=[]
  parent.add(root)
  const finish=(color,shine=0x707070)=>new T.MeshPhongMaterial({
    color,specular:shine,shininess:49
  })
  const paint=finish(vintage?0x111b2a:0x00c9bb,0xe3ffff), shade=finish(vintage?0x251e20:0x006a83)
  const chrome=finish(0xc2e9f6,0xffffff), ink=finish(0x161831,0x26263b)
  const ivory=finish(0xfff2cb), red=finish(0xff2747), gold=finish(0xffaa15)
  const light=new T.MeshBasicMaterial({color:0xfffbd6})
  const glass=new T.MeshPhongMaterial({color:0x86efff,transparent:true,opacity:.42,
    shininess:82,depthWrite:false,side:T.DoubleSide})
  const sphere=new T.SphereGeometry(1,24,14)
  function mesh(group,geometry,paint,x,y,z){
    const part=new T.Mesh(geometry,paint)
    part.position.set(x,y,z)
    group.add(part)
    return part
  }
  function bulb(group,mat,x,y,z,w,h,d){
    const part=mesh(group,sphere,mat,x,y,z)
    part.scale.set(w,h,d)
    return part
  }
  function panel(shape,mat,depth,bevel,z=0){
    const geometry=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:3,curveSegments:10})
    return mesh(root,geometry,mat,0,0,z-depth/2)
  }
  function trim(mat,r,...points){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    mesh(root,new T.TubeGeometry(curve,points.length*4,r,8,false),mat,0,0,0)
  }

  // One continuous rolled body with real wheel arches cut into its silhouette.
  const body=new T.Shape()
  body.moveTo(-3.17,.58)
  body.lineTo(-2.78,.58)
  for(const x of [-2.07,2.07]){
    body.absarc(x,.58,.71,Math.PI,0,true)
    if(x<0)body.lineTo(1.36,.58)
  }
  body.lineTo(3.17,.58)
  body.quadraticCurveTo(3.36,.89,3.15,1.31)
  body.lineTo(1.77,1.35)
  body.lineTo(-1.01,1.35)
  body.lineTo(-3.04,1.31)
  body.quadraticCurveTo(-3.4,1.23,-3.17,.58)
  panel(body,paint,1.74,.08)
  bulb(root,ink,0,.52,0,3.1,.18,.67)
  bulb(root,shade,.26,1.43,0,1.53,.07,.85)
  const seat=bulb(root,vintage?shade:ivory,1.36,1.51,0,.238,.429,.799)
  seat.rotation.z=-.18
  bulb(root,paint,-2.13,1.383,0,1.04,.093,.784)
  bulb(root,chrome,-2.21,1.467,0,.89,.04,.045)

  // Curved grille with an ivory pinstripe and a pair of chrome bumpers.
  bulb(root,ink,-3.29,.972,0,.082,.271,.804)
  for(let j=-1;j<=1;j++)
    bulb(root,chrome,-3.36,.96+j*.111,0,.021,.019,.69)
  for(const s of [-1,1]){
    bulb(root,chrome,s*3.218,.596,0,.232,.14,1.017)
    bulb(root,light,s*3.244,.659,0,.209,.042,.9)
  }
  const star=new T.Shape()
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5,r=j%2?.098:.208
    star[j?'lineTo':'moveTo'](Math.sin(a)*r+0.033,Math.cos(a)*r+.974)
  }
  star.closePath()
  for(const s of [-1,1]){
    // The side spear rises over the tail fin, with the door badge centred below.
    const fin=new T.Shape()
    fin.moveTo(1.7,1.32)
    fin.quadraticCurveTo(2.65,1.42,3.355,vintage?1.42:1.828)
    fin.lineTo(3.147,1.147)
    fin.lineTo(1.7,1.32)
    panel(fin,paint,.133,.047,s*.827)
    trim(chrome,.034,[-3.17,1.324,s*.913],[-1.14,1.38,s*.937],
      [1.64,1.38,s*.941],[2.6,vintage?1.425:1.555,s*.935],[3.38,vintage?1.46:1.86,s*.905])
    bulb(root,red,3.242,vintage?1.09:1.393,s*.831,.127,.345,.147).rotation.z=-.26
    bulb(root,chrome,-3.21,1.174,s*.707,.174,.259,.246)
    bulb(root,light,-3.342,1.182,s*.707,.072,.19,.181)
    bulb(root,ivory,-.043,.589,s*.948,1.318,.033,.03)
    bulb(root,chrome,.924,1.205,s*.956,.196,.042,.046)
    if(vintage){
      bulb(root,chrome,-.38,1.205,s*.956,.196,.042,.046)
    }else{
      bulb(root,gold,.033,.974,s*.951,.253,.253,.041)
      bulb(root,shade,.033,.974,s*.982,.229,.229,.032)
      panel(star,ivory,.015,.012,s*1.015)
    }

    // Split screen, low enough that the hero can wave over it.
    trim(chrome,.038,[-1.258,1.39,s*.833],[-.94,2.036,s*.772],[-.905,2.07,s*.742])
    bulb(root,chrome,-1.111,1.566,s*.987,.145,.098,.104)
  }
  trim(chrome,.036,[-.905,2.07,-.75],[-.98,2.102,0],[-.905,2.07,.75])
  const windscreen=mesh(root,new T.PlaneGeometry(1.57,.75),glass,-1.091,1.746,0)
  windscreen.rotation.order='ZXY'
  windscreen.rotation.set(0,Math.PI/2,-.448)
  trim(chrome,.021,[-1.296,1.41,0],[-.98,2.102,0])

  const tyre=new T.CylinderGeometry(.569,.569,.312,44)
  const whitewall=new T.TorusGeometry(.399,.088,10,44)
  for(const x of [-2.07,2.07])for(const s of [-1,1]){
    const wheel=new T.Group()
    root.add(wheel)
    wheels.push(wheel)
    wheel.position.set(x,.57,s*.841)
    mesh(wheel,tyre,ink,0,0,0).rotation.x=Math.PI/2
    mesh(wheel,whitewall,ivory,0,0,s*.11)
    bulb(wheel,chrome,0,0,s*.163,.308,.308,.092)
    bulb(wheel,shade,0,0,s*.225,.182,.182,.044)
    bulb(wheel,chrome,0,0,s*.258,.095,.095,.039)
    for(const k of [0,1,2]){
      const a=k*2*Math.PI/3
      bulb(wheel,ink,.231*Math.cos(a),.231*Math.sin(a),s*.225,.035,.035,.011)
    }
  }
  return {root,wheels}
}
