// Staged low-health targets, actual local controls and cinema clocks.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const url=pathToFileURL('output/night-shift/index.html').href
async function shot(p,shell,mode){
  const duel=shell===2
  await p.evaluate(duel=>{
    const count=duel?2:3
    start({count,humans:count,map:2,seed:32,time:35,
      looks:[{color:3,hat:8,face:1,suit:1},{color:4,hat:7,face:0,suit:2}],
      ...(duel?{teamCount:2,teams:[0,1]}:{})})
    game.mask.fill(0)
    game.mask.fill(1,400*game.width)
    s.players.forEach((p,i)=>Object.assign(p,{x:400+300*i,y:400,ground:true,hp:i===1?10:100}))
  },duel)
  const box=await p.locator('main>canvas').boundingBox()
  const click=(x,y)=>p.mouse.click(box.x+box.width*x/1600,box.y+box.height*y/900)
  await p.keyboard.press('5')
  if(duel)await click(400,136)
  else await click(700,380)
  await p.waitForFunction(()=>s.phase==='aim' && s.secondShell)
  assert.deepEqual(await p.evaluate(()=>[s.scene,s.deaths.length]),[null,duel?0:1])
  if(duel)await click(700,380)
  else await p.keyboard.press('p')
  await p.waitForFunction(n=>s.scene?.shotgunShell===n && !$('shotgun-sound').paused,shell)
  const state=await p.evaluate(()=>[s.scene.duration,s.scene.victims[0].attacker,
    s.scene.victims[0].seat,$('strike').paused,$('drowning-sound').paused,$('skip-scene').hidden])
  assert.deepEqual(state,[duel?10:6,0,1,true,true,false])
  if(!duel && mode==='live'){
    await p.click('#menu')
    await p.waitForFunction(()=>$('shotgun-sound').paused)
    await p.click('#close')
    await p.waitForFunction(()=>!$('shotgun-sound').paused)
  }
  await p.waitForFunction(t=>s.scene.elapsed>=t,mode==='live'?(duel?3.33:2.25):.6)
  await p.screenshot({path:'output/shotgun/'+mode+'-'+shell+'.jpg',quality:95})
  const [times,view]=await p.evaluate(n=>[
    new Set(poses.filter(a=>a[0]===n).map(a=>a[1])).size,poses.at(-1)],shell)
  assert.equal(view[0],shell)
  assert.equal(view.pop(),true)
  assert.equal(view[2],mode==='fallback'?0:960)
  assert.deepEqual(view.slice(3),duel?[0,5,8,7]:[2,3,8,7])
  if(mode==='still')assert.equal(times,1)
  if(mode==='live')assert(times>10)
  if(mode==='live' && duel){
    await p.waitForFunction(()=>s.scene.elapsed>6 && $('shotgun-sound').paused && !$('strike').paused)
    await p.waitForFunction(()=>!s.scene && panel.open && s.over)
    assert.equal(await p.evaluate(()=>s.over),'Team A wins!')
  }else{
    if(duel)await p.click('#skip-scene')
    else await p.keyboard.press('Space')
    await p.waitForFunction(()=>!s.scene && $('shotgun-sound').paused && $('strike').paused)
    if(!duel)assert(await p.evaluate(()=>s.turn===2 && s.stamina===Tide.maxStamina && s.clock>33))
  }
}
// Rejoining at an impact must produce the same picture as playing
// through it. Check the grade on the pixels and its isolation from water.
async function checkGrade(p){
  const result=await p.evaluate(()=>{
    const victim={seat:1,swatch:1},shooter={seat:0,swatch:0}
    const sample=document.createElement('canvas')
    sample.width=96
    sample.height=54
    const g=sample.getContext('2d',{willReadFrequently:true})
    function frame(t,shotgun=false){
      const img=EmptyHat.pose(victim,t,shotgun?shooter:undefined,shotgun)
      g.drawImage(img,0,0,96,54)
      const pixels=g.getImageData(0,0,96,54).data
      const sums=[0,0,0]
      for(let i=0;i<pixels.length;i+=4)for(let k=0;k<3;k++)sums[k]+=pixels[i+k]
      return {pixels,image:sample.toDataURL(),green:sums[1]>1.12*Math.max(sums[0],sums[2])}
    }
    const water=frame(1.9)
    const moments=[1.58,2.17,2.76,3.06,4.16].map(t=>{
      const before=frame(t-.25,true)
      const hit=frame(t,true)
      frame(5.9,true)
      const seek=frame(t,true)
      // Overlapping translucent wakes can round a few colour channels
      // differently during the orbit. Retain exact impact and launch checks.
      const same=t<3?hit.pixels.reduce((sum,v,i)=>sum+Math.abs(v-seek.pixels[i]),0)<=48:
        hit.image===seek.image
      return hit.green && before.image!==hit.image && same
    })
    return [...moments,water.image===frame(1.9).image]
  })
  assert.deepEqual(result,[true,true,true,true,true,true])
}
async function check(browser,mode){
  const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:mode==='still'?'reduce':'no-preference'})
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  if(mode==='fallback')await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:original.call(this,type,...args)
    }
  })
  p.on('console',msg=>{
    if(msg.type()==='error' && /shader|webgl/i.test(msg.text()))errors.push('WebGL rendering error')
  })
  await p.goto(url)
  if(mode==='live')await checkGrade(p)
  await p.evaluate(()=>{
    const original=EmptyHat.pose
    window.poses=[]
    window.EmptyHat={pose(v,t,a,n){
      const out=original(v,t,a,n)
      poses.push([s.scene.shotgunShell,t,out?.width??0,a.swatch,v.swatch,a.look.hat,v.look.hat,n])
      return out
    }}
  })
  for(const n of [1,2])await shot(p,n,mode)
  assert.deepEqual(errors,[])
  await p.close()
  console.log('Both shells passed with '+mode+' rendering')
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const mode of ['live','still','fallback'])await check(browser,mode)
  }finally{await browser.close()}
})()
