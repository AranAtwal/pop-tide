// Review the actual game bundle. No extra renderer or downloaded media.
const {chromium}=require('playwright-core')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const root='output/shotgun/green'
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
      window.pose=(t,shell)=>EmptyHat.pose(target,t,shooter,shell)
    })
    for(const shell of [1,2]){
      if(process.argv.includes('--sheet')){
        const sheet=await p.evaluate(shell=>{
          const times=[.1,.68,1.13,1.7,
            ...(shell===1?[2.21,2.52,2.69,2.98,3.27,3.46,3.81,4.12,4.46,4.95,5.81]:[2.11,2.54,3.1,3.44,3.67,3.88,4.16,4.41,4.72,5.19,5.91])]
          const s=document.createElement('canvas')
          s.width=1200;s.height=1125
          times.forEach((t,i)=>s.getContext('2d').drawImage(pose(t,shell),i%3*400,Math.floor(i/3)*225,400,225))
          return s.toDataURL('image/jpeg',.95).split(',')[1]
        },shell)
        fs.writeFileSync(root+'/shell-'+shell+'.jpg',Buffer.from(sheet,'base64'))
        continue
      }
      for(let i=0;i<180;i++){
        const jpg=await p.evaluate(([i,shell])=>pose(i/30,shell).toDataURL('image/jpeg',.98).split(',')[1],[i,shell])
        fs.writeFileSync(root+'/shot-'+i+'.jpg',Buffer.from(jpg,'base64'))
      }
      execFileSync(tools,['-v','error','-y','-framerate','30','-i',root+'/shot-%d.jpg','-i','assets/shell-'+shell+'.wav',
        '-frames:v','180','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',root+'/shell-'+shell+'.mp4'])
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message.slice(0,310));process.exitCode=1})
