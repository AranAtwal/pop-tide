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
    assert.deepEqual(errors,[])
  } finally {
    await browser?.close()
    server.kill()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
