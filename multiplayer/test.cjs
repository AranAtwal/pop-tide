const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')

// Check the actual dots drawn to the battlefield, including the side chosen
// by the other player. A matching weapon selection alone is insufficient.
async function observeRing(page) {
  await page.evaluate(() => {
    const screen = night.screen, rect = screen.fillRect, clear = screen.clearRect
    const palette = ['#ffc355b8','#ff7959','#80ffab'].map(color=>{
      screen.fillStyle = color
      return screen.fillStyle
    })
    screen.clearRect = function(...args) {
      window.ringDots = []
      return clear.apply(this,args)
    }
    screen.fillRect = function(x,y,w,h) {
      if (w===2 && h===2 && palette.includes(this.fillStyle)) {
        window.ringDots.push([x,y,this.fillStyle])
      }
      return rect.call(this,x,y,w,h)
    }
  })
}

async function checkRing(pages, side, planted=false) {
  const dots = await Promise.all(pages.map(async page=>{
    await page.waitForFunction(({side,planted})=>{
      const p=who(), at=planted?s.shots[0]:game.placement(p.x+side,p.y,Tide.DYNAMITE)
      if (!at || window.ringDots?.length!==72 || (!planted && s.dynamiteSide!==side)) return false
      // The network state can arrive one frame before the canvas repaints.
      // The preview and planted charge share a centre until the host moves.
      const [x,y,color]=window.ringDots[0]
      if (planted && color!=='#ff7959') return false
      return x===Math.round((at.x+Tide.damageRange(Tide.DYNAMITE))/2) && y===Math.round(at.y/2)
    },{side,planted},{timeout:3500})
    return page.evaluate(()=>window.ringDots)
  }))
  assert.deepEqual(dots[0],dots[1])
}

async function test() {
  const server = process.env.SITE ? null : spawn(process.execPath, ['multiplayer/server.cjs'], {
    env: {...process.env, PORT:'0', HOST:'127.0.0.1'}, stdio:['ignore','pipe','inherit']
  })
  let browser
  try {
    const site = process.env.SITE || 'http://127.0.0.1:' + (await once(server.stdout,'data'))[0].toString().trim().split(' ').pop()
    browser = await chromium.launch({channel:'chrome'})
    const a = await browser.newPage(), b = await browser.newPage()
    const errors = []
    for (const p of [a,b]) {
      p.setDefaultTimeout(process.env.SITE ? 90000 : 8000)
      p.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
      p.on('websocket', ws => ws.on('socketerror', console.error))
    }
    await a.goto(site)
    await a.click('#menu')
    await a.click('#room')
    await a.fill('#name','Host')
    // Use the continuous starting shelf so the host has room to escape.
    await a.selectOption('#map','0')
    await a.click('#join')
    const invite = await a.inputValue('#invite')
    assert.match(invite,/room=[0-9a-f]{32}$/)
    await b.goto(invite)
    await b.fill('#name','Guest')
    await b.click('#join')
    await a.click('#begin')
    for (const p of [a,b]) await p.waitForFunction(() => ready && round === 1)
    console.log('Lobby and match started')
    assert.equal(await b.evaluate(() => myTurn()),false)
    for (const key of ['7','6','1']) {
      await a.keyboard.press(key)
      await b.waitForFunction(i => s.item === i, Number(key)-1)
    }
    // Test both directions before a rocket can remove the planting surface.
    await Promise.all([a,b].map(observeRing))
    await a.keyboard.press('6')
    await a.mouse.move(520,320)
    await b.mouse.move(80,320)
    await checkRing([a,b],1)
    await a.mouse.move(80,320)
    await b.mouse.move(800,320)
    await checkRing([a,b],-1)
    await a.mouse.click(80,320)
    await checkRing([a,b],-1,true)
    await a.keyboard.down('d')
    await Promise.all([a,b].map(page=>
      page.waitForFunction(()=>window.ringDots?.[0]?.[2]==='#80ffab',null,{timeout:5000})))
    await a.keyboard.up('d')
    await b.waitForFunction(()=>myTurn() && window.ringDots?.length===0,null,{timeout:6000})
    console.log('Matching dynamite rings on both sides, through planting and detonation')
    await b.reload()
    await b.waitForFunction(() => ready && myTurn() && seat === 1)
    assert.deepEqual(await b.evaluate(()=>s.changes), await a.evaluate(()=>s.changes))
    await b.keyboard.press('p')
    await a.waitForFunction(()=>myTurn())
    const foot = await a.evaluate(()=>{
      const box=canvas.getBoundingClientRect()
      return [box.x+who().x/W*box.width,box.y+(who().y+50)/H*box.height]
    })
    await a.mouse.click(...foot)
    for (const page of [a,b]) {
      await page.waitForFunction(()=>s.events.some(e=>e.k==='rebound'),null,{timeout:6000})
    }
    await b.waitForFunction(() => myTurn() || s.over,null,{timeout:15000})
    console.log('Rocket rebound and turn synced')
    await a.close()
    await b.waitForFunction(()=>host)
    assert.deepEqual(errors,[])
    console.log('Rejoin, terrain, pass and host migration passed')
  } finally {
    await browser?.close()
    server?.kill()
  }
}
test().catch(e=>{console.error(e);process.exitCode=1})
