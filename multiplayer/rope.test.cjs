const { test } = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')
const { ROPE, maxStamina, jumpCost } = Tide

function until(game, done) {
  for (let i = 0; i < 600 && !done(); i++) game.tick()
  assert.ok(done(), 'Rope or landing timed out')
}

// Two flat shelves separated by more than a normal jump. The near shelf
// ends at x=300. The far shelf starts at x=525, 165 pixels higher.
function crossing(rules) {
  const game = Tide.make({ humans: 2, rules })
  const { s, mask, width, height, command } = game
  const [p, other] = s.players
  s.crates = []
  mask.fill(0)
  for (let y = 375; y < height; y++) {
    mask.fill(1, y * width + 525, (y + 1) * width)
    if (y >= 540) mask.fill(1, y * width, y * width + 300)
  }
  Object.assign(p, { x: 255, y: 540 })
  Object.assign(other, { x: 1500, y: 375 })
  command('select', ROPE)
  return { game, s, p, command }
}

test('Rope pulls across a gap, vaults the lip and leaves a shot available', () => {
  const { game, s, p, command } = crossing()
  const spot = game.placement(530, 375, ROPE)
  assert.ok(game.solid(spot.x, spot.y))
  const ammo = p.ammo[ROPE]
  command('place', 530, 375)
  assert.deepEqual(s.rope, { ...spot, ticks: 0 })
  assert.equal(s.started, true)
  assert.equal(p.ammo[ROPE], ammo - 1)
  assert.equal(s.stamina, maxStamina - jumpCost)
  for (const action of [['fire'], ['charge'], ['select', 0], ['place', 530, 375], ['move', 1]]) command(...action)
  assert.deepEqual([s.item, s.move, s.shots.length, p.throws, p.ammo[ROPE]], [ROPE, 0, 0, 0, ammo - 1])
  until(game, () => !s.rope)
  assert.ok(!p.ground && p.stride > 0)
  until(game, () => p.ground)
  assert.ok(p.x > 525 && p.x < 585 && s.clock < 35)
  assert.deepEqual([s.phase, s.item, s.stamina, p.y, p.hp], ['aim', 0, maxStamina - jumpCost, 375, 100])
  command('charge', 'mouse')
  command('fire')
  assert.deepEqual([s.phase, s.shots.length, p.throws], ['fly', 1, 1])
})

test('Rope validates reach, direction, live terrain and stamina before spending anything', () => {
  const { game, s, p, command } = crossing()
  const ammo = p.ammo[ROPE]
  for (const [x, y] of [[NaN, 370], [400, Infinity], [-5, 375], [400, s.tide], [255, 540], [500, 100]]) {
    assert.equal(game.placement(x, y, ROPE), null)
    command('place', x, y)
  }
  // A wall in front of the cursor is the only possible attachment point.
  for (let y = 0; y < game.height; y++) game.mask[y * game.width + 400] = 1
  assert.equal(Math.floor(game.placement(530, 375, ROPE).x), 400)
  game.mask.fill(0)
  game.mask[522 * game.width + 1456] = 1
  assert.equal(game.placement(1456, 522, ROPE), null)
  command('place', 1456, 522)
  game.mask[522 * game.width + 1455] = 1
  assert.equal(game.placement(1455, 522, ROPE).x, 1455)
  s.stamina = jumpCost - 1
  command('place', 1455, 522)
  assert.deepEqual([s.rope, s.started, s.stamina, p.ammo[ROPE]], [null, false, jumpCost - 1, ammo])
})

test('Manual release keeps momentum and cannot spend a second jump in the air', () => {
  for (const action of ['jump', 'flip', 'cancel']) {
    const { game, s, p, command } = crossing()
    command('place', 530, 375)
    for (let i = 0; i < 20; i++) game.tick()
    const { x, y } = p
    command(action)
    assert.equal(s.rope, null)
    assert.equal(p.queue, 0)
    game.tick()
    assert.ok(p.x > x && p.y < y)
    assert.equal(s.stamina, maxStamina - jumpCost)
    assert.equal(s.events.filter(e => e.k === 'unhook').length, 1)
  }
})

test('Passing or timing out mid-reel detaches, settles and hands over the turn', () => {
  for (const pass of [true, false]) {
    const { game, s, command } = crossing()
    command('place', 530, 375)
    if (pass) command('pass')
    else s.clock = Tide.dt
    game.tick()
    assert.deepEqual([s.phase, s.rope], ['settle', null])
    until(game, () => s.n === 1)
    assert.deepEqual([s.turn, s.item, s.stamina, s.rope], [1, 0, maxStamina, null])
  }
})

test('Unlimited rope spends the last stamina segment and restores a custom primary attack', () => {
  const ammo = Tide.items.map(() => 0)
  ammo[Tide.SHOTGUN] = ammo[ROPE] = -1
  const { game, s, p, command } = crossing({ ammo, nearby: -1, gold: [], every: 0, health: false, bundle: [] })
  s.stamina = jumpCost
  command('place', 530, 375)
  until(game, () => p.ground)
  assert.deepEqual([s.item, p.ammo[ROPE], s.stamina], [Tide.SHOTGUN, -1, 0])
})

test('Automatic release brakes at the edge of a cliff on Skipper Isles and Ember Rift', () => {
  for (const [map, seed, x] of [[1, 11, 730], [Tide.EMBER, 14, 3106]]) {
    const game = Tide.make({ map, seed, humans: 6, count: 6 })
    const { s, command } = game, p = s.players[0]
    command('select', ROPE)
    command('place', x, game.heights[x])
    assert.ok(s.rope)
    until(game, () => p.ground)
    assert.ok(Math.abs(x - p.x) < 6)
    assert.deepEqual([p.hp, s.phase, s.rope], [100, 'aim', null])
  }
})

test('Ember Rift clears the starting ridge and reaches the marked ledge on either side of the old limit', () => {
  for (const x of [817,1356]) {
    const game = Tide.make({...Tide.openingMatch,map:Tide.EMBER,humans:6})
    const {s,command} = game, p = s.players[0], y = game.heights[x]
    assert.equal(p.x,260)
    command('select',ROPE)
    const spot = game.placement(x,y,ROPE)
    assert.ok(spot.lift && spot.x===x && spot.y===y)
    command('place',x,y)
    for (let i=1; i<=spot.duration; i++) {
      game.tick()
      const expected = Tide.ropePoint(spot,i/spot.duration)
      assert.ok(Math.hypot(p.x-expected.x,p.y-expected.y)<.01)
      assert.ok(!game.solid(p.x,p.y-1))
    }
    until(game,()=>p.ground)
    assert.deepEqual([p.x,p.y,p.hp,s.phase,s.item,p.ammo[ROPE],s.stamina],
      [x,y,100,'aim',0,1,maxStamina-jumpCost])
  }
})

test('A long direct pull has time to complete at 1200 units and rejects a closer-than-minimum target', () => {
  const {game,p,command} = crossing()
  game.mask.fill(0)
  for (const x of [314,315,1455]) game.mask[522*game.width+x] = 1
  assert.equal(game.placement(314,522,ROPE),null)
  assert.equal(game.placement(315,522,ROPE).x,315)
  game.mask.fill(0)
  game.mask[522*game.width+1455] = 1
  command('place',1455,522)
  until(game,()=>p.ground || !p.hp)
  assert.ok(p.hp===100 && Math.abs(p.x-1455)<1)
})

test('An uphill start lifts off before moving left and a near miss on a cliff face catches the lip', () => {
  for (const [map,x,offset] of [[1,195,0],[Tide.EMBER,1195,24]]) {
    const game = Tide.make({...Tide.openingMatch,map,humans:6})
    const {s,command} = game, p = s.players[0], y = game.heights[x]
    command('select',ROPE)
    command('place',x,y+offset)
    assert.ok(s.rope?.lift)
    until(game,()=>p.ground || !p.hp)
    assert.deepEqual([p.x,p.y,p.hp,s.item],[x,y,100,0])
  }
})

test('An arc clears a low wall, respects a ceiling and validates the live route again on click', () => {
  const {game,p,s,command} = crossing()
  const {mask,width} = game
  for (let y=332;y<540;y++) mask[y*width+400]=1
  const spot = game.placement(700,375,ROPE)
  assert.ok(spot.lift && spot.x===700)
  // Enclose the starting side, leaving the cursor on the same exposed ledge.
  mask.fill(1,320*width,320*width+525)
  const blocked = game.placement(700,375,ROPE)
  assert.ok(blocked.x<401 && !blocked.lift)
  command('place',700,375)
  assert.deepEqual(s.rope,{...blocked,ticks:0})
  assert.equal(p.ammo[ROPE],1)
})

test('Early release on an arc keeps momentum and stops following the preview', () => {
  const game = Tide.make({...Tide.openingMatch,map:Tide.EMBER,humans:6})
  const {s,command} = game, p = s.players[0]
  command('select',ROPE)
  command('place',1356,game.heights[1356])
  assert.ok(s.rope.lift)
  until(game,()=>s.rope.ticks===80)
  const x = p.x
  command('jump')
  game.tick()
  assert.ok(!s.rope && p.x>x && !p.ground && s.item===0)
  assert.equal(s.stamina,maxStamina-jumpCost)
})
