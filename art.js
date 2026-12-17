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
