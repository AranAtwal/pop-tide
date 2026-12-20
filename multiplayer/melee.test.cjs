const { test } = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')
const { BAT, GOLF } = Tide

function pitch(opts={}) {
  const game = Tide.make({map:0,humans:2,count:2,...opts})
  const {s,mask,width,command} = game
  mask.fill(0)
  mask.fill(1,500*width)
  s.crates = []
  s.players.forEach((p,i)=>Object.assign(p,{x:[600,660,1350][i],y:500}))
  command('select',BAT)
  return game
}

function swing(game,angle=25,ticks=188,dir=1) {
  game.command('aim',dir,angle)
  game.command('charge','mouse')
  for (let i=0;i<ticks;i++) game.tick()
  game.command('fire')
}

function finish(game) {
  let peak = 500
  for (let i=0;i<1400 && !game.s.n && !game.s.over;i++) {
    game.tick()
    peak = Math.min(peak,game.s.players[1].y)
  }
  assert.ok(game.s.n || game.s.over,'Failed to settle the swing')
  return peak
}

test('Golf drives have fixed loft, mirror with facing and outdistance the bat at lower damage',()=>{
  function trial(item,angle,ticks,dir=1) {
    const game = pitch(), {s,command} = game, [p,q] = s.players
    p.x = dir===1 ? 420 : 1180
    const x = q.x = p.x + 60*dir
    command('select',item)
    swing(game,angle,ticks,dir)
    const lift = 500-finish(game)
    assert.ok(q.ground && !q.knocked && s.turn===1 && !s.changes.length)
    assert.equal(q.takeoff,null)
    return {lift,distance:Math.round((q.x-x)*dir),damage:100-q.hp}
  }
  const full = trial(GOLF,90,188), tap = trial(GOLF,0,0), bat = trial(BAT,25,188)
  assert.deepEqual(full,trial(GOLF,-90,188))
  assert.deepEqual(full,trial(GOLF,0,188,-1))
  assert.deepEqual([full.damage,tap.damage],[16,9])
  assert.ok(full.damage<bat.damage/2 && full.distance>2*bat.distance && full.lift>4*bat.lift)
  assert.ok(full.distance>2*tap.distance && full.lift>2*tap.lift)
})

test('Golf swing cancels for free, consumes one use on release and connects exactly once',()=>{
  const game = pitch(), {s,command,tick} = game, [p,q] = s.players
  command('select',GOLF)
  command('charge','mouse')
  command('cancel')
  command('fire')
  assert.deepEqual([s.phase,p.throws,p.ammo[GOLF]],['aim',0,1])
  swing(game,-80)
  for (const action of [['select',BAT],['aim',-1,20],['fire'],['pass']]) command(...action)
  for(let i=1;i<Tide.weapons[GOLF].contact;i++) tick()
  assert.deepEqual([s.item,p.throws,p.ammo[GOLF],p.ammo[BAT],q.hp,s.shots.length],[GOLF,1,0,2,100,0])
  tick()
  assert.ok(q.vx>500 && q.vy < -650 && q.hp===84 && p.damage===16)
  finish(game)
  assert.deepEqual(s.events.filter(e=>e.k==='smack').map(e=>e.item),[GOLF])
})

test('Golf respects cover and range, and the nearest teammate intercepts the drive',()=>{
  for(const mode of ['wall','distant','behind','ally']){
    const game = pitch({count:3,humans:3,teams:[0,0,1],teamCount:2})
    const {s,command} = game, [p,q,r] = s.players
    if(mode==='wall') for(let y=420;y<500;y++) game.mask[y*game.width+630]=1
    if(mode==='distant') q.x=691
    if(mode==='behind') q.x=540
    const ally=mode==='ally'
    if(ally) r.x=690
    command('select',GOLF)
    command('aim',1,25)
    assert.equal(game.swingTarget(p),ally?q:null)
    swing(game)
    for(let i=0;i<42;i++) game.tick()
    assert.equal(s.result,ally?'HIT':'MISS')
    finish(game)
    assert.deepEqual([s.turn,p.ammo[GOLF],p.damage,q.hp,r.hp],[2,0,0,ally?84:100,100])
  }
})

test('Only the drop below the golf launch point adds fall damage, and water still eliminates',()=>{
  for(const floor of [740,900]){
    const game = pitch(), {s,mask,width,command} = game, [p,q] = s.players
    for(let y=500;y<floor;y++) mask.fill(0,y*width+700,(y+1)*width)
    command('select',GOLF)
    swing(game)
    finish(game)
    assert.equal(p.damage,16)
    if(floor===740) {
      assert.ok(q.hp>0 && q.hp<84 && s.events.some(e=>e.fall==='damage'))
    } else {
      assert.ok(s.over && !q.hp && s.events.some(e=>e.k==='splash'))
    }
  }
})

test('Bat connects only at contact and the target settles before handoff',()=>{
  const game = pitch(), {s,command} = game, [p,q] = s.players
  swing(game)
  for (const action of [['fire'],['select',0],['aim',-1,70],['move',-1],['pass']]) command(...action)
  assert.deepEqual([p.throws,p.ammo[BAT],s.item,p.angle,p.dir,s.shots.length],[1,1,BAT,25,1,0])
  for (let i=1;i<15;i++) game.tick()
  assert.equal(q.hp,100)
  game.tick()
  assert.ok(q.knocked && q.vx>400 && q.vy<0)
  assert.deepEqual([q.hp,p.damage,s.turnDamage,s.changes.length],[64,36,36,0])
  finish(game)
  assert.deepEqual([s.turn,s.item,p.x,p.hp,q.ground,q.knocked,q.ammo[BAT]],[1,0,600,100,true,false,2])
  assert.equal(s.events.filter(e=>e.k==='smack').length,1)
})

test('Charge increases damage and distance, higher aim gives more lift, direction mirrors',()=>{
  function trial(angle,ticks,dir) {
    const game = pitch(), [,q] = game.s.players
    const x = q.x = 600+dir*60
    swing(game,angle,ticks,dir)
    const peak = finish(game)
    return {damage:100-q.hp,travel:(q.x-x)*dir,lift:500-peak}
  }
  const tap = trial(25,0,1), full = trial(25,188,1), left = trial(25,188,-1)
  assert.equal(tap.damage,19)
  assert.equal(full.damage,36)
  assert.ok(full.travel>300 && full.travel>2*tap.travel)
  assert.ok(Math.abs(full.travel-left.travel)<1 && left.lift===full.lift)
  assert.ok(trial(55,188,1).lift>full.lift && trial(0,188,1).lift<full.lift)
})

test('Preview and contact agree on reach, facing, steep aim and thin cover',()=>{
  for (const [x,angle,wall,hit] of [[690,0,false,true],[691,0,false,false],
    [540,0,false,false],[660,75,false,false],[660,0,true,false]]) {
    const game = pitch(), {s} = game, [p,q] = s.players
    q.x=x
    if (wall) for (let y=420;y<500;y++) game.mask[y*game.width+631]=1
    assert.equal(game.swingTarget(p,1,angle),hit?q:null)
    swing(game,angle)
    for(let i=0;i<42;i++) game.tick()
    assert.equal(s.result,hit?'HIT':'MISS')
    finish(game)
    assert.deepEqual([q.hp,p.ammo[BAT],p.throws,s.turn,s.changes.length],[hit?64:100,1,1,1,0])
  }
})

test('Closest teammate intercepts without awarding credit, opening protection softens the launch',()=>{
  const game = pitch({count:3,humans:3,teamCount:2,teams:[0,0,1]})
  const [p,q,r] = game.s.players
  r.x=688
  game.command('aim',1,0)
  assert.equal(game.swingTarget(p),q)
  swing(game,0)
  for (let i=0;i<15;i++) game.tick()
  assert.deepEqual([q.hp,r.hp,p.damage,game.s.turnDamage],[64,100,0,0])
  assert.ok(q.vx>0 && q.vx<Tide.weapons[BAT].kick)
  finish(game)
})

test('A bat launch can knock someone into the water, while a direct KO credits only remaining HP',()=>{
  for (const water of [true,false]) {
    const game = pitch(), {s} = game, [p,q] = s.players
    if (water) for (let y=500;y<game.height;y++) game.mask.fill(0,y*game.width+690,(y+1)*game.width)
    else q.hp=20
    swing(game)
    finish(game)
    assert.deepEqual([s.over,q.hp,p.damage,s.lost],[p.name+' wins!',0,water?36:20,[q.name]])
    assert.equal(s.events.some(e=>e.k==='splash'),water)
  }
})

test('Cancelling costs nothing, a bat-only loadout stays unlimited, and a pickup gives one swing',()=>{
  const game = pitch(), {s,command} = game, p=s.players[0]
  command('charge','mouse')
  command('cancel')
  command('fire')
  assert.deepEqual([p.throws,p.ammo[BAT],s.phase],[0,2,'aim'])
  const ammo=Tide.items.map((_,i)=>i===BAT?-1:0)
  const custom=pitch({rules:{...Tide.defaultRules,ammo}})
  swing(custom)
  finish(custom)
  assert.equal(custom.s.players[0].ammo[BAT],-1)
  const supply=pitch({rules:{...Tide.defaultRules,ammo:Tide.items.map((_,i)=>i===0?-1:0),nearby:BAT}})
  assert.equal(supply.s.item,0)
  const owner=supply.s.players[0]
  supply.s.crates.push({item:BAT,x:owner.x,y:owner.y})
  supply.tick()
  supply.command('select',BAT)
  assert.deepEqual([supply.s.item,owner.ammo[BAT]],[BAT,1])
})

test('A bat-only bot will not swing through its teammate to hit an opponent',()=>{
  const ammo=Tide.items.map((_,i)=>i===BAT?-1:0)
  for (const ally of [true,false]) {
    const game = pitch({humans:0,count:3,teamCount:2,teams:ally?[0,0,1]:[0,1,1],
      rules:{...Tide.defaultRules,ammo}})
    const [p,q,r] = game.s.players
    q.x=643
    r.x=680
    game.s.stamina=0
    finish(game)
    assert.equal(p.throws,ally?0:1)
    assert.equal(q.hp===100,ally)
    assert.equal(r.hp,100)
  }
})
