const { test } = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')
const { SNIPER } = Tide

function range(opts = {}) {
  const game = Tide.make({ humans: 3, count: 3, map: 0, ...opts })
  const { s, mask, width } = game
  mask.fill(0)
  mask.fill(1, width * 500)
  s.crates = []
  s.players.forEach((p, i) => Object.assign(p, { x: [340,1200,1260][i], y: 500 }))
  game.command('select', SNIPER)
  return game
}

function shoot(game, angle, ticks = 188) {
  game.command('aim', 1, angle)
  game.command('charge', 'mouse')
  for (let i = 0; i < ticks; i++) game.tick()
  game.command('fire')
  assert.equal(game.s.shots[0].item, SNIPER)
}

function settle(game) {
  let peak = 500
  for (let i = 0; i < 900 && !game.s.n; i++) {
    game.tick()
    peak = Math.min(peak, game.s.players[0].y)
  }
  assert.equal(game.s.n, 1)
  return peak
}

test('Rifle charge scales damage and kick while speed and aim stay independent of wind', () => {
  let lastKick = 0
  for (const [ticks, damage, wind] of [[0,24,-120],[188,80,120]]) {
    const game = range(), { s } = game
    const [p, target, behind] = s.players
    s.wind = wind
    shoot(game, 0, ticks)
    assert.equal(s.shots[0].vx, 5400)
    assert.equal(p.ammo[SNIPER], 0)
    assert.equal(p.lastPower[SNIPER], damage / 80)
    settle(game)
    assert.deepEqual([p.hp, p.damage, target.hp, behind.hp], [100, damage, 100-damage, 100])
    assert.equal(s.changes.length, 0)
    assert.ok(340-p.x > lastKick)
    lastKick = 340-p.x
  }
})

test('Even a thin wall intercepts a round without splash through cover', () => {
  const game = range()
  for (let y = 460; y < 500; y++) game.mask[y * game.width + 1190] = 1
  shoot(game, 0)
  settle(game)
  assert.equal(game.s.changes.length, 1)
  assert.ok(!game.solid(1190, 480))
  assert.deepEqual(game.s.players.map(p => p.hp), [100,100,100])
})

test('Firing down launches the shooter, cuts the ground and settles before handoff', () => {
  const game = range(), p = game.s.players[0]
  shoot(game, -90)
  assert.ok(!p.ground && p.vy < 0)
  assert.ok(settle(game) < 415)
  assert.ok(!game.solid(340,500))
  assert.ok(p.ground && p.hp === 100 && Math.abs(p.x - 340) < 1)
})

test('A teammate intercepts the shot without awarding damage credit', () => {
  const game = range({ teams: [0,0,1], teamCount: 2 })
  shoot(game, 0)
  settle(game)
  assert.deepEqual(game.s.players.map(p => p.hp), [100,20,100])
  assert.equal(game.s.players[0].damage, 0)
})

test('Cancelled charge costs nothing and only the rifle qualifies as an unlimited attack of the new pair', () => {
  const game = range(), p = game.s.players[0]
  game.command('charge', 'mouse')
  game.command('cancel')
  game.command('fire')
  assert.deepEqual([game.s.shots.length, p.ammo[SNIPER], p.x], [0,1,340])
  const ammo = Tide.items.map((_,i) => i === Tide.ROPE ? -1 : 0)
  assert.equal(Tide.validRules({...Tide.defaultRules, ammo}), false)
  ammo[SNIPER] = -1
  const custom = range({ rules: {...Tide.defaultRules, ammo} })
  shoot(custom, 0)
  settle(custom)
  assert.equal(custom.s.players[0].ammo[SNIPER], -1)
  assert.equal(custom.s.item, SNIPER)
})
