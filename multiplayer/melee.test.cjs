const { test } = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')
const { BAT, GOLF, KATANA } = Tide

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

// Full-strength launch and travel checks run after opening protection.
function fullPitch() {
  const game = pitch()
  game.s.circuit = 2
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
  for (let i=0;i<1400 && !game.s.n && !game.s.over && !game.s.scene;i++) {
    game.tick()
    peak = Math.min(peak,game.s.players[1].y)
  }
  // Keep the physics deadline independent of the subsequent knockout clip.
  if (game.s.scene) {
    const ticks=game.s.scene.duration/Tide.dt
    for (let i=0;i<ticks && game.s.scene;i++) game.tick()
  }
  assert.ok(game.s.n || game.s.over,'Failed to settle the swing')
  return peak
}

test('Katana hits immediately once, with low horizontal knockback and no charge or retreat',()=>{
  for(const dir of [-1,1]){
    const game=fullPitch(), {s,command}=game, [p,q]=s.players
    const x=q.x=p.x+dir*60
    command('select',KATANA)
    command('aim',dir,dir*90)
    command('charge','mouse')
    assert.deepEqual([s.power,s.started,p.ammo[KATANA]],[0,false,1])
    assert.equal(game.swingTarget(p),q)
    command('fire')
    assert.deepEqual([s.phase,s.swing,s.shots.length,s.retreat,s.result],['fly',0,0,0,'HIT'])
    assert.deepEqual([q.hp,p.damage,s.turnDamage,p.ammo[KATANA],p.throws],[15,85,85,0,1])
    assert.ok(q.vx*dir>0 && Math.abs(q.vx)>Math.abs(q.vy))
    for(const action of [['fire'],['move',dir],['select',BAT],['pass']]) command(...action)
    const peak=finish(game)
    assert.ok((q.x-x)*dir>0 && Math.abs(q.x-x)<30 && 500-peak<3)
    assert.deepEqual([s.turn,p.x,p.throws,q.hp,q.ground,q.ammo[KATANA],s.changes.length],[1,600,1,15,true,1,0])
    assert.equal(s.events.filter(e=>e.k==='smack' && e.item===KATANA).length,1)
  }
})

test('Katana preview respects facing, reach, elevation and cover. A miss ends the turn',()=>{
  for(const [dx,dy,wall,hit] of [[90,0,false,true],[91,0,false,false],[-50,0,false,false],
    [50,-55,false,false],[65,0,true,false]]){
    const game=pitch(), {s,command}=game, [p,q]=s.players
    q.x=p.x+dx
    q.y=p.y+dy
    if(wall) for(let y=420;y<500;y++) game.mask[y*game.width+628]=1
    command('select',KATANA)
    command('aim',1,60)
    assert.equal(game.swingTarget(p),hit?q:null)
    command('fire')
    assert.equal(s.result,hit?'HIT':'MISS')
    finish(game)
    assert.deepEqual([q.hp,p.ammo[KATANA],p.throws,s.turn,s.changes.length],[hit?15:100,0,1,1,0])
  }
})

test('The nearest teammate intercepts a slash and a lethal hit credits only remaining enemy HP',()=>{
  const game=pitch({count:3,humans:3,teams:[0,0,1],teamCount:2})
  const [p,q,r]=game.s.players
  q.x=645
  r.x=690
  game.command('select',KATANA)
  game.command('aim',1,0)
  game.command('fire')
  assert.deepEqual([q.hp,r.hp,p.damage,game.s.turnDamage],[15,100,0,0])
  finish(game)
  assert.equal(game.s.turn,2)
  const duel=pitch(), [attacker,victim]=duel.s.players
  victim.hp=49
  duel.command('select',KATANA)
  duel.command('aim',1,0)
  duel.command('fire')
  finish(duel)
  assert.deepEqual([duel.s.over,victim.hp,attacker.damage,duel.s.lost],[attacker.name+' wins!',0,49,[victim.name]])
})

test('A katana in a supply drop gives exactly one slash and cannot be reselected once spent',()=>{
  const rules={...Tide.defaultRules,ammo:Tide.items.map((_,i)=>i===0?-1:0),bundle:[KATANA]}
  const game=pitch({rules}), {s,command,tick}=game, p=s.players[0]
  command('select',KATANA)
  assert.equal(s.item,0)
  s.crates.push({x:p.x,y:p.y})
  tick()
  command('select',KATANA)
  assert.deepEqual([s.item,p.ammo[KATANA]],[KATANA,1])
  command('aim',1,0)
  command('fire')
  finish(game)
  command('pass')
  for(let i=0;i<180 && s.n<2;i++) tick()
  command('select',KATANA)
  assert.deepEqual([s.n,s.item,p.ammo[KATANA]],[2,0,0])
})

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
  const game = fullPitch(), {s,command,tick} = game, [p,q] = s.players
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
  const game = fullPitch(), {s,command} = game, [p,q] = s.players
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
    const game = fullPitch(), [,q] = game.s.players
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

for (const item of [BAT,KATANA]) test(Tide.items[item][0]+' bots avoid striking teammates',()=>{
  const ammo=Tide.items.map((_,i)=>i===item?-1:0)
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
