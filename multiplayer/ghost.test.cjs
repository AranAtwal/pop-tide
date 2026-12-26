const {test}=require('node:test')
const assert=require('node:assert/strict')
const Tide=require('../output/night-shift/arena')

function match(options={}) {
  return Tide.make({map:2,count:6,humans:6,seed:42,...options})
}
function until(game,check,limit=1500) {
  for(let i=0;i<limit && !check(game.s);i++)game.tick()
  assert.ok(check(game.s),'Stuck on turn '+game.s.n+' in '+game.s.phase)
}
function pass(game) {
  const {s,command}=game, n=s.n
  assert.equal(s.phase,'aim')
  command('pass')
  until(game,s=>s.n!==n || s.ghost || s.over)
}
function kill(game,...seats) {
  for (const i of seats) game.s.players[i].hp=0
}
function firstDrop(options={}) {
  const game=match({count:3,...options})
  kill(game,2)
  pass(game)
  pass(game)
  return game
}

test('Switching ghosts off skips pilots and preserves normal rounds, clocks and winged drops',()=>{
  for (const humans of [2,6]) {
    const game=match({humans,rules:{...Tide.defaultRules,ghosts:false}})
    const {s}=game
    kill(game,2,3,4,5)
    for (let round=1;round<=3;round++) {
      pass(game)
      assert.ok(s.crates.some(c=>c.item==null))
      pass(game)
      assert.deepEqual([s.phase,s.ghost,s.turn,s.circuit,s.clock],['aim',null,0,round+1,35])
      assert.deepEqual(s.ghostQueue,[])
      game.command('ghostDrop')
      assert.ok(!s.crates.some(c=>c.ghost))
    }
    assert.ok(!s.events.some(e=>e.k==='ghost'))
  }
})

test('Four eliminated seats rotate one shared slot per round with two survivors',()=>{
  const game=match(), {s,command}=game
  kill(game,1,2,4,5)
  for (const [i,pilot] of [1,2,4,5,1].entries()) {
    assert.deepEqual([s.n,s.turn,s.circuit],[2*i,0,i+1])
    pass(game)
    assert.equal(s.turn,3)
    pass(game)
    assert.deepEqual([s.phase,s.ghost.seat,s.turn,s.n,s.circuit],['ghost',pilot,3,2*i+1,i+1])
    const snapshot=structuredClone(s)
    for (const action of [['fire'],['move',1],['select',4],['charge','mouse'],['pass'],['place',0,0],
      ['ghostMove',2],['ghostChoice',-1],['ghostChoice',3],['ghostChoice',.5]]) command(...action)
    assert.deepEqual(s,snapshot)
    const level=s.tide
    command('ghostPass')
    assert.deepEqual([s.phase,s.turn,s.clock,s.stamina,s.tide],['aim',0,35,Tide.maxStamina,level])
    assert.equal(s.players[pilot].hp,0)
  }
  assert.equal(s.events.filter(e=>e.k==='ghost').length,5)
  assert.ok(!s.crates.some(c=>c.ghost))
})

test('New ghosts join before a repeat and timeouts never consume a survivor turn',()=>{
  const game=match({count:4,time:20}), {s,command}=game
  kill(game,3)
  for(let i=0;i<3;i++)pass(game)
  assert.equal(s.ghost.seat,3)
  const before=structuredClone([s.players,s.crates,s.n,s.wind,s.tide])
  command('ghostMove',1)
  for(let i=1;i<Tide.ghostSeconds/Tide.dt;i++)game.tick()
  assert.ok(s.ghost.x<game.width && s.ghost.left>0)
  assert.deepEqual([s.players,s.crates,s.n,s.wind,s.tide],before)
  game.tick()
  assert.deepEqual([s.n,s.turn,s.phase,s.clock,s.ghost],[3,0,'aim',20,null])
  kill(game,2)
  pass(game)
  pass(game)
  assert.equal(s.ghost.seat,2)
})

test('Team delivery waits for every survivor and the complete alternating rotation',()=>{
  const game=match({teamCount:2,teams:[0,1,1,1,1,1]}), {s}=game
  kill(game,2,4)
  for(const seat of [0,1,0,3,0,5]) {
    assert.equal(s.turn,seat)
    pass(game)
  }
  assert.deepEqual([s.ghost.seat,s.n,s.circuit,s.playedSeats],[2,5,1,43])
  game.command('ghostPass')
  assert.deepEqual([s.n,s.turn,s.circuit,s.playedSeats],[6,0,2,1])
  kill(game,1,3,5)
  pass(game)
  assert.ok(s.over && !s.ghost)
})

test('A tide casualty joins the rotation only after the rise, with no double tide or ghost after victory',()=>{
  for(const decide of [false,true]){
    const game=match({count:3}), {s,width,mask}=game
    pass(game)
    pass(game)
    s.circuit=4
    const sea=s.tide
    mask.fill(0)
    s.players.forEach((p,i)=>{
      p.y=i===0 || (i===1 && decide)?sea-10:400
      mask.fill(1,p.y*width+p.x-20,p.y*width+p.x+20)
    })
    pass(game)
    assert.equal(s.tide,sea-25)
    if(decide) assert.ok(s.over && !s.ghost)
    else {
      assert.equal(s.ghost.seat,0)
      game.command('ghostPass')
      assert.deepEqual([s.tide,s.turn,s.circuit,s.n],[sea-25,1,5,3])
    }
  }
})

test('Offers are distinct, deterministic and restricted to enabled finite supplies',()=>{
  const a=firstDrop(), b=firstDrop()
  assert.deepEqual(a.s.ghost,b.s.ghost)
  assert.equal(new Set(a.s.ghost.items).size,3)
  assert.ok(a.s.ghost.items.every(i=>i>0 && i<Tide.items.length))
  const rules={...Tide.defaultRules,ammo:Tide.items.map((_,i)=>i===4?-1:0),nearby:-1,
    gold:[],bundle:[3],every:0,health:false}
  const disabled=firstDrop({rules})
  assert.equal(disabled.s.ghost,null)
  assert.equal(disabled.s.circuit,2)
  const narrow=firstDrop({rules:{...rules,gold:[Tide.KATANA],nearby:Tide.GOLF}})
  assert.deepEqual(narrow.s.ghost.items.sort((a,b)=>a-b),[Tide.GOLF,Tide.KATANA])
  assert.deepEqual(firstDrop({rules:{...rules,every:2}}).s.ghost.items,[3])
})

function flat(wind=0) {
  const game=match({count:3}), {s,mask,width}=game
  kill(game,2)
  pass(game)
  s.wind=wind
  mask.fill(0)
  mask.fill(1,width*550)
  for (const p of s.players) p.y=550
  pass(game)
  return game
}
test('Flight, preview and pickup agree. Repeated drops, movement or edits after release do nothing',()=>{
  for(const wind of [-60,60]){
    const game=flat(wind), {s,command,tick}=game
    const {x,landing,items}=s.ghost
    assert.equal(Math.sign(landing.x-x),Math.sign(wind))
    assert.equal(landing.y,550)
    command('ghostChoice',2)
    command('ghostDrop')
    for(let i=0;i<30;i++)tick()
    const before=structuredClone(s.ghost)
    assert.equal(Math.sign(before.parcel.x-x),Math.sign(wind))
    assert.ok(before.parcel.y<550)
    for(const type of ['ghostChoice','ghostDrop','ghostMove','ghostPass'])command(type,1)
    assert.deepEqual(s.ghost,before)
    until(game,s=>!s.ghost)
    const crates=s.crates.filter(c=>c.ghost)
    assert.deepEqual(crates,[{x:landing.x,y:550,item:items[2],ghost:true}])
    const other=s.players[1], ammo=other.ammo[items[2]]
    other.x=landing.x
    tick()
    tick()
    assert.equal(other.ammo[items[2]],ammo+1)
    assert.equal(s.crates.filter(c=>c.ghost).length,0)
    assert.equal(s.turn,0)
    assert.equal(s.events.filter(e=>e.k==='delivered').length,1)
  }
})

test('An elevated Sprout on Coral Keys leaves room for a downward drop',()=>{
  const game=match({count:3,map:Tide.CORAL}), {s,width,mask}=game
  kill(game,2)
  pass(game)
  s.wind=0
  Tide.edit(mask,{x:width/2,y:155,rx:52,ry:19,fill:true},width)
  pass(game)
  const gh=s.ghost
  assert.equal(gh.landing.y,136)
  assert.ok(gh.y<gh.landing.y)
  game.command('ghostDrop')
  assert.equal(gh.parcel.y,gh.y)
  game.tick()
  assert.ok(gh.parcel.y>gh.y && gh.parcel.y<gh.landing.y)
  until(game,s=>!s.ghost)
  assert.equal(s.crates.find(c=>c.ghost).y,136)
})

test('A one-pixel platform catches a parachute and water absorbs a missed drop',()=>{
  for(const wet of [true,false]){
    const game=flat(), {s,width,mask,command,tick}=game
    for(let y=500;y<game.height;y++)mask.fill(0,y*width+720,y*width+900)
    if(!wet)mask.fill(1,350*width+720,350*width+900)
    command('ghostMove',1)
    tick()
    assert.equal(s.ghost.landing.wet,wet)
    command('ghostDrop')
    until(game,s=>!s.ghost)
    if(wet)assert.ok(!s.crates.some(c=>c.ghost) && s.events.some(e=>e.k==='wash'))
    else assert.equal(s.crates.find(c=>c.ghost).y,350)
  }
})

test('A ghost bot delivers automatically without changing winged timing, survivor wind or turn counters',()=>{
  const bot=firstDrop({humans:2}), human=firstDrop()
  human.command('ghostPass')
  until(bot,s=>!s.ghost)
  assert.equal(bot.s.crates.filter(c=>c.ghost).length,1)
  for (const game of [human,bot]) {
    game.s.crates=game.s.crates.filter(c=>c.item!=null)
    pass(game)
    pass(game)
    if(game===human) game.command('ghostPass')
    until(game,s=>!s.ghost)
  }
  const summary=({s})=>[s.wind,s.n,s.circuit,s.tide,s.crates.filter(c=>c.item==null)]
  assert.deepEqual(summary(bot),summary(human))
  assert.equal(bot.s.crates.filter(c=>c.item==null).length,1)
})
