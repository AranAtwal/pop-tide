// Build the loopback-only site with --rooms before running this check.
const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const assert = require('node:assert/strict')
const openingOrder = require('./browser-order.cjs')

async function practice(page) {
  await page.waitForSelector('#try-ghost')
  await page.mouse.move(360,245)
  await page.mouse.wheel(0,-350)
  await page.waitForFunction(()=>manualView)
  const saved=await page.evaluate(()=>{
    window.originalMatch=game
    return [cx,cy,zoom,s.n,s.turn,s.stamina,s.started]
  })
  await page.keyboard.press('g')
  await page.waitForSelector('#delivery:not([hidden])')
  await page.locator('#gifts button').nth(2).focus()
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>s.ghost?.choice===2 && !s.ghost.parcel)
  await page.keyboard.down('a')
  await page.waitForFunction(()=>s.ghost?.x<1190 && !s.ghost.landing.wet)
  await page.keyboard.up('a')
  await page.focus('#drop-gift')
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>s.ghost?.resolved==='delivered')
  await page.waitForFunction(()=>game===window.originalMatch && !s.ghost)
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  assert.deepEqual(await page.evaluate(()=>[cx,cy,zoom,s.n,s.turn,s.stamina,s.started]),saved)
  console.log('Practice, keyboard-accessible gift and drop buttons, and camera restoration passed')
}

async function main(enabled) {
  const server = spawn(process.execPath,[require.resolve('./server.cjs')],{
    env:{HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']
  })
  let browser
  try {
    const [line] = await once(server.stdout,'data',{signal:AbortSignal.timeout(5000)})
    const site = 'http://127.0.0.1:'+Number(line.toString().match(/port (\d+)/)[1])
    browser = await chromium.launch({channel:'chrome'})
    const pages = [], errors = []
    const all = fn=>Promise.all(pages.map(fn))
    for (let i=0;i<3;i++) {
      const page = await browser.newPage({viewport:{width:1024,height:600}})
      page.setDefaultTimeout(15000)
      page.on('pageerror',e=>errors.push(e.message))
      pages.push(page)
      const invite = i ? await pages[0].inputValue('#invite') : site
      assert.ok(new URL(invite).origin===site)
      await page.goto(invite)
      await page.waitForFunction(()=>!!window.paintGame)
      assert.equal(await page.locator('meta[name="room-server"]').count(),0)
      if (!i) {
        if (enabled) await practice(page)
        await page.click('#menu')
        await page.selectOption('#map','2')
        // Isolate this package. An unrelated winged bundle can otherwise
        // fall on a survivor after the handoff and change their ammunition.
        await page.click('#show-rules')
        await page.selectOption('#every','0')
        await page.uncheck('#cutscenes')
        assert(await page.isChecked('#ghosts'))
        if (!enabled) await page.uncheck('#ghosts')
        await page.click('#apply-rules')
        await page.click('#room')
      }
      await page.fill('#name',['Host','Sky','Wave'][i])
      await page.click('#join')
      await page.waitForFunction(i=>seat===i && roster.length===i+1,i)
    }
    const host = pages[0]
    await host.click('#begin')
    await all(p=>p.waitForFunction(()=>ready && round===1 && s.map===2 && !game.rules.every && !panel.open))

    await all(p=>p.evaluate(()=>{
      window.clips=0
      const draw=night.cinema.draw
      night.cinema.draw=(...args)=>{window.clips++;draw(...args)}
    }))

    // Hollow Hills has two outer and two inner spawn points. Three seats
    // guarantee at least one walkable route to the sea on either shore.
    const fallen = await host.evaluate(()=>s.players.findIndex(p=>Math.min(p.x,game.width-p.x)<300))
    assert.ok(fallen>=0)
    const pilot = pages[fallen], guest = pages[fallen===1 ? 2 : 1]
    const order = await openingOrder(pages)
    const next = order.find(i=>i!==fallen)
    for (const [n,i] of order.entries()) {
      const page = pages[i]
      await page.waitForFunction(n=>myTurn() && s.n===n,n)
      if (i!==fallen) {
        await page.keyboard.press('p')
        continue
      }
      const key = await page.evaluate(()=>who().x<game.width/2?'a':'d')
      await page.keyboard.down(key)
      await page.waitForFunction(()=>!s.players[seat].hp)
      await page.keyboard.up(key)
    }
    await all(async p=>{
      await p.waitForFunction(()=>s.n===3 || s.ghost || s.scene)
      assert.deepEqual(await p.evaluate(()=>[game.rules.cutscenes,s.scene,window.clips,
        $('strike').played.length,s.deaths.length]),[false,null,0,0,1])
    })
    if (!enabled) {
      await all(async p=>{
        const summary=await p.evaluate(()=>[game.rules.ghosts,s.phase,s.circuit,s.turn,s.events.some(e=>e.k==='ghost')])
        assert.deepEqual(summary,[false,'aim',2,next,false])
        assert(await p.isHidden('#delivery'))
      })
      assert.deepEqual(errors,[])
      console.log('With deliveries off, all three clients moved straight to the next survivor')
      return
    }
    await all(p=>p.waitForFunction(i=>s.phase==='ghost' && s.ghost?.seat===i,fallen))
    const initial = await pilot.evaluate(()=>({
      items:s.ghost.items,x:s.ghost.x,wind:s.wind,turn:s.n,tide:s.tide,
      ammo:s.players.map(p=>p.ammo),throws:s.players.map(p=>p.throws)
    }))
    assert.equal(new Set(initial.items).size,3)
    await pilot.keyboard.press('2')
    await all(p=>p.waitForFunction(()=>s.ghost?.choice===1))

    // Send otherwise valid commands directly from a survivor, bypassing
    // the disabled UI. Check a fresh server snapshot before continuing.
    const before = await guest.evaluate(()=>{
      send({type:'ghostChoice',a:0,round,turn:s.n})
      send({type:'ghostDrop',round,turn:s.n})
      return s.ghost.left
    })
    await pilot.evaluate(()=>send({type:'ghostDrop',round,turn:s.n-1}))
    await guest.waitForFunction(left=>s.ghost && s.ghost.left<left-.2,before)
    assert.equal(await guest.isDisabled('#drop-gift'),true)
    await guest.reload()
    await guest.waitForFunction(i=>ready && seat===i && round===1 && s.phase==='ghost' && !panel.open,
      pages.indexOf(guest))
    await all(async p=>{
      const snapshot = await p.evaluate(()=>[s.ghost.seat,s.ghost.items,s.ghost.choice,
        s.ghost.x,!!s.ghost.parcel,s.n,s.tide])
      assert.deepEqual(snapshot,[fallen,initial.items,1,initial.x,false,initial.turn,initial.tide])
    })
    console.log('Three clients agreed on the pilot and choice after unauthorized input and a guest rejoin')

    // Move against the wind so the crate lands near the centre of the island.
    const direction = initial.wind>0 ? -1 : 1
    const key = direction<0 ? 'a' : 'd'
    await pilot.keyboard.down(key)
    await pilot.waitForFunction(([dir,x])=>s.ghost && (s.ghost.x-x)*dir>10,[direction,initial.x])
    // Refresh mid-flight with a held direction. The new client owns the
    // same pilot and must not inherit latched movement.
    await pilot.reload()
    await pilot.keyboard.up(key)
    await pilot.waitForFunction(()=>ready && myGhost() && !panel.open && s.ghost.move===0)
    assert.equal(await pilot.evaluate(()=>s.ghost.choice),1)
    const {x,landing} = await pilot.evaluate(()=>s.ghost)
    assert.equal(landing.wet,false)
    await all(p=>p.waitForFunction(x=>s.ghost?.x===x,x))
    await pilot.keyboard.press('Space')
    await all(p=>p.waitForFunction(item=>s.ghost?.parcel?.item===item,initial.items[1]))
    await pilot.keyboard.press('Space')
    await all(p=>p.waitForFunction(()=>!s.ghost && s.phase==='aim' && s.n===3 && s.circuit===2))
    await all(async p=>{
      const state = await p.evaluate(()=>({
        crates:s.crates.filter(c=>c.ghost).map(c=>[c.item,c.x,c.y]),
        turn:s.turn,tide:s.tide,ammo:s.players.map(q=>q.ammo),throws:s.players.map(q=>q.throws)
      }))
      assert.deepEqual(state.crates,[[initial.items[1],landing.x,landing.y]])
      assert.equal(state.turn,next)
      assert.equal(state.tide,initial.tide)
      assert.deepEqual(state.ammo,initial.ammo)
      assert.deepEqual(state.throws,initial.throws)
    })
    assert.deepEqual(errors,[])
    console.log('Keyboard flight, parachute, single landing and survivor handoff passed')
  } finally {
    await browser?.close()
    server.kill()
  }
}
main(false).then(()=>main(true)).catch(e=>{
  // Playwright navigation errors can include the disposable room URL.
  console.error(String(e.stack || e).replace(/\?room=[a-f0-9]+/gi,'?room=[redacted]'))
  process.exitCode=1
})
