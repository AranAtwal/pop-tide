const {test} = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')

function match(teams, options = {}) {
  return Tide.make({
    map: 2, count: teams.length, humans: teams.length,
    teams, teamCount: new Set(teams).size, ...options,
  })
}
function until(game, condition, seconds = 12) {
  for (let i=0; i<seconds/Tide.dt; i++) {
    game.tick()
    if (condition(game.s)) return
  }
  assert.fail('Timed out in '+game.s.phase+' on turn '+game.s.n)
}
function pass(game) {
  const turn = game.s.n
  game.command('pass')
  until(game, s => s.n > turn || s.over)
}

test('Team order matches the lobby preview and rotates within each side', () => {
  for (const [teams, expected] of [
    [[0,0,0,1,1,1],[0,3,1,4,2,5,0,3]],
    [[0,0,1,1,2,2],[0,2,4,1,3,5,0,2]],
    [[2,2,1,1,0,0],[0,4,2,1,5,3,0,4]],
    [[0,1,1,1,1,1],[0,1,0,2,0,3,0,4,0,5,0,1]],
    [[0,0,1,1,1],[0,2,1,3,0,4,1,2,0,3,1,4]],
  ]) {
    const game = match(teams)
    assert.deepEqual(Tide.turnPreview(teams,'teams',expected.length),expected)
    assert.deepEqual(game.s.players.map(p => p.team),teams)
    for (const [i,seat] of expected.entries()) {
      assert.equal(game.s.turn,seat)
      const state = structuredClone(game.s)
      if (i+1 < expected.length) assert.equal(game.nextSeat(),expected[i+1])
      game.nextSeat()
      game.nextTide()
      assert.deepEqual(game.s,state)
      pass(game)
    }
  }
})

test('Individual order preserves roster turns, including adjacent teammates', () => {
  const teams = [0,0,1,1,1]
  const game = match(teams,{turnOrder:'players'})
  assert.deepEqual(Tide.turnPreview(teams,'players'),[0,1,2,3,4,0])
  game.s.players[2].hp = 0
  for (const seat of [0,1,3,4]) {
    assert.equal(game.s.turn,seat)
    assert.equal(game.s.circuit,1)
    pass(game)
  }
  assert.equal(game.s.turn,0)
  assert.equal(game.s.circuit,2)
})

test('Impossible assignments cannot start. Free-for-all keeps its original state and victory', () => {
  for (const teams of [[0,0],[0,2],[0,1,2],[0,1.5],null])
    assert.throws(() => Tide.make({count:2,teamCount:2,teams}),RangeError)
  const a = Tide.make({count:3,teamCount:0,teams:null,turnOrder:'teams'})
  assert.deepEqual(a.s,Tide.make({count:3}).s)
  a.s.players[0].hp = a.s.players[2].hp = 0
  pass(a)
  assert.equal(a.s.over,a.s.players[1].name+' wins!')
})

test('Team circuit waits for every survivor and the end of the current team rotation', () => {
  for (const teams of [[0,1,1,1,1,1],[1,1,1,1,1,0]]) {
    const game = match(teams)
    const {s, sea} = game
    for (let i=0; i<40; i++) {
      assert.equal(s.circuit,1+Math.floor(i/10))
      assert.equal(game.opening(),i<10)
      assert.equal(game.nextTide(),i===39 ? sea-25 : sea)
      assert.equal(s.tide,sea)
      // The optional supply cadence stays turn-based even in uneven games.
      assert.equal(s.crates.some(c=>c.item == null), i%3===1)
      s.crates = s.crates.filter(c=>c.item != null)
      pass(game)
    }
    assert.equal(s.circuit,5)
    assert.equal(s.tide,sea-25)
    pass(game)
    assert.equal(s.tide,sea-50)
  }
})

test('Eliminated seats and sides are skipped, even after reconnecting mid-rotation', () => {
  const teams = [0,0,1,1,2,2]
  const game = match(teams)
  pass(game) // B, seat 2
  game.s.players[2].hp = game.s.players[4].hp = 0
  pass(game)
  assert.equal(game.s.turn,5)
  game.s.players[0].hp = game.s.players[1].hp = 0
  const client = match(teams)
  const snapshot = JSON.parse(JSON.stringify(game.s))
  snapshot.players.forEach((p,i)=>Object.assign(client.s.players[i],p))
  Object.assign(client.s,{...snapshot,players:client.s.players})
  for (const current of [client, game]) {
    assert.equal(current.nextSeat(),3)
    pass(current)
    assert.equal(current.s.circuit,1)
    pass(current)
    assert.equal(current.s.turn,5)
    pass(current)
    assert.equal(current.s.circuit,2)
    assert.equal(current.s.turn,3)
  }
})

test('Friendly fire retains real impact and knockback without adding enemy damage credit', () => {
  for (const friendly of [true,false]) {
    const teams = friendly ? [0,0,0,1,1,1] : [0,1,0,1,0,1]
    const game = match(teams,{map:1,seed:54565})
    game.command('aim',1,21)
    game.command('charge','mouse')
    for (let i=0;i<117;i++) game.tick()
    game.command('fire')
    until(game,s=>!s.shots.length)
    const [shooter,target] = game.s.players
    assert.equal(target.hp,53)
    assert(target.knocked)
    assert.equal(shooter.damage,friendly ? 0 : 47)
    assert.equal(game.s.turnDamage,friendly ? 0 : 47)
  }
})

test('Last side wins, including surviving teammates, and simultaneous losses draw', () => {
  for (const turnOrder of ['players','teams']) {
    for (const draw of [false,true]) {
      const game = match([0,1,1],{turnOrder})
      for (const p of game.s.players) if (draw || p.team===0) p.y=game.s.tide+20
      until(game,s=>s.over)
      assert.equal(game.s.over,draw ? 'Draw!' : 'Team B wins!')
      assert.equal(game.s.players.filter(p=>p.hp).length,draw ? 0 : 2)
      assert.equal(game.nextSeat(),-1)
      assert.equal(game.s.n,0)
    }
  }
})

test('When the incoming player drowns, the tide rises once and their surviving teammate plays', () => {
  const game = match([0,1,1,0])
  const {s} = game
  s.circuit = 5
  const oldTide = s.tide
  game.command('pass')
  // Stage a settled low ledge just before the tide check.
  const victim = s.players[1]
  s.delay = 0
  victim.y = oldTide-10
  game.mask.fill(0,0)
  game.mask.fill(1,victim.y*game.width)
  for (const p of s.players) if (p!==victim) {
    p.y = 400
    game.mask.fill(1,p.y*game.width+p.x-20,p.y*game.width+p.x+20)
  }
  game.tick()
  assert.equal(s.phase,'tide')
  assert.equal(s.n,0)
  assert.equal(victim.hp,0)
  assert.equal(game.nextSeat(),2)
  until(game,s=>s.n===1)
  assert.equal(s.turn,2)
  assert.equal(s.tide,oldTide-25)
})

test('A bot passes a blocked shotgun shot, then attacks when the blocker is an enemy', () => {
  for (const ally of [true,false]) {
    const rules = {version:Tide.defaultRules.version,ghosts:true,ammo:[0,0,0,0,-1,0,0,0,0,0,0],nearby:-1,gold:[],every:0,health:false,bundle:[]}
    const game = match(ally ? [0,0,1] : [0,1,1],{humans:0,rules})
    game.mask.fill(0)
    game.mask.fill(1,500*game.width)
    game.s.players.forEach((p,i)=>Object.assign(p,{x:600+180*i,y:500}))
    until(game,s=>s.n===1)
    assert.equal(game.s.players[0].throws,ally ? 0 : 2)
    assert.equal(game.s.players[1].hp,ally ? 100 : 52)
  }
})

test('Bots complete team matches with one surviving side or none', () => {
  for (const [map,teams] of [[0,[0,0,0,1,1,1]], [1,[0,0,1,1,2,2]], [2,[0,1,1,1,1,1]], [3,[1,0,1,1,0]]]) {
    const game = match(teams,{map,humans:0})
    until(game,s=>s.over,480)
    const alive = game.s.players.filter(p=>p.hp)
    assert(new Set(alive.map(p=>p.team)).size <= 1)
    assert.equal(game.s.over,alive.length ? 'Team '+'ABCDE'[alive[0].team]+' wins!' : 'Draw!')
  }
})
