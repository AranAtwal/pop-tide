// Indices match night.styles. A zero hat keeps the original seat's headgear.
import * as T from 'three'
import {ball,group} from './cast.mjs'

const navy=0x211937, gold=0xffbe22, red=0xf31c46, ice=0x75edff, white=0xfffaff
const swatches=[0xf14232,0xffc41c,0x28ec86,0xff5caa,0xb071ff,0x26cbff]
const sides=[-1,1]

function mesh(parent,geometry,color,x,y,z){
  const part=new T.Mesh(geometry,new T.MeshPhongMaterial({color,shininess:42}))
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function ring(parent,color,r,width,y){
  const band=mesh(parent,new T.TorusGeometry(r,width,10,40),color,0,y,0)
  band.rotation.x=Math.PI/2
  band.scale.y=.92
  return band
}

function headgear(hat,id,accent,ribbon){
  if(id===2)return // Mochi's knitted blue cap
  hat.clear()
  if(id===1 || id===6){
    const band=ring(hat,id===1?ribbon:white,.804,.11,-.052)
    band.scale.z=1.24
    if(id===1){
      for(const s of sides)ball(hat,ribbon,-1.023,.017+s*.108,.045,.316,.09,.071).rotation.z=-s*.42
      ball(hat,ribbon,-.81,0,.163,.161)
    }else ball(hat,red,0,-.052,.844,.118,.117,.035)
    // A flat band needs less draft than the taller hats.
    return time=>{if(time>=4.39)hat.position.y+=.138}
  }else if(id===3){
    for(const s of sides){
      ball(hat,0x74f529,s*.222,.404,0,.189,.359,.12).rotation.z=-s*.86
      ball(hat,0x159856,s*.17,.36,.108,.02,.23,.02).rotation.z=-s*.86
    }
    ball(hat,0x129d4f,0,.154,0,.047,.188,.046)
  }else if(id===4){
    for(const s of sides)ball(hat,ribbon,s*.317,.33,.079,.36,.289,.183).rotation.z=s*.43
    ball(hat,gold,0,.274,.185,.168)
  }else if(id===5){
    for(const i of [-1,0,1]){
      ball(hat,accent,i*.415,.297-.128*i*i,0,.233,.471,.205).rotation.z=-i*.53
    }
  }else if(id===7){
    mesh(hat,new T.CylinderGeometry(.815,.73,.29,32),gold,0,.098,0)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4, x=.758*Math.sin(a), z=.758*Math.cos(a)
      const h=i%2?.36:.489
      const point=mesh(hat,new T.ConeGeometry(.32,h,4),gold,x,.194+h/2,z)
      point.rotation.y=a
      ball(hat,0xffe362,x,.194+h,z,.078)
    }
    ring(hat,0xf98c1c,.756,.067,-.021)
    mesh(hat,new T.OctahedronGeometry(.166),accent,0,.129,.82)
  }else if(id===8){
    ball(hat,navy,0,-.029,0,.955,.092,.825)
    mesh(hat,new T.CylinderGeometry(.644,.588,.793,36),navy,0,.346,0)
    mesh(hat,new T.CylinderGeometry(.624,.608,.139,36),accent,0,.153,0)
    ball(hat,gold,-.32,.153,.548,.088)
  }else if(id===9){
    ball(hat,navy,0,.11,0,.82,.489,.713)
    for(const s of sides){
      ball(hat,navy,s*.574,.18,.391,.607,.254,.172).rotation.z=s*.31
      ball(hat,gold,s*.648,.356,.513,.511,.042,.044).rotation.z=s*.37
      ball(hat,navy,s*.615,.12,.463,.525,.193,.107).rotation.z=s*.31
    }
    ball(hat,ribbon,-.716,.51,.105,.125,.401,.104).rotation.z=.91
    ball(hat,white,0,.294,.71,.181,.153,.047)
    for(const s of sides)ball(hat,navy,s*.066,.296,.756,.046)
    ball(hat,white,0,.164,.717,.105,.074,.039)
  }else{
    // Bare head. One last air bubble surfaces in place of a borrowed hat.
    const bubble=mesh(hat,new T.SphereGeometry(.51,24,16),ice,0,.224,0)
    Object.assign(bubble.material,{transparent:true,opacity:.57,depthWrite:false})
    ball(hat,white,-.219,.483,.38,.11,.06,.031).rotation.z=.53
    ball(hat,white,-.316,.365,.386,.041)
    return time=>{hat.visible=time>=4.39}
  }
}

function facewear(body,id){
  if(!id)return
  if(id===3){
    for(const s of sides){
      ball(body,0x4f2139,s*.233,-.311,1.094,.268,.077,.093).rotation.z=-s*.22
      ball(body,0x4f2139,s*.483,-.331,1.083,.124,.059,.072).rotation.z=s*.69
    }
    ball(body,0xff9649,0,-.253,1.164,.105,.091,.083)
    return
  }
  // Keep the pupils readable behind the shades during both stopper pops.
  const mask=id===4
  ball(body,navy,0,.081,1.143,.135,mask?.105:.043,.045)
  for(const s of sides){
    const frame=group(body,s*.397,.039,1.123)
    frame.rotation.y=s*.216
    mesh(frame,new T.TorusGeometry(.367,mask?.079:.036,10,36),navy,0,0,0).scale.y=1.064
    if(mask){
      ball(frame,navy,s*.31,.255,0,.229,.088,.076).rotation.z=s*.82
    }else{
      const lens=mesh(frame,new T.CircleGeometry(.355,32),id===1?0x111235:ice,0,0,.018)
      lens.scale.y=1.069
      Object.assign(lens.material,{transparent:true,opacity:id===1?.56:.15,depthWrite:false})
      ball(frame,ice,-.197,.184,.038,.122,.02,.012).rotation.z=.77
      if(id===1)ball(frame,navy,0,.364,0,.459,.057,.048)
    }
    ball(frame,navy,s*.399,.071,-.23,.042,.041,.272)
  }
}

// Most of the outfit is underwater. Keep the collar and shoulder details visible.
function costume(body,id,accent){
  if(id===1){
    for(const s of sides){
      ball(body,navy,s*.645,-.589,.428,.377,.151,.207).rotation.z=s*.625
      ball(body,white,s*.358,-.681,.667,.271,.062,.067).rotation.z=s*.295
      ball(body,red,s*.126,-.733,.78,.135,.087,.065).rotation.z=s*.29
    }
    ball(body,gold,0,-.733,.819,.065)
  }else if(id===2){
    for(const s of sides)ball(body,accent,s*.779,-.33,-.474,.449,.34,.198)
    ring(body,red,.681,.084,-.708)
    mesh(body,new T.OctahedronGeometry(.15),gold,0,-.759,.71)
  }else if(id===3){
    ball(body,gold,-.907,.045,-.39,.218,.538,.221)
    ball(body,navy,-.907,.51,-.39,.106,.132,.105)
    ring(body,navy,.686,.085,-.712)
    ball(body,0x3764a3,0,-.766,.715,.158,.148,.071)
    ball(body,gold,0,-.766,.786,.089,.086,.026)
  }else if(id===4){
    mesh(body,new T.TorusGeometry(1.005,.067,10,48),white,0,0,.14)
    for(const s of sides){
      ball(body,white,s*1.01,0,.06,.155,.293,.255)
      ball(body,accent,s*1.028,0,.268,.097,.209,.055)
    }
    ring(body,white,.75,.119,-.675)
  }
}

export function dress(hero,hat,{seat,look,team,swatch}){
  const id=look?.hat || seat+1
  const accent=swatches[swatch]
  if(id>=7 && id<=9)for(const ant of hero.ants)ant.visible=false
  facewear(hero.body,look?.face)
  costume(hero.body,look?.suit,accent)
  return headgear(hat,id,accent,team==null?red:accent)
}

const colours=[
  [0xff513d,0xe82039],[0xffbb05,0xff7a02],[0x24e691,0x06b57a],
  [0xff6dba,0xf43582],[0xbb8bff,0x7c41da],[0x45d7ff,0x258bd9]
]
export function tint(hero,swatch){
  if(swatch===1)return
  const [body,arm]=colours[swatch]
  const replacement=new Map([[0xffbb05,body],[0xff7a02,arm],[0xff9304,arm],[0xff8b00,arm],[0xffa100,body]])
  // The rubber ducks share their original paint with the hero.
  const paints=new Map()
  hero.body.traverse(part=>{
    const key=part.material?.color?.getHex()
    if(!replacement.has(key))return
    if(!paints.has(key)){
      const paint=part.material.clone()
      paint.color.setHex(replacement.get(key))
      paints.set(key,paint)
    }
    part.material=paints.get(key)
  })
}
