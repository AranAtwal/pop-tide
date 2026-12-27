// Run against a local build from node scripts/build-site.cjs --rooms.
const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const assert = require('node:assert/strict')
const shot = async (page, name) => {
  if (process.argv.includes('--capture')) {
    // Keep invitation tokens out of captures.
    await page.screenshot({path:'output/night-shift/teams-'+name+'.png',mask:[page.locator('#invite')],maskColor:'#1b1931'})
  }
}
const teamsOf = p => p.evaluate(()=>roomOpts.teams)
const choose = (p,i,t) => p.selectOption('.player-slot:nth-child('+(i+1)+') select.team-badge',String(t))
const counts = p => p.locator('#team-sizes span').allTextContents()
async function checkKits(page,teams) {
  const rows = await page.locator('.player-slot:not(.open-seat)').evaluateAll((els,teams)=>els.map((el,i)=>{
    const badge = el.querySelector('.team-badge')
    return [
      el.querySelector('.portrait').src===night.portrait(i,teams[i]),
      badge?.selectedOptions?.[0].text ?? badge?.textContent ?? null,
    ]
  }),teams)
  assert.deepEqual(rows,teams.map(t=>[true,t==null?null:'◆●▲■✚'[t]]))
}
async function fits(page) {
  const size = await page.locator('#panel').evaluate(el=>[
    el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,
    ...[...el.querySelectorAll('.players-panel,.islands,#team-controls')].map(e=>e.scrollWidth-e.clientWidth)
  ])
  assert(size.every(x=>x<=1),'Lobby overflow '+size.join(','))
}

const markedSeat = p => p.locator('.player-slot').evaluateAll(rows=>rows.findIndex(row=>row.classList.contains('starts')))
// Model each side as a queue. Only the starting team opens mid-queue.
function turns(teams,order,first,limit=6) {
  assert(first>=0 && first<teams.length)
  if (order==='players') return Array.from({length:limit},(_,i)=>(i+first)%teams.length)
  const queues = Array.from({length:new Set(teams).size},(_,t)=>teams.flatMap((id,i)=>id===t?[i]:[]))
  const opener = queues[teams[first]]
  opener.push(...opener.splice(0,opener.indexOf(first)))
  return Array.from({length:limit},(_,i)=>{
    const queue = queues[(teams[first]+i)%queues.length]
    const seat = queue.shift()
    queue.push(seat)
    return seat
  })
}
async function localMatches(page) {
  // Compare six real handoffs with the expected seat sequence, including
  // a team switch that makes the two turn-order options visibly different.
  for (const [teams,order] of [
    [[0,0,0,1,1,1],'teams'],
    [[0,0,1,1,2,2],'teams'],
    [[1,1,0,0,2,2],'players'],
  ]) {
    await page.selectOption('#team-count',String(new Set(teams).size))
    for (const [i,t] of teams.entries()) await choose(page,i,t)
    await page.selectOption('#turn-order',order)
    const expected = turns(teams,order,await markedSeat(page),7)
    const names = await page.locator('#names input').evaluateAll(els=>els.map(el=>el.value))
    assert.equal(await page.textContent('#new-first'),names[expected[0]]+' starts')
    assert.deepEqual(await page.locator('#turn-list img').evaluateAll(els=>els.map(el=>el.alt)),expected.slice(0,6).map(i=>names[i]))
    await page.click('#play')
    assert.deepEqual(await page.evaluate(()=>s.players.map(p=>p.team)),teams)
    for (const [n,i] of expected.entries()) {
      await page.waitForFunction(([n,i])=>s.n===n && s.turn===i && s.phase==='aim',[n,i])
      if (n<6) await page.keyboard.press('p')
    }
    await page.click('#menu')
  }
  await page.selectOption('#team-count','0')
  assert(await page.isHidden('#rotation'))
  assert.equal(await page.locator('.team-badge').count(),0)
  await checkKits(page,Array(6).fill(null))
  const first = await markedSeat(page)
  assert(first>=0)
  await page.click('#play')
  assert.equal(await page.evaluate(()=>s.turn),first)
  await page.click('#menu')
  const next = (first+1)%6
  assert.equal(await page.textContent('#restart-first'),await page.evaluate(i=>s.players[i].name+' starts',next))
  await page.click('#again')
  assert.equal(await page.evaluate(()=>s.turn),next)
  assert(await page.evaluate(()=>s.players.every(p=>p.team==null)))
  // Use a fixed Skipper Isles layout to put Fizz in a clear line of fire.
  // Repeat the same mouse shot with Fizz as the final opposing player.
  for (const ally of [true,false]) {
    const target = await page.evaluate(ally => {
      start({...Tide.demoMatch, humans:6, teamCount:2,
        teams:ally?[0,1,1,1,1,0]:[0,0,0,0,0,1]})
      const fizz = s.players[5]
      if (!ally) fizz.hp=10
      const rect = canvas.getBoundingClientRect()
      return {x:rect.left+fizz.x*rect.width/1600,y:rect.top+(fizz.y-18)*rect.height/900}
    },ally)
    await page.keyboard.press('5')
    await page.mouse.click(target.x,target.y)
    // The elimination fixture already starts at 10 HP. Wait for damage
    // to resolve even if no simulation tick ran during the click.
    await page.waitForFunction(before=>s.players[5].hp<before,ally?100:10)
    assert.deepEqual(await page.evaluate(()=>[s.players[5].hp,who().damage]),ally?[76,0]:[0,10])
    if (!ally) {
      await page.waitForSelector('#replay')
      assert.equal(await page.textContent('#panel h1'),'◆ Coral wins!')
      assert.match(await page.textContent('#panel table'),/● Sky · Fizz/)
      assert.match(await page.textContent('#panel'),/Fizz starts/)
      await page.click('#replay')
      await page.waitForFunction(()=>!s.over && s.players[5].hp===100)
      assert.equal(await page.evaluate(()=>s.turn),5)
      assert.deepEqual(await page.evaluate(()=>s.players.map(p=>p.team)),[0,0,0,0,0,1])
    }
  }
  console.log('Staged shotgun friendly hit, final elimination, team victory and rematch passed')
  await page.click('#menu')
  console.log('Local 3v3, 2v2v2, adjacent allies in individual order and return to free-for-all passed')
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
    async function client(width=1280,height=720) {
      const p = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
      p.setDefaultTimeout(15000)
      p.on('pageerror',e=>{ errors.push(e.message); console.error(e.message) })
      pages.push(p)
      return p
    }
    const all = fn=>Promise.all(pages.map(fn))
    const synced = teams=>all(p=>p.waitForFunction(t=>roomOpts.teams?.join()===t,teams.join()))
    const a = await client()
    await a.goto(site)
    assert.equal(await a.locator('meta[name="room-server"]').count(),0,'Build a loopback site with --rooms')
    await a.click('#menu')
    await a.selectOption('#team-count','5')
    await checkKits(a,[0,1,2,3,4,0])
    await fits(a)
    await shot(a,'five')
    // Sample the centres of all six underfoot markers on a fixed full-map
    // camera. This also detects a missing indicator or a seat-based tint.
    await a.selectOption('#map','3')
    await a.selectOption('#humans','6')
    await a.click('#play')
    await a.waitForFunction(()=>s.map===3 && opts.teamCount===5 && zoom===.5)
    await a.waitForFunction(()=>s.players.map(p=>{
      const x=Math.round(p.x/2), y=Math.round(p.y/2+13)
      return Array.from(ctx.getImageData(x,y,1,1).data.slice(0,3)).join()
    }).join('|')==='255,83,55|73,223,255|54,237,145|255,208,41|188,120,255|255,83,55',null,{timeout:4000})
    await shot(a,'five-field')
    await a.click('#menu')
    await a.selectOption('#team-count','3')
    await a.fill('#names .player-slot:first-child input','Snowstorm')
    await a.selectOption('#humans','6')
    await a.selectOption('#map','3')
    await a.locator('#team-count').focus()
    await fits(a)
    await shot(a,'setup')
    await choose(a,2,1)
    await choose(a,5,1)
    assert(await a.isDisabled('#play'))
    assert.match(await a.textContent('#turn-list'),/▲ Mint/)
    await a.click('#shuffle-teams')
    assert(await a.isEnabled('#play'))
    await a.selectOption('#team-count','2')
    await choose(a,2,1)
    await choose(a,4,1)
    const preview = () => a.locator('#turn-list img').evaluateAll(els=>els.map(el=>el.alt))
    const localNames = ['Snowstorm','Mochi','Clover','Peach','Boba','Fizz']
    const sides = [0,1,1,1,1,1]
    assert.deepEqual(await preview(),turns(sides,'teams',await markedSeat(a)).map(i=>localNames[i]))
    await a.selectOption('#count','5')
    assert.deepEqual(await counts(a),['◆ 1','● 4'])
    await a.selectOption('#count','6')
    assert.deepEqual(await counts(a),['◆ 2','● 4'])
    await a.selectOption('#humans','6')
    await choose(a,5,1)
    await a.selectOption('#turn-order','players')
    assert.deepEqual(await preview(),turns(sides,'players',await markedSeat(a)).map(i=>localNames[i]))
    if (!process.argv.includes('--lobby')) await localMatches(a)
    await a.selectOption('#team-count','2')
    await a.selectOption('#turn-order','teams')
    await a.click('#show-rules')
    await a.selectOption('#rule-time','60')
    await a.click('#apply-rules')
    await a.click('#room')
    await a.fill('#name','CaptainFox')
    await a.click('#join')
    const invite = await a.inputValue('#invite')
    assert.equal(new URL(invite).origin,site)
    assert(await a.isDisabled('#begin'))
    for (const name of ['ThunderCat','Juniper','Zephyr','Kiwi','Starfish']) {
      const p = name==='ThunderCat' ? await client(1024,600) : await client()
      await p.goto(invite)
      await p.fill('#name',name)
      await p.click('#join')
      await p.waitForFunction(()=>Number.isInteger(seat)&&seat>0)
    }
    const b = pages[1]
    await synced([0,1,0,1,0,1])
    await all(fits)
    assert(await b.isDisabled('#team-count'))
    assert(await b.isDisabled('#turn-order'))
    assert.equal(await b.locator('select.team-badge').count(),1)
    assert.equal(await a.locator('select.team-badge').count(),6)
    await a.click('#open-vote')
    await b.click('.island[data-map="3"]')
    await b.selectOption('select.team-badge','0')
    await synced([0,0,0,1,0,1])
    await a.selectOption('#team-count','3')
    await synced([0,1,2,0,1,2])
    await all(p=>checkKits(p,[0,1,2,0,1,2]))
    await b.waitForFunction(()=>roomOpts.selection.mine===3)
    await shot(b,'guest')
    await a.click('#close-vote')
    await a.selectOption('#team-count','2')
    await synced([0,1,0,1,0,1])
    await choose(a,2,1)
    await synced([0,1,1,1,0,1])
    await choose(a,4,1)
    await synced([0,1,1,1,1,1])
    await choose(a,0,1)
    await synced([1,1,1,1,1,1])
    assert(await a.isDisabled('#begin'))
    await choose(a,0,0)
    await synced([0,1,1,1,1,1])
    await a.selectOption('#turn-order','players')
    await all(p=>p.waitForFunction(()=>roomOpts.turnOrder==='players'))
    await a.selectOption('#turn-order','teams')
    await all(p=>p.waitForFunction(()=>roomOpts.turnOrder==='teams'))
    await shot(a,'host')
    console.log('Six clients confirmed teams, guest choice, vote, both turn previews, blocked empty side and restored start')
    assert.deepEqual(errors,[])
    if (process.argv.includes('--lobby')) return
    const first = await markedSeat(a)
    const seats = turns(sides,'teams',first,11)
    const names = await a.evaluate(()=>roster.map(p=>p.name))
    await all(async p=>{
      assert.equal(await markedSeat(p),first)
      assert.equal(await p.textContent('#room-first'),names[first]+' starts')
      assert.deepEqual(await p.locator('#turn-list img').evaluateAll(els=>els.map(el=>el.alt)),seats.slice(0,6).map(i=>names[i]))
    })
    await a.click('#begin')
    await all(p=>p.waitForFunction(()=>ready && round===1 && s.map===3 && game.rules && opts.time===60))
    await all(async p=>{
      assert.deepEqual(await p.evaluate(()=>s.players.map(q=>q.team)),[0,1,1,1,1,1])
    })
    await shot(b,'field')
    await pages[(first+1)%6].keyboard.press('p')
    await b.click('#menu')
    assert.match(await b.textContent('#panel'),/● Sky · ThunderCat/)
    await b.click('#close')
    assert.equal(await a.evaluate(()=>s.n),0)
    for (const [n,i] of seats.entries()) {
      await all(p=>p.waitForFunction(([n,i])=>s.n===n && s.turn===i && s.phase==='aim',[n,i]))
      await all(async p=>assert.equal(await p.evaluate(()=>s.circuit), n===10 ? 2 : 1))
      if (n===3) {
        await b.reload()
        await b.waitForFunction(()=>ready && seat===1 && round===1 && s.n===3)
        assert.equal(await b.evaluate(()=>game.nextSeat()),seats[n+1])
      }
      if (n===10) break
      await pages[i].keyboard.press('p')
    }
    await a.click('#menu')
    await a.click('#begin')
    await all(p=>p.waitForFunction(()=>round===2 && s.n===0))
    const second = await a.evaluate(()=>s.turn)
    assert.notEqual(sides[first],sides[second])
    await all(async p=>assert.deepEqual(await p.evaluate(()=>[s.turn,game.nextSeat()]),turns(sides,'teams',second,2)))
    pages.shift()
    await a.close()
    await b.waitForFunction(()=>host)
    assert.deepEqual(await teamsOf(b),[0,1,1,1,1,1])
    assert.deepEqual(errors,[])
    console.log('Six-client 1v5 pass rotation, rejoin, restart and host transfer passed')
  } finally {
    await browser?.close()
    server.kill()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
