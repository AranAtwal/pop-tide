// Build _site first with node scripts/build-site.cjs --rooms.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once, on } = require('node:events')
const { setTimeout: delay } = require('node:timers/promises')
const WebSocket = require('ws')
const Tide = require('../output/night-shift/arena')

async function localRooms(t) {
  const server = spawn(process.execPath, [require.resolve('./server.cjs')], {
    env: { HOST: '127.0.0.1', PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'],
  })
  const clients = []
  t.after(() => {
    for (const socket of clients) socket.terminate()
    server.kill()
  })
  const [line] = await once(server.stdout, 'data', { signal: t.signal })
  const port = Number(line.toString().match(/port (\d+)/)[1])
  const address = '127.0.0.1:' + port
  return async () => {
    const socket = new WebSocket('ws://' + address, { origin: 'http://' + address })
    clients.push(socket)
    const messages = on(socket, 'message', { signal: t.signal })
    await once(socket, 'open', { signal: t.signal })
    return {
      close: () => socket.close(),
      send: msg => socket.send(JSON.stringify(msg)),
      async next(kind = 'info') {
        for (;;) {
          const msg = JSON.parse((await messages.next()).value[0])
          if (kind !== 'state' && msg.kind === 'state') continue
          assert.equal(msg.kind, kind)
          return msg
        }
      },
    }
  }
}

const custom = {
  ...Tide.defaultRules, ghosts: false, cutscenes: false, ammo: [0, 6, 1, 2, -1, 1, 0, 0, 0, 2, 1],
  nearby: -1, gold: [], every: 0, health: false, bundle: [],
}

test('incompatible guests cannot take a seat or replace a returning player', { timeout: 5000 }, async t => {
  const connect = await localRooms(t)
  const host = await connect(), guest = await connect()
  host.send({ type: 'join' })
  assert.match((await host.next('error')).reason, /Refresh/)
  host.send({ type: 'join', protocol: Tide.roomProtocol })
  const { id, secret, protocol } = await host.next()
  assert.equal(protocol, Tide.roomProtocol)
  for (const version of [undefined, protocol + 1]) {
    guest.send({ type: 'join', id, secret, protocol: version })
    assert.match((await guest.next('error')).reason, /Refresh/)
  }
  guest.send({ type: 'join', id, protocol })
  assert.equal((await guest.next()).seat, 1)
  assert.equal((await host.next()).seat, 0)
})

test('room creation checks settings and supports clients omitting them', { timeout: 5000 }, async t => {
  const connect = await localRooms(t)
  const a = await connect()
  for (const invalid of [{ rules: null }, { rules: { ammo: [] } }, { time: '60' }]) {
    a.send({ type: 'join', protocol: Tide.roomProtocol, ...invalid })
    await a.next('error')
  }
  a.send({ type: 'join', protocol: Tide.roomProtocol })
  const { opts } = await a.next()
  assert.deepEqual(opts.rules, Tide.defaultRules)
  assert.equal(opts.time, 35)
  const b = await connect()
  b.send({ type: 'join', protocol: Tide.roomProtocol, rules: custom, time: 20 })
  const created = await b.next()
  assert.deepEqual(created.opts.rules, custom)
  assert.equal(created.opts.time, 20)
})

test('host rules survive votes, host transfers, reconnects and restarts', { timeout: 10000 }, async t => {
  const connect = await localRooms(t)
  const a = await connect(), b = await connect()
  a.send({ type: 'join', protocol: Tide.roomProtocol })
  const { id } = await a.next()
  b.send({ type: 'join', protocol: Tide.roomProtocol, id })
  await a.next()
  const { secret } = await b.next()
  a.send({ type: 'openVote' })
  const ballot = (await a.next()).opts.selection.id
  await b.next()

  // A following command on the same socket proves the previous edit was processed.
  const edit = { type: 'rules', rules: custom, time: 60 }
  b.send(edit)
  b.send({ type: 'vote', id: ballot, map: 2 })
  for (const client of [a, b]) {
    const { opts } = await client.next()
    assert.equal(opts.selection.counts[2], 1)
    assert.deepEqual(opts.rules, Tide.defaultRules)
    assert.equal(opts.time, 35)
  }
  a.send({ ...edit, rules: { ...custom, ammo: [99] } })
  a.send({ ...edit, rules: { ...custom, gold: [4] } }) // Already unlimited.
  a.send({ ...edit, rules: { ...custom, every: 2 } }) // Empty resupply.
  a.send({ ...edit, rules: { ...custom, ghosts: 'false' } })
  a.send({ ...edit, rules: { ...custom, cutscenes: 'false' } })
  a.send({ ...edit, time: 0 })
  a.send({ type: 'vote', id: ballot, map: 2 })
  for (const client of [a, b]) {
    const { opts } = await client.next()
    assert.equal(opts.selection.counts[2], 2)
    assert.deepEqual(opts.rules, Tide.defaultRules)
    assert.equal(opts.time, 35)
  }
  a.send(edit)
  async function settings(client) {
    const msg = await client.next()
    assert.deepEqual(msg.opts.rules, custom)
    assert.equal(msg.opts.time, 60)
    return msg
  }
  for (const client of [a, b]) {
    const { opts } = await settings(client)
    assert.equal(opts.selection.id, ballot)
    assert.equal(opts.selection.mine, 2)
    assert.equal(opts.selection.counts[2], 2)
  }
  a.close()
  assert.equal((await settings(b)).host, true)
  b.send({ type: 'closeVote', id: ballot })
  assert.equal((await settings(b)).opts.map, 2)
  const c = await connect()
  c.send({ type: 'join', protocol: Tide.roomProtocol, id, rules: Tide.defaultRules, time: 20 })
  const first = (await settings(c)).opts.starter
  assert.ok(first === 0 || first === 1)
  assert.equal((await settings(b)).opts.starter, first)

  async function checkStart(client, round) {
    const msg = await settings(client)
    assert.equal(msg.round, round)
    assert.equal(msg.running, true)
    const { state } = await client.next('state')
    const expected = round === 1 ? first : 1-first
    assert.equal(msg.opts.starter, expected)
    assert.equal(state.starter, expected)
    assert.equal(state.turn, expected)
    assert.equal(state.clock, 60)
    assert.deepEqual(state.crates, [])
    for (const player of state.players) assert.deepEqual(player.ammo, custom.ammo)
  }
  b.send({ type: 'restart' })
  await checkStart(b, 1)
  await checkStart(c, 1)
  b.send({ type: 'rules', rules: Tide.defaultRules, time: 20 })
  b.close()
  assert.equal((await settings(c)).host, true)
  const rejoined = await connect()
  rejoined.send({ type: 'join', protocol: Tide.roomProtocol, id, secret })
  assert.equal((await settings(rejoined)).seat, 0)
  await settings(c)
  await delay(1550) // Room restart cooldown.
  c.send({ type: 'restart' })
  await checkStart(c, 2)
  await checkStart(rejoined, 2)
})
