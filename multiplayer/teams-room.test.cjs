// Build _site first with node scripts/build-site.cjs --rooms.
const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { on, once } = require('node:events')
const { setTimeout: delay } = require('node:timers/promises')
const WebSocket = require('ws')
const { roomProtocol } = require('../output/night-shift/arena')

async function room(t) {
  const server = spawn(process.execPath, [require.resolve('./server.cjs')], {
    env: { HOST: '127.0.0.1', PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'],
  })
  const clients = new Set()
  t.after(() => {
    for (const p of clients) p.close()
    server.kill()
  })
  const [line] = await once(server.stdout, 'data', { signal: t.signal })
  const address = '127.0.0.1:' + line.toString().match(/port (\d+)/)[1]
  let id
  async function join(options = {}, invalid = []) {
    const socket = new WebSocket('ws://' + address, { origin: 'http://' + address })
    const events = on(socket, 'message', { signal: t.signal })
    await once(socket, 'open', { signal: t.signal })
    const client = {
      close() { socket.terminate(); clients.delete(client) },
      send(type, data) { socket.send(JSON.stringify({ type, ...data })) },
      async next(kind = 'info') {
        for (;;) {
          const msg = JSON.parse((await events.next()).value[0])
          if (msg.kind === 'state') continue
          assert.equal(msg.kind, kind)
          return msg
        }
      },
    }
    clients.add(client)
    for (const bad of invalid) {
      client.send('join', { protocol: roomProtocol, ...bad })
      await client.next('error')
    }
    client.send('join', { protocol: roomProtocol, id, ...options })
    return client
  }
  // Drain one update per client, comparing public settings without logging credentials.
  async function sync(teams, order = 'teams', teamCount = teams ? 2 : 0) {
    let roster
    for (const p of clients) {
      const msg = await p.next()
      id ??= msg.id
      assert.equal(msg.opts.teamCount, teamCount)
      assert.equal(msg.opts.turnOrder, order)
      assert.deepEqual(msg.opts.teams, teams)
      const ids = msg.list.map(m => m.memberId)
      assert(ids.every(Number.isInteger))
      assert.equal(new Set(ids).size, ids.length)
      roster ??= ids
      assert.deepEqual(ids, roster)
      p.memberId ??= ids[msg.seat]
      assert.equal(ids[msg.seat], p.memberId)
      p.info = msg
    }
  }
  return { join, sync }
}

test('rooms without team settings default to free-for-all and ignore supplied team arrays', { timeout: 5000 }, async t => {
  const { join, sync } = await room(t)
  const a = await join({ teams: [1, 0] }, [
    { teamCount: 1 }, { teamCount: 6 }, { teamCount: '2' }, { turnOrder: false },
  ])
  await sync(null)
  await join({ teamCount: 2, turnOrder: 'players' })
  await sync(null)
  a.send('team', { memberId: a.memberId, team: 0 })
  a.send('shuffleTeams')
  a.send('restart')
  await sync(null)
  assert.equal(a.info.running, true)
})

test('team edits respect host authority and voting, and empty sides block start', { timeout: 5000 }, async t => {
  const { join, sync } = await room(t)
  const a = await join({ teamCount: 2, turnOrder: 'players', teams: [1, 1] })
  await sync([0], 'players')
  const b = await join()
  await sync([0, 1], 'players')
  a.send('openVote')
  await sync([0, 1], 'players')
  const id = a.info.opts.selection.id
  // Same-socket ordering makes the next valid update a barrier for ignored edits.
  b.send('teamCount', { teamCount: 3 })
  b.send('turnOrder', { turnOrder: 'teams' })
  b.send('shuffleTeams')
  b.send('team', { memberId: a.memberId, team: 1 })
  b.send('vote', { id, map: 2 })
  await sync([0, 1], 'players')
  assert.equal(b.info.opts.selection.mine, 2)
  a.send('teamCount', { teamCount: 2.5 })
  a.send('turnOrder', { turnOrder: 'random' })
  for (const team of [2, -1, '1', 0.5]) a.send('team', { memberId: a.memberId, team })
  a.send('turnOrder', { turnOrder: 'teams' })
  await sync([0, 1])
  b.send('team', { memberId: b.memberId, team: 0 })
  await sync([0, 0])
  assert.equal(b.info.opts.selection.mine, 2)
  a.send('closeVote', { id })
  await sync([0, 0])
  a.send('restart')
  await sync([0, 0])
  assert.equal(a.info.running, false)
  a.send('team', { memberId: b.memberId, team: 1 })
  await sync([0, 1])
  a.send('restart')
  await sync([0, 1])
  assert.equal(a.info.running, true)
  assert.equal(a.info.opts.map, 2)
})

test('membership survives lobby churn, host transfer, reconnect and rematch', { timeout: 10000 }, async t => {
  const { join, sync } = await room(t)
  const a = await join({ teamCount: 2 })
  await sync([0])
  const b = await join({ name: 'Storm!Bird' })
  await sync([0, 1])
  const c = await join()
  await sync([0, 1, 0])
  b.close()
  await sync([0, 0])
  a.send('team', { memberId: b.memberId, team: 1 })
  a.send('turnOrder', { turnOrder: 'players' })
  await sync([0, 0], 'players')
  const d = await join()
  await sync([0, 0, 1], 'players')
  assert.notEqual(d.memberId, b.memberId)
  const returning = await join({ secret: b.info.secret })
  await sync([0, 0, 1, 1], 'players')
  assert.equal(returning.memberId, b.memberId)
  assert.equal(returning.info.list[returning.info.seat].name, 'StormBird')
  a.close()
  await sync([0, 1, 1], 'players')
  assert.equal(c.info.host, true)
  const first = c.info.opts.starter
  assert.equal(first,d.info.opts.starter)
  c.send('restart', {starter:(first+1)%3})
  await sync([0, 1, 1], 'players')
  assert.equal(c.info.opts.starter,first)
  assert.equal(c.info.running, true)
  c.send('teamCount', { teamCount: 0 })
  c.send('team', { memberId: d.memberId, team: 0 })
  c.send('shuffleTeams')
  c.send('turnOrder', { turnOrder: 'teams' })
  c.close()
  await sync([0, 1, 1], 'players')
  assert.equal(d.info.host, true)
  const rejoined = await join({ secret: c.info.secret })
  await sync([0, 1, 1], 'players')
  assert.equal(rejoined.memberId, c.memberId)
  assert.equal(rejoined.info.seat, 0)
  await delay(1550) // Room restart cooldown.
  d.send('restart')
  await sync([0, 1, 1], 'players')
  assert.notEqual(d.info.opts.teams[d.info.opts.starter],d.info.opts.teams[first])
  assert.equal(d.info.opts.starter,rejoined.info.opts.starter)
  assert.equal(rejoined.info.round, 2)
})

test('a refreshed lobby name stays unique when another player took it', { timeout: 5000 }, async t => {
  const { join, sync } = await room(t)
  await join({ name: 'Rex 3' })
  await sync(null)
  const b = await join({ name: 'Rex' })
  await sync(null)
  b.close()
  await sync(null)
  await join({ name: 'Rex' })
  await sync(null)
  const returning = await join({ secret: b.info.secret })
  await sync(null)
  assert.deepEqual(returning.info.list.map(p => p.name), ['Rex 3', 'Rex', 'Rex 4'])
})

test('six seats can split 1v5, rebalance, switch to three or five teams and return to FFA', { timeout: 5000 }, async t => {
  const { join, sync } = await room(t)
  const a = await join()
  await sync(null)
  for (let i = 1; i < 6; i++) {
    await join()
    await sync(null)
  }
  a.send('teamCount', { teamCount: 2 })
  await sync([0, 1, 0, 1, 0, 1])
  for (const i of [2, 4]) {
    a.send('team', { memberId: a.info.list[i].memberId, team: 1 })
    await sync(i === 2 ? [0, 1, 1, 1, 0, 1] : [0, 1, 1, 1, 1, 1])
  }
  a.send('shuffleTeams')
  const shuffled = await a.next()
  assert.deepEqual(shuffled.opts.teams.toSorted(), [0, 0, 0, 1, 1, 1])
  a.send('teamCount', { teamCount: 3 })
  const split = await a.next()
  assert.deepEqual(split.opts.teams, [0, 1, 2, 0, 1, 2])
  a.send('teamCount', { teamCount: 5 })
  assert.deepEqual((await a.next()).opts.teams, [0, 1, 2, 3, 4, 0])
  a.send('teamCount', { teamCount: 0 })
  assert.equal((await a.next()).opts.teams, null)
})
