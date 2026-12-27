import * as T from 'three'

const tau=2*Math.PI

function paint(scene,geometry,w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  scene.add(mesh)
  return mesh
}

function wash(g,y,h,...colors){
  const grad=g.createLinearGradient(0,y,0,y+h)
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
  g.fillStyle=grad
  g.fillRect(0,y,g.canvas.width,h)
}

// Two distant districts in the haze. The low valley at -Z frames the action.
function skyline(scene,rand){
  scene.background=new T.Color(0x061328)
  const sky=paint(scene,new T.CylinderGeometry(58,58,88,96,1,true),4096,1024,g=>{
    wash(g,0,580,'#182d26','#355644','#8da68b','#bfceb1','#eff6d5')
    wash(g,580,444,'#d4ebc2','#5c7868','#0b1916')
    for(let i=0;i<700;i++){
      g.fillStyle=rand()<.5?'#1c2d2105':'#f7fff109'
      g.fillRect(rand()*4096,rand()*435,100+rand()*350,rand()*42)
    }
    for(let layer=0;layer<2;layer++){
      for(let x=0;x<4096;){
        const w=12+Math.floor(rand()*22)+layer*10
        const h=24+rand()*82+45*Math.abs(Math.sin((x-2048)/113))-25*layer
        const y=Math.floor(540-h)
        g.fillStyle=layer?'#425c50':'#798f81'
        g.fillRect(x,y,w,700-y)
        g.fillRect(x+w*.2,y-8,w*.6,9)
        if(rand()<.3)g.fillRect(x+w*.5,y-28,1,28)
        g.fillStyle=layer?'#082a4559':'#0b435b59'
        g.fillRect(x,y,w*.32,700-y)
        for(let row=y+4;row<614;row+=6){
          g.fillStyle=rand()<.9?'#e9e5c960':'#14182466'
          for(let col=x+3;col<x+w-3;col+=5)if(rand()<.33)g.fillRect(col,row,3,2)
        }
        x+=w+Math.floor(rand()*6)
      }
      wash(g,380,320,'#d2dfc100','#d5e3c997','#223026')
    }
  })
  sky.position.y=2
}

// Batch static blocks, including the lit windows on both visible tower faces.
function blocks(scene,lit=false){
  const pieces=[]
  function box(color,x,y,z,w,h,d){
    pieces.push({color,x,y,z,w,h,d})
  }
  box.finish=()=>{
    const material=lit?new T.MeshPhongMaterial({specular:0x23434a,shininess:22}):new T.MeshBasicMaterial()
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,pieces.length)
    const m=new T.Matrix4(),c=new T.Color()
    pieces.forEach(({color,x,y,z,w,h,d},i)=>{
      mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z))
      mesh.setColorAt(i,c.setHex(color))
    })
    scene.add(mesh)
  }
  return box
}

function towers(box,rand){
  // Keep the space directly beyond the cast open even on a long lens.
  const sites=[[-16,-12,5,12],[-10,-17,4,7],[-6,-21,3,2],[.2,-23,5,1],
    [7,-20,3,4],[12,-17,5,10],[17,-12,4,5],
    [-14,15,5,9],[-7,19,5,4],[-1,21,4,2],[5,17,5,7],[12,15,5,11]]
  for(const s of [-1,1])for(let i=0;i<6;i++)sites.push([s*(19+rand()*5),i*6-7,4+rand(),1+rand()*10])
  for(const [x,z,w,y] of sites){
    const s=Math.sign(x),edge=x-s*w/2,front=z-Math.sign(z)*w/2
    box(0x21322e,x,y-11,z,w,22,w)
    box(0x57625a,edge,y-11,z,.06,22,w)
    box(0x293c35,x,y+.36,z,w*.73,.72,w*.73)
    box(0x82907c,x,y-.21,z,w+.1,.07,w+.1)
    if(y>5){
      box(0x0c3545,x,y+1.65,z,.13,2.2,.13)
      box(0xff805c,x,y+2.8,z,.13,.14,.13)
      box(0x798572,x+s*w*.37,y-2,front,.07,4,.06)
    }
    const cols=Math.floor(w*2.11),pitch=w/(cols+1)
    for(let row=y-.68;row>-6;row-=.6){
      const pane=()=>rand()<.06?0xa3b3a9:rand()<.43?0x3a4740:0x192321
      box(0x627267,x,row+.254,z,w+.034,.043,w+.034)
      for(let i=1;i<=cols;i++){
        const u=i*pitch-w/2
        box(pane(),x+u,row,front,pitch*.81,.35,.05)
        box(pane(),edge-s*.04,row,z+u,.04,.35,pitch*.81)
      }
    }
  }
}

function deck(scene,rand){
  const floor=paint(scene,new T.PlaneGeometry(22,18),1760,1040,g=>{
    wash(g,0,1040,'#444d45','#747970','#222a27')
    // Thin broken glints in the wet enamel, including pools below the beacons.
    for(let i=0;i<3500;i++){
      const x=rand()*1760,y=rand()*1040
      g.fillStyle=rand()<.5?'#75ffdc11':'#00052113'
      g.fillRect(x,y,rand()*32,1+rand()*2)
    }
    for(let x=0;x<1760;x+=220)for(let y=0;y<1040;y+=160){
      g.fillStyle='#b4d5b345'
      g.fillRect(x+2,y+2,219,159)
      g.fillStyle='#191e1d57'
      g.fillRect(x,y,218,158)
      for(let u of [7,210])for(let v of [7,150])g.fillRect(x+u,y+v,4,4)
    }
    g.strokeStyle='#e6e4ba45'
    g.lineWidth=5
    g.setLineDash([220,18])
    g.beginPath()
    g.ellipse(880,560,383,225,0,0,tau)
    g.stroke()
    for(let s of [-1,1]){
      const x=880+s*528
      const shade=g.createRadialGradient(x,204,3,x,204,210)
      shade.addColorStop(0,'#000617')
      shade.addColorStop(1,'#00061700')
      g.fillStyle=shade
      g.fillRect(x-210,0,420,420)
      for(let i=0;i<170;i++){
        g.fillStyle='#55ffe22b'
        g.fillRect(880+s*337+rand()*64-50,rand()**2*600,rand()*40,2)
      }
    }
    wash(g,0,95,'#02121eee','#02121e00')
  })
  floor.rotation.x=-Math.PI/2
  floor.position.z=2
  floor.material.map.anisotropy=4
}

export function roof(scene){
  let seed=245
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const metal=blocks(scene,true),neon=blocks(scene)
  skyline(scene,rand)
  towers(neon,rand)
  deck(scene,rand)
  metal(0x152c38,0,.17,-6.8,22,.34,.4)
  metal(0x33626b,0,.36,-6.8,22,.06,.46)
  metal(0x152c38,0,.17,10.8,22,.34,.4)
  metal(0x647167,0,.36,10.8,22,.06,.46)
  const rotors=[]
  for(const s of [-1,1]){
    metal(0x152c38,s*10.8,.17,2,.4,.34,18)
    neon(0xe9ebac,s*4.2,.27,-6.58,1.1,.066,.05)
    // Paired heat exchangers with dark louvers and spinning intake rotors.
    const x=s*7.8
    metal(0x0f2434,x,.14,-4.5,3.55,.28,2)
    metal(0x647167,x,.95,-4.5,3.4,1.4,1.8)
    metal(0x38463f,x,1.72,-4.5,3.58,.16,1.96)
    for(let i=0;i<7;i++)metal(0x102030,x+s*.88,.49+i*.15,-3.55,1.23,.09,.14)
    neon(0xffaf60,x+s*.88,1.52,-3.59,.79,.045,.04)
    const rotor=paint(scene,new T.PlaneGeometry(1.24,1.24),128,128,g=>{
      g.translate(64,64)
      g.fillStyle='#061624'
      g.beginPath()
      g.arc(0,0,64,0,tau)
      g.fill()
      g.fillStyle='#26505a'
      for(let i=0;i<6;i++){
        g.rotate(tau/6)
        g.beginPath()
        g.moveTo(0,0)
        g.quadraticCurveTo(38,-22,57,0)
        g.lineTo(53,18)
        g.fill()
      }
      g.fillStyle='#0c2836'
      g.beginPath()
      g.arc(0,0,14,0,tau)
      g.fill()
    })
    rotor.material.alphaTest=.5
    rotor.position.set(x-s*.8,.96,-3.585)
    rotors.push(rotor)
    for(let j=0;j<5;j++)metal(0x132637,x-s*.8,.52+j*.22,-3.55,1.27,.036,.05)
  }
  metal.finish()
  neon.finish()
  return t=>rotors.forEach((rotor,i)=>rotor.rotation.z=t*(i?1.7:-1.4))
}
