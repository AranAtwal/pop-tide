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

function firingLine(count,opts={}) {
  const g=match(count,opts)
  g.mask.fill(0)
  g.mask.fill(1,400*g.width)
  g.s.players.forEach((p,i)=>Object.assign(p,{x:400+300*i,y:400,ground:true}))
  return g
}
function fireAtNext(g,hp,item=Tide.SNIPER) {
  g.s.players[g.s.turn+1].hp=hp
  g.command('select',item)
  g.command('aim',1,0)
  if (item===Tide.SNIPER) g.command('charge','mouse')
  g.command('fire')
  assert.equal(g.s.shots[0].item,item)
}

test('Motorcade names the shooter and victim at impact and hands off after six seconds',()=>{
  const g=firingLine(4),{s}=g
  g.command('pass')
  until(g,s=>s.turn===1)
  fireAtNext(g,20)
  until(g,s=>s.deaths.length)
  const v=s.deaths[0]
  assert.deepEqual([v.cause,v.weapon,v.attacker,v.seat],['shot',Tide.SNIPER,1,2])
  until(g,s=>s.scene)
  assert.deepEqual(s.scene.victims,[v])
  assert.deepEqual([s.scene.motorcade,s.scene.drowning,s.scene.final,s.scene.duration],[true,false,false,6])
  assert.equal(s.scene.shotgunShell,0)
  assert.equal(Tide.sceneSeconds.sniper,6)
  for(let i=0;i<6*120-1;i++)g.tick()
  assert.ok(s.scene)
  g.tick()
  assert.deepEqual([s.scene,s.turn,s.clock],[null,3,35])
})

test('A sniper finale includes the winner in a single skippable ten-second scene',()=>{
  const g=firingLine(2),{s}=g
  fireAtNext(g,20)
  until(g,s=>s.scene)
  assert.deepEqual([s.scene.motorcade,s.scene.victims[0].attacker,s.scene.final,s.scene.duration],[true,0,true,10])
  for(let i=0;i<6*120;i++)g.tick()
  assert.ok(!s.over && s.scene)
  g.skipScene()
  g.tick()
  assert.deepEqual([s.scene,s.over,s.ghost],[null,'Pip wins!',null])
})

function fireShell(g,angle=0) {
  g.command('aim',1,angle)
  g.command('fire')
  assert.equal(g.s.shots[0].item,Tide.SHOTGUN)
}

test('A first-shell kill waits for the follow-up and survives either a miss or a pass',()=>{
  assert.equal(Tide.sceneSeconds.shotgun,6)
  for(const pass of [false,true]) {
    const g=firingLine(3),{s}=g
    fireAtNext(g,10,Tide.SHOTGUN)
    until(g,s=>s.phase==='aim' && s.secondShell)
    assert.deepEqual([s.scene,s.clock,s.deaths[0].shotgunShell],[null,6,1])
    if(pass) g.command('pass')
    else fireShell(g,90)
    until(g,s=>s.scene)
    const v=s.scene.victims[0]
    assert.deepEqual([v.cause,v.weapon,v.attacker,v.seat],['shot',Tide.SHOTGUN,0,1])
    assert.deepEqual([s.scene.shotgunShell,s.scene.motorcade,s.scene.drowning,s.scene.duration],[1,false,false,6])
    for(let i=0;i<6*120-1;i++)g.tick()
    assert.ok(s.scene)
    g.tick()
    assert.deepEqual([s.scene,s.turn,s.clock],[null,2,35])
  }
})

test('A miss then a lethal second shell plays the same rooftop scene with a single skippable finale',()=>{
  const g=firingLine(2),{s}=g
  s.players[1].hp=10
  g.command('select',Tide.SHOTGUN)
  fireShell(g,90)
  until(g,s=>s.phase==='aim' && s.secondShell)
  assert.deepEqual([s.deaths.length,s.players[1].hp],[0,10])
  fireShell(g)
  until(g,s=>s.scene)
  assert.equal(s.scene.victims[0].shotgunShell,2)
  assert.deepEqual([s.scene.shotgunShell,s.scene.final,s.scene.duration],[2,true,10])
  for(let i=0;i<6*120;i++)g.tick()
  assert.ok(!s.over && s.scene)
  g.skipScene()
  g.tick()
  assert.deepEqual([s.scene,s.over],[null,'Pip wins!'])
})

test('A lethal opening shell ends a duel without asking for another shot, even with scenes off',()=>{
  for(const cutscenes of [true,false]) {
    const g=firingLine(2,{rules:{...Tide.defaultRules,cutscenes}}),{s}=g
    fireAtNext(g,10,Tide.SHOTGUN)
    until(g,s=>s.scene || s.over || s.phase==='aim')
    if(cutscenes) assert.deepEqual([s.scene.shotgunShell,s.scene.final,s.scene.duration],[1,true,10])
    else assert.deepEqual([s.scene,s.over],[null,'Pip wins!'])
  }
})

test('Two hits on the same opponent credit the lethal second shell',()=>{
  const g=firingLine(3),{s}=g
  fireAtNext(g,30,Tide.SHOTGUN)
  until(g,s=>s.phase==='aim' && s.secondShell)
  assert.ok(s.players[1].hp>0 && s.players[1].hp<30)
  fireShell(g)
  until(g,s=>s.scene)
  assert.deepEqual([s.scene.shotgunShell,s.scene.final,s.scene.duration],[2,false,6])
})

test('First- and second-shell victims share the regular group scene',()=>{
  const g=firingLine(4),{s}=g
  s.players[2].hp=10
  fireAtNext(g,10,Tide.SHOTGUN)
  until(g,s=>s.phase==='aim' && s.secondShell)
  fireShell(g)
  until(g,s=>s.scene)
  assert.deepEqual(s.scene.victims.map(v=>[v.seat,v.shotgunShell]),[[1,1],[2,2]])
  assert.deepEqual([s.scene.shotgunShell,s.scene.duration],[0,7])
})

test('Close friendly fire retains the first shell even when splash cancels the follow-up',()=>{
  const g=firingLine(3,{teamCount:2,teams:[0,0,1]}),{s}=g
  s.players[1].x=460
  fireAtNext(g,10,Tide.SHOTGUN)
  until(g,s=>s.scene)
  assert.ok(s.players[0].hp<100)
  assert.deepEqual([s.scene.shotgunShell,s.scene.duration],[1,6])
})

test('A self-inflicted shotgun death cannot cast two players',()=>{
  const g=firingLine(3),{s}=g
  s.players[0].hp=10
  g.command('select',Tide.SHOTGUN)
  fireShell(g,-90)
  until(g,s=>s.scene)
  const v=s.scene.victims[0]
  assert.deepEqual([v.seat,v.attacker,v.shotgunShell,s.scene.shotgunShell,s.scene.duration],[0,0,1,0,5])
})

test('Shotgun knockback preserves the actual fall or drowning cause',()=>{
  for(const water of [false,true]) {
    const g=firingLine(3),{s}=g
    for(let y=400;y<(water?g.height:640);y++)g.mask.fill(0,y*g.width+701,y*g.width+900)
    fireAtNext(g,26,Tide.SHOTGUN)
    until(g,s=>s.phase==='aim' && s.secondShell)
    g.command('pass')
    until(g,s=>s.scene)
    const v=s.scene.victims[0]
    assert.deepEqual([v.cause,v.shotgunShell,s.scene.shotgunShell],[water?'water':'fall',undefined,0])
    assert.deepEqual([s.scene.drowning,s.scene.duration],[water,water?6:5])
  }
})

test('Rifle recoil over a ledge keeps drowning and group scenes even when the target dies',()=>{
  for(const lethal of [false,true]) {
    const g=firingLine(4),{s}=g
    for(let y=400;y<g.height;y++)g.mask.fill(0,y*g.width,y*g.width+395)
    fireAtNext(g,lethal?20:100)
    until(g,s=>s.scene)
    assert.deepEqual(s.scene.victims.map(v=>v.cause),lethal?['shot','water']:['water'])
    assert.equal(s.scene.victims.at(-1).weapon,undefined)
    assert.deepEqual([s.scene.motorcade,s.scene.drowning,s.scene.duration],[false,!lethal,lethal?7:6])
  }
})

test('A nonlethal rifle shot and a lethal shot with scenes disabled both hand off directly',()=>{
  for(const cutscenes of [false,true]) {
    const g=firingLine(3,{rules:{...Tide.defaultRules,cutscenes}}),{s}=g
    fireAtNext(g,cutscenes?100:20)
    until(g,s=>s.scene || s.n)
    assert.deepEqual([s.scene,s.turn,s.players[1].hp],[null,cutscenes?1:2,cutscenes?76:0])
  }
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
