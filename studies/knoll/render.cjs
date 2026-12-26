const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const {buildSync}=require('../../output/duck-build/node_modules/esbuild')
const {execFileSync}=require('node:child_process')
const reel=process.argv.includes('--reel')
const out=reel?'output/knoll/reel':'output/knoll'
const fps=reel?18:30
const sheet=process.argv.includes('--sheet')
const still=reel && process.argv.includes('--still')
const ffmpeg='output/drowning/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
async function render(){
  fs.mkdirSync(out,{recursive:true})
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage()
    const script=buildSync({entryPoints:[path.join(__dirname,reel?'reel.mjs':'scene.mjs')],globalName:'Knoll',
      alias:{three:path.resolve('output/drowning/node_modules/three/build/three.module.js')},
      format:'iife',write:false,bundle:true,minify:true}).outputFiles[0].text
    page.on('pageerror',e=>console.error(e.message))
    page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,300))})
    const w=sheet?640:1280
    const font=fs.readFileSync('assets/lilita-one-latin-400-normal.woff2').toString('base64')
    await page.setContent(`<style>@font-face{font-family:Pop;src:url('data:font/woff2;base64,${font}')}</style><canvas width="${w}" height="${w*(reel?3/4:9/16)}"></canvas>`)
    await page.addScriptTag({content:script})
    await page.evaluate(async still=>{
      await document.fonts.load('165px Pop')
      window.canvas=document.querySelector('canvas')
      window.draw=still?Knoll.stage(canvas,null,null):Knoll.stage(canvas)
    },still)
    if(still){
      // Leave both player slots empty for the in-game portrait sprites.
      const image=await page.evaluate(()=>{
        draw(57/18)
        return canvas.toDataURL('image/jpeg',.9).split(',')[1]
      })
      fs.writeFileSync('assets/motorcade.jpg',Buffer.from(image,'base64'))
      return
    }
    if(sheet){
      const times=reel?[0,.72,1.55,2,2.39,2.72,3,3.333,3.444,3.56,3.78,4.22,4.72,5.33,5.94]:[0,.61,1.29,1.886,2.263,2.438,2.666,2.811,3.112,3.31,3.62,4.07,4.61,4.959,5.51]
      const jpg=await page.evaluate(list=>{
        const s=document.createElement('canvas')
        const h=400*canvas.height/canvas.width
        s.width=1200;s.height=5*h
        for(const [i,t] of list.entries()){
          draw(t)
          s.getContext('2d').drawImage(canvas,i%3*400,Math.floor(i/3)*h,400,h)
        }
        return s.toDataURL('image/jpeg',.95).split(',')[1]
      },times)
      fs.writeFileSync(out+'/poses.jpg',Buffer.from(jpg,'base64'))
      return
    }
    for(let i=0;i<6*fps;i++){
      const jpg=await page.evaluate(t=>{
        draw(t)
        return canvas.toDataURL('image/jpeg',.97).split(',')[1]
      },i/fps)
      fs.writeFileSync(out+'/frame-'+i+'.jpg',Buffer.from(jpg,'base64'))
    }
    execFileSync(ffmpeg,['-v','error','-y','-framerate',String(fps),'-i',out+'/frame-%d.jpg','-frames:v',String(6*fps),'-c:v','libx264','-pix_fmt','yuv420p','-crf',reel?'19':'16','-movflags','+faststart',out+(reel?'/motorcade.mp4':'/silent.mp4')])
  }finally{await browser.close()}
}
render().catch(error=>{console.error(error.message.slice(0,400));process.exitCode=1})
