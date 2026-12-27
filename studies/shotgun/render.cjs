// Review the actual game bundle. No extra renderer or downloaded media.
const {chromium}=require('playwright-core')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const root='output/shotgun/orbit'
const tools='output/drowning/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
async function main(){
  const browser=await chromium.launch({channel:'chrome'})
  fs.mkdirSync(root,{recursive:true})
  try{
    const p=await browser.newPage()
    await p.addScriptTag({path:'assets/empty-hat.js'})
    await p.evaluate(()=>{
      const shooter={seat:0,swatch:0,look:{hat:1,suit:1,face:1,color:1}}
      const target={seat:1,swatch:1,look:null}
      window.pose=t=>EmptyHat.pose(target,t,shooter,true)
    })
    if(process.argv.includes('--sheet')){
      const sheet=await p.evaluate(()=>{
        const times=[.1,.68,1.13,1.53,1.78,2,2.2,2.45,2.68,3.02,3.36,3.7,4.15,4.55,5.81]
        const s=document.createElement('canvas')
        s.width=1200;s.height=1125
        times.forEach((t,i)=>s.getContext('2d').drawImage(pose(t),i%3*400,Math.floor(i/3)*225,400,225))
        return s.toDataURL('image/jpeg',.95).split(',')[1]
      })
      fs.writeFileSync(root+'/shell-1.jpg',Buffer.from(sheet,'base64'))
      return
    }
    for(let i=0;i<180;i++){
      const jpg=await p.evaluate(i=>pose(i/30).toDataURL('image/jpeg',.98).split(',')[1],i)
      fs.writeFileSync(root+'/shot-'+i+'.jpg',Buffer.from(jpg,'base64'))
    }
    execFileSync(tools,['-v','error','-y','-framerate','30','-i',root+'/shot-%d.jpg','-i','assets/shell-1.wav',
      '-frames:v','180','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',root+'/shell-1.mp4'])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message.slice(0,310));process.exitCode=1})
