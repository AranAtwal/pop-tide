const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const openingOrder = require('./browser-order.cjs')

// Check the actual dots drawn to the battlefield, including the side chosen
// by the other player. A matching weapon selection alone is insufficient.
async function observeRing(page) {
  await page.evaluate(() => {
    const screen = night.backdrop, rect = screen.fillRect, clear = screen.clearRect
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
      return x===Math.round((at.x+Tide.damageRange(Tide.DYNAMITE))*zoom/2) && y===Math.round(at.y*zoom/2)
    },{side,planted},{timeout:3500})
    return page.evaluate(()=>window.ringDots)
  }))
  assert.deepEqual(dots[0],dots[1])
}

async function checkIslandVote(hostPage, guestPage, target) {
  const pages = [hostPage, guestPage]
  const phase = mode => Promise.all(pages.map(p =>
    p.waitForFunction(m => roomOpts.selection?.mode === m, mode)))
  const pick = (p, i) => p.click('.island[data-map="'+i+'"]')
  await hostPage.click('#random-island')
  await phase('random')
  const roll = await hostPage.evaluate(() => roomOpts.map)
  assert.equal(await guestPage.evaluate(() => roomOpts.map), roll)
  assert.equal(await guestPage.locator('#open-vote, #random-island').count(), 0)

  await hostPage.click('#open-vote')
  await phase('voting')
  assert(await hostPage.isDisabled('#close-vote'))
  assert(await hostPage.isHidden('#begin'))
  await pick(hostPage, 0)
  await pick(guestPage, 2)
  for (const [i, p] of pages.entries()) {
    await p.waitForFunction(() => roomOpts.selection.counts.join() === '1,0,1,0,0,0,0')
    assert.equal(await p.getAttribute('.island[aria-pressed=true]', 'data-map'), String(i*2))
  }
  await hostPage.click('#close-vote')
  await phase('result')
  const winner = await hostPage.evaluate(() => roomOpts.map)
  assert([0,2].includes(winner))
  for (const p of pages) {
    assert(await p.evaluate(i => !ready && roomOpts.map === i && roomOpts.selection.tied &&
      $('map-name').textContent === maps[i], winner))
    assert.equal(await p.locator('.island:disabled').count(), 7)
  }
  await hostPage.click('#edit-island')
  await hostPage.click('#open-vote')
  await phase('voting')
  await pick(hostPage, target)
  await pick(guestPage, 1)
  await guestPage.waitForFunction(() => roomOpts.selection.mine === 1)
  await pick(guestPage, target)
  await hostPage.waitForFunction(i => roomOpts.selection.counts[i] === 2, target)
  await hostPage.click('#close-vote')
  await phase('result')
  for (const p of pages) {
    assert(await p.evaluate(i => !ready && roomOpts.map === i && !roomOpts.selection.tied, target))
    assert.equal(await p.textContent('#map-notice strong'), '2 of 2 votes')
  }
  console.log('Shared random pick, individual votes, tiebreak, changed vote and separate start passed')
}

async function checkOlderServer(browser, site) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.routeWebSocket('**/*', ws => ws.onMessage(() => {
    // The previous server sent unversioned info and a snapshot back to back.
    ws.send(JSON.stringify({ kind: 'info', running: true, seat: 0 }))
    ws.send(JSON.stringify({ kind: 'state', round: 1, state: {} }))
  }))
  await page.goto(site)
  await page.waitForSelector('#menu') // The site root refreshes into Night Shift.
  await page.waitForFunction(() => who().ground && myTurn())
  for (const key of ['Enter', 'Space']) {
    await page.focus('#menu')
    await page.keyboard.press(key)
    await page.waitForSelector('#close', { timeout: 3000 })
    assert(await page.evaluate(() => s.stamina === Tide.maxStamina && who().ground))
    await page.click('#close')
  }
  await page.click('#menu')
  await page.click('#room')
  await page.click('#join')
  await page.getByText(/Game versions differ/).waitFor({ timeout: 5000 })
  await page.click('#leave')
  await page.waitForFunction(() => !online && !panel.open && seat === -1 && round === -1)
  assert.deepEqual(errors, [])
  await page.close()
  console.log('Incompatible room rejected before snapshot and local play restored')
}

async function test() {
  const server = process.env.SITE ? null : spawn(process.execPath, ['multiplayer/server.cjs'], {
    env: {...process.env, PORT:'0', HOST:'127.0.0.1'}, stdio:['ignore','pipe','inherit']
  })
  let browser
  try {
    const site = process.env.SITE || 'http://127.0.0.1:' + (await once(server.stdout,'data'))[0].toString().trim().split(' ').pop()
    browser = await chromium.launch({channel:'chrome'})
    if (server) {
      for (const font of ['lilita-one', 'nunito']) {
        const licence = await fetch(site + '/assets/' + font + '-LICENSE.txt')
        assert.equal(licence.status, 200)
        assert.match(licence.headers.get('content-type'), /^text\/plain/)
        assert((await licence.text()).length > 0)
      }
      assert.equal(await (await fetch(site + '/health')).text(), 'ok')
      await checkOlderServer(browser, site)
    }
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
    // Both starting shelves have room for the host to escape.
    const map = process.env.TEST_AURORA ? '3' : '0'
    await a.selectOption('#map','1')
    await a.click('#join')
    const invite = await a.inputValue('#invite')
    assert.match(invite,/room=[0-9a-f]{32}$/)
    await b.goto(invite)
    await b.fill('#name','Guest')
    await b.click('#join')
    // Each player's volume follows them from the lobby into the game.
    await a.waitForFunction(() => roster.length === 2)
    await b.waitForFunction(() => seat === 1)
    assert.equal(await b.locator('.island:disabled').count(), 7)
    assert.equal(await b.textContent('#map-name'), 'Skipper Isles')
    await a.click('.island[data-map="'+map+'"]')
    for (const p of [a,b]) {
      await p.waitForFunction(i => roomOpts.map === i && $('map-name').textContent === maps[i], +map)
      assert.equal(await p.getAttribute('.island[aria-pressed=true]', 'data-map'), map)
    }
    const seed = await a.evaluate(() => roomOpts.seed)
    assert(Number.isInteger(seed))
    assert.equal(await b.evaluate(() => roomOpts.seed), seed)
    console.log('Host map change and shared lobby preview passed')
    await checkIslandVote(a, b, +map)
    await a.focus('#panel #volume')
    await a.keyboard.press('ArrowLeft')
    await b.click('#panel #audio')
    await a.click('#begin')
    for (const p of [a,b]) {
      await p.waitForFunction(() => ready && round === 1)
      assert.equal(await p.evaluate(() => s.seed), seed)
      assert(await p.evaluate(()=>s.stamina===Tide.maxStamina))
      assert.deepEqual(await p.evaluate(()=>[s.map,game.width,game.height,zoom]),
        map==='3' ? [3,3200,1800,.5] : [0,1600,900,1])
    }
    assert.equal(await a.inputValue('nav #volume'),'99')
    assert.equal(await b.inputValue('nav #volume'),'0')
    await b.click('#audio')
    assert.equal(await b.inputValue('#volume'),'100')
    await a.click('#audio')
    await a.click('#audio')
    assert.equal(await a.inputValue('#volume'),'99')
    console.log('Independent lobby volume and mute restoration passed')
    console.log('Lobby and match started')
    // The dynamite route below starts on the left shelf (the host).
    const [first] = await openingOrder([a,b])
    if (first===1) {
      await b.keyboard.press('p')
      for (const p of [a,b]) await p.waitForFunction(()=>s.n===1 && s.turn===0)
    }
    assert.equal(await b.evaluate(() => myTurn()),false)
    for (const key of ['7','6','1']) {
      await a.keyboard.press(key)
      await b.waitForFunction(i => s.item === i, Number(key)-1)
    }
    // Some Aurora seeds put the left-hand planting spot over a steep lip.
    // Walk onto the shelf first, and check that planting preserves this cost.
    await a.keyboard.down('d')
    await b.waitForFunction(()=>s.stamina<Tide.maxStamina-20)
    await a.keyboard.up('d')
    await b.waitForFunction(()=>!s.move)
    const beforePlant = await b.evaluate(()=>s.stamina)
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
    assert.equal(await a.evaluate(()=>s.stamina),beforePlant)
    await a.keyboard.down('d')
    await Promise.all([a,b].map(page=>
      page.waitForFunction(()=>window.ringDots?.[0]?.[2]==='#80ffab',null,{timeout:5000})))
    await a.keyboard.up('d')
    for (const page of [a,b]) {
      assert(await page.evaluate(n=>s.stamina>0 && s.stamina<n,beforePlant))
    }
    await b.waitForFunction(()=>myTurn() && window.ringDots?.length===0,null,{timeout:6000})
    console.log('Matching dynamite rings on both sides, through planting and detonation')
    assert(await b.evaluate(()=>s.stamina===Tide.maxStamina))
    await b.keyboard.press('Space')
    await Promise.all([a,b].map(page=>page.waitForFunction(()=>
      who().ground && Tide.jumpsLeft(s.stamina)===2)))
    await b.keyboard.down('a')
    await a.waitForFunction(()=>s.stamina<Tide.maxStamina-Tide.jumpCost-12)
    await b.keyboard.up('a')
    await a.waitForFunction(()=>!s.move)
    const remaining = await a.evaluate(()=>s.stamina)
    await b.reload()
    await b.waitForFunction(() => ready && myTurn() && seat === 1)
    assert.equal(await b.evaluate(()=>s.stamina),remaining)
    assert.deepEqual(await b.evaluate(()=>s.changes), await a.evaluate(()=>s.changes))
    await b.keyboard.press('p')
    await a.waitForFunction(()=>myTurn())
    assert(await a.evaluate(()=>s.stamina===Tide.maxStamina))
    console.log('Retreat spent stamina, rejoining preserved it and the next turn refilled it')
    const foot = await a.evaluate(()=>{
      const box=canvas.getBoundingClientRect()
      return [box.x+who().x/game.width*box.width,box.y+(who().y+50)/game.height*box.height]
    })
    await a.mouse.click(...foot)
    for (const page of [a,b]) {
      await page.waitForFunction(()=>s.events.some(e=>e.k==='rebound'),null,{timeout:6000})
    }
    await b.waitForFunction(() => myTurn() || s.over,null,{timeout:15000})
    console.log('Rocket rebound and turn synced')
    if (await b.evaluate(()=>myTurn())) {
      // The grenade stays in the guest's hand through the peak.
      await b.keyboard.press('2')
      await b.waitForFunction(()=>s.item===1)
      const before = await b.evaluate(()=>who().ammo[1])
      await b.mouse.move(540,150)
      await b.mouse.down()
      await Promise.all([a,b].map(page=>page.waitForFunction(n=>
        s.chargeDir===-1 && s.power<.96 && !s.shots.length && who().ammo[1]===n,before)))
      await b.mouse.up()
      const powers = await Promise.all([a,b].map(async page=>{
        await page.waitForFunction(n=>s.players[1].ammo[1]===n-1,before)
        return page.evaluate(()=>s.players[1].lastPower[1])
      }))
      assert.equal(powers[0],powers[1])
      assert(powers[0]>=.30 && powers[0]<1)
      console.log('Both clients saw the reversal and the same grenade release power')
    }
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
