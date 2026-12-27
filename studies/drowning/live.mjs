// Share a single optional WebGL context across scenes and rematches.
import {WebGLRenderer} from 'three'
import {stage} from './scene.mjs'
import {stage as rooftop} from '../shotgun/action.mjs'
import {stage as motorcade} from '../knoll/reel.mjs'
import {dress,tint} from './looks.mjs'

function dispose(scene) {
  const resources=new Set()
  scene.traverse(part=>{
    if(part.shadow)resources.add(part.shadow)
    if(part.isInstancedMesh)resources.add(part)
    if(!part.isMesh)return
    resources.add(part.geometry)
    resources.add(part.material)
    if(part.material.map)resources.add(part.material.map)
  })
  for(const resource of resources)resource.dispose()
}

let canvas,renderer,previous,render,world,output,lastFrame
const failed=new Set()
const appearance=p=>[p.seat,p.team,p.swatch,p.look]
export function pose(actor,seconds,shooter,shotgun=false){
  const scene=shotgun?'shotgun':shooter?'motorcade':'drowning'
  if(failed.has(scene))return null
  try {
    if(!renderer){
      canvas=document.createElement('canvas')
      canvas.width=960
      canvas.height=540
      const context=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})
      if(!context){ failed.add(scene); return null }
      renderer=new WebGLRenderer({canvas,context})
      canvas.addEventListener('webglcontextrestored',()=>{lastFrame=undefined})
    }
    if(renderer.getContext().isContextLost())return null
    // Room snapshots replace objects every broadcast. Only the look matters.
    const key=JSON.stringify([scene,appearance(actor),shooter && appearance(shooter)])
    if(previous!==key){
      if(world)dispose(world)
      world=previous=null
      if(scene==='motorcade'){
        output=document.createElement('canvas')
        output.width=640
        output.height=480
        render=motorcade(output,shooter,actor,{renderer,prepare(scene){world=scene}})
      }else{
        renderer.shadowMap.enabled=false
        renderer.setSize(960,540,false)
        output=canvas
        render=shotgun?rooftop(renderer,shooter,actor,s=>{world=s}):stage(canvas,true,{
          renderer,
          dress:(hero,hat)=>dress(hero,hat,actor),
          prepare(scene,hero){world=scene; tint(hero,actor.swatch)}
        })
      }
      lastFrame=undefined
      previous=key
    }
    // Let the water and empty hat keep bobbing under the four-second result.
    // The motorcade ends on a freeze frame under the result.
    const fps=scene==='motorcade'?18:30
    let frame=Math.floor(seconds*fps)
    if(scene==='motorcade'){
      frame=Math.min(107,frame)
      // Recover a missed one-frame flash between adjacent room snapshots.
      // A larger seek (including reconnect) should show the current pose.
      if(frame===61 && lastFrame>=58 && lastFrame<60)frame=60
    }
    if(lastFrame!==frame){
      render(frame/fps,'flex')
      lastFrame=frame
    }
    return output
  }catch(error){
    failed.add(scene)
    console.warn('Falling back to the '+scene+' still.',error)
    return null
  }
}
