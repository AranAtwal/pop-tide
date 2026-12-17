const $ = (id) => document.getElementById(id),
  panel = $('panel')
let game,
  s,
  opts = { count: 2, humans: 1, map: 0, time: 35, seed: 32 },
  effects = [],
  trail = [],
  lastEvent = 0,
  tip = '',
  shake = 0
let followFlight = false,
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
    sound ??= new AudioContext()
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
  o.connect(v).connect(sound.destination)
  o.start()
  o.stop(t + d)
}
function eventFX(e) {
  const { k, x, y, v } = e
  const notes = {
    jump: [260, 680, 0.22],
    pop: [144, 25, 0.58, 'triangle', 0.35],
    fire: [340, 890, 0.19],
    grow: [360, 900, 0.3],
    bounce: [380, 160, 0.2],
    blink: [1200, 290, 0.3],
    split: [960, 580, 0.2],
    bonus: [440, 1220, 0.4],
    splash: [520, 90, 0.45],
  }
  if (notes[k]) tone(...notes[k])
  if (followFlight && (k === 'pop' || k === 'splash')) focus = { x, y }
  if (k === 'pop') {
    shake = 9
    tone(77, 26, 0.3, 'sawtooth', 0.14)
  }
  if (k === 'hurt') {
    const combined = effects.find((f) => f.damage && f.player === e.player && f.life > 0.8)
    if (combined) {
      combined.damage += v
      combined.life = 1.35
    } else effects.push({ damage: v, player: e.player, life: 1.35 })
  }
  if (k === 'bonus') effects.push({ x, y: y - 75, life: 1.35, txt: 'Restocked!' })
  if (['pop', 'blink', 'splash', 'grow', 'split'].includes(k)) {
    const palette =
      k === 'pop'
        ? ['#ffd238', '#ff7c46', '#fff4ac', '#6b3842']
        : k === 'grow'
          ? ['#d5f970', '#83e36a']
          : ['#c5ffff', '#74caff', '#fff9e9']
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.28,
        f = 80 + Math.random() * 360
      effects.push({
        x,
        y,
        life: 0.32 + Math.random() * 0.52,
        vx: Math.cos(a) * f,
        vy: Math.sin(a) * f - 150,
        r: 4 + Math.random() * 15,
        col: palette[i % palette.length],
      })
    }
    if (k === 'pop') effects.push({ x, y, life: 0.38, boom: v })
  }
}
function start(o) {
  drawn = 0
  ended = false
  opts = o
  game = Tide.make(o)
  s = game.s
  backdrop(s.map)
  landscape(game)
  lastEvent = 0
  effects = []
  trail = []
  tip = ''
  sprint = false
  keys.clear()
  held = false
  home()
}
function home() {
  followFlight = false
  manualView = false
  focus = null
  zoom = 1
  cx = 800
  cy = 450
}
function clampCamera() {
  cx = clamp(cx, 800 / zoom, W - 800 / zoom)
  cy = clamp(cy, 450 / zoom, H - 450 / zoom)
}
function trackCamera(d) {
  if (s.phase === 'tide' || s.phase === 'end') {
    home()
    return
  }
  if (retreating() && (s.move || !who().ground)) {
    // A retreat is a positioning decision. Keep the character in view.
    zoom = 1
    cx = 800
    cy = 450
    followFlight = false
    manualView = false
    focus = null
    return
  }
  if (s.phase === 'aim') {
    if (drag || zoom <= 1) return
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
  if (s.phase === 'fly' && !followFlight) {
    followFlight = true
    manualView = false
  }
  if (!followFlight || manualView || drag) return
  const b = s.shots[Math.floor(s.shots.length / 2)]
  if (b) focus = { x: b.x + b.vx * 0.12, y: b.y + b.vy * 0.09 }
  if (!focus) return
  const blend = 1 - Math.exp(-d * 9)
  const tx = clamp(focus.x, 800 / zoom, W - 800 / zoom)
  const ty = clamp(focus.y, Math.min(450 / zoom, focus.y + 255 / zoom), H - 450 / zoom)
  cx += (tx - cx) * blend
  cy += (ty - cy) * blend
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
  mouse = coords(e)
  manualView = true
  const pre = world()
  zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 1, 2.3)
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
    manualView = true
    drag = { ...mouse, cx, cy }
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
$('audio').onclick = () => {
  muted = !muted
  $('audio').classList.toggle('off', muted)
  $('audio').title = muted ? 'Enable sounds' : 'Mute sounds'
  audioStart()
  tone(460, 850, 0.25)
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
  c = button.querySelector('canvas').getContext('2d')
  icon(i, 48, 49, 1.9)
  c = ctx
  $('tools').append(button)
  buttons.push(button)
})
function dialog(title, body, close = true) {
  release()
  tip = ''
  panel.innerHTML =
    (close ? '<button id="close" aria-label="Close">×</button>' : '') + '<h1>' + title + '</h1>' + body
  if (close)
    $('close').onclick = () => {
      if (s.over) finish()
      else panel.close()
    }
  if (!panel.open) panel.showModal()
}
function help() {
  dialog(
    'How to play',
    '<p>Last one above water wins. Each turn gives you one throw. Move with A / D. Run and jump with W for distance, or face away and press S to flip high backwards. After release, keep moving for up to two seconds while your fruit flies. An impact on you ends this window. Long falls hurt!</p><p>Aim with the mouse or ↑ ↓. Hold left click or Space to charge. Release to throw. Gold ticks mark your last power. In local games, hold Shift for slower charging and an extended arc up to the first bounce or split. Esc cancels a charge. P passes.</p><p>Choose with 1–5. Hover over an item for its special rule. Collect winged crates to heal and refill Starfruit and Blink.</p><p>Scroll to zoom, right-drag to pan, F to reset. With 3+ players the first round has reduced sideways knockback. After four rounds the sea rises every turn. The dashed line marks the next level.</p><p class="mini">' +
      (online
        ? 'Online turns continue while menus are open.'
        : 'Hold E to speed through CPU turns. Local play pauses while this menu is open.') +
      '</p>',
  )
}
$('help').onclick = help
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
      maps.map((m, i) => [i, m]),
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

function waves(t) {
  c.fillStyle = fade(s.tide, H, '#239fcc', '#08649d', '#164578')
  c.fillRect(0, s.tide, W, H - s.tide)
  for (let k = 0; k < 3; k++) {
    c.beginPath()
    c.moveTo(0, s.tide + 42)
    for (let x = 0; x <= W; x += 6)
      c.lineTo(x, s.tide + k * 6 + 4 * Math.sin(x / 26 + t / 390 + k) + 3 * Math.cos(x / 11 - t / 450))
    c.lineTo(W, s.tide + 42)
    c.fillStyle = ['#e4ffff', '#5fe1e6', '#229dcc'][k]
    c.fill()
  }
  for (let x = 0; x < W; x += 21)
    oval(x, s.tide + 23 + ((x * 357) % 71) + Math.sin(x + t / 200) * 2, 4 + (x % 15), 1.8, '#a4edff77')
}
function tideGuide() {
  const level = game.nextTide()
  if (level >= s.tide || s.phase !== 'aim') return
  c.save()
  c.setLineDash([10, 10])
  c.lineWidth = 3
  c.strokeStyle = '#e0ffff'
  c.beginPath()
  c.moveTo(0, level)
  c.lineTo(W, level)
  c.stroke()
  c.lineDashOffset = 10
  c.strokeStyle = '#136692'
  c.stroke()
  c.restore()
}
function crate(t) {
  at(
    s.crate.x,
    s.crate.y - 19,
    1,
    () => {
      for (const d of [-1, 1]) {
        c.save()
        c.scale(d, 1)
        path('M10 8Q37 9 42 -14L8 -4Z', white, 3)
        c.restore()
      }
      box(-18, -18, 36, 36, 4, '#f49543', 3)
      box(-5, -17, 10, 34, 1, '#ffe57f')
      box(-17, -4, 34, 8, 1, '#ffe57f')
      text('+', 0, 9, 30, white, 4)
    },
    0.06 * Math.sin(t / 190),
  )
}
function aimGuide(p) {
  if (s.item >= 3) {
    if (!myTurn()) return
    const { x, y } = world(),
      pt = game.placement(x, y, s.item)
    c.save()
    c.globalAlpha = 0.7
    if (!pt) text('×', x, y, 44, '#ff4b50', 4)
    else if (s.item === 4) oval(x, y, 96, 19, '#aeef60', 3)
    else icon(3, pt.x, pt.y - 22)
    c.restore()
    return
  }
  const b = game.launch(p, s.item, s.power || p.last || 0.83)
  for (let n = 0; n < (s.practice ? 480 : 39); n++) {
    const hit = game.trace(b)
    if (hit) {
      if (s.practice && hit !== 'out') {
        // A ring marks the first interaction. Never imply the split or bounce stops here.
        oval(b.x, b.y, 11, 11, '#ffe079cc', 3)
        oval(b.x, b.y, 4, 4, ink)
      }
      break
    }
    if (n > 4 && n % (n > 39 ? 5 : 4) === 0) oval(b.x, b.y, 5, 5, n > 39 ? '#ffda66' : white, 2)
  }
  const a = (-p.angle * Math.PI) / 180
  const x = p.x + Math.cos(a) * 116 * p.dir,
    y = p.y - 20 + Math.sin(a) * 116
  oval(x, y, 13, 13, '#ffde69', 3)
  oval(x, y, 7, 7, white, 2)
  oval(x, y, 3, 3, ink)
  icon(s.item, p.x + p.dir * 26, p.y - 12, 0.65)
  if (s.power) {
    const x = clamp(p.x, 90, W - 90)
    box(x - 85, p.y + 12, 170, 26, 10, ink)
    box(x - 80, p.y + 17, 160 * s.power, 16, 6, s.power > 0.9 ? '#ff805f' : '#b3f65b')
    if (p.last) box(x - 80 + 157 * p.last, p.y + 14, 4, 22, 2, white)
  }
}
// Leave room for the active player's tag and reticle on high platforms.
function statusOffset() {
  const p = who()
  const x = (p.x - cx) * zoom + 800
  const y = (p.y - 80 - cy) * zoom + 450
  if (!p.hp || y > 165 || x < 475 || x > 1125) return 0
  if (x < 720) return 292
  if (x > 810) return -345
  return p.dir > 0 ? -345 : 292
}
function hud(t) {
  const p = who(),
    col = colors[s.turn],
    aim = s.phase === 'aim'
  c.save()
  c.translate(statusOffset(), 0)
  box(600, 22, 400, 74, 24, ink)
  oval(644, 59, 27, 27, '#354662')
  c.beginPath()
  c.arc(644, 59, 28, -Math.PI / 2, Math.PI * 2 * clamp(s.clock / opts.time, 0, 1) - Math.PI / 2)
  c.lineWidth = 5
  c.strokeStyle = s.clock <= 6 ? '#ff6962' : '#ffdb63'
  c.stroke()
  text(Math.max(0, Math.ceil(s.clock)), 644, 68, 26)
  const title = p.name + (p.bot ? '  •  CPU' : online && s.turn === seat ? '  •  You' : '')
  c.font = '25px Pop'
  text(title, 763, 57, Math.min(25, 3850 / c.measureText(title).width), col)
  text(
    aim
      ? 'TURN ' + (s.n + 1)
      : s.phase === 'fly'
        ? items[s.item][0].toUpperCase()
        : s.turnDamage
          ? s.turnDamage + ' DAMAGE'
          : s.result || 'TURN OVER',
    763,
    81,
    16,
    '#bccde0',
  )
  box(848, 36, 2, 46, 1, '#465474')
  text('WIND', 923, 50, 15, '#bccde0')
  text((s.wind < 0 ? '◀  ' : '') + Math.abs(s.wind) + (s.wind >= 0 ? '  ▶' : ''), 923, 79, 26, white)
  if (s.phase === 'tide') text('HIGH TIDE', 800, 125, 20, '#ffe570', 5)
  else if (s.tide < Tide.sea || game.nextTide() < s.tide)
    text(s.tide === Tide.sea ? 'Tide rises after this turn' : 'RISING TIDE', 800, 125, 20, '#ffe570', 5)
  else if (game.opening() && aim && !s.power && s.age < 2)
    text('Opening round  •  Lighter knockback', 800, 125, 19, white, 5)
  c.restore()
  buttons.forEach((el, i) => {
    el.classList.toggle('selected', s.item === i)
    el.disabled = !myTurn() || !p.ammo[i] || (i === 4 && s.grew)
    const value = i ? String(p.ammo[i]) : '∞'
    if (el.children[1].textContent !== value) el.children[1].textContent = value
  })
  const next = game.nextSeat()
  const rises = game.nextTide() < s.tide
  const danger = rises && p.y > game.nextTide() + 5
  const notice = s.lost.length
    ? s.lost.join(' + ') + ' out'
    : s.phase === 'settle' && next >= 0
      ? rises
        ? 'Tide rising…'
        : 'Up next  •  ' + s.players[next].name
      : retreating()
        ? 'Move now  •  ' + s.retreat.toFixed(1) + 's'
        : danger && myTurn()
          ? 'Climb above the dashed line!'
          : ''
  const info =
    notice ||
    (myTurn() && tip) ||
    (s.practice
      ? 'Practice  •  Slow charge & extended arc'
      : s.item >= 3 && myTurn()
        ? items[s.item][1]
        : !s.started
          ? 'Point to aim  •  Hold click to charge  •  Release to throw'
          : online && !myTurn()
            ? 'Watching ' + p.name
            : '')
  if (info) {
    c.font = '20px Pop'
    const w = c.measureText(info).width + 38
    box(800 - w / 2, 734, w, 40, 19, ink)
    text(info, 800, 761, 20)
  }
  box(22, 807, 378, 73, 16, ink)
  text('A / D  Move      W  Jump      S  Flip', 211, 838, 20)
  text(
    online
      ? 'Hold click or Space to throw'
      : p.bot
        ? accelerating()
          ? 'Fast forward   ×3'
          : 'Hold E   Fast forward'
        : 'Shift   Practice aim    •    H   Help',
    211,
    865,
    19,
    '#afcce6',
  )
  box(1200, 807, 378, 73, 16, ink)
  text('Aim  ' + Math.round(p.angle) + '°', 1275, 836, 21)
  const meter = aim || s.item >= 3 ? s.power : p.last
  text('Power  ' + Math.round(meter * 100) + '%', 1482, 836, 21, '#ffdd71')
  box(1223, 849, 330, 13, 6, '#405671')
  if (meter) box(1223, 849, 330 * meter, 13, 6, meter > 0.9 ? '#ff775d' : '#91e574')
  if (p.last) box(1223 + p.last * 327, 845, 5, 21, 2, '#ffe788', 2)
}
// Reserve the active player's label first. Nearby names stack instead of hiding HP.
function layoutTags(players) {
  const tags = []
  c.font = '20px Pop'
  const order = players.map((p, i) => i).filter((i) => players[i].hp && i !== s.turn)
  if (who().hp) order.unshift(s.turn)
  const busy = players.filter((p) => p.hp).map((p) => ({ x: p.x, y: p.y - 23, w: 54, h: 44 }))
  for (const i of order) {
    const p = players[i]
    const tag = p.name + '  ' + p.hp
    const w = c.measureText(tag).width + 26
    const x = clamp(p.x, w / 2, W - w / 2)
    let y = p.y - 80
    for (let tries = 0; tries < 12; tries++) {
      const hit = busy.find(
        (q) => Math.abs(q.x - x) < (q.w + w) / 2 + 4 && Math.abs(q.y - y) < (q.h + 33) / 2 + 4,
      )
      if (!hit) break
      y = hit.y - hit.h / 2 - 21
    }
    const hasTurn = i === s.turn && s.phase === 'aim'
    busy.push({ x, y: y - (hasTurn ? 12 : 0), w, h: hasTurn ? 57 : 33 })
    tags.push({ x, y, tag, w, i, hasTurn })
  }
  return tags
}
function paintGame(t, d) {
  for (const e of s.events)
    if (e.id > lastEvent) {
      eventFX(e)
      lastEvent = e.id
    }
  c = ctx
  c.lineJoin = 'round'
  c.drawImage(sky, 0, 0)
  c.save()
  c.translate(800 + (Math.random() - 0.5) * shake, 450 + (Math.random() - 0.5) * shake)
  c.scale(zoom, zoom)
  c.translate(-cx, -cy)
  shake = Math.max(0, shake - d * 35)
  c.drawImage(land, 0, 0)
  if (s.crate) crate(t)
  s.players.forEach((p, i) => {
    if (!p.hp) return
    critter(p, i, t, s.turn === i && s.move && p.ground)
  })
  const tags = layoutTags(s.players)
  for (const { x, y, w, i, tag, hasTurn } of tags) {
    box(x - w / 2, y - 16, w, 33, 11, ink)
    text(tag, x, y + 7, 20, colors[i])
    if (hasTurn) at(x, y - 28 + 4 * Math.sin(t / 150), 1, () => path('M-12 -12H12L0 1Z', '#ffe25e', 3))
  }
  if (s.phase === 'aim') aimGuide(who())
  for (const dot of trail) {
    dot.life -= d
    if (dot.life > 0) oval(dot.x, dot.y, 12 * dot.life, 12 * dot.life, '#ffffffbc')
  }
  trail = trail.filter((f) => f.life > 0)
  for (const b of s.shots) {
    trail.push({ x: b.x, y: b.y, life: 0.45 })
    icon(b.item, b.x, b.y, b.split ? 0.58 : 0.86, t / 153)
    if (b.item === 1) text(Math.ceil(3 - b.age), b.x, b.y - 24, 20, white, 4)
  }
  waves(t)
  tideGuide()
  for (const e of effects) {
    e.life -= d
    if (e.life <= 0) continue
    if (e.damage) continue
    if (e.txt) {
      e.y -= d * 45
      text(e.txt, e.x, e.y, 34, '#ffed99', 6)
    } else if (e.boom) {
      at(e.x, e.y, e.boom * (1.5 - e.life * 2), () => {
        c.globalAlpha = Math.min(1, e.life * 5)
        for (let j = 0; j < 10; j++) {
          c.rotate(0.628)
          oval(0, 0, 0.23, 1.1, '#ff782a')
        }
        oval(0, 0, 0.74, 0.74, '#ffdf44')
        oval(0, 0, 0.52, 0.52, white)
      })
    } else {
      e.x += d * e.vx
      e.y += d * e.vy
      e.vy += 900 * d
      oval(e.x, e.y, e.r * e.life, e.r * e.life, e.col)
    }
  }
  // Draw damage after the burst. Combine split impacts on the same character.
  for (const e of effects)
    if (e.damage && e.life > 0) {
      const p = s.players[e.player]
      const y = Math.max(135, p.y - (p.hp ? 115 : 65) - (1.35 - e.life) * 30)
      text('−' + e.damage, clamp(p.x, 48, W - 48), y, 36, '#fff89f', 7)
    }
  effects = effects.filter((e) => e.life > 0)
  c.restore()
  if (s.shots.length && (s.shots[0].y - cy) * zoom + 450 < 0)
    text(
      '▲  ' + Math.round(cy - 450 / zoom - s.shots[0].y),
      clamp(800 + (s.shots[0].x - cx) * zoom, 60, W - 60),
      129,
      22,
      white,
      4,
    )
  hud(t)
}
let last = performance.now(),
  acc = 0,
  drawn = 0,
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
      home()
      tone(610, 870, 0.19)
      turnNumber = s.n
    }
    while (drawn < s.changes.length) patchTerrain(s.changes[drawn++])
    trackCamera(d)
    paintGame(t, d * (accelerating() ? 3 : 1))
    if (s.over && !ended) finish()
    ended = !!s.over
  }
  requestAnimationFrame(frame)
}
start(opts)
requestAnimationFrame(frame)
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
      '<div class="row"><button class="primary" id="join">' +
      (id ? 'Join' : 'Create room') +
      '</button></div>',
  )
  $('join').onclick = () => {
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
      drawn = 0
      ended = false
      panel.close()
    }
    const { players, ...state } = msg.state
    for (const m of state.changes.slice(s.changes.length)) Tide.edit(game.mask, m)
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
if (location.protocol.startsWith('http')) {
  const code = new URLSearchParams(location.search).get('room')
  if (code && /^[a-f0-9]{32}$/.test(code)) {
    if (sessionStorage.getItem('tide:' + code)) {
      room = code
      connect()
    } else roomForm(code)
  }
}
