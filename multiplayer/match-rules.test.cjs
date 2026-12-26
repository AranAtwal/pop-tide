const {test} = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')
const single = {...Tide.defaultRules,ammo:[0,0,0,0,-1,0,0,0,0,0,0], nearby:-1, gold:[], every:0, health:false, bundle:[]}
function until(a, check, maxTicks=2400) {
  while (!check() && maxTicks-- > 0) a.tick()
  assert(check(), 'Timed out in '+a.s.phase+' on turn '+a.s.n)
}
function pass(a) {
  const turn = a.s.n
  a.command('pass')
  until(a, () => a.s.n === turn+1)
}

test('Standard matches preserve opening loadouts, island supplies and turn behaviour', () => {
  for (const map of Tide.maps.keys()) {
    const opts = {map, seed:54565, humans:6, count:6}
    const implicit = Tide.make(opts), standard = Tide.make({...opts,rules:Tide.defaultRules})
    assert.deepEqual(standard.s.players[0].ammo,[-1,3,1,2,2,1,1,1,2,1,1])
    for (let i=0;i<5;i++) {
      assert.deepEqual(standard.s,implicit.s)
      pass(implicit)
      pass(standard)
    }
  }
})

test('The retired rope layout cannot reintroduce the tool or shift rifle ammo', () => {
  assert.equal(Tide.items.length,11)
  assert.equal(Tide.items[Tide.SNIPER][0],'Sniper Rifle')
  assert.ok(!Tide.items.some(([name])=>name.includes('Rope')))
  const old = {...Tide.defaultRules,version:undefined,ammo:[-1,3,1,2,2,1,1,2,1]}
  assert.equal(Tide.validRules(old),false)
  const g = Tide.make({humans:2})
  g.command('select',7)
  g.command('place',400,500)
  assert.deepEqual([g.s.item,g.s.players[0].ammo[7],g.s.started],[Tide.SNIPER,1,false])
})

test('Reject bad quantities, disabled supply targets, duplicates and empty active drops', () => {
  for (const change of [
    {ammo:[1,1,-1,-1,1,1,1,0,0,0,0]}, {ammo:[4]}, {ammo:[-1,2.5,0,0,0,0,0,0,0,0,0]},
    {ammo:[-1,10,0,0,0,0,0,0,0,0,0]}, {nearby:4}, {gold:[1,1]}, {gold:[Tide.items.length]}, {bundle:[-1]},
    {every:1}, {every:7}, {health:1}, {ghosts:'false'}, {ghosts:undefined}, {cutscenes:0}, {cutscenes:undefined}, {extra:true},
  ]) assert.equal(Tide.validRules({...single,...change}), false)
})

test('No rockets after Sprout, rejected selection, shotgun pump or turn handoff', () => {
  const rules = {...single,ammo:[0,0,0,-1,-1,0,0,0,0,0,0]}
  const a = Tide.make({humans:2,rules}), {s} = a
  a.command('select',3)
  a.command('place',700,180)
  assert(s.grew)
  for (const i of [0,3,6]) a.command('select',i)
  assert.equal(s.item,4)
  a.command('aim',1,50)
  a.command('fire')
  until(a,()=>s.phase==='aim')
  assert(s.secondShell)
  a.command('fire')
  until(a,()=>s.n===1)
  assert.deepEqual(s.players[0].ammo,rules.ammo)
  assert.equal(s.item,4)
  assert.deepEqual(s.crates,[])
})

test('Last rocket is spent, unlimited grenades stay unlimited and other seats keep their ammo', () => {
  const a = Tide.make({humans:2,rules:{...single,ammo:[1,-1,0,0,0,0,0,0,0,0,0]}}), {s}=a
  a.command('aim',1,65)
  a.command('charge','mouse')
  a.command('fire')
  assert.equal(s.players[0].ammo[0],0)
  until(a,()=>s.n===1)
  assert.equal(s.item,0)
  pass(a)
  assert.equal(s.item,1)
  a.command('select',0)
  a.command('charge','mouse')
  a.command('fire')
  assert.equal(s.shots[0].item,1)
  assert.equal(s.players[0].ammo[1],-1)
})

test('Custom starting crates and winged bundle give only configured items, one delivery at a time', () => {
  const rules = {...single, nearby:0, gold:[6], every:2, bundle:[2,5]}
  const a = Tide.make({...Tide.openingMatch,map:2,humans:6,rules}), {s}=a
  const p = s.players[0]
  assert.equal(s.crates.filter(c=>c.item===0).length,6)
  assert.equal(s.crates.filter(c=>c.contested && c.item===6).length,3)
  const collect = c => {
    Object.assign(c,{x:p.x,y:p.y})
    a.tick()
    assert(!s.crates.includes(c))
  }
  collect(s.crates.find(c=>c.item===0))
  collect(s.crates.find(c=>c.contested))
  a.command('select',0)
  assert.equal(s.item,0)
  p.hp=40
  const winged = () => s.crates.filter(c=>c.item==null)
  pass(a)
  collect(winged()[0])
  assert.equal(p.hp,40)
  assert.deepEqual(p.ammo,[1,0,1,0,-1,1,1,0,0,0,0])
  pass(a)
  assert.equal(winged().length,0)
  pass(a)
  assert.equal(winged().length,1)
  pass(a)
  pass(a)
  assert.equal(winged().length,1)
})

test('Bots play restricted matches without launching unavailable weapons', () => {
  for (const item of [1,4,5,6,Tide.SNIPER,Tide.BAT,Tide.GOLF,Tide.KATANA]) {
    const ammo = Tide.items.map((_,i)=>i===item?-1:0)
    const a = Tide.make({humans:0,map:2,seed:1,rules:{...single,ammo}})
    let fired = false
    until(a,()=>{
      if (Tide.isSwing(item) && a.s.events.some(e=>e.k==='smack' && e.item===item)) fired=true
      for (const shot of a.s.shots) {
        assert.equal(shot.item,item)
        fired=true
      }
      return a.s.phase==='end'
    },80000)
    assert(fired)
    for (const p of a.s.players) assert.deepEqual(p.ammo,ammo)
  }
})
