const $ = (id) => document.getElementById(id),
  panel = $('panel')
let game,
  s,
  opts = Tide.openingMatch || { count: 2, humans: 1, map: 0, time: 35, seed: 32 },
  tip = ''
let followFlight = null,
  manualView = false,
  focus = null
let chargeStart = 0,
  zoom = 1,
  cx = 800,
  cy = 450,
  drag = null,
  mouse = { x: 0, y: 0 },
  held = false,
  sprint = false,
  muted = false,
  lastVolume = 100,
  masterGain,
  sound
const keys = new Set(),
  buttons = []
let online = false,
  socket = null,
  seat = -1,
  room = '',
  host = false
const who = () => s.players[s.turn],
  mine = () => !who().bot && (!online || (ready && seat === s.turn)),
  myTurn = () => s.phase === 'aim' && mine(),
  retreating = () => game.canRetreat() && mine(),
  accelerating = () => !online && who().bot && s.phase !== 'end' && sprint
function send(data) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(data))
}
function cmd(type, a, b) {
  if (!myTurn() && !(retreating() && ['move', 'jump', 'flip'].includes(type))) return
  if (online) send({ type, a, b, round, turn: s.n })
  else game.command(type, a, b)
}
function audioStart() {
  if (!muted) {
    if (!sound) {
      sound = new AudioContext()
      masterGain = sound.createGain()
      masterGain.gain.value = lastVolume / 100
      masterGain.connect(sound.destination)
    }
    if (sound.state === 'suspended') sound.resume()
  }
}
function tone(f, to, d, wave = 'sine', volume = 0.08) {
  if (!sound || muted) return
  const o = sound.createOscillator(),
    v = sound.createGain(),
    t = sound.currentTime
  o.type = wave
  o.frequency.value = f
  o.frequency.exponentialRampToValueAtTime(to, t + d)
  v.gain.value = volume
  v.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(v).connect(masterGain)
  o.start()
  o.stop(t + d)
}
function start(o) {
  ended = false
  opts = o
  game = Tide.make(o)
  s = game.s
  window.initScene?.(game)
  tip = ''
  sprint = false
  keys.clear()
  held = false
  home()
}
function fitZoom() {
  return Math.min(W / game.width, H / game.height)
}
function home() {
  drag = null
  followFlight = null
  manualView = false
  focus = null
  zoom = fitZoom()
  cx = game.width / 2
  cy = game.height / 2
}
function clampCamera() {
  cx = clamp(cx, 800 / zoom, game.width - 800 / zoom)
  cy = clamp(cy, 450 / zoom, game.height - 450 / zoom)
}
// Follow the action in each viewer's own camera. Nothing here writes to the
// match or waits for an animation before the next player can act.
function followContacts(shot, players, events) {
  for (const e of events) {
    if (e.k === 'hurt' && !e.fall && players[e.player].hp && e.v > (shot.damage || 0)) {
      shot.player = e.player
      shot.damage = e.v
    }
    if (e.k === 'bump') shot.player = e.player
  }
}
function impactTarget(shot, players) {
  const moving = players.filter(p => p.hp && p.knocked)
  let lead = players[shot.player]
  if (!lead?.hp || (!lead.knocked && moving.length)) {
    lead = moving[0]
    if (!lead) return
    shot.player = players.indexOf(lead)
  }
  // Bias towards the recipient of a collision. Include the other moving
  // bodies in the frame so a chain reads as a single continuous action.
  let left = lead.x, right = lead.x, top = lead.y, bottom = lead.y
  for (const p of moving) {
    // Allow for camera lag, especially when one victim falls off a ledge
    // while the other is still skidding across its top.
    const x = p.x + .14 * p.vx, y = p.y + .16 * p.vy
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  const speed = Math.min(1, Math.hypot(lead.vx, lead.vy) / 350)
  return {
    x: .3 * lead.x + .35 * (left + right) + .07 * lead.vx,
    y: .14 * lead.y + .43 * (top + bottom) - 35 + .025 * lead.vy,
    // Leave room for the damage labels above and the inventory below.
    scale: Math.min(shot.zoom * (1.09 - .19 * speed),
      1040 / (right - left + 80), 490 / (bottom - top + 84)),
  }
}
function returnView(shot, d, toSight = false) {
  // Interpolate the screen edges together so even a corner of the big
  // island stays anchored. Long skids can finish on the turn-change tick.
  const from = shot.returning ??= { cx, cy, zoom, age: 0 }
  from.age += d
  const t = Math.min(1, from.age / (toSight ? .22 : shot.duration))
  if (t === 1 && !toSight) return home()
  const keep = 1 - t * t * (3 - 2 * t)
  const x = toSight ? shot.cx : game.width / 2, y = toSight ? shot.cy : game.height / 2
  const scale = toSight ? shot.zoom : fitZoom()
  zoom = scale + keep * (from.zoom - scale)
  cx = x + (from.cx - x) * from.zoom * keep / zoom
  cy = y + (from.cy - y) * from.zoom * keep / zoom
}
function trackCamera(d, events, reduced) {
  if (s.phase === 'tide' || s.phase === 'end') {
    home()
    return
  }
  if (retreating() && (s.move || !who().ground)) {
    // A retreat is a positioning decision. Keep the character in view.
    home()
    return
  }
  // A point-blank shot can enter settle between successive room snapshots.
  if (events.some(e => e.k === 'fire') && !drag && s.phase !== 'aim') {
    const duration = .32 + .06 * Math.log2(zoom / fitZoom())
    followFlight = zoom > fitZoom() ? { n: s.n, zoom, cx, cy, duration } : null
    manualView = false
    focus = null
  }
  const shot = followFlight
  if (shot && shot.n !== s.n) {
    if (reduced || s.move || !who().ground) return home()
    if (!held && !s.power) return returnView(shot, d)
    // The next player started charging before the pullback finished.
    // Freeze the exact cursor-to-world mapping used for that input.
    manualView = true
    followFlight = null
    return
  }
  if (s.phase === 'aim') {
    // The second shotgun shell uses the same sight line as the first.
    if (shot && s.secondShell) {
      ;({ cx, cy, zoom } = shot)
      manualView = true
    }
    followFlight = null
    if (drag || zoom <= fitZoom()) return
    const p = who()
    if (s.move || !p.ground) manualView = false
    if (manualView) return
    // Leave room ahead without dragging the cursor as a player lines up a throw.
    const dx = p.x - cx,
      dy = p.y - 60 - cy
    cx += dx - clamp(dx, -455 / zoom, 455 / zoom)
    cy += dy - clamp(dy, -225 / zoom, 215 / zoom)
    clampCamera()
    return
  }
  if (!shot || manualView || drag) return
  if (!reduced && !s.shots.length) {
    if (s.secondShell && s.delay <= .22) return returnView(shot, d, true)
    if (s.phase === 'settle' && s.delay <= shot.duration && !s.players.some(p => p.hp && p.knocked)) {
      return returnView(shot, d)
    }
  }
  followContacts(shot, s.players, events)
  for (const e of events) {
    if (['pop', 'chip', 'splash', 'bump'].includes(e.k)) focus = { x: e.x, y: e.y }
  }
  const b = s.shots[Math.floor(s.shots.length / 2)]
  if (b) {
    focus = b.item === Tide.AIRSTRIKE
      ? { x: b.x, y: Math.max(game.height / 4, b.y) }
      : { x: b.x + b.vx * 0.12, y: b.y + b.vy * 0.09 }
  } else if (!reduced) focus = impactTarget(shot, s.players) || focus
  if (!focus) return
  if (focus.scale) {
    const target = clamp(focus.scale, fitZoom(), 2.3)
    zoom += (target - zoom) * (1 - Math.exp(-d * 5))
  }
  const blend = 1 - Math.exp(-d * (b ? 9 : 7))
  const tx = clamp(focus.x, 800 / zoom, game.width - 800 / zoom)
  const ty = clamp(focus.y, Math.min(450 / zoom, focus.y + 255 / zoom), game.height - 450 / zoom)
  cx += (tx - cx) * blend
  cy += (ty - cy) * blend
  cx = clamp(cx, 800 / zoom, game.width - 800 / zoom)
  cy = Math.min(cy, game.height - 450 / zoom)
}
function coords(e) {
  const r = canvas.getBoundingClientRect()
  return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }
}
function world() {
  return { x: (mouse.x - 800) / zoom + cx, y: (mouse.y - 450) / zoom + cy }
}
canvas.onwheel = (e) => {
  e.preventDefault()
  followFlight = null
  mouse = coords(e)
  const pre = world()
  zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), fitZoom(), 2.3)
  manualView = zoom > fitZoom()
  cx += pre.x - world().x
  cy += pre.y - world().y
  clampCamera()
}
canvas.oncontextmenu = (e) => e.preventDefault()
function point() {
  const p = who(),
    { x, y } = world()
  cmd('aim', x > p.x ? 1 : -1, (Math.atan2(p.y - 20 - y, Math.abs(x - p.x)) * 180) / Math.PI)
}
canvas.onpointermove = (e) => {
  mouse = coords(e)
  if (drag) {
    cx = drag.cx + (drag.x - mouse.x) / zoom
    cy = drag.cy + (drag.y - mouse.y) / zoom
    clampCamera()
  } else if (myTurn() && s.item < 3) point()
}
canvas.onpointerdown = (e) => {
  audioStart()
  mouse = coords(e)
  if (e.button !== 0) {
    followFlight = null
    manualView = zoom > fitZoom()
    drag = { ...mouse, cx, cy }
    canvas.setPointerCapture(e.pointerId)
    return
  }
  if (!myTurn()) return
  if (s.item >= 3) cmd('place', world().x, world().y)
  else {
    point()
    held = true
    chargeStart = performance.now()
    cmd('charge')
  }
}
window.onpointerup = (e) => {
  if (e.button === 0 && held) {
    held = false
    cmd(performance.now() - chargeStart < 140 ? 'cancel' : 'fire')
  }
  if (e.button !== 0) drag = null
}
function release() {
  sprint = false
  keys.clear()
  held = false
  drag = null
  cmd('move', 0)
  cmd('tilt', 0)
  cmd('cancel')
}
onblur = release
function select(i) {
  cmd('select', i)
  tone(520, 710, 0.1)
}
function movement() {
  cmd(
    'move',
    Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft')),
  )
}
onkeydown = (e) => {
  if (panel.open) return
  if (e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  audioStart()
  if (e.code === 'Escape') {
    if (s.power || held) release()
    else menu()
    return
  }
  if (e.code === 'KeyF') return home()
  if (e.code === 'KeyH') return help()
  if (e.code === 'KeyE' && !online) {
    sprint = true
    return
  }
  if (!myTurn() && !retreating()) return
  keys.add(e.code)
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') cmd('tilt', e.code === 'ArrowUp' ? 1 : -1)
  if (['KeyA', 'KeyD', 'ArrowRight', 'ArrowLeft'].includes(e.code)) movement()
  if (e.code === 'KeyW' || e.code === 'Enter') cmd('jump')
  if (e.code === 'KeyS') cmd('flip')
  if (!myTurn()) return
  if (e.code === 'Space') {
    chargeStart = performance.now()
    cmd('charge')
  }
  if (e.code === 'KeyP') cmd('pass')
  if (/^[1-5]$/.test(e.key)) select(+e.key - 1)
}
onkeyup = (e) => {
  if (e.code === 'KeyE') sprint = false
  keys.delete(e.code)
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown')
    cmd('tilt', keys.has('ArrowUp') ? 1 : keys.has('ArrowDown') ? -1 : 0)
  if (['KeyA', 'KeyD', 'ArrowRight', 'ArrowLeft'].includes(e.code)) movement()
  if (e.code === 'Space') cmd(performance.now() - chargeStart < 140 ? 'cancel' : 'fire')
}
const mixer = $('mixer'), speaker = $('audio'), volume = $('volume')
function setVolume(percent) {
  muted = percent === 0
  if (!muted) lastVolume = percent
  speaker.classList.toggle('off', muted)
  speaker.setAttribute('aria-pressed', String(muted))
  speaker.title = muted ? 'Unmute sounds' : 'Mute sounds'
  if (volume) {
    volume.value = percent
    volume.setAttribute('aria-valuetext', percent + '%')
    volume.style.setProperty('--level', percent + '%')
    $('level').textContent = percent + '%'
  }
  audioStart()
  // A short ramp also changes sounds already playing without an audible click.
  if (masterGain) masterGain.gain.setTargetAtTime(percent / 100, sound.currentTime, 0.006)
}
speaker.onclick = () => {
  setVolume(muted ? lastVolume : 0)
  tone(460, 850, 0.25)
}
if (mixer) {
  volume.oninput = () => setVolume(volume.valueAsNumber)
  volume.onchange = () => tone(520, 710, 0.1)
  volume.onpointerup = () => volume.blur()
  // Keep native keyboard adjustments from moving, aiming or jumping.
  mixer.onkeydown = mixer.onkeyup = (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || (e.target === volume && e.code.startsWith('Arrow'))) {
      e.stopPropagation()
    }
  }
  panel.addEventListener('close', () => {
    if (!panel.open) $('fullscreen').before(mixer)
  })
}
$('fullscreen').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
items.forEach(([name, hint], i) => {
  const button = document.createElement('button')
  button.innerHTML =
    '<small>' + (i + 1) + '</small><b></b><canvas width="96" height="96"></canvas>' + name
  button.onclick = () => select(i)
  button.onmouseenter = () => (tip = hint)
  button.onmouseleave = () => (tip = '')
  button.setAttribute('aria-label', name)
  window.drawTool?.(button, i)
  $('tools').append(button)
  buttons.push(button)
})
// Reuse one set of local controls inside modal menus while the toolbar is inert.
const volumeRow = mixer ? '<div class="volume-row">Master volume</div>' : ''
function dialog(title, body, close = true) {
  release()
  tip = ''
  panel.innerHTML =
    (close ? '<button id="close" aria-label="Close">×</button>' : '') + '<h1>' + title + '</h1>' + body
  panel.querySelector('.volume-row')?.append(mixer)
  if (close)
    $('close').onclick = () => {
      if (s.over) finish()
      else panel.close()
    }
  if (!panel.open) panel.showModal()
}
if (typeof window.help === 'function') $('help').onclick = help
function field(id, title, values, sel) {
  return (
    '<label>' +
    title +
    '<select id="' +
    id +
    '">' +
    values
      .map(
        ([val, t]) =>
          '<option value="' + val + '" ' + (val === sel ? 'selected' : '') + '>' + t + '</option>',
      )
      .join('') +
    '</select></label>'
  )
}
function setupFields() {
  return (
    field(
      'map',
      'Island',
      maps.map((m, i) => {
        const { width, height } = Tide.dimensions(i)
        return [i, width > W ? m + ' · ' + width + '×' + height : m]
      }),
      opts.map,
    ) +
    field(
      'time',
      'Turn length',
      [20, 35, 60].map((t) => [t, t + ' seconds']),
      opts.time,
    )
  )
}
function menu() {
  if (online) return roomMenu()
  const nums = [2, 3, 4, 5, 6].map((n) => [n, n])
  dialog(
    'Set up a match',
    field('count', 'Players', nums, opts.count) +
      field('humans', 'On this PC', [], 0) +
      setupFields() +
      volumeRow +
      '<details><summary>Player names</summary><div id="names"></div></details><p class="mini">Extra seats go to computer players. Share one keyboard to play with friends.</p><div class="row"><button id="again">Restart</button><button id="play" class="primary">New match</button></div>' +
      (location.protocol.startsWith('http')
        ? '<div class="row"><button id="room">Private room</button></div>'
        : ''),
  )
  function counts() {
    $('humans').innerHTML = Array.from(
      { length: +$('count').value },
      (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + ' human' + (i ? 's' : '') + '</option>',
    ).join('')
    $('humans').value = Math.min(opts.humans, +$('count').value)
    $('names').innerHTML = Tide.names
      .slice(0, +$('count').value)
      .map(
        (name, i) =>
          '<label>Seat ' +
          (i + 1) +
          '<input maxlength="10" value="' +
          (opts.names?.[i] || name) +
          '"></label>',
      )
      .join('')
  }
  counts()
  $('count').onchange = counts
  $('again').onclick = rematch
  $('play').onclick = () => {
    const names = Array.from(
      $('names').children,
      (row, i) => row.lastElementChild.value.replace(/[^a-zA-Z0-9 _-]/g, '').trim() || Tide.names[i],
    )
    start({
      names,
      count: +$('count').value,
      humans: +$('humans').value,
      map: +$('map').value,
      time: +$('time').value,
      seed: Math.floor(Math.random() * 100000),
    })
    panel.close()
  }
  if ($('room')) $('room').onclick = () => roomForm('')
}
$('menu').onclick = menu
function rematch() {
  if (online) send({ type: 'restart' })
  else start(opts)
  panel.close()
}
function finish() {
  tone(400, 1000, 0.75)
  const closing = s.lost.length
    ? '<p>' +
      s.lost.join(' & ') +
      (s.result === 'HIGH TIDE' && s.tideLosses === s.lost.length
        ? ' lost to the tide.'
        : ' eliminated.') +
      '</p>'
    : ''
  const rows = s.players
    .map(
      (p, i) =>
        '<tr style="color:' +
        colors[i] +
        '"><td>' +
        p.name +
        '</td><td>' +
        p.throws +
        '</td><td>' +
        p.damage +
        '</td><td>' +
        p.hp +
        '</td></tr>',
    )
    .join('')
  dialog(
    s.over,
    '<p>' +
      maps[s.map] +
      ' · ' +
      (s.n + 1) +
      ' turn' +
      (s.n ? 's' : '') +
      '</p>' +
      closing +
      '<table><tr><th>Player</th><th>Throws</th><th>Damage</th><th>HP</th></tr>' +
      rows +
      '</table><div class="row"><button id="setup">Match options</button>' +
      (!online || host ? '<button id="replay" class="primary">Rematch</button>' : '') +
      '</div>',
    false,
  )
  if ($('replay')) $('replay').onclick = rematch
  $('setup').onclick = menu
}
panel.oncancel = (e) => {
  if (s.over || (online && (seat < 0 || !ready))) e.preventDefault()
}

let last = performance.now(),
  acc = 0,
  turnNumber = 0,
  ended = false
function frame(t) {
  const d = Math.max(0, Math.min(0.125, (t - last) / 1000))
  last = t
  if (!panel.open || (online && ready && round !== -1)) {
    if (online && myTurn()) {
      const practice = keys.has('ShiftLeft') || keys.has('ShiftRight')
      if (practice !== !!s.practice) cmd('practice', practice)
    }
    if (!online) {
      s.practice = myTurn() && (keys.has('ShiftLeft') || keys.has('ShiftRight'))
      const fast = accelerating()
      acc += d * (fast ? 3 : 1)
      while (acc >= Tide.dt) {
        game.tick()
        acc -= Tide.dt
        if (fast && !accelerating()) {
          // Never spend a human player's time on fast-forward.
          acc = 0
          sprint = false
          break
        }
      }
    }
    if (s.n !== turnNumber) {
      if (!who().bot) sprint = false
      keys.clear()
      held = false
      if (!followFlight) home()
      tone(610, 870, 0.19)
      turnNumber = s.n
    }
    paintGame(t, d * (accelerating() ? 3 : 1))
    if (s.over && !ended) finish()
    ended = !!s.over
  }
  requestAnimationFrame(frame)
}
// Menus and blur handlers can run while the browser is still fetching artwork.
start(opts)
if (window.paintGame) requestAnimationFrame(frame)
// Rooms use the same simulation on the host. Clients render authoritative snapshots.
let roster = [],
  round = -1,
  ready = false,
  roomOpts = {},
  connectedName = ''
function roomForm(id) {
  dialog(
    id ? 'Join private match' : 'Private match',
    '<label>Nickname<input id="name" maxlength="10" placeholder="Pip"></label>' +
      (id ? '' : setupFields()) +
      volumeRow +
      '<div class="row"><button class="primary" id="join">' +
      (id ? 'Join' : 'Create room') +
      '</button></div>',
  )
  $('join').onclick = () => {
    // Guests can hear the opening shot before they get a turn of their own.
    audioStart()
    room = id
    connectedName = $('name').value
    if (!id) roomOpts = { map: +$('map').value, time: +$('time').value }
    connect()
  }
}
function leave() {
  online = ready = host = false
  roomOpts = {}
  socket?.close()
  socket = null
  room = ''
  seat = -1
  round = -1
  history.replaceState({}, '', location.pathname)
  start({ map: 0, count: 2, humans: 1, time: 35, seed: 32 })
  panel.close()
}
function roomMenu() {
  const list = roster
    .map((p, i) => '<p>' + p.name + (i === seat ? ' (you)' : '') + (p.online ? '' : ' • away') + '</p>')
    .join('')
  dialog(
    'Private match',
    list +
      (ready
        ? '<p class="mini">The clock keeps running while this menu is open.</p>'
        : '<p>Send this link to your friends.</p><input id="invite" readonly><button id="copy">Copy</button>') +
      volumeRow +
      '<div class="row"><button id="leave">Leave</button>' +
      (host
        ? '<button class="primary" id="begin">' + (ready ? 'Restart' : 'Start match') + '</button>'
        : '') +
      '</div><p class="mini" id="message"></p>',
    ready,
  )
  $('leave').onclick = leave
  if ($('begin')) {
    $('begin').disabled = roster.length < 2 || roster.some((p) => !p.online)
    $('begin').onclick = () => send({ type: 'restart' })
  }
  if ($('copy')) {
    $('invite').value = location.href
    $('copy').onclick = async () => {
      $('invite').select()
      try {
        await navigator.clipboard.writeText(location.href)
        $('copy').textContent = 'Copied'
      } catch {
        $('copy').textContent = 'Ctrl+C'
      }
    }
  }
}
function connect() {
  online = true
  ready = false
  seat = -1
  dialog('Connecting…', '<p>The free server may take a minute to wake up.</p><button id="leave">Leave</button>', false)
  $('leave').onclick = leave
  const ws = (socket = new WebSocket(
    document.querySelector('meta[name="room-server"]')?.content ||
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host,
  ))
  ws.onopen = () => {
    if (socket !== ws) return
    send({
      type: 'join',
      name: connectedName,
      id: room,
      secret: sessionStorage.getItem('tide:' + room),
      map: roomOpts.map, time: roomOpts.time,
    })
  }
  ws.onmessage = (e) => {
    if (socket !== ws) return
    const msg = JSON.parse(e.data)
    if (msg.kind === 'error') {
      if ($('message')) { $('message').textContent = msg.reason; return }
      dialog(
        'Room unavailable',
        '<p>' + msg.reason + '</p><button id="leave">Back to local</button>',
        false,
      )
      $('leave').onclick = leave
      return
    }
    if (msg.kind === 'info') {
      room = msg.id
      seat = msg.seat
      host = msg.host
      roster = msg.list
      ready = msg.running
      history.replaceState({}, '', '?room=' + room)
      sessionStorage.setItem('tide:' + room, msg.secret)
      roomOpts = msg.opts
      if (!ready || ($('leave') && round !== -1)) roomMenu()
      if (ready && s.over && $('setup')) finish()
      if (!ready) return
      if (round !== -1 && round === msg.round && $('leave') && !s.over) panel.close()
      return
    }
    if (msg.kind !== 'state') return
    if (round !== msg.round) {
      start(roomOpts)
      round = msg.round
      ended = false
      panel.close()
    }
    const { players, ...state } = msg.state
    for (const m of state.changes.slice(s.changes.length)) Tide.edit(game.mask, m, game.width)
    // Keep the same player objects used by placement and trajectory previews.
    players.forEach((p, i) => Object.assign(s.players[i], p))
    for (const key of Object.keys(s)) {
      if (key !== 'players' && !(key in state)) delete s[key]
    }
    Object.assign(s, state)
  }
  ws.onclose = () => {
    if (socket !== ws) return
    round = -1
    seat = -1
    dialog(
      'Connection lost',
      '<button id="retry">Reconnect</button> <button id="leave">Leave</button>',
      false,
    )
    $('retry').onclick = connect
    $('leave').onclick = leave
  }
}
// Open invitations after the remaining client scripts have loaded.
document.addEventListener('DOMContentLoaded', () => {
  if (!location.protocol.startsWith('http')) return
  const code = new URLSearchParams(location.search).get('room')
  if (code && /^[a-f0-9]{32}$/.test(code)) {
    if (sessionStorage.getItem('tide:' + code)) {
      room = code
      connect()
    } else roomForm(code)
  }
})
