const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')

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
    await a.waitForFunction(() => s.item === 0)
    await a.mouse.click(600,350)
    await b.waitForFunction(() => s.events.some(e=>e.k==='fire'))
    await b.waitForFunction(() => myTurn(),null,{timeout:15000})
    console.log('Shot and turn synced')
    await b.reload()
    await b.waitForFunction(() => ready && myTurn() && seat === 1)
    assert.deepEqual(await b.evaluate(()=>s.changes), await a.evaluate(()=>s.changes))
    await b.keyboard.press('p')
    await a.waitForFunction(()=>myTurn())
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
