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
    await a.keyboard.press('8')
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
    console.log('Rifle selection, charged recoil, handoff and terrain after rejoin passed')
    // Use Blink to bring a real opponent within reach on this room's terrain.
    for (const [n,key,name,remaining] of [[2,'9','BAT',1],[3,'0','GOLF',0],[4,'k','KATANA',0]]) {
      const item = await a.evaluate(name=>Tide[name],name)
      if (await a.evaluate(()=>!!s.over)) await a.click('#replay')
      else {
        await a.click('#menu')
        await a.click('#begin')
      }
      await both(p=>p.waitForFunction(n=>round===n && s.n===0 && !panel.open,n))
      await a.keyboard.press('3')
      await a.waitForFunction(()=>s.item===2)
      const landing = await a.evaluate(()=>{
        const q = s.players[1]
        for (const dir of [-1,1]) for (let d=17; d<=35; d++) {
          const px = Math.round(q.x*.4+dir*d), x = px/.4
          const spot = game.placement(x,400,2)
          if (!spot || Math.hypot(x-q.x,spot.y-q.y)>90) continue
          if (Math.abs(spot.y-q.y) < .54*Math.abs(x-q.x)) return {px,x,dir}
        }
      })
      assert.ok(landing)
      await a.mouse.click(landing.px,160)
      await both(p=>p.waitForFunction(()=>s.n===1 && s.turn===1))
      await b.keyboard.press(key)
      await both(p=>p.waitForFunction(id=>s.item===id,item))
      await a.keyboard.press('8')
      const aim = await b.evaluate(dir=>[Math.round((who().x+250*dir)*.32),12+Math.round((who().y-164)*.32)],landing.dir)
      await b.mouse.move(...aim)
      await both(p=>p.waitForFunction(()=>game.swingTarget(who())===s.players[0]))
      await b.mouse.down()
      if (name==='KATANA') {
        // Contact happens on press, before release or any charge ticks.
        await both(p=>p.waitForFunction(()=>s.events.some(e=>e.k==='smack' && e.item===Tide.KATANA)))
        assert.deepEqual(await b.evaluate(()=>[s.power,s.players[1].throws,s.players[1].damage]),[0,1,85])
      } else await b.waitForFunction(()=>s.power>.55)
      await b.mouse.up()
      await both(p=>p.waitForFunction(([id,left])=>s.events.some(e=>e.k==='smack' && e.item===id) && s.players[1].ammo[id]===left,[item,remaining]))
      await b.reload()
      await both(p=>p.waitForFunction(n=>ready && round===n && (s.n===2||s.over),n))
      const swing = p=>p.evaluate(id=>[s.players[1].lastPower[id],s.players[1].ammo[id],
        s.players[0].hp,s.players[0].x,s.changes.length,s.events.filter(e=>e.k==='smack').length],item)
      const hit = await swing(a)
      assert.deepEqual(hit,await swing(b))
      assert.ok(hit[0]>.5 && hit[1]===remaining && hit[2]<100 && (hit[3]-landing.x)*landing.dir>0 && hit[4]===0 && hit[5]===1)
      console.log('Blink, '+name+' aim, impact, ammunition, landing and rejoin passed')
    }
    assert.deepEqual(errors,[])
  } finally {
    await browser?.close()
    server.kill()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
