// WebGL is optional. Keep one renderer and one actor, even across rematches.
import {WebGLRenderer} from 'three'
import {stage} from './scene.mjs'
import {dress} from './looks.mjs'

const colours=[
  [0xff513d,0xe82039],[0xffbb05,0xff7a02],[0x24e691,0x06b57a],
  [0xff6dba,0xf43582],[0xbb8bff,0x7c41da],[0x45d7ff,0x258bd9]
]
function tint(hero,swatch){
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
function dispose(scene) {
  const resources=new Set()
  scene.traverse(part=>{
    if(!part.isMesh)return
    resources.add(part.geometry)
    resources.add(part.material)
    if(part.material.map)resources.add(part.material.map)
  })
  for(const resource of resources)resource.dispose()
}

let canvas,renderer,previous,render,world,failed=false,lastFrame
export function pose(actor,seconds){
  if(failed)return null
  try {
    if(!renderer){
      canvas=document.createElement('canvas')
      canvas.width=960
      canvas.height=540
      const context=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})
      if(!context){ failed=true; return null }
      renderer=new WebGLRenderer({canvas,context})
      canvas.addEventListener('webglcontextrestored',()=>{lastFrame=undefined})
    }
    if(renderer.getContext().isContextLost())return null
    // Room snapshots replace objects every broadcast. Only the look matters.
    const key=JSON.stringify([actor.seat,actor.team,actor.swatch,actor.look])
    if(previous!==key){
      if(world)dispose(world)
      render=stage(canvas,true,{
        renderer,
        dress:(hero,hat)=>dress(hero,hat,actor),
        prepare(scene,hero){world=scene; tint(hero,actor.swatch)}
      })
      lastFrame=undefined
      previous=key
    }
    // Let the water and empty hat keep bobbing under the four-second result.
    const frame=Math.floor(seconds*30)
    if(lastFrame!==frame){
      render(frame/30,'flex')
      lastFrame=frame
    }
    return canvas
  }catch(error){
    failed=true
    console.warn('Falling back to the drowning still.',error)
    return null
  }
}
