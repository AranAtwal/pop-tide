// Run against the loopback-only site built with --rooms.
const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const assert = require('node:assert/strict')

async function main() {
  const server = spawn(process.execPath,[require.resolve('./server.cjs')],{
    env:{HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']
  })
  let browser
  try {
    const [line] = await once(server.stdout,'data',{signal:AbortSignal.timeout(5000)})
    const site = 'http://127.0.0.1:'+Number(line.toString().match(/port (\d+)/)[1])
    browser = await chromium.launch({channel:'chrome'})
    const a = await browser.newPage(), b = await browser.newPage({viewport:{width:1024,height:600}})
    const errors = []
    for (const page of [a,b]) {
      page.setDefaultTimeout(15000)
      page.on('pageerror',e=>errors.push(e.message))
    }
    await a.goto(site)
    await a.waitForFunction(()=>!!window.paintGame)
    assert.equal(await a.locator('meta[name="room-server"]').count(),0)
    assert.deepEqual(await a.evaluate(()=>[s.map,game.width,game.height,zoom]),[4,3200,1800,.5])
    const both = fn=>Promise.all([a,b].map(fn))
    await a.click('#menu')
    assert.equal(await a.inputValue('#map'),'4')
    await a.click('#room')
    await a.fill('#name','Host')
    await a.click('#join')
    const invite = await a.inputValue('#invite')
    assert.equal(new URL(invite).origin,site)
    await b.goto(invite)
    await b.fill('#name','Guest')
    await b.click('#join')
    await both(p=>p.waitForFunction(()=>roster.length===2 && roomOpts.map===4))
    for (const [i,name] of [[5,'Ember Rift'],[6,'Moon Grove']]) {
      await a.click('.island[data-map="'+i+'"]')
      await both(p=>p.waitForFunction(name=>$('map-name').textContent===name,name))
    }
    await a.click('#open-vote')
    await both(p=>p.waitForFunction(()=>roomOpts.selection.mode==='voting'))
    await b.click('.island[data-map="6"]')
    await a.waitForFunction(()=>roomOpts.selection.counts[6]===1)
    await both(p=>p.click('.island[data-map="4"]'))
    await a.waitForFunction(()=>roomOpts.selection.counts[4]===2)
    await a.click('#close-vote')
    await b.waitForFunction(()=>roomOpts.selection.mode==='result' && roomOpts.map===4)
    await a.click('#begin')
    await both(p=>p.waitForFunction(()=>ready && round===1 && s.map===4))
    const layout = p=>p.evaluate(()=>[game.heights, s.players.map(q=>[q.x,q.y]), s.seed])
    assert.deepEqual(await layout(a),await layout(b))
    console.log('Default, all new previews, vote and shared opening terrain passed')
    const from = await a.evaluate(()=>who().x)
    await a.keyboard.press('8')
    await both(p=>p.waitForFunction(()=>s.item===Tide.ROPE))
    const ledge = await a.evaluate(()=>{
      function crossing(game) {
        const p = game.s.players[0]
        for (let d = 520; d >= 210; d -= 5) {
          for (const sign of [-1,1]) {
            const x = Math.round((p.x + sign*d)*.4)
            const y = Math.ceil(game.heights[Math.floor(x/.4)]*.4)
            const anchor = game.placement(x/.4, y/.4, Tide.ROPE)
            if (anchor && Math.abs(anchor.x-p.x) > 200 && Math.abs(anchor.y-y/.4) < 10)
              return [x, y]
          }
        }
      }
      return crossing(game)
    })
    assert.ok(ledge)
    await a.mouse.click(...ledge)
    await b.waitForFunction(()=>!!s.rope)
    await a.reload()
    await both(p=>p.waitForFunction(()=>ready && round===1 && !s.rope && who().ground && who().ammo[Tide.ROPE]===1))
    assert.ok(await a.evaluate(x=>myTurn() && who().hp===100 && Math.abs(who().x-x)>175 && s.item===0,from))
    assert.deepEqual(await layout(a),await layout(b))
    await a.keyboard.press('9')
    await both(p=>p.waitForFunction(()=>s.item===Tide.SNIPER))
    await b.keyboard.press('1')
    const [x,y] = await a.evaluate(()=>[Math.round(who().x*.4), Math.round((who().y+160)*.4)])
    await a.mouse.move(x,y)
    await a.mouse.down()
    await a.waitForFunction(()=>s.chargeDir===-1 && s.power>.75)
    await a.mouse.up()
    await both(p=>p.waitForFunction(()=>!s.players[0].ground && s.players[0].ammo[Tide.SNIPER]===0))
    await both(p=>p.waitForFunction(()=>s.n===1 && s.turn===1))
    const result = p=>p.evaluate(()=>[s.players[0].lastPower[Tide.SNIPER], s.players[0].hp, s.changes])
    const [power,hp,edits] = await result(b)
    assert.ok(power>.6 && hp===100 && edits.length===1)
    assert.deepEqual(await result(a),await result(b))
    await b.reload()
    await b.waitForFunction(()=>ready && myTurn() && seat===1)
    assert.deepEqual(await result(a),await result(b))
    assert.deepEqual(await layout(a),await layout(b))
    console.log('Rope through refresh, charged recoil, handoff and terrain after rejoin passed')
    assert.deepEqual(errors,[])
  } finally {
    await browser?.close()
    server.kill()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
