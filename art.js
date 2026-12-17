// Painted scenery and sprites. The collision mask never includes decoration.
const { W, H, clamp, rng, items, colors, maps } = Tide
const ink = '#19253e',
  white = '#fff9e5'
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d')
let c = ctx
function layer() {
  const a = document.createElement('canvas')
  a.width = W
  a.height = H
  return a
}
function oval(x, y, w, h, col, outline = 0, rot = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, rot, 0, Math.PI * 2)
  paint(col, outline)
}
function paint(col, w) {
  if (col) {
    c.fillStyle = col
    c.fill()
  }
  if (w) {
    c.strokeStyle = ink
    c.lineWidth = w
    c.stroke()
  }
}
function path(d, col, w = 0) {
  const p = new Path2D(d)
  if (col) {
    c.fillStyle = col
    c.fill(p)
  }
  if (w) {
    c.strokeStyle = ink
    c.lineWidth = w
    c.stroke(p)
  }
}
function box(x, y, w, h, r, col, stroke = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  paint(col, stroke)
}
function text(t, x, y, size, color = white, stroke = 0) {
  c.font = size + 'px Pop, sans-serif'
  c.textAlign = 'center'
  c.fillStyle = color
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = ink
    c.strokeText(t, x, y)
  }
  c.fillText(t, x, y)
}
function fade(y, h, ...stops) {
  const grad = c.createLinearGradient(0, y, 0, h)
  stops.forEach((s, i) => grad.addColorStop(i / (stops.length - 1), s))
  return grad
}
function at(x, y, z, draw, rot = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.scale(z, z)
  draw()
  c.restore()
}
const sky = layer(),
  land = layer()
function backdrop(map) {
  c = sky.getContext('2d')
  const r = rng(9861)
  const palettes = [
    ['#419fdf', '#7cdaef', '#ffefc8'],
    ['#8c84cf', '#ffa48d', '#ffdf90'],
    ['#514c93', '#9c92da', '#ffcfb2'],
  ]
  c.fillStyle = fade(0, 560, ...palettes[map])
  c.fillRect(0, 0, W, H)
  for (let i = 0; i < 4; i++)
    oval(1150, 230, 174 - i * 32, 174 - i * 32, i === 3 ? '#fff7cb' : '#fff6cb22')
  for (let i = 0; i < 12; i++) {
    const x = i * 162 - 126,
      y = 105 + r() * 345,
      z = 0.5 + r() * 0.8
    at(x, y, z, () => {
      path(
        'M-200 0 Q-210 -15 -115 -17 Q-110 -51 -64 -46 C-55 -125 57 -121 62 -60 Q125 -88 133 -26 Q156 -32 160 -11 Q235 -8 207 0Z',
        '#fff9e3b3',
      )
      oval(54, 13, 103, 3, '#fff9e397')
    })
  }
  for (let k = 0; k < 3; k++) {
    c.fillStyle = ['#94bed555', '#609eb473', '#407c9388'][k]
    c.beginPath()
    c.moveTo(0, 620)
    for (let x = 0; x <= W; x += 8) {
      const h = 55 * Math.sin(x / 150 + 8 * k) + 21 * Math.sin(x / 55) + 8 * Math.sin(x / 16)
      c.lineTo(x, 452 + 58 * k + h + r() * 9)
    }
    c.lineTo(W, 640)
    c.lineTo(0, 640)
    c.fill()
  }
  at(958, 491, 0.88, () => {
    path('M-154 129L-84 56L-54 4L66 0L115 74L205 140Z', '#638397')
    path('M-96 72L-61 5L-25 0L-44 74L-29 135L-116 135Z', '#739ba4')
    oval(1, 0, 76, 15, '#7cb591')
    path('M-26 0L-14 -120H15L25 0Z', '#fff6d5')
    path('M-22 -32L-18 -58H20L22 -32ZM-16 -81L-14 -104H16L18 -81Z', '#ea705a')
    box(-18, -139, 36, 26, 3, '#405f79')
    box(-12, -135, 24, 17, 2, '#ffde82')
    path('M-26 -140L0 -162L26 -140Z', '#ca5857')
    box(-23, -116, 46, 7, 1, '#4e6874')
    box(-6, -18, 12, 18, 6, '#426481')
    box(22, -25, 39, 26, 1, '#fff1ce')
    path('M17 -24L41 -45L67 -24Z', '#d46763')
  })
  c.fillStyle = fade(581, H, '#89dfde', '#328bc1', '#375f95')
  c.fillRect(0, 581, W, H)
  for (let i = 0; i < 375; i++) oval(r() * W, 581 + r() * 210, 2 + r() * 33, 1 + r() * 2, '#d7fff77c')
  for (let i = 0; i < 7; i++)
    at(
      520 + r() * 250,
      205 + r() * 114,
      0.34 + r() * 0.55,
      () => {
        path('M-22 -8Q-6 -9 0 -2Q9 -15 22 -13Q8 -9 1 5Q-8 -4 -22 -8', '#386480')
      },
      r() * 0.45,
    )
  c = ctx
}
function landscape(game) {
  c = land.getContext('2d')
  c.clearRect(0, 0, W, H)
  const { mask, heights, s } = game,
    r = rng(s.seed + 18)
  const pic = c.createImageData(W, H),
    buf = pic.data
  const rock = [
    [61, 41, 65],
    [96, 53, 68],
    [137, 73, 67],
    [170, 90, 67],
    [213, 123, 74],
  ]
  for (let x = 0; x < W; x++) {
    let depth = 0
    const k = 10 * Math.sin(x / 49) + 7 * Math.cos(x / 125) + 5 * Math.sin(x / 18)
    for (let y = 130; y < H; y++) {
      const i = y * W + x
      if (!mask[i]) {
        depth = 0
        continue
      }
      const edge = !mask[i - 2] || !mask[i + 2] || !mask[i + W * 2] || depth < 2
      const a = depth + 4 * Math.sin(x * 0.11) + 3 * Math.cos(x * 0.33)
      const stripe = Math.round(Math.sin((y + k) / 35) + Math.sin((y - k) / 12) * 0.43)
      let col = rock[clamp(Math.round(3.4 - depth / 96) + stripe, 0, 4)]
      if (depth < 30) col = [167, 78, 48]
      if (
        Math.abs(y - depth - heights[x]) < 2 ||
        s.changes.some((m) => m.fill && Math.abs(m.x - x) < 97 && Math.abs(m.y - y + depth) < 21)
      ) {
        if (a < 27) col = [49, 96, 57]
        if (a < 21) col = [75, 160, 47]
        if (a < 14) col = [137, 207, 52]
        if (depth < 7) col = [222, 241, 83]
      } else if (depth < 6) col = [255, 187, 97]
      if (edge) col = [62, 42, 59]
      const noise = (r() - 0.5) * 14
      for (let n = 0; n < 3; n++) buf[i * 4 + n] = col[n] + noise
      buf[i * 4 + 3] = 255
      depth++
    }
  }
  c.putImageData(pic, 0, 0)
  c.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 2900; i++) {
    const x = r() * W,
      y = 340 + r() * 460,
      z = 1 + r() ** 3 * 13
    if (!game.solid(x, y - 35)) continue
    oval(x, y, z, z * 0.53, i % 2 ? '#3519344a' : '#ffe5a220', 0, r() - 0.5)
  }
  for (let i = 0; i < 75; i++)
    at(
      r() * W,
      490 + r() * 270,
      0.45 + r(),
      () => {
        path('M-18 1L-7 -9L9 -10L17 1L8 9L-13 7Z', '#41253d66')
        path('M-15 0L-6 -9L9 -9L0 -4Z', '#ffb8794a')
      },
      r() - 0.5,
    )
  c.globalCompositeOperation = 'source-over'
  // Grass, daisies and bell flowers are grown only where the original lip survived.
  for (let x = 10; x < W - 10; x += 2 + Math.floor(r() * 5)) {
    const y = heights[x]
    if (y > 765 || !game.solid(x, y + 1)) continue
    oval(x, y, 2, 3 + r() * 7, r() > 0.4 ? '#b7e539' : '#77c72e', 0, r() * 2 - 1)
    if (r() > 0.86) {
      const h = 10 + r() * 23
      box(x, y - h, 2, h, 1, '#488542')
      oval(x + 4, y - h * 0.37, 6, 2.8, '#50934b', 0, -0.5)
      if (r() < 0.5) {
        for (let n = 0; n < 5; n++)
          oval(x + 5 * Math.cos(n * 1.257), y - h + 5 * Math.sin(n * 1.257), 4, 4, '#fff8d7')
        oval(x, y - h, 4, 4, '#ffa62a')
      } else
        for (let n = 0; n < 4; n++)
          oval(x + (n % 2) * 4 - 2, y - h - n * 4, 6 - n, 4, n < 2 ? '#ec5c7b' : '#ffaca7')
    }
  }
  c = ctx
}
function icon(i, x, y, z = 1, rot = 0) {
  at(
    x,
    y,
    z,
    () => {
      c.lineJoin = 'round'
      if (i === 0) {
        oval(0, 2, 17, 16, '#ef4468', 3)
        oval(-6, -3, 5, 3, '#ff9eaf', 0, -0.6)
        path('M0 -10Q-20 -21 -14 -24Q-3 -25 1 -16Q9 -27 18 -21Q14 -11 0 -10Z', '#9cdf43', 3)
      } else if (i === 1) {
        oval(0, 0, 18, 19, '#6cce69', 3)
        path('M-2 -17Q-17 -2 -3 17L-9 15Q-22 0 -7 -15ZM5 -16Q22 0 4 17L0 17Q12 0 0 -17Z', '#24846c')
        oval(-6, -8, 5, 2.5, '#cff58b', 0, -0.7)
      } else if (i === 2) {
        path('M0 -22L7 -8L23 -6L11 5L14 20L0 12L-14 20L-11 5L-23 -6L-7 -8Z', '#ffc531', 3)
        path('M0 -15L4 -1L-12 -4L-4 -5Z', '#fff2b4')
      } else if (i === 3) {
        oval(0, 0, 16, 21, '#9259e7', 3, 0.4)
        oval(0, 0, 10, 16, ink, 0, 0.4)
        path('M-3 6L6 -13L6 -6L19 -8L10 11L10 3Z', '#9ff8fb')
      } else {
        path('M-4 17L-2 1Q-17 4 -21 -15Q-2 -17 1 -4Q7 -19 21 -19Q20 -2 4 2L3 17Z', '#99e64c', 3)
        oval(0, 16, 17, 5, '#c28652', 3)
      }
    },
    rot,
  )
}
function critter(p, i, t, moving) {
  const x = p.x,
    y = p.y - 19,
    col = colors[i]
  at(x, y, 1, () => {
    if (p.flip) c.rotate(-p.flip * 2 * Math.PI * clamp((p.vy + 515) / 970, 0, 1))
    c.scale(p.dir, 1)
    c.lineJoin = 'round'
    for (const d of [-1, 1]) oval(d * 10, 15 + (moving ? Math.sin(t / 63) * d * 4 : 0), 7, 5, ink)
    c.translate(0, p.ground ? Math.cos(t / 280 + i) * 1.5 : 0)
    c.scale(p.ground ? 1 : 0.93, p.ground ? 1 : 1.12)
    path('M-22 4 Q-22 -19 -1 -20 Q19 -22 23 3 Q24 17 0 17 Q-21 17 -22 4', col, 3.5)
    oval(-10, 6, 5, 2.7, '#ee5568')
    oval(18, 5, 4, 2.7, '#ee5568')
    for (const d of [-1, 1]) oval(5 + d * 9, -1, 2.9, Math.sin(t / 560 + i) > 0.993 ? 0.6 : 4.6, ink)
    if (!p.ground) oval(5, 6, 4, 5, ink)
    else path('M1 4Q5 10 10 3', null, 2.2)
    if (i === 0) icon(4, 0, -29, 0.73)
    if (i === 1) {
      oval(0, -18, 18, 11, '#458eff', 3)
      oval(-7, -30, 6, 6, white, 3)
      box(-21, -20, 42, 9, 5, '#82ceff', 3)
    }
    if (i === 2 || i === 3) {
      oval(0, -16, 20, 6, '#ff8089', 2)
      icon(i === 2 ? 2 : 0, -13, -21, 0.56)
    }
    if (i === 4 || i === 5) {
      path('M-19 -14L-21 -30L-5 -18M7 -17L19 -31L18 -13', col, 3)
      oval(0, -17, 17, 4, ink)
    }
  })
}

// Keep impacts local. Clear the damaged pixels and tint the surviving rim.
function patchTerrain(m) {
  const { x, y, rx, ry, fill } = m
  c = land.getContext('2d')
  c.save()
  if (fill) {
    oval(x, y, rx, ry, '#553751')
    oval(x, y - 3, rx - 2, ry - 3, '#8dc43a')
    oval(x, y - 7, rx - 9, ry - 8, '#d5ff70')
  } else {
    c.globalCompositeOperation = 'source-atop'
    oval(x, y, rx + 8, ry + 8, '#582f42')
    oval(x, y, rx + 4, ry + 4, '#df8749')
    c.globalCompositeOperation = 'destination-out'
    oval(x, y, rx, ry, 'black')
  }
  c.restore()
  c = ctx
}

// Rendering for the archived local prototype. Excluded from Night Shift.
let effects = [], trail = [], lastEvent = 0, drawn = 0, shake = 0
function initScene(game) {
  drawn = 0
  backdrop(game.s.map)
  landscape(game)
  lastEvent = 0
  effects = []
  trail = []
}
function drawTool(button, i) {
  c = button.querySelector('canvas').getContext('2d')
  icon(i, 48, 49, 1.9)
  c = ctx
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
  while (drawn < s.changes.length) patchTerrain(s.changes[drawn++])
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
