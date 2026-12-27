const {test} = require('node:test')
const assert = require('node:assert/strict')
const Tide = require('../output/night-shift/arena')

function pass(game) {
  const {s} = game, n = s.n
  game.command('pass')
  for (let i=0; i<1500 && !s.ghost && s.n===n; i++) game.tick()
  assert.ok(s.ghost || s.n === n+1)
}

test('All seats are eligible and rematches give every seat one opening per cycle', () => {
  for (let count=2; count<=6; count++) {
    const seen = new Set()
    for (let openingDraw=0; openingDraw<10000; openingDraw+=83) {
      const first = Tide.openingSeat(count,null,openingDraw)
      seen.add(first)
      let opts = {count,openingDraw,starter:first}
      for (let i=1; i<=count; i++) {
        const next = Tide.nextMatch(opts)
        assert.deepEqual(next,Tide.nextMatch(opts))
        assert.equal(next.starter,(first+i)%count)
        opts = next
      }
    }
    assert.equal(seen.size,count)
    for (const starter of [-1,0.5,count,null]) assert.throws(()=>Tide.make({count,starter}),RangeError)
  }
})

test('Each team starts equally often and cycles its own members, including 1v5', () => {
  for (const teams of [[0,1,1,1,1,1],[1,1,0,2,0,0],[0,1,2,3,4,0]]) {
    const teamCount = new Set(teams).size
    for (const openingDraw of [0,1111,123456789,4294967295]) {
      let opts = {count:6,teams,openingDraw,starter:Tide.openingSeat(6,teams,openingDraw)}
      const firstTeam = teams[opts.starter]
      const last = new Map()
      for (let i=0; i<teamCount*10; i++) {
        const seat = opts.starter, team = teams[seat]
        assert.equal(team,(firstTeam+i)%teamCount)
        const members = teams.flatMap((t,j)=>t===team?[j]:[])
        if (last.has(team)) assert.equal(seat,members[(members.indexOf(last.get(team))+1)%members.length])
        last.set(team,seat)
        opts = Tide.nextMatch(opts)
      }
    }
  }
})

test('Duel started on the right keeps both protected turns and a complete tide countdown', () => {
  const game = Tide.make({count:2,humans:2,starter:1})
  for (let n=0; n<8; n++) {
    assert.equal(game.s.turn,1-n%2)
    assert.equal(game.s.circuit,1+Math.floor(n/2))
    assert.equal(game.opening(),n<2)
    assert.equal(game.nextTide(),game.sea-(n===7?25:0))
    pass(game)
  }
  assert.equal(game.s.tide,game.sea-25)
})

test('A late starter anchors alternate teams and individual order at the same seat as the preview', () => {
  const teams = [0,1,1,1,1,1]
  for (const [order,sequence] of [
    ['teams',[4,0,5,0,1,0,2,0,3,0,4]],
    ['players',[4,5,0,1,2,3,4]],
  ]) {
    const game = Tide.make({count:6,humans:6,teams,teamCount:2,starter:4,turnOrder:order})
    assert.deepEqual(Tide.turnPreview(teams,order,sequence.length,4),sequence)
    for (const [i,seat] of sequence.entries()) {
      assert.equal(game.s.turn,seat)
      assert.equal(game.s.circuit,i===sequence.length-1 ? 2 : 1)
      pass(game)
    }
  }
})

test('Ghost delivery waits for the original boundary even when the opener dies', () => {
  const game = Tide.make({count:4,humans:4,starter:2})
  pass(game)
  game.s.players[2].hp = 0
  for (const seat of [3,0,1]) {
    assert.equal(game.s.turn,seat)
    assert.equal(game.s.circuit,1)
    assert.equal(game.s.ghost,null)
    pass(game)
  }
  assert.equal(game.s.ghost.seat,2)
})
