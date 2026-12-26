// WebGL is optional. Keep one renderer and one actor, even across rematches.
import {WebGLRenderer} from 'three'
import {stage} from './scene.mjs'
import {dress,tint} from './looks.mjs'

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
