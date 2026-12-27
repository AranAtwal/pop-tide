// Run against a loopback-only build made with --rooms. No saved profiles.
const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const assert = require('node:assert/strict')
const openingOrder = require('./browser-order.cjs')

async function localCheck(page) {
  await page.click('#menu')
  await page.selectOption('#count','6')
  await page.selectOption('#humans','6')
  const dress=page.locator('#names .dress').first()
  await dress.click()
  await page.locator('#looks button').first().click()
  await page.selectOption('#look-color','5')
  await page.selectOption('#look-hat','7')
  assert.equal(await page.locator('#looks [aria-pressed=true]').count(),0)
  await page.click('#wear')
  await page.selectOption('#team-count','2')
  await dress.click()
  assert(await page.isHidden('#look-color'))
  await page.click('#reset-look')
  await page.click('#cancel-look')
  await page.selectOption('#team-count','0')
  await page.click('#play')
  await page.waitForFunction(()=>s.players[0].look?.hat===7 && !panel.open)
  assert.equal(await page.evaluate(()=>s.players[0].look.color),5)

  // Stage two casualties on the same tick, then finish the remaining
  // four seats with a simultaneous washout. Use the normal turn boundary.
  const sink=ids=>page.evaluate(ids=>{
    for(const i of ids) Object.assign(s.players[i],{y:s.tide+20,ground:false})
  },ids)
  const first = await page.evaluate(()=>s.turn)
  const order = Array.from({length:6},(_,i)=>(first+i)%6)
  await sink(order.slice(0,2))
  await page.waitForFunction(()=>s.scene?.victims.length===2)
  assert.deepEqual(await page.evaluate(()=>[s.scene.final,s.scene.duration]),[false,7])
  await page.waitForFunction(()=>!$('strike').paused)
  await page.keyboard.down('Space')
  await page.waitForFunction(next=>!s.scene && s.turn===next,order[2],{timeout:1500})
  await page.keyboard.up('Space')
  assert(await page.evaluate(()=>$('skip-scene').hidden && $('strike').paused && s.stamina===Tide.maxStamina))
  await sink(order.slice(2))
  await page.waitForFunction(()=>s.scene?.victims.length===4 && s.scene.final)
  await page.waitForFunction(()=>!$('strike').paused)
  await page.click('#menu')
  await page.waitForFunction(()=>$('strike').paused)
  await page.click('#close')
  await page.waitForFunction(()=>!$('strike').paused)
  await page.click('#audio')
  await page.waitForFunction(()=>$('strike').volume===0)
  assert.equal(await page.evaluate(()=>s.scene.duration),10)
  await page.click('#skip-scene')
  await page.waitForFunction(()=>panel.open && s.over==='Draw!' && !s.scene,null,{timeout:1500})
  assert(await page.evaluate(()=>$('skip-scene').hidden && $('strike').paused))
  console.log('Local customisation, team override, multi-kill, full handoff, muted finale and draw passed')

  // In a duel the same scene must reach its result without a second
  // vote, a second elimination or an early scoreboard.
  await page.click('#setup')
  await page.selectOption('#count','2')
  await page.selectOption('#humans','2')
  await page.click('#play')
  const drowned = await page.evaluate(()=>s.turn)
  await sink([drowned])
  await page.waitForFunction(()=>s.scene?.drowning && !$('drowning-sound').paused)
  assert(await page.evaluate(()=>s.scene.final && s.scene.duration===10 && $('strike').paused))
  await page.waitForFunction(()=>s.scene?.elapsed>=6 && !$('strike').paused)
  assert(await page.evaluate(()=>$('drowning-sound').paused && !s.over && !panel.open && s.deaths.length===1))
  await page.waitForFunction(()=>panel.open && s.over && !s.scene)
  assert(await page.evaluate(i=>s.over===s.players[i].name+' wins!' && $('strike').paused,1-drowned))
  console.log('Drowning finale, audio transition and automatic result passed')
}

async function main() {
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
      const page = await browser.newPage({viewport:{width:960,height:540}})
      page.setDefaultTimeout(15000)
      page.on('pageerror',e=>errors.push(e.message))
      pages.push(page)
      const url = i ? await pages[0].inputValue('#invite') : site
      assert.equal(new URL(url).origin,site)
      await page.goto(url)
      await page.waitForFunction(()=>!!window.paintGame)
      assert.equal(await page.locator('meta[name="room-server"]').count(),0)
      if (!i) {
        await localCheck(page)
        await page.reload()
        await page.click('#menu')
        await page.selectOption('#map','2')
        await page.click('#room')
      }
      await page.fill('#name',['Host','StarChaser','StarChase2'][i])
      await page.click('#join')
      await page.waitForFunction(i=>seat===i && roster.length===i+1,i)
    }

    const host = pages[0]
    await all(p=>p.waitForFunction(()=>roomOpts.looks?.length===3))
    // Only the seat owner can edit their look, even when the host is
    // viewing another player's row. Every possible victim gets a costume.
    const looks = []
    for (const [i,page] of pages.entries()) {
      assert.equal(await page.locator('#roster button.dress:enabled').count(),1)
      await page.click('#roster .player-slot:nth-child('+(i+1)+') button.dress')
      await page.locator('#looks button').nth(i).click()
      await page.click('#wear')
      await all(p=>p.waitForFunction(i=>roomOpts.looks[i]?.suit>0,i))
      looks.push(await page.evaluate(()=>roomOpts.looks[seat]))
    }
    await all(async p=>{
      assert.deepEqual(await p.evaluate(()=>roomOpts.looks),looks)
      assert(await p.evaluate(()=>roomOpts.looks.every((look,i)=>
        document.querySelectorAll('#roster .portrait')[i].src===night.portrait(i,null,look))))
    })

    // A claimed member ID never authorizes editing somebody else's seat.
    // The rules change on this same socket is an acknowledgement barrier.
    await host.evaluate(()=>{
      send({type:'look',memberId:roster[1].memberId,look:roomOpts.looks[0]})
      send({type:'look',look:{...roomOpts.looks[0],hat:999}})
      send({type:'rules',rules:roomOpts.rules,time:60})
    })
    await all(async p=>{
      await p.waitForFunction(()=>roomOpts.time===60)
      assert.deepEqual(await p.evaluate(()=>roomOpts.looks),looks)
    })
    console.log('Three lobby portraits agreed. Seat ownership and invalid look checks passed')
    await host.click('#begin')
    await all(async p=>{
      await p.waitForFunction(()=>ready && round===1 && s.map===2 && !panel.open)
      assert.deepEqual(await p.evaluate(()=>s.players.map(q=>q.look)),looks)
    })

    // At least one of three seats can walk off a shore on Hollow Hills.
    // The cinema follows the casualty's turn, even if the round continues.
    const fallen = await host.evaluate(()=>s.players.findIndex(p=>Math.min(p.x,game.width-p.x)<300))
    assert.ok(fallen>=0)
    const pilot = pages[fallen], guest = pages[fallen===1 ? 2 : 1]
    const order = await openingOrder(pages)
    const checkScene = async p=>{
      const state = await p.evaluate(()=>({
        seat:s.scene.victims[0].seat,look:s.scene.victims[0].look,cause:s.scene.victims[0].cause,
        count:s.scene.victims.length,final:s.scene.final,duration:s.scene.duration,turn:s.n,
      }))
      assert.deepEqual(state,{seat:fallen,look:looks[fallen],cause:'water',count:1,final:false,duration:6,turn:order.indexOf(fallen)})
    }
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
      await all(p=>p.waitForFunction(()=>s.phase==='cinema' && !!s.scene))
      await all(checkScene)
      await all(p=>p.waitForFunction(()=>s.scene?.drowning && !$('drowning-sound').paused && $('strike').paused))
      await pilot.evaluate(()=>{
        send({type:'look',look:{color:0,hat:0,face:0,suit:0}})
        send({type:'pass',round,turn:s.n})
        send({type:'skipScene',round:round-1,turn:s.n})
        send({type:'skipScene',round,turn:s.n-1})
      })
      // Dropping out removes a vote. Two remaining players still need both votes.
      await guest.click('#skip-scene')
      await all(p=>p.waitForFunction(i=>s.scene?.skipVotes.length===1 && s.scene.skipVotes[0]===i,pages.indexOf(guest)))
      // Use the in-game reconnect flow to avoid reloading assets during
      // the clip. The server's timeline must keep moving.
      const before = await guest.evaluate(()=>{
        socket.close()
        return s.scene.elapsed
      })
      await pilot.waitForFunction(()=>s.scene?.skipNeeded===2 && s.scene.skipVotes.length===0)
      await guest.waitForFunction(()=>$('retry') && $('drowning-sound').paused)
      await guest.click('#retry')
      await guest.waitForFunction(([i,t])=>ready && seat===i && round===1 &&
        !panel.open && s.scene?.elapsed>t,[pages.indexOf(guest),before])
      await all(checkScene)
      await guest.waitForFunction(()=>s.scene && !$('drowning-sound').paused &&
        Math.abs($('drowning-sound').currentTime-s.scene.elapsed)<.35)
      await all(p=>p.waitForFunction(()=>s.scene?.skipNeeded===2 && s.scene.skipVotes.length===0))
      await pilot.keyboard.press('Space')
      await pilot.waitForFunction(()=>$('skip-scene').disabled && s.scene?.skipVotes.length===1)
      await pilot.evaluate(()=>send({type:'skipScene',round,turn:s.n}))
      await all(p=>p.waitForFunction(i=>s.scene?.skipVotes.length===1 && s.scene.skipVotes[0]===i,fallen))
      assert(await pilot.isDisabled('#skip-scene'))
      await guest.click('#skip-scene')
      await all(p=>p.waitForFunction(()=>!s.scene && $('skip-scene').hidden && $('strike').paused && $('drowning-sound').paused,null,{timeout:1500}))
      console.log('Shared clip, reconnect, stale and duplicate skips, and two-of-three vote passed')
    }

    await all(p=>p.waitForFunction(i=>!s.scene && s.ghost?.seat===i,fallen))
    await pilot.keyboard.press('p')
    await all(async p=>{
      await p.waitForFunction(()=>s.phase==='aim' && s.n===3 && s.circuit===2)
      const state = await p.evaluate(()=>[s.turn,s.deaths.length,s.players.map(q=>q.look),s.clock>58])
      assert.deepEqual(state,[order.find(i=>i!==fallen),1,looks,true])
    })
    assert.deepEqual(errors,[])
    console.log('Ghost and survivor handoff retained the original costumes and turn order')
  } finally {
    await browser?.close()
    server.kill()
  }
}
main().catch(e=>{
  console.error(String(e.stack || e).replace(/\?room=[a-f0-9]+/gi,'?room=[redacted]'))
  process.exitCode=1
})
