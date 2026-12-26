// Exercise the file:// build with real controls on a staged firing line.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const url=pathToFileURL('output/night-shift/index.html').href
const looks=[{color:5,hat:8,face:3,suit:1},{color:3,hat:7,face:0,suit:2}]

async function shoot(p,count,team=false){
  const coords=await p.evaluate(({count,team,looks})=>{
    start({count,humans:count,map:2,seed:32,time:35,looks,
      ...(team?{teamCount:2,teams:[0,1]}:{})})
    game.mask.fill(0)
    game.mask.fill(1,400*game.width)
    s.players.forEach((p,i)=>Object.assign(p,{x:400+300*i,y:400,ground:true,hp:i===1?20:100}))
    const box=canvas.getBoundingClientRect()
    return [box.x+box.width*700/1600,box.y+box.height*380/900]
  },{count,team,looks})
  await p.keyboard.press('8')
  await p.mouse.click(...coords)
  await p.waitForFunction(()=>s.scene?.motorcade && !$('skip-scene').hidden)
  assert.deepEqual(await p.evaluate(()=>[s.scene.duration,s.scene.victims[0].attacker,
    s.scene.victims[0].seat,$('strike').paused,$('drowning-sound').paused]),[count===2?10:6,0,1,true,true])
}
async function check(browser,mode){
  const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:mode==='still'?'reduce':'no-preference'})
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  if(mode==='fallback')await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args)
    }
  })
  await p.goto(url)
  await p.evaluate(()=>{
    const original=EmptyHat.pose
    window.views=[]
    window.EmptyHat={pose(v,t,a){
      const output=original(v,t,a)
      views.push([t,output?.width??0,v.swatch,a?.swatch,v.look?.hat,a?.look?.hat])
      return output
    }}
  })
  const duel=mode==='live'
  await shoot(p,duel?2:3,duel)
  await p.waitForFunction(()=>s.scene?.elapsed>=3)
  await p.screenshot({path:'output/motorcade-'+mode+'.jpg',quality:96})
  const poses=await p.evaluate(()=>views)
  assert.equal(poses[0][1],mode==='fallback'?0:640)
  assert.deepEqual(poses[0].slice(2),duel?[5,0,7,8]:[2,4,7,8])
  if(mode==='still')assert(poses.every(a=>a[0]===57/18))
  if(duel){
    await p.waitForFunction(()=>s.scene?.elapsed>=6.6 && !$('strike').paused)
    await p.screenshot({path:'output/motorcade-result.jpg',quality:96})
    await p.waitForFunction(()=>panel.open && s.over && !s.scene)
    assert.deepEqual(await p.evaluate(()=>[s.over,$('strike').paused]),['Team A wins!',true])
  }else{
    if(mode==='still')await p.keyboard.press('Space')
    else await p.click('#skip-scene')
    await p.waitForFunction(()=>s.turn===2 && !s.scene)
    assert(await p.evaluate(()=>s.clock>33 && s.stamina===Tide.maxStamina))
  }
  if(mode==='still'){
    // Switch scenes without a reload and check the original 16:9 renderer.
    await p.evaluate(()=>{
      Object.assign(s.players[2],{y:s.tide+20,ground:false})
      game.command('pass')
    })
    await p.waitForFunction(()=>s.scene?.drowning && views.at(-1)?.[1]===960)
    await p.click('#skip-scene')
    await p.waitForFunction(()=>s.over && !s.scene)
  }
  assert.deepEqual(errors,[])
  console.log('Motorcade '+mode+' passed')
  await p.close()
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const mode of ['live','still','fallback'])await check(browser,mode)
  }finally{await browser.close()}
})()
