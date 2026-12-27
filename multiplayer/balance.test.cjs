const {test} = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')

function until(game, done) {
  for (let i=0; i<4000 && !done(); i++) game.tick()
  assert.ok(done(), 'expected action before timeout')
}

test('Duel knockback protection lasts through both turns only', () => {
  const game = Tide.make({humans:2})
  for (let i=0; i<3; i++) {
    assert.equal(game.opening(), i<2)
    assert.equal(game.s.turn, i%2)
    game.command('pass')
    until(game, () => game.s.n===i+1)
  }
})

test('Moon Grove duel ridges intercept a stationary opening rifle shot from either side', () => {
  for (const seed of [1,117,48490,54565,91338]) {
    const game = Tide.make({map:Tide.GROVE,seed,count:2,humans:2})
    for (const seat of [0,1]) {
      game.s.turn = seat
      const p = game.s.players[seat], q = game.s.players[1-seat]
      const angle = Math.atan2(p.y-q.y-2, Math.abs(q.x-p.x))*180/Math.PI
      const b = game.launch(p,Tide.SNIPER,1,angle,Math.sign(q.x-p.x))
      let hit
      for (let i=0; i<100 && !hit; i++) hit = game.trace(b)
      assert.equal(hit,'ground')
    }
  }
  const party = Tide.make({map:Tide.GROVE,count:6})
  assert.deepEqual(party.s.players.map(p=>p.x).sort((a,b)=>a-b),[318,869,1320,1880,2331,2882])
})

function botPitch(gap, options={}) {
  const game = Tide.make({map:Tide.EMBER,count:2,humans:0,seed:1,...options})
  game.mask.fill(0)
  game.mask.fill(1,500*game.width)
  game.s.crates = []
  const [p,q] = game.s.players
  p.x = 250
  q.x = p.x + gap
  p.y = q.y = 500
  return game
}

test('Bot tries a long, clear shotgun shot when rockets cannot reach', () => {
  const game = botPitch(2627)
  const [p,q] = game.s.players
  q.hp = 6
  p.ammo = p.ammo.map((_,i) => i===0 || i===Tide.SHOTGUN ? -1 : 0)
  until(game, () => p.throws || game.s.n)
  assert.equal(p.throws,1)
  assert.equal(game.s.item,Tide.SHOTGUN)
})

test('Bot walks into katana range for a finisher on safe ground', () => {
  const game = botPitch(270)
  const [p,q] = game.s.players
  q.hp = 80
  until(game, () => p.throws || game.s.n)
  assert.equal(game.s.item,Tide.KATANA)
  assert.ok(q.x-p.x<=Tide.weapons[Tide.KATANA].reach)
  assert.equal(q.hp,0)
})

test('A guaranteed katana finish beats a borderline charged bat swing', () => {
  const game = botPitch(60, {map:0})
  const [p,q] = game.s.players
  p.x = 600
  q.x = 660
  q.hp = 35
  until(game, () => p.throws || game.s.n)
  assert.equal(game.s.item,Tide.KATANA)
  assert.equal(q.hp,0)
})

test('Last-resort shotgun splash must spare the shooter and all teammates', () => {
  for (const [hp,ally,fire] of [[19,false,true],[16,false,false],[19,true,false]]) {
    const game = botPitch(58, ally ? {count:3,teamCount:2,teams:[0,1,0]} : {})
    const {s} = game, [p,q,r] = s.players
    s.stamina = 0
    s.circuit = 2
    p.hp = hp
    q.hp = 20
    if (r) Object.assign(r,{x:q.x+12,y:q.y})
    p.ammo = p.ammo.map((_,i) => i===Tide.SHOTGUN ? -1 : 0)
    until(game, () => s.n || s.scene)
    assert.equal(p.throws,fire ? 1 : 0)
    assert.deepEqual([p.hp,q.hp],fire ? [3,0] : [hp,20])
    if (r) assert.equal(r.hp,100)
  }
})
