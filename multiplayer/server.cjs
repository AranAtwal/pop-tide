const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path')
const { randomBytes, randomInt } = require('node:crypto')
const { WebSocketServer } = require('ws')
const Tide = require('../output/night-shift/arena')
const rooms = new Map()
const site = path.join(__dirname, '../_site')
const files = new Set(fs.readdirSync(site, {recursive:true, withFileTypes:true})
  .filter(f => f.isFile()).map(f => path.relative(site, path.join(f.parentPath,f.name)).split(path.sep).join('/')))
// Browsers need a seekable response to rejoin a cutscene partway through its cue.
const waveSizes = new Map([...files].filter(name=>name.endsWith('.wav'))
  .map(name=>[name,fs.statSync(path.join(site,name)).size]))
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0]
  if (url === '/health') return res.writeHead(200).end('ok')
  const name = url.slice(1) + (url.endsWith('/') ? 'index.html' : '')
  if (!files.has(name)) return res.writeHead(404).end()
  const type = {
    html: 'text/html; charset=utf-8',
    css: 'text/css',
    js: 'text/javascript',
    woff2: 'font/woff2',
    wav: 'audio/wav',
    jpg: 'image/jpeg',
    txt: 'text/plain; charset=utf-8',
  }
  const headers = { 'Content-Type': type[path.extname(name).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }
  const size = waveSizes.get(name)
  let range
  if (size) {
    headers['Accept-Ranges'] = 'bytes'
    headers['Content-Length'] = size
    const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
    if (match && req.method==='GET') {
      const start = Number(match[1])
      const end = match[2] ? Math.min(size-1,Number(match[2])) : size-1
      if (start>end) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
      headers['Content-Range'] = 'bytes '+start+'-'+end+'/'+size
      headers['Content-Length'] = end-start+1
      range = {start,end}
    }
  }
  res.writeHead(range ? 206 : 200, headers)
  fs.createReadStream(path.join(site, name),range)
    .on('error', () => res.destroy())
    .pipe(res)
})
const ws = new WebSocketServer({ server, maxPayload: 1024, path: '/',
  verifyClient({origin, req}) {
    const local = /^127[.]0[.]0[.]1:\d+$/.test(req.headers.host)
    const own = (local ? 'http://' : 'https://') + (process.env.RENDER_EXTERNAL_HOSTNAME || req.headers.host)
    return ws.clients.size < 72 && (origin === own || origin === 'https://aranatwal.github.io')
  },
})
const send = (client, data) => {
  if (client?.readyState === 1) client.send(JSON.stringify(data))
}
const isIsland = map => Number.isInteger(map) && map >= 0 && map < Tide.maps.length
const isTurnTime = time => [20, 35, 60].includes(time)
const isTeamCount = count => count === 0 || (Number.isInteger(count) && count >= 2 && count <= 5)
const isTurnOrder = order => order === 'teams' || order === 'players'
const teamSeats = r => r.opts.teamCount ? r.members.map(m => m.team) : null

function smallestTeam(r) {
  if (!r.opts.teamCount) return null
  const sizes = Array(r.opts.teamCount).fill(0)
  for (const m of r.members) sizes[m.team]++
  return sizes.indexOf(Math.min(...sizes))
}

function editTeams(r, m, msg) {
  const { teamCount } = r.opts
  if (msg.type === 'team') {
    if (!Number.isInteger(msg.team) || msg.team < 0 || msg.team >= teamCount) return
    // Seats shift when someone leaves. Never redirect an old click to the next guest.
    const target = r.members.find(p => p.memberId === msg.memberId)
    if (!target || (target !== m && m !== r.leader) || target.team === msg.team) return
    target.team = msg.team
  } else {
    if (m !== r.leader) return
    if (msg.type === 'turnOrder') {
      if (!isTurnOrder(msg.turnOrder) || r.opts.turnOrder === msg.turnOrder) return
      r.opts.turnOrder = msg.turnOrder
    } else if (msg.type === 'teamCount') {
      if (!isTeamCount(msg.teamCount) || teamCount === msg.teamCount) return
      r.opts.teamCount = msg.teamCount
      r.members.forEach((p, i) => { p.team = msg.teamCount ? i % msg.teamCount : null })
      r.departed.clear()
    } else if (msg.type === 'shuffleTeams' && teamCount) {
      const pool = r.members.slice()
      for (let i = 0; pool.length; i++) {
        const [p] = pool.splice(randomInt(pool.length), 1)
        p.team = i % teamCount
      }
      r.departed.clear()
    } else return
  }
  info(r)
}

function tally(r) {
  const counts = Tide.maps.map(() => 0)
  for (const m of r.members) if (m.vote != null) counts[m.vote]++
  return counts
}

// A ballot belongs to a connected seat. Retallying from the roster handles
// changed votes, departures and host transfers without moving anyone's vote.
function pickIsland(r, m, msg) {
  const { mode, id } = r.selection
  if (mode === 'voting') {
    if (msg.id !== id) return
    if (msg.type === 'vote') {
      if (!isIsland(msg.map) || m.vote === msg.map) return
      m.vote = msg.map
    } else {
      if (m !== r.leader) return
      if (msg.type === 'closeVote') {
        const counts = tally(r)
        const high = Math.max(...counts)
        if (!high) return
        const leaders = counts.flatMap((n, i) => n === high ? [i] : [])
        r.opts.map = leaders[randomInt(leaders.length)]
        r.selection = { mode: 'result', counts, tied: leaders.length > 1 }
      } else if (msg.type === 'cancelVote') {
        r.selection = { mode: 'host' }
      } else return
      for (const member of r.members) delete member.vote
    }
  } else {
    if (m !== r.leader) return
    if (mode === 'result') {
      if (msg.type !== 'editIsland') return
      r.selection = { mode: 'host' }
    } else if (msg.type === 'openVote') {
      r.selection = { mode: 'voting', id: ++r.voteNumber }
    } else if (msg.type === 'randomIsland') {
      r.opts.map = randomInt(Tide.maps.length)
      r.selection = { mode: 'random' }
    } else if (msg.type === 'island' && isIsland(msg.map)) {
      if (mode === 'host' && r.opts.map === msg.map) return
      r.opts.map = msg.map
      r.selection = { mode: 'host' }
    } else return
  }
  info(r)
}
// Draw once. Lobby changes reuse the same draw and reconnects never
// advance the rotation. No client supplies the starting seat.
function lobbyStarter(r, teams) {
  if (r.members.length < 2 || (teams && new Set(teams).size !== r.opts.teamCount)) return null
  return Tide.openingSeat(r.members.length, teams, r.opts.openingDraw)
}
function info(r) {
  const list = r.members.map((m) => ({
    memberId: m.memberId, name: m.name, online: !!m.client, host: r.leader === m,
  }))
  const teams = teamSeats(r)
  const counts = r.selection.mode === 'voting' ? tally(r) : null
  r.members.forEach((m, i) =>
    send(m.client, {
      kind: 'info', protocol: Tide.roomProtocol,
      id: r.id,
      seat: i,
      secret: m.secret,
      host: r.leader === m,
      list,
      round: r.round,
      running: !!r.match,
      // Only send each player their own choice and the shared totals.
      opts: r.match ? r.opts : {
        ...r.opts,
        starter: lobbyStarter(r, teams),
        teams,
        looks: r.members.map(m=>m.look),
        selection: counts ? { ...r.selection, counts, mine: m.vote ?? null } : r.selection,
      },
    }),
  )
}
function broadcast(r) {
  // Seats are fixed for the match. Recount connected voters on each
  // shared frame so a disconnect cannot leave an unreachable threshold.
  const scene = r.match.s.scene
  if (scene) {
    scene.skipVotes ??= []
    scene.skipNeeded = Math.floor(r.members.filter(m=>m.client).length/2)+1
    if (scene.skipVotes.length>=scene.skipNeeded) r.match.skipScene()
  }
  const str = JSON.stringify({ kind: 'state', state: r.match.s, round: r.round })
  for (const m of r.members)
    if (m.client?.readyState === 1 && m.client.bufferedAmount < 65536) m.client.send(str)
}
function valid({ type, a, b }) {
  switch (type) {
    case 'ghostChoice':
      return Number.isInteger(a) && a >= 0 && a < 3
    case 'ghostMove':
      return [-1, 0, 1].includes(a)
    case 'ghostDrop':
    case 'ghostPass':
      return true
    case 'dynamiteSide':
      return a === -1 || a === 1
    case 'tilt':
    case 'move':
      return [-1, 0, 1].includes(a)
    case 'aim':
      return (a === 1 || a === -1) && Number.isFinite(a) && Number.isFinite(b)
    case 'place':
      return Number.isFinite(a) && Number.isFinite(b)
    case 'select':
      return Number.isInteger(a) && a >= 0 && a < Tide.weapons.length
    case 'jump':
      return ['jump','flip','enter','backspace'].includes(a)
    case 'charge':
      return a === 'mouse' || a === 'precision'
    case 'practice':
      return typeof a === 'boolean'
    default:
      return ['pass', 'cancel', 'fire'].includes(type)
  }
}
ws.on('connection', (client, req) => {
  const loginTimer = setTimeout(() => { if (!m) client.terminate() }, 15000)
  let windowStart = Date.now(), messages = 0
  client.alive = true
  client.on('pong', () => { client.alive = true })
  client.on('error', () => client.terminate())
  let r, m
  const fail = (reason) => send(client, { kind: 'error', reason })
  client.on('message', (raw) => {
    if (Date.now() - windowStart >= 1000) { windowStart = Date.now(); messages = 0 }
    if (++messages > 600) return client.close(1008)
    let msg
    try {
      msg = JSON.parse(raw)
    } catch {
      return
    }
    if (!msg || typeof msg !== 'object') return
    if (!m) {
      if (msg.type !== 'join') return
      if (msg.protocol !== Tide.roomProtocol) return fail('Game versions differ. Refresh in a minute and try again.')
      if (msg.id) {
        r = rooms.get(msg.id)
        if (!r) return fail('Room expired. Create another room.')
        m = r.members.find((p) => p.secret === msg.secret)
        if (!m && (r.match || r.members.length >= 6)) return fail('Match started or room full.')
      } else {
        if (rooms.size >= 32) return fail('Please try later.')
        const { time = 35, rules = Tide.defaultRules, teamCount = 0, turnOrder = 'teams' } = msg
        if (!isTurnTime(time) || !Tide.validRules(rules) || !isTeamCount(teamCount) || !isTurnOrder(turnOrder))
          return fail('Invalid match settings.')
        const id = randomBytes(16).toString('hex')
        r = {
          id,
          round: 0,
          members: [],
          nextMemberId: 1,
          departed: new Map(),
          selection: { mode: 'host' },
          voteNumber: 0,
          opts: {
            map: isIsland(msg.map) ? msg.map : Tide.openingMatch.map,
            seed: Math.floor(Math.random() * 100000),
            time, rules, teamCount, turnOrder,
            openingDraw: randomInt(2 ** 32), matchIndex: 0,
          },
        }
        rooms.set(id, r)
      }
      if (!m) {
        const returning = r.departed.get(msg.secret)
        r.departed.delete(msg.secret)
        const base =
          String(msg.name || returning?.name || '')
            .replace(/[^a-zA-Z0-9 _-]/g, '')
            .trim()
            .slice(0, 10) || Tide.names[r.members.length]
        let name = base
        for (let suffix = r.members.length + 1; r.members.some(p => p.name === name); suffix++)
          name = base.slice(0, 7) + ' ' + suffix
        m = {
          name,
          secret: returning ? msg.secret : randomBytes(20).toString('hex'),
          memberId: returning ? returning.memberId : r.nextMemberId++,
          team: returning ? returning.team : smallestTeam(r),
          look: returning?.look ?? null,
        }
        r.members.push(m)
      }
      if (m.client) {
        // A replaced socket's close handler no longer owns the seat.
        if (r.members[r.match?.s.ghost?.seat] === m) r.match.command('ghostMove', 0)
        m.client.close()
      }
      m.client = client
      r.leader ??= m
      r.expiry = 0
      info(r)
      if (r.match) broadcast(r)
      return
    }
    if (m.client !== client) return
    if (!r.match && msg.type==='look') {
      if (!Tide.validLook(msg.look)) return
      m.look = msg.look
      return info(r)
    }
    if (!r.match && ['team', 'teamCount', 'turnOrder', 'shuffleTeams'].includes(msg.type))
      return editTeams(r, m, msg)
    if (msg.type === 'rules') {
      if (r.match || m !== r.leader || !isTurnTime(msg.time) || !Tide.validRules(msg.rules)) return
      // Commit the entire draft together, leaving any ongoing island vote intact.
      r.opts.time = msg.time
      r.opts.rules = msg.rules
      return info(r)
    }
    if (!r.match && msg.type !== 'restart') return pickIsland(r, m, msg)
    if (r.selection.mode === 'voting') return
    if (msg.type === 'restart' && Date.now() - (r.lastStart || 0) < 1500) return fail('Try again in a moment.')
    if (msg.type === 'restart' && m === r.leader && r.members.length >= 2) {
      if (r.members.some((p) => !p.client)) return fail('Waiting for disconnected players.')
      const teams = teamSeats(r)
      if (teams && new Set(teams).size !== r.opts.teamCount) return info(r)
      r.departed.clear()
      r.opts = {
        ...(r.match ? Tide.nextMatch(r.opts) : {...r.opts, starter: lobbyStarter(r, teams)}),
        teams,
        count: r.members.length,
        humans: r.members.length,
        names: r.members.map((p) => p.name),
        looks: r.members.map(p=>p.look),
        // The first match uses the island everyone saw in the lobby.
        seed: r.match ? Math.floor(Math.random() * 100000) : r.opts.seed,
      }
      r.lastStart = Date.now()
      r.match = Tide.make(r.opts)
      r.match.s.started = true
      r.round++
      info(r)
      broadcast(r)
      return
    }
    if (!r.match || msg.round !== r.round || msg.turn !== r.match.s.n) return
    const scene = r.match.s.scene
    if (scene) {
      if (msg.type==='skipScene') {
        const voter = r.members.indexOf(m)
        scene.skipVotes ??= []
        if (!scene.skipVotes.includes(voter)) scene.skipVotes.push(voter)
      }
      return
    }
    if (!valid(msg)) return
    const {ghost,turn} = r.match.s
    if (r.members[ghost?.seat ?? turn] !== m || !!ghost !== msg.type.startsWith('ghost')) return
    if (msg.type === 'practice') r.match.s.practice = msg.a
    else r.match.command(msg.type, msg.a, msg.b)
  })
  client.on('close', () => {
    clearTimeout(loginTimer)
    if (!m || m.client !== client) return
    m.client = null
    if (!r.match) {
      r.members = r.members.filter((p) => p !== m)
      // A refresh can reclaim its assignment without reserving a seat or ballot.
      r.departed.set(m.secret, { memberId: m.memberId, team: m.team, name: m.name, look: m.look })
      if (r.departed.size > 6) r.departed.delete(r.departed.keys().next().value)
    } else if (r.match.s.scene) {
      const scene = r.match.s.scene
      scene.skipVotes = (scene.skipVotes || []).filter(i=>r.members[i]!==m)
    } else if (r.match.s.ghost) {
      if (r.members[r.match.s.ghost.seat] === m) r.match.command('ghostMove', 0)
    } else if (r.members[r.match.s.turn] === m) {
      r.match.command('move', 0)
      r.match.command('tilt', 0)
      r.match.s.practice = false
      r.match.command('cancel')
    }
    if (r.leader === m) r.leader = r.members.find((p) => p.client)
    if (!r.members.length) rooms.delete(r.id)
    if (!r.leader) r.expiry = Date.now() + 300000
    info(r)
  })
})
setInterval(() => {
  for (const client of ws.clients) {
    if (!client.alive) client.terminate()
    else { client.alive = false; client.ping() }
  }
}, 30000).unref()
let last = performance.now(),
  acc = 0
setInterval(() => {
  const now = performance.now()
  acc += Math.min(0.25, (now - last) / 1000)
  last = now
  const steps = Math.floor(acc / Tide.dt)
  acc -= steps * Tide.dt
  for (const [key, r] of rooms) {
    if (r.expiry) {
      if (Date.now() > r.expiry) rooms.delete(key)
      continue
    }
    if (!r.match || r.match.s.over) continue
    for (let i = 0; i < steps; i++) r.match.tick()
    broadcast(r)
  }
}, 1000 / 30).unref()
server.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () =>
  console.log('Pop Tide listening on port ' + server.address().port),
)
