const {test} = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena.js')

const islands = [Tide.CORAL, Tide.EMBER, Tide.GROVE]

test('Coral Keys opens by default and leaves the Skipper Isles sample intact', () => {
  assert.equal(Tide.maps[Tide.openingMatch.map],'Coral Keys')
  assert.equal(Tide.maps[Tide.demoMatch.map],'Skipper Isles')
  assert.equal(Tide.make(Tide.demoMatch).width,1600)
  const runs = islands.map(map => {
    const {mask,heights} = Tide.ground(map,54565)
    const copy = Tide.ground(map,54565)
    assert.deepEqual(heights,copy.heights)
    assert.equal(Buffer.compare(Buffer.from(mask.buffer),Buffer.from(copy.mask.buffer)),0)
    assert.notDeepEqual(heights,Tide.ground(map,117).heights)
    // Count separate dry islands at low tide.
    return heights.filter((y,x)=>y<1546 && heights[x-1]>=1546).length
  })
  assert.deepEqual(runs,[4,7,1])
})

for(const map of islands) test(Tide.maps[map]+' has dry starts and walkable supplies for 2–6 players', () => {
  for(const seed of [1,117,54565,91338]) for(let count=2;count<=6;count++) {
    const game = Tide.make({map,seed,count,humans:count})
    const {s,solid,heights} = game
    assert.deepEqual([game.width,game.height,game.sea,game.mask.length],[3200,1800,1546,5760000])
    assert.equal(new Set(s.players.map(p=>p.x)).size,count)
    const nearby = s.crates.filter(c=>!c.contested)
    assert.equal(nearby.length,count)
    assert(s.crates.some(c=>c.contested))
    for(const {x,y} of [...s.players,...s.crates]) {
      assert(y<s.tide && solid(x,y) && !solid(x,y-1))
    }
    for(const p of s.players) {
      const crate = nearby.find(c=>Math.abs(c.x-p.x)<=158)
      assert(crate)
      const dir = Math.sign(crate.x-p.x)
      assert(dir)
      for(let x=p.x;x!==crate.x;x+=dir) {
        assert(heights[x]<s.tide && Math.abs(heights[x+dir]-heights[x])<=Tide.gait.step)
      }
    }
  }
})

test('Moon Grove has a continuous lower route with a central entrance', () => {
  for(const seed of [1,117,54565,91338]) {
    const {solid,heights} = Tide.make({map:Tide.GROVE,seed})
    let y=heights[1600]
    for(let x=1600;x<3000;x++) {
      let next=y-4
      while(next<=y+4 && !solid(x,next))next++
      assert(next<=y+4 && solid(x,next))
      for(let h=1;h<=40;h++)assert(!solid(x,next-h))
      y=next
    }
  }
})
