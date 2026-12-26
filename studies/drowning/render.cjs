// Offline shot review. Run from the project root, with the two local
// dependencies described in README.md. No server or game changes required.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const out=path.resolve('output/drowning')
const three=path.join(out,'node_modules/three/build')
const ffmpeg=path.join(out,'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe')
const sheet=process.argv.includes('--sheet'),flex=process.argv.includes('--flex')
const width=sheet?640:1152, height=width*9/16
async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try {
    const p=await browser.newPage({viewport:{width,height}})
    p.on('pageerror',e=>console.error(e.message))
    p.on('console',e=>{if(e.type()==='error')console.error(e.text())})
    const modules={'three.module.js':three,'three.core.js':three,'flex.mjs':__dirname,'scene.mjs':__dirname,'cast.mjs':__dirname,'bay.mjs':__dirname}
    await p.route('**/*',route=>{
      const file=new URL(route.request().url()).pathname.slice(1)
      if(!file)return route.fulfill({contentType:'text/html',body:`<canvas width="${width}" height="${height}"></canvas><script type="importmap">{"imports":{"three":"./three.module.js"}}</script>`})
      if(Object.hasOwn(modules,file))return route.fulfill({path:path.join(modules[file],file),contentType:'text/javascript'})
      return route.abort()
    })
    await p.goto('http://preview.local/')
    await p.evaluate(async flex=>{
      const {stage}=await import('./scene.mjs')
      const canvas=document.querySelector('canvas'),draw=stage(canvas,flex)
      window.capture=(t,cut)=>{
        draw(t,cut)
        return canvas.toDataURL('image/jpeg',.974).split(',')[1]
      }
    },flex)
    const frame=async(t,cut)=>Buffer.from(await p.evaluate(([t,c])=>capture(t,c),[t,cut]),'base64')
    if(sheet){
      const [w,h]=[400,225]
      await p.evaluate(([w,h])=>{
        window.sheet=document.createElement('canvas')
        sheet.width=w*3
        sheet.height=h*5
      },[w,h])
      const times=flex?[.24,.88,1.12,1.38,1.68,1.84,2.48,2.82,3.09,3.24,3.65,3.95,4.35,4.85,5.35]:[.22,1.21,1.75,2.05,2.32,2.65,2.95,3.17,3.47,3.83,4.12,4.58,3.74,4.13,4.58]
      for (const [i,t] of times.entries()){
        await p.evaluate(([i,t,w,h,cut])=>{
          capture(t,cut)
          sheet.getContext('2d').drawImage(document.querySelector('canvas'),i%3*w,Math.floor(i/3)*h,w,h)
        },[i,t,w,h,flex?'flex':i<12?'hat':'bob'])
      }
      fs.writeFileSync(path.join(out,flex?'flex.jpg':'poses.jpg'),Buffer.from(await p.evaluate(()=>sheet.toDataURL('image/jpeg',.94).split(',')[1]),'base64'))
      return
    }
    const fps=30
    for(const cut of flex?['flex']:['hat','bob']){
      const frames=[]
      for(let f=0;f<(flex?6:5)*fps;f++){
        const file=path.join(out,(!flex&&f<3*fps?'common':cut)+'-'+f+'.jpg')
        if(flex||cut==='hat'||f>=3*fps)fs.writeFileSync(file,await frame(f/fps,cut))
        frames.push(file)
        if(!(f%30))console.log(cut,f/fps)
      }
      const encoder=spawn(ffmpeg,['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-', '-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',path.join(out,cut+'-silent.mp4')],{stdio:['pipe','ignore','inherit']})
      const done=once(encoder,'close')
      for(const file of frames)if(!encoder.stdin.write(fs.readFileSync(file)))await once(encoder.stdin,'drain')
      encoder.stdin.end()
      if((await done)[0])throw Error('Encoding failed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
