const {test}=require('node:test')
const assert=require('node:assert/strict')
const Tide=require('../output/night-shift/arena')
const look={color:6,hat:9,face:2,suit:3}
const match=(count,opts={})=>Tide.make({count,humans:count,seed:32,map:2,looks:Array(count).fill(look),...opts})
function until(g,check,max=1200){
  for (let i=0; i<max && !check(g.s);i++)g.tick()
  assert.ok(check(g.s),'Timed out in '+g.s.phase)
}

test('Only supported wardrobe combinations are copied to players',()=>{
  assert.ok(Tide.validLook(look))
  for (const invalid of [null,[],{...look,hat:11},{...look,suit:-1},{...look,face:'1'},
    {...look,color:7},{...look,extra:1},{...look,face:0.4}]) assert.equal(Tide.validLook(invalid),false)
  const g=match(2,{looks:[look,{...look,hat:100}]})
  assert.deepEqual(g.s.players.map(p=>p.look),[look,null])
  assert.notEqual(g.s.players[0].look,look)
})

test('Two simultaneous eliminations share one seven-second scene before a full survivor turn',()=>{
  const g=match(4),{s}=g
  for(const i of [1,2])Object.assign(s.players[i],{y:s.tide+25,ground:false})
  g.command('pass')
  until(g,s=>s.scene)
  assert.ok((s.ticks-s.deaths.at(-1).tick)*Tide.dt>=.55)
  assert.deepEqual(s.scene.victims.map(v=>[v.seat,v.cause,v.look]),[[1,'water',look],[2,'water',look]])
  assert.equal(s.scene.final,false)
  assert.equal(s.scene.duration,7)
  assert.equal(s.scene.drowning,false)
  const frozen=structuredClone([s.players,s.crates,s.turn,s.n,s.tide,s.clock])
  for (const type of ['move','pass','ghostDrop','fire','jump'])g.command(type,1)
  for(let i=0;i<7*120-1;i++)g.tick()
  assert.ok(s.scene)
  assert.deepEqual([s.players,s.crates,s.turn,s.n,s.tide,s.clock],frozen)
  g.tick()
  assert.deepEqual([s.phase,s.scene,s.turn,s.n,s.clock],['aim',null,3,1,35])
  g.command('pass')
  until(g,s=>s.ghost || s.scene)
  assert.ok(s.ghost && !s.scene)
})

test('A single drowning lasts six seconds and skips cannot carry into a later scene',()=>{
  const g=match(4),{s}=g
  function lose(i) {
    Object.assign(s.players[i],{y:s.tide+25,ground:false})
    g.command('pass')
    until(g,s=>s.scene)
  }
  g.skipScene()
  lose(1)
  assert.equal(s.scene.duration,6)
  assert.equal(s.scene.drowning,true)
  for(let i=0;i<6*120-1;i++)g.tick()
  assert.ok(s.scene)
  g.tick()
  assert.deepEqual([s.scene,s.turn,s.clock],[null,2,35])
  lose(3)
  g.skipScene()
  g.skipScene()
  g.tick()
  assert.equal(s.scene,null)
  assert.equal(s.ghost.seat,1)
  g.skipScene()
  g.tick()
  assert.equal(s.ghost.seat,1)
  g.command('ghostPass')
  assert.equal(s.clock,35)
  lose(2)
  g.tick()
  assert.ok(s.scene?.final)
  g.skipScene()
  g.tick()
  assert.deepEqual([s.scene,s.over,s.n],[null,'Pip wins!',2])
})

test('Duel drownings include the six-second gag and four seconds for the winner',()=>{
  const g=match(2),{s}=g
  Object.assign(s.players[0],{y:s.tide+25,ground:false})
  until(g,s=>s.scene)
  assert.deepEqual([s.scene.drowning,s.scene.final,s.scene.duration],[true,true,10])
  for(let i=0;i<10*120-1;i++)g.tick()
  assert.ok(!s.over && s.scene)
  g.tick()
  assert.deepEqual([s.over,s.scene,s.ghost],['Mochi wins!',null,null])
})

test('Cutscenes off retains eliminations, ghost choice and results without a cinema delay',()=>{
  for (const ghosts of [true,false]) {
    const g=match(4,{rules:{...Tide.defaultRules,cutscenes:false,ghosts}}),{s}=g
    const sink=seats=>{
      for(const i of seats)Object.assign(s.players[i],{y:s.tide+25,ground:false})
      g.command('pass')
      const turn=s.n
      until(g,s=>s.n!==turn || s.scene || s.ghost || s.over,60)
      assert.equal(s.scene,null)
    }
    sink([1,2])
    assert.deepEqual(s.deaths.map(v=>[v.seat,v.cause]),[[1,'water'],[2,'water']])
    assert.deepEqual([s.turn,s.clock],[3,35])
    g.command('pass')
    until(g,s=>s.n===2 || s.ghost || s.scene)
    assert.equal(!!s.ghost,ghosts)
    if (ghosts) g.command('ghostPass')
    assert.deepEqual([s.turn,s.clock,s.circuit],[0,35,2])
    sink([3])
    assert.equal(s.over,'Pip wins!')
    assert.equal(s.deaths.length,3)
  }
})

test('A lethal slash plays a ten-second finale before the result, preserving team and look',()=>{
  const g=match(2,{teamCount:2,teams:[0,1]}),{s}=g
  g.mask.fill(0)
  g.mask.fill(1,400*g.width)
  s.players.forEach((p,i)=>Object.assign(p,{x:400+60*i,y:400,ground:true,hp:50}))
  g.command('select',Tide.KATANA)
  g.command('aim',1,0)
  g.command('fire')
  until(g,s=>s.scene)
  assert.equal(s.scene.drowning,false)
  const v=s.scene.victims[0]
  assert.deepEqual([s.scene.final,s.scene.duration,v.seat,v.cause,v.team,v.look],[true,10,1,'slash',1,look])
  for(let i=0;i<10*120-1;i++)g.tick()
  assert.ok(!s.over && s.scene)
  g.tick()
  assert.deepEqual([s.phase,s.over,s.ghost,s.scene,s.n],['end','Team A wins!',null,null,0])
  assert.equal(s.deaths.length,1)
})
