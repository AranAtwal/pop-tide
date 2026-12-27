// Run against the loopback-only site built with --rooms.
const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const assert = require('node:assert/strict')
const openingOrder = require('./browser-order.cjs')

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
    const pages = [a,b]
    const [first,second] = await openingOrder(pages)
    const shooter = pages[first], observer = pages[second]
    await shooter.keyboard.press('8')
    await both(p=>p.waitForFunction(()=>s.item===Tide.SNIPER))
    await observer.keyboard.press('1')
    const [x,y] = await shooter.evaluate(()=>{
      const box = canvas.getBoundingClientRect()
      return [box.left+Math.round(who().x*box.width/game.width),box.top+Math.round((who().y+160)*box.height/game.height)]
    })
    await shooter.mouse.move(x,y)
    await shooter.mouse.down()
    await shooter.waitForFunction(()=>s.chargeDir===-1 && s.power>.75)
    await shooter.mouse.up()
    await both(p=>p.waitForFunction(i=>!s.players[i].ground && s.players[i].ammo[Tide.SNIPER]===0,first))
    await both(p=>p.waitForFunction(i=>s.n===1 && s.turn===i,second))
    const result = p=>p.evaluate(i=>[s.players[i].lastPower[Tide.SNIPER], s.players[i].hp, s.changes],first)
    const [power,hp,edits] = await result(b)
    assert.ok(power>.6 && hp===100 && edits.length===1)
    assert.deepEqual(await result(a),await result(b))
    await observer.reload()
    await observer.waitForFunction(i=>ready && myTurn() && seat===i,second)
    assert.deepEqual(await result(a),await result(b))
    assert.deepEqual(await layout(a),await layout(b))
    console.log('Rifle selection, charged recoil, handoff and terrain after rejoin passed')
    // Use Blink to bring a real opponent within reach on this room's terrain.
    for (const [n,key,name,remaining] of [[2,'9','BAT',1],[3,'0','GOLF',0],[4,'k','KATANA',0]]) {
      const item = await a.evaluate(name=>Tide[name],name)
      // Reloading the active player can transfer host controls.
      const leader = await a.evaluate(()=>host) ? a : b
      if (await leader.evaluate(()=>!!s.over)) await leader.click('#replay')
      else {
        await leader.click('#menu')
        await leader.click('#begin')
      }
      await both(p=>p.waitForFunction(n=>round===n && s.n===0 && !panel.open,n))
      const [target,attacker] = await openingOrder(pages)
      assert.equal(target,(first+n-1)%2)
      const blink = pages[target], hitter = pages[attacker]
      await blink.keyboard.press('3')
      await a.waitForFunction(()=>s.item===2)
      const landing = await blink.evaluate(i=>{
        const q = s.players[i], scale = canvas.clientWidth/game.width
        for (const dir of [-1,1]) for (let d=Math.ceil(42*scale); d<=88*scale; d++) {
          const px = Math.round(q.x*scale+dir*d), x = px/scale
          const spot = game.placement(x,400,2)
          if (!spot || Math.hypot(x-q.x,spot.y-q.y)>90) continue
          if (Math.abs(spot.y-q.y) < .54*Math.abs(x-q.x)) return {px,x,dir}
        }
      },attacker)
      assert.ok(landing)
      await blink.mouse.click(landing.px,160)
      await both(p=>p.waitForFunction(i=>s.n===1 && s.turn===i,attacker))
      await hitter.keyboard.press(key)
      await both(p=>p.waitForFunction(id=>s.item===id,item))
      await blink.keyboard.press('8')
      const aim = await hitter.evaluate(dir=>{
        const box = canvas.getBoundingClientRect(), scale = box.width/game.width
        return [box.left+Math.round((who().x+250*dir)*scale),box.top+Math.round((who().y-164)*scale)]
      },landing.dir)
      await hitter.mouse.move(...aim)
      await both(p=>p.waitForFunction(i=>game.swingTarget(who())===s.players[i],target))
      await hitter.mouse.down()
      if (name==='KATANA') {
        // Contact happens on press, before release or any charge ticks.
        await both(p=>p.waitForFunction(()=>s.events.some(e=>e.k==='smack' && e.item===Tide.KATANA)))
        assert.deepEqual(await hitter.evaluate(i=>[s.power,s.players[i].throws,s.players[i].damage],attacker),[0,1,85])
      } else await hitter.waitForFunction(()=>s.power>.55)
      await hitter.mouse.up()
      await both(p=>p.waitForFunction(([id,left,i])=>s.events.some(e=>e.k==='smack' && e.item===id) && s.players[i].ammo[id]===left,[item,remaining,attacker]))
      await hitter.reload()
      await both(p=>p.waitForFunction(n=>ready && round===n && (s.n===2||s.over),n))
      const swing = p=>p.evaluate(([id,i,j])=>[s.players[i].lastPower[id],s.players[i].ammo[id],
        s.players[j].hp,s.players[j].x,s.changes.length,s.events.filter(e=>e.k==='smack').length],[item,attacker,target])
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
