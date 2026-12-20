// Night Shift local fork of ../../arena.js. Movement applies to both humans and bots.
const Tide = (() => {
  const W = 1600,
    H = 900,
    dt = 1 / 120,
    g = 740,
    sea = 773
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const names = ['Pip', 'Mochi', 'Clover', 'Peach', 'Boba', 'Fizz']
  const colors = ['#ff786c', '#ffd454', '#63e7a8', '#ffa2cf', '#b8a2ff', '#63daf9']
  const AURORA = 3, CORAL = 4, EMBER = 5, GROVE = 6
  const maps = ['Breezy Bay', 'Skipper Isles', 'Hollow Hills', 'Aurora Reach',
    'Coral Keys', 'Ember Rift', 'Moon Grove']
  // The viewport stays at 1600 × 900. Each match owns its world dimensions.
  const dimensions = map => map >= AURORA && map < maps.length
    ? { width: 3200, height: 1800, sea: 1546 }
    : { width: W, height: H, sea }
  const demoMatch = { count: 6, humans: 1, map: 1, seed: 54565, time: 35 }
  const openingMatch = { ...demoMatch, map: CORAL }
  const SHOTGUN = 4, DYNAMITE = 5, AIRSTRIKE = 6, ROPE = 7, SNIPER = 8
  // Keep the original 188 ticks to full power and the 65.525% opening
  // practice shot at tick 117. Run the same exponential curve backwards.
  const chargeTicks = 188, chargeCurve = 0.957606255
  function chargePower(tick, mouse) {
    const floor = mouse ? 0.30 : 0.08
    return floor + (1 - floor) * (Math.expm1(chargeCurve * tick / chargeTicks) / Math.expm1(chargeCurve))
  }
  function beginCharge(st, mouse) {
    st.mouseCharge = mouse
    st.chargeTick = 0
    st.chargeDir = 1
    st.power = chargePower(0, mouse)
  }
  function advanceCharge(st) {
    // Shift changes the rate mid-sweep without moving the release point.
    const duration = st.practice ? (st.mouseCharge ? 301 : 395) : chargeTicks
    st.chargeTick += st.chargeDir * chargeTicks / duration
    if (st.chargeTick >= chargeTicks - 1e-8) {
      st.chargeTick = chargeTicks
      st.chargeDir = -1
    } else if (st.chargeTick <= 1e-8) {
      st.chargeTick = 0
      st.chargeDir = 1
    }
    st.power = chargePower(st.chargeTick, st.mouseCharge)
  }
  const botPowers = Array.from({length: chargeTicks + 1}, (_, i) => chargePower(i, false))
  const items = [
    ['Rocket Launcher', 'Explodes on impact. Wind bends the shot.'],
    ['Grenade', 'Bounces for 3 seconds. Ignores wind.'],
    ['Blink', 'Click open land to teleport. Ends your turn.'],
    ['Sprout', 'Click to grow a platform. Then take your shot.'],
    ['Shotgun', 'Two straight shots. Click once for each shell.'],
    ['Dynamite', 'Click either side to plant nearby. Run for cover!'],
    ['Air Strike', 'Click to drop five bombs in a row from above.'],
    ['Grappling Rope', 'Click a ledge to reel in. Space releases early.'],
    ['Sniper Rifle', 'Charge for more damage and stronger recoil.'],
  ]
  // Each speed is in world pixels per second. Use the same profile for preview,
  // launch, AI evaluation and live impact.
  const weapons = [
    { speed: 1160, gravity: 680, wind: 1.6, radius: 68, damage: 48, kick: 155, lift: 310 },
    { speed: 910, gravity: 810, wind: 0, radius: 88, damage: 56, kick: 125, lift: 355, fuse: 3 },
    null, null, // Blink and Sprout occupy the two utility slots.
    { speed: 3800, gravity: 0, wind: 0, radius: 31, damage: 26, kick: 94, lift: 157 },
    { gravity: 0, wind: 0, radius: 116, damage: 76, kick: 238, lift: 414, fuse: 4 },
    { gravity: 980, wind: 0, radius: 46, damage: 29, kick: 78, lift: 167 },
    null, // Grappling Rope is a movement tool.
    { speed: 5400, gravity: 0, wind: 0, radius: 10, damage: 80, recoil: 395 },
  ]
  const charges = item => item === 0 || item === 1 || item === SNIPER
  const rifleDamage = power => Math.round(weapons[SNIPER].damage * power)
  const damageRange = item => 17 + weapons[item].radius * 1.6
  // -1 means unlimited. Zero means no starting ammo. An item with zero
  // ammo is only available if a supply source explicitly offers it.
  const defaultRules = {
    ammo: [-1, 3, 1, 2, 2, 1, 1, 2, 1],
    nearby: 1, gold: [DYNAMITE, AIRSTRIKE, 2],
    every: 3, health: true, bundle: [1, 2],
  }
  function validRules(r) {
    if (!r || Object.keys(r).length !== Object.keys(defaultRules).length ||
        !Array.isArray(r.ammo) || r.ammo.length !== items.length ||
        !r.ammo.every(n => Number.isInteger(n) && n >= -1 && n <= 9)) return false
    const limited = i => Number.isInteger(i) && i >= 0 && i < items.length && r.ammo[i] >= 0
    const pool = ids => Array.isArray(ids) && ids.length <= items.length &&
      ids.every(limited) && new Set(ids).size === ids.length
    return r.ammo.some((n,i) => n === -1 && weapons[i]) &&
      (r.nearby === -1 || limited(r.nearby)) && pool(r.gold) && pool(r.bundle) &&
      Number.isInteger(r.every) && r.every >= 0 && r.every <= 6 &&
      typeof r.health === 'boolean' && (!r.every || r.health || r.bundle.length > 0)
  }
  const bodyY = p => p.y - 18
  const ropeRange = 1200, ropeMin = 60
  const ropeDistance = (p, x, y) => Math.hypot(x - p.x, y - bodyY(p))
  // Ease into horizontal travel so the player lifts off before crossing
  // a lip. The preview and the reel sample this same path at the feet.
  function ropePoint(r, t) {
    // Lift clear of the first few terrain pixels on an uphill takeoff.
    const u = Math.max(0, (t - .04) / .96)
    const progress = u*u*(3 - 2*u)
    return {
      x: r.startX + (r.x - r.startX)*progress,
      y: r.startY + (r.y - 52 - r.startY)*progress - 4*r.lift*t*(1 - t),
    }
  }
  const blastDistance = (p, b) => Math.hypot(p.x - b.x, bodyY(p) - b.y)
  const inBlast = (p, b) => blastDistance(p, b) < damageRange(b.item)
  const raid = { spacing: 68, speed: 925, height: 92, start: -90 }
  function drops(x) {
    return [-2, -1, 0, 1, 2].map(i => ({
      x: x + raid.spacing * i, y: -40, vx: 0, vy: 80, item: AIRSTRIKE, age: 0,
      release: (x + i * raid.spacing - raid.start) / raid.speed,
    }))
  }
  const rng = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function auroraGround(seed) {
    const {width,height}=dimensions(AURORA)
    const mask=new Uint8Array(width*height), heights=[]
    const random=rng(seed), phase=random()*Math.PI*2, drift=random()*Math.PI*2
    // Two high outer lookouts, a pair of long ridges and three jumpable inlets.
    // Each pair of points describes a smooth shelf, measured in world pixels.
    const coast=[[0,1800],[66,1110],[158,883],[312,736],[420,788],[530,985],
      [633,1000],[747,1006],[889,855],[1025,816],[1114,889],[1240,1070],
      [1358,1050],[1455,1170],[1540,1168],[1600,1168]]
    for(let x=0;x<width;x++){
      const u=Math.min(x,width-x)
      const inlet=(u>633&&u<747)||u>1540
      if(u<40||inlet){heights[x]=height;continue}
      let i=1
      while(u>coast[i][0])i++
      const [a,low]=coast[i-1], [b,high]=coast[i]
      const slope=(1-Math.cos(Math.PI*(u-a)/(b-a)))/2
      const noise=33*Math.sin(x/109+phase)+16*Math.sin(x/48+drift)+5*Math.cos(x/17+phase)
      const y=heights[x]=Math.round(low+(high-low)*slope+noise)
      // Carve ice caves under the high ground. The lower ledges flood first.
      const cave=Math.min(((u-317)/172)**2,((u-1008)/204)**2,((u-1394)/108)**2)
      const centre= (u>1230?1380:1235)+34*Math.sin(x/84+drift)
      const radius=(u>1230?79:138)*Math.sqrt(Math.max(0,1-cave))
      const ceiling=Math.max(y+55,Math.round(centre-radius))
      const floor=Math.round(centre+radius)
      for(let j=y;j<height;j++)if(j<ceiling||j>=floor)mask[j*width+x]=1
    }
    return {mask,heights}
  }
  // Profiles run from the left shore to the centre. Separate runs leave open
  // water between islands. Noise varies the two halves without moving spawns.
  const coasts = {
    [CORAL]: {
      slots:[294,886,1340],
      runs:[
        [[34,1620],[132,961],[283,849],[447,912],[532,1058],[580,1076]],
        [[708,1066],[876,946],[988,942],[1166,1120],[1350,1100],[1499,1170],[1532,1194]],
      ],
    },
    [EMBER]: {
      slots:[260,817,1356],
      runs:[
        [[55,1590],[94,806],[207,788],[274,666],[420,692],[452,1010],[512,1062]],
        [[676,1086],[788,1046],[877,1110],[996,1075],[1030,1243],[1064,1260]],
        [[1190,901],[1231,803],[1419,827],[1492,958],[1512,1152]],
        [[1571,1280],[1600,1249]],
      ],
    },
    [GROVE]: {
      slots:[318,869,1320],
      runs:[
        [[42,1506],[177,1103],[332,1048],[524,1154],[612,1136],[672,921],
          [854,794],[992,890],[1090,1080],[1198,978],[1340,936],[1460,1038],[1512,1227],[1600,1268]],
      ],
    },
  }
  function coastGround(map,seed) {
    const {width,height}=dimensions(map)
    const mask=new Uint8Array(width*height), heights=Array(width).fill(height)
    const random=rng(seed), phase=random()*Math.PI*2, drift=random()*Math.PI*2
    for (const run of coasts[map].runs) {
      for (let i=1;i<run.length;i++) {
        const [a,y1]=run[i-1], [b,y2]=run[i]
        for(let u=a;u<=b;u++) {
          const base=y1+(y2-y1)*(.5-.5*Math.cos(Math.PI*(u-a)/(b-a)))
          for(const x of [u,width-u]) {
            const noise=20*Math.sin(x/86+phase)+11*Math.sin(x/40+drift)+4*Math.cos(x/13+phase)
            const top=heights[x]=Math.round(base+noise)
            let ceiling=height, floor=height
            if(map===CORAL){
              // Two sets of arches shelter players who dig through the sand.
              const span=Math.min(((u-313)/163)**2,((u-948)/161)**2)
              const r=135*Math.sqrt(Math.max(0,1-span))
              const y=1240+35*Math.sin(x/90+phase)
              ceiling=Math.max(top+78,Math.round(y-r))
              floor=Math.round(y+r)
            }else if(map===GROVE){
              // The roots form a continuous lower route with a central opening.
              ceiling=u>1464?top:Math.max(top+65,Math.round(1162+67*Math.sin(x/128+phase)))
              floor=Math.round(1356+40*Math.sin(x/146+drift))
              if(u>1464)heights[x]=floor
            }
            for(let y=top;y<ceiling;y++)mask[y*width+x]=1
            for(let y=Math.max(floor,ceiling);y<height;y++)mask[y*width+x]=1
          }
        }
      }
    }
    return {mask,heights}
  }
  function ground(map, seed) {
    if (map === AURORA) return auroraGround(seed)
    if (coasts[map]) return coastGround(map,seed)
    const r = rng(seed),
      a = r() * 4,
      b = r() * 6
    const mask = new Uint8Array(W * H),
      heights = []
    for (let x = 0; x < W; x++) {
      const u = Math.min(x, W - x)
      let y =
        460 -
        62 * Math.cos((u - 235) / 97) +
        25 * Math.sin(x / 76 + a) +
        13 * Math.sin(x / 31 + b) +
        4 * Math.sin(x / 11)
      if (map === 1) y = 475 + 88 * Math.cos((u + 80) / 105) + 22 * Math.sin(x / 44 + a)
      if (map === 2) y = 420 + 77 * Math.cos((u + 110) / 118) + 20 * Math.sin(x / 39 + b)
      if (u < 65) y += Math.pow(65 - u, 1.5)
      if (map === 0)
        y += 90 * Math.exp(-(((u - 620) / 81) ** 2)) - 52 * Math.exp(-(((u - 430) / 54) ** 2))
      if (map === 1 && Math.abs(u - 390) < 54) y += 450
      if (map !== 2 && u > 731) y += Math.pow(u - 731, 1.65)
      if (map === 2) y -= 90 * Math.exp(-(((u - 680) / 86) ** 2))
      heights[x] = clamp(Math.round(y), 0, H)
      for (let j = heights[x]; j < H; j++) {
        const cave =
          map === 2
            ? j > 555 + 55 * Math.sin(x / 92) && j < 675 + 30 * Math.sin(x / 68) && u > 95
            : ((u - 267) / 113) ** 2 + ((j - 639 + 16 * Math.sin(x / 55)) / 82) ** 2 < 1
        if (!cave) mask[j * W + x] = 1
      }
    }
    return { mask, heights }
  }
  function edit(mask, { x, y, rx, ry, fill }, width = W) {
    const height = mask.length / width
    for (let j = Math.max(0, Math.ceil(y - ry)); j <= Math.min(height - 1, Math.floor(y + ry)); j++) {
      const w = rx * Math.sqrt(Math.max(0, 1 - ((j - y) / ry) ** 2))
      mask.fill(+fill, j * width + clamp(Math.ceil(x - w), 0, width), j * width + clamp(Math.floor(x + w) + 1, 0, width))
    }
  }
  // Positioning and retreat share the same ground speed.
  const gait = { walk: 64, step: 4, turnTicks: 10, recoverTicks: 6, tapTicks: 23, quickTicks: 7 }
  // Remaining stamina is measured in world pixels of walking, shared across a turn.
  const maxStamina = 8 * gait.walk
  const jumpCost = maxStamina / 3
  // Eliminate rounding noise where repeated fractional footsteps meet a jump boundary.
  const staminaEpsilon = 1e-7
  const jumpsLeft = stamina => Math.floor((stamina + staminaEpsilon) / jumpCost)
  // Weapon knockback and the collisions it causes share these energy losses.
  const impact = { floor: 0.38, wall: 0.48, body: 0.6, glide: 0.82, friction: 0.34, stop: 12 }
  const turnEndingFallDamage = 15
  const bodyDiameter = 36
  // Horizontal, vertical launch speeds in world pixels per second.
  const jumps = {
    forward: [230, 362],
    hop: [-94, 265],
    up: [0, 398],
    flip: [-40, 454],
  }
  // Work from the actual spawn shelves, independently of player order. Use a
  // separate seed stream so supplies never change the wind or the bot rolls.
  function startingCrates(players, heights, tide, seed, wide, rules) {
    if (rules.nearby === -1 && !rules.gold.length) return []
    const random = rng(seed ^ 0x5f294d31)
    const seats = [...players].sort((a, b) => a.x - b.x)
    const contested = []
    const spacing = wide ? 108 : 64
    const clear = (x, crates) => crates.every(c => Math.abs(x - c.x) >= spacing)
    function shelf(x) {
      const y = heights[x]
      if (y > tide - 50 || x < 30 || x >= heights.length - 30) return Infinity
      return Math.max(Math.abs(heights[x - 15] - y), Math.abs(heights[x + 15] - y))
    }
    // Stop at the first gap or step too high to walk. Allocate the narrowest
    // ledges first so a neighbour with two routes doesn't take their only one.
    const options = seats.map(p => {
      const sites = []
      for (const dir of [-1, 1]) {
        for (let d = 1; d <= (wide ? 158 : 118); d++) {
          const x = p.x + d * dir, y = heights[x]
          if (y >= tide || Math.abs(y - heights[x - dir]) > gait.step) break
          if (d < (wide ? 103 : 66) || seats.some(q => q !== p && Math.abs(x - q.x) < d + 6)) continue
          const slope = shelf(x)
          if (slope > 32) continue
          const score = Math.abs(d - (wide ? 125 : 91)) + slope * 1.7 + random() * 5
          sites.push({ x, y, score })
        }
      }
      return sites.sort((a, b) => a.score - b.score)
    })
    function placeNearby() {
      const nearby = []
      const available = options.map(sites => sites.filter(c => clear(c.x, contested)))
      for (const sites of available.sort((a, b) => a.length - b.length)) {
        const spot = sites.find(c => clear(c.x, nearby))
        if (!spot && contested.length) return null
        if (spot) nearby.push({ x: spot.x, y: spot.y })
      }
      return nearby
    }
    // Prefer a dry, level midpoint between two different players. When that
    // midpoint is open water, search both shores instead.
    const gaps = []
    for (let i = 1; i < seats.length; i++) {
      const a = seats[i - 1].x, b = seats[i].x
      let best
      for (let x = a + spacing + 10; x <= b - spacing - 10; x += 3) {
        const slope = shelf(x)
        if (slope > 28) continue
        const score = Math.abs(x - (a + b) / 2) + slope * 2 - Math.min(500, b - a) * .12 + random() * 6
        if (!best || score < best.score) best = { x, y: heights[x], score }
      }
      if (best) gaps.push(best)
    }
    // Only reserve a prize if everyone can still reach their own supply.
    let nearby = placeNearby()
    for (const { x, y } of gaps.sort((a, b) => a.score - b.score)) {
      contested.push({ x, y })
      const layout = placeNearby()
      if (layout) nearby = layout
      else contested.pop()
      if (contested.length >= Math.ceil(seats.length / 2)) break
    }
    const supplies = rules.nearby < 0 ? [] : nearby.map(c => ({ ...c, item: rules.nearby }))
    if (!rules.gold.length) return supplies
    const prizes = rules.gold.slice()
    for (const c of contested) {
      if (!prizes.length) prizes.push(...rules.gold)
      c.contested = true
      c.item = prizes.splice(Math.floor(random() * prizes.length), 1)[0]
    }
    return supplies.concat(contested)
  }
  const allied = (a, b) => a === b || (a.team != null && a.team === b.team)
  function hasOpposition(players) {
    const survivor = players.find(p => p.hp)
    return players.some(p => p.hp && !allied(p, survivor))
  }
  // State lives in the snapshot, so a reconnecting spectator can predict
  // the same seat without replaying earlier turns or advancing a cursor.
  function beginTurns(state, teams, teamCount, turnOrder) {
    if (!Array.isArray(teams) || teams.length !== state.players.length ||
        !Number.isInteger(teamCount) || teamCount < 2 || teamCount > 5 ||
        new Set(teams).size !== teamCount ||
        !teams.every(t => Number.isInteger(t) && t >= 0 && t < teamCount) ||
        !['teams', 'players'].includes(turnOrder)) throw new RangeError('Invalid team setup')
    state.players.forEach((p,i) => { p.team = teams[i] })
    if (turnOrder === 'teams') {
      state.lastByTeam = Array(teamCount).fill(-1)
      state.lastByTeam[teams[0]] = 0
      state.playedSeats = 1 // Seat zero has the opening turn.
    }
  }
  function followingSeat({players, turn, lastByTeam}) {
    if (players[turn].team != null && !hasOpposition(players)) return -1
    if (!lastByTeam) {
      for (let offset = 1; offset < players.length; offset++) {
        const seat = (turn + offset) % players.length
        if (players[seat].hp) return seat
      }
      return -1
    }
    // A fallen player's seat still anchors the order within its team.
    for (let step = 1; step < lastByTeam.length; step++) {
      const team = (players[turn].team + step) % lastByTeam.length
      for (let offset = 1; offset <= players.length; offset++) {
        const seat = (lastByTeam[team] + offset) % players.length
        if (players[seat].team === team && players[seat].hp) return seat
      }
    }
    return -1
  }
  function endsCircuit({players, turn, lastByTeam, playedSeats}, next) {
    if (!lastByTeam) return next < turn
    // Finish a full rotation relative to the original opening team, even
    // if that team has fallen. Smaller teams can act several times before
    // every surviving member of the largest team has had a turn.
    const size = lastByTeam.length
    const order = i => (players[i].team - players[0].team + size) % size
    return order(next) < order(turn) && players.every((p,i) => !p.hp || (playedSeats & (1 << i)))
  }
  function takeSeat(state, next) {
    if (endsCircuit(state, next)) {
      state.circuit++
      if (state.lastByTeam) state.playedSeats = 0
    }
    if (state.lastByTeam) {
      state.playedSeats |= 1 << next
      state.lastByTeam[state.players[next].team] = next
    }
    state.turn = next
  }
  function turnPreview(teams, turnOrder = 'teams', limit = 6) {
    if (!teams || new Set(teams).size < 2) return []
    const state = {players: teams.map(() => ({hp:100})), turn: 0, circuit: 1}
    beginTurns(state, teams, new Set(teams).size, turnOrder)
    return Array.from({length:limit}, () => {
      const seat = state.turn
      takeSeat(state, followingSeat(state))
      return seat
    })
  }
  function make(opts = {}) {
    const rules = validRules(opts.rules) ? opts.rules : defaultRules
    const { map = 0, seed = 32, count = 2, humans = 1, time = 35 } = opts
    const { width: W, height: H, sea } = dimensions(map)
    const { mask, heights } = ground(map, seed),
      rand = rng(seed + 880),
      botRandom = rng(seed + 7149)
    // Keep the closest spawn away from the channel. Vary which seat gets the
    // outer shelf instead of always putting the last two players by the water.
    const pairSlots = coasts[map]?.slots ?? (map === AURORA ? [308, 944, 1330] :
      count <= 4 ? [222, 574] : map === 1 ? [198, 495, 649] : [195, 402, 612])
    const duelX = coasts[map]?.slots[1] ?? (map === AURORA ? 890 : 232)
    const spots = count === 2 ? [duelX, W - duelX] : pairSlots.flatMap((x) => [x, W - x])
    if (count > 2) {
      const order = rng(seed * 437 + map * 979 + 65)
      for (let i = spots.length - 1; i > 0; i--) {
        const j = Math.floor(order() * (i + 1))
        ;[spots[i], spots[j]] = [spots[j], spots[i]]
      }
    }
    const players = spots.slice(0, count).map((x, i) => ({
      damage: 0,
      throws: 0,
      x,
      y: heights[x],
      vy: 0,
      vx: 0,
      hp: 100,
      dir: x < W / 2 ? 1 : -1,
      angle: 37,
      ground: true,
      knocked: false,
      pivot: 0,
      edge: 0,
      crossEdge: false,
      prep: null,
      recovery: 0,
      distance: 0,
      walking: false,
      jumpKind: '',
      stride: 0,
      flip: 0,
      queue: 0,
      takeoff: null,
      name: opts.names?.[i] || names[i],
      bot: i >= humans,
      ammo: rules.ammo.slice(),
      lastPower: [0, 0],
      last: 0,
    }))
    const firstAttack = p => p.ammo.findIndex((n,i) => n && weapons[i])
    const s = {
      map,
      seed,
      players,
      turn: 0,
      phase: 'aim',
      n: 0,
      circuit: 1,
      retreat: 0,
      lost: [],
      tideLosses: 0,
      wind: 18,
      tide: sea,
      clock: time,
      stamina: maxStamina,
      started: false,
      shots: [],
      result: '',
      turnDamage: 0,
      changes: [],
      item: firstAttack(players[0]),
      dynamiteSide: 0,
      rope: null,
      secondShell: false,
      tilt: 0,
      tiltAge: 0,
      power: 0,
      chargeTick: 0,
      chargeDir: 0,
      move: 0,
      delay: 0,
      age: 0,
      events: [],
      serial: 0,
      over: '',
      crates: startingCrates(players, heights, sea, seed, map >= AURORA, rules),
    }
    if (opts.teamCount) beginTurns(s, opts.teams, opts.teamCount, opts.turnOrder ?? 'teams')
    const solid = (x, y) =>
      x >= 0 && y >= 0 && x < W && y < H && mask[Math.floor(y) * W + Math.floor(x)] === 1
    function change(x, y, rx, ry, fill = false) {
      const m = { x, y, rx, ry, fill }
      edit(mask, m, W)
      s.changes.push(m)
    }
    function event(k, x, y, v = 0, player, detail) {
      s.events.push({ k, x, y, v, player, id: ++s.serial, ...detail })
      if (s.events.length > 30) s.events.shift()
    }
    const active = () => players[s.turn]
    function clearCharge() {
      s.power = s.chargeTick = s.chargeDir = 0
    }
    function settle(delay = 1) {
      if (s.rope) unhook(active())
      clearSteps(active())
      s.phase = 'settle'
      s.secondShell = false
      s.practice = false
      s.tilt = 0
      s.retreat = 0
      s.delay = delay
      s.move = 0
      clearCharge()
    }
    function placement(x, y, item) {
      if (item === ROPE) return anchor(x, y)
      if (item === AIRSTRIKE) {
        const edge = 2 * raid.spacing + 1
        return { x: clamp(x, edge, W - edge), y: clamp(y, raid.height, s.tide) }
      }
      if (item === DYNAMITE) {
        // The cursor picks a side. Stop at a wall and require a floor within reach.
        const p = active(), dir = x >= p.x ? 1 : -1
        // Shorten the reach on an uphill slope instead of aiming through it.
        let reach = 0
        while (reach < 34 && !solid(p.x + dir * (reach + 1), p.y - 26)) reach++
        x = p.x + dir * reach
        if (reach < 18 || x < 4 || x > W - 4) return null
        y = Math.floor(p.y) - 25
        while (y < p.y + 33 && !solid(x, y)) y++
        if (!solid(x, y) || y >= s.tide - 4) return null
        return { x, y: y - 1, dir }
      }
      if (x < 40 || x > W - 40 || y < 155 || y > s.tide - 10) return null
      if (item === 2) {
        if (solid(x, y)) return null
        while (y < s.tide && !solid(x, y)) y++
        if (y >= s.tide || players.some((p) => p.hp && Math.hypot(p.x - x, p.y - y) < 41)) return null
        for (let j = 1; j < 39; j += 3)
          for (let i = -12; i <= 12; i += 4) if (solid(x + i, y - j - 5)) return null
        return { x, y: Math.floor(y) }
      }
      if (
        players.some((p) => p.hp && Math.abs(p.x - x) < 114 && Math.abs(p.y - 18 - y) < 44) ||
        solid(x, y)
      )
        return null
      return { x, y }
    }
    function clearSteps(p) {
      p.prep = null
      p.queue = 0
      p.pivot = p.edge = 0
      p.crossEdge = false
      p.walking = false
    }
    function spendStamina(cost) {
      s.stamina -= cost
      if (s.stamina < staminaEpsilon) {
        s.stamina = 0
        s.move = 0
      }
    }
    // Check the whole player against the live mask along each movement
    // step, including the horizontal sweep before vertical movement.
    function clearArc(r) {
      let x = r.startX, y = r.startY
      for (let i = 1; i <= r.duration; i++) {
        const next = ropePoint(r, i/r.duration)
        const top = Math.floor(y) - 32, foot = Math.ceil(y) - 1
        for (let u = Math.floor(Math.min(x, next.x)); u <= Math.max(x, next.x); u++)
          for (let v = top; v <= foot; v++) if (solid(u, v)) return false
        for (let v = Math.floor(next.y) - 32; v < top; v++) if (solid(next.x, v)) return false
        for (let v = foot + 1; v <= next.y; v++) if (solid(next.x, v)) return false
        x = next.x
        y = next.y
      }
      return true
    }
    function arcToLedge(p, x, y) {
      // Allow a little imprecision when pointing at a ridge at full-map zoom.
      let lip = Math.floor(y)
      while (lip > y - 32 && solid(x, lip - 1)) lip--
      while (lip < y + 12 && !solid(x, lip)) lip++
      const distance = ropeDistance(p, x, lip)
      if (lip >= s.tide || !solid(x, lip) || distance < ropeMin || distance > ropeRange) return null
      for (let v = lip - 84; v < lip; v++) if (solid(x, v)) return null
      for (const lift of [64, 128, 192, 240]) {
        const duration = Math.ceil(Math.max(distance / 500, lift / 150, .55) / dt)
        const route = {x, y:lip, startX:p.x, startY:p.y, lift, duration}
        if (clearArc(route)) return route
      }
      return null
    }
    function anchor(x, y) {
      const p = active()
      if (s.rope || !p.ground || p.prep || !p.ammo[ROPE] || !jumpsLeft(s.stamina) ||
          !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x >= W || y < 0 || y >= s.tide) return null
      const dx = x - p.x, dy = y - bodyY(p), d = ropeDistance(p, x, y)
      if (d < ropeMin || d > ropeRange) return null
      let direct = null
      for (let i = 1; i <= Math.min(ropeRange, d + 8); i++) {
        const u = p.x + dx * i / d, v = bodyY(p) + dy * i / d
        if (solid(u, v)) {
          if (i >= ropeMin && v < s.tide) direct = { x: u, y: v }
          break
        }
      }
      // Keep a clear shot or a deliberate wall grab. When a ridge blocks
      // the chosen ledge, try the lowest unobstructed route over it first.
      if (direct && Math.hypot(direct.x-x, direct.y-y) <= 8 && !solid(direct.x,direct.y-6)) return direct
      return arcToLedge(p, x, y) || direct
    }
    function hook(p, spot) {
      clearSteps(p)
      s.move = s.tilt = 0
      spendStamina(jumpCost)
      s.rope = { ...spot, ticks: 0 }
      if (spot.x !== p.x) p.dir = Math.sign(spot.x - p.x)
      p.ground = false
      p.jumpKind = 'rope'
      p.takeoff = null
      p.vx = p.stride = 0
      p.vy = -260
      event('hook', spot.x, spot.y, 0, s.turn)
    }
    function unhook(p) {
      s.rope = null
      s.item = firstAttack(p)
      p.last = p.lastPower[s.item] || 0
      event('unhook', p.x, bodyY(p), 0, s.turn)
    }
    function reel(p) {
      const r = s.rope
      // Pull toward the lip, braking before contact. The ordinary movement
      // sweep handles walls, ceilings, pickups, gravity and landing damage.
      const dx = r.x - p.x, dy = r.y - 52 - p.y
      const distance = Math.hypot(dx, dy)
      if (++r.ticks > 360 || !solid(r.x, r.y)) return unhook(p)
      if (r.lift && r.ticks <= r.duration) {
        const next = ropePoint(r, r.ticks/r.duration)
        p.stride = (next.x - p.x) / dt
        p.vy = (next.y - p.y) / dt - g * dt
        return
      }
      if (distance < 28) {
        // Aim the last short arc just over the hook. A fixed horizontal
        // kick easily sends a player straight off a narrow landing shelf.
        p.vy = -60
        const flight = (Math.sqrt(p.vy ** 2 + 2 * g * (r.y - p.y)) - p.vy) / g
        const carry = r.lift ? 0 : 3 * Math.sign(dx)
        const target = solid(r.x + carry, r.y + 2) ? r.x + carry : Math.floor(r.x) + .5
        p.stride = (target - p.x) / flight
        return unhook(p)
      }
      const pull = Math.min(7, 520 / distance)
      p.stride += clamp(dx * pull - p.stride, -26, 26)
      p.vy += clamp(dy * pull - p.vy, -25, 16) - g * dt
    }
    function prepare(p, key) {
      if (s.power || !jumpsLeft(s.stamina)) return
      if (p.prep) {
        // Commit on the second tap or when the initial crouch completes.
        if (key === p.prep.key && key === 'enter') p.prep.kind = 'hop'
        else if (key === p.prep.key && key === 'backspace') p.prep.kind = 'flip'
        else return
        p.prep.left = Math.min(4, p.prep.left)
        return
      }
      if (!p.ground) {
        if (p.vy > 0) p.queue = { key, left: 15 }
        return
      }
      const kind = key === 'backspace' || key === 'up' || (key === 'jump' && !s.move)
        ? 'up' : key === 'flip' ? 'flip' : 'forward'
      if (key === 'jump' && s.move) p.dir = s.move
      const ticks = key === 'enter' || key === 'backspace' ? gait.tapTicks : gait.quickTicks
      s.started = true
      s.tilt = 0
      p.walking = false
      p.prep = { key, kind, left: ticks, ticks }
    }
    function jump(p, kind) {
      clearSteps(p)
      // Pay once on takeoff, never while queued, crouching or in flight.
      spendStamina(jumpCost)
      p.takeoff = p.y
      p.jumpKind = kind
      p.stride = jumps[kind][0] * p.dir
      p.flip = kind === 'flip' ? p.dir : 0
      p.vy = -jumps[kind][1]
      p.ground = false
      event('jump', p.x, p.y, kind)
    }
    function canRetreat() {
      return s.phase === 'fly' && s.retreat > 0 && s.players[s.turn].hp > 0
    }
    function stopRetreat() {
      s.retreat = 0
      s.move = 0
      clearSteps(active())
    }
    function command(type, a, b) {
      // Move while the shot is in flight. Never permit a second action.
      if (s.phase !== 'aim' && !(canRetreat() && ['move', 'jump', 'flip'].includes(type))) return
      const p = active()
      if (s.rope && type !== 'pass') {
        if (type === 'jump' || type === 'flip' || type === 'cancel') unhook(p)
        return
      }
      if (type === 'move') {
        const previous = s.move
        s.move = s.power || !s.stamina ? 0 : a
        if (s.move && p.ground) {
          // A direction pressed during the crouch counts even when the jump
          // key arrived first. Once airborne, the original trajectory stands.
          if (p.prep?.key === 'jump') {
            p.prep.kind = 'forward'
            p.dir = a
          } else if (!p.prep) {
            if (p.edge && previous !== a) {
              p.crossEdge = p.edge === a
              p.edge = 0
            }
            if (p.dir !== a) p.pivot = canRetreat() || p.walking ? 0 : gait.turnTicks
            p.dir = a
          }
          s.started = true
        }
      }
      if (type === 'tilt') {
        s.tilt = p.ground && !p.prep && !s.power ? a : 0
        s.tiltAge = 0
        if (s.tilt) p.angle = clamp(Math.round(p.angle) + a, -90, 90)
      }
      if (type === 'aim' && p.ground && !p.prep) {
        s.tilt = 0
        p.dir = a
        p.angle = clamp(b, -90, 90)
      }
      if (type === 'jump' || type === 'flip') {
        prepare(p, type === 'flip' ? 'flip' : a || 'forward')
      }
      if (type === 'dynamiteSide' && s.item === DYNAMITE && (a === -1 || a === 1)) {
        s.dynamiteSide = a
      }
      if (type === 'select' && !s.secondShell && !s.power && Number.isInteger(a) && p.ammo[a] && !(a === 3 && s.grew)) {
        if (s.item !== a) s.dynamiteSide = 0
        s.item = a
        p.last = p.lastPower[a] || 0
      }
      if (type === 'charge' && p.ground && !p.prep && !s.power && charges(s.item)) {
        clearSteps(p)
        s.move = s.tilt = 0
        s.started = true
        // A tap should clear the thrower's immediate blast zone on open ground.
        // Precision shots retain the low end for deliberate drops and bank shots.
        beginCharge(s, a === 'mouse')
      }
      if (type === 'cancel') clearCharge()
      if (type === 'fire' && p.ground && !p.prep && (s.power || s.item === SHOTGUN)) fire()
      if (type === 'pass') {
        s.result = 'PASS'
        settle(0.3)
      }
      if (type === 'place' && p.ground && !p.prep && [2, 3, DYNAMITE, AIRSTRIKE, ROPE].includes(s.item)) {
        const spot = placement(a, b, s.item)
        if (!spot) return
        if (p.ammo[s.item] > 0) p.ammo[s.item]--
        s.started = true
        if (s.item === ROPE) {
          hook(p, spot)
        } else if (s.item === DYNAMITE || s.item === AIRSTRIKE) {
          const planted = s.item === DYNAMITE
          if (planted) {
            p.dir = spot.dir
            s.shots.push({ x: spot.x, y: spot.y, item: DYNAMITE, age: 0, rest: true, vx: 0, vy: 0 })
          } else {
            p.dir = spot.x > p.x ? 1 : -1
            s.shots.push(...drops(spot.x))
          }
          const heldDir = s.move
          beginFlight(p, planted ? weapons[DYNAMITE].fuse : 0, spot.x, spot.y)
          if (planted && heldDir) command('move', heldDir)
        } else if (s.item === 2) {
          s.result = 'BLINK'
          event('blink', p.x, p.y)
          Object.assign(p, spot, { vx: 0, vy: 0, stride: 0, flip: 0, takeoff: null })
          event('blink', p.x, p.y)
          settle()
        } else {
          change(a, b, 96, 19, true)
          event('grow', a, b)
          s.item = firstAttack(p)
          p.last = p.lastPower[s.item] || 0
          s.grew = true
        }
      }
    }
    function launch(p, item, power, angle = p.angle, dir = p.dir) {
      const rad = (angle * Math.PI) / 180
      const speed = weapons[item].speed * (item === SNIPER ? 1 : power)
      return {
        x: p.x,
        y: p.y - 20,
        vx: dir * speed * Math.cos(rad),
        vy: -speed * Math.sin(rad),
        ...(item === SNIPER ? {power, fromX:p.x, fromY:p.y-20} : {}),
        rotation: 0,
        spin: dir * (5 + power * 10),
        age: 0,
        item,
      }
    }
    function beginFlight(p, retreat, x = p.x, y = p.y) {
      clearSteps(p)
      s.move = s.tilt = 0
      clearCharge()
      s.started = true
      s.phase = 'fly'
      s.practice = false
      s.retreat = retreat
      p.throws++
      event('fire', x, y, s.item)
    }
    function fire() {
      const p = active()
      if (s.item === SHOTGUN) {
        if (!s.secondShell && p.ammo[SHOTGUN] > 0) p.ammo[SHOTGUN]--
        s.secondShell = !s.secondShell
        s.shots.push(launch(p, SHOTGUN, 1))
        s.delay = 0.42
        beginFlight(p, 0)
        return
      }
      s.shots.push(launch(p, s.item, s.power))
      if (p.ammo[s.item] > 0) p.ammo[s.item]--
      p.last = p.lastPower[s.item] = s.power
      if (s.item === SNIPER) {
        const shot = s.shots[0], rifle = weapons[SNIPER]
        const impulse = rifle.recoil * shot.power / rifle.speed
        beginFlight(p, 0)
        beginKnockback(p)
        p.vx = -shot.vx * impulse
        p.vy = -shot.vy * impulse
        // Standing on solid ground absorbs downward recoil.
        p.ground = p.vy >= 0
        if (p.ground) p.vy = 0
      } else beginFlight(p, p.bot ? 0 : 2)
    }
    function opening() {
      return s.players.length >= 3 && s.circuit === 1
    }
    function falloff(item, d) {
      return clamp(1 - (d - 17) / (damageRange(item) - 17), 0, 1)
    }
    function damageAt(item, d) {
      return Math.ceil(weapons[item].damage * falloff(item, d))
    }
    function beginKnockback(p) {
      if (p === active()) stopRetreat()
      else clearSteps(p)
      p.knocked = p.hp > 0
      p.stride = p.flip = 0
      p.takeoff = null
      p.jumpKind = ''
    }
    // A rifle round stops at its first contact. There is no blast radius,
    // so an opponent behind a thin wall is safe until a later shot.
    function rifleHit(b) {
      const target = players[b.target]
      event('chip', b.x, b.y, weapons[SNIPER].radius, s.turn, {fromX:b.fromX, fromY:b.fromY})
      if (!target) {
        const radius = weapons[SNIPER].radius
        change(b.x, b.y, radius, radius)
        s.result = 'CRATER'
        return
      }
      const damage = Math.min(target.hp, rifleDamage(b.power))
      target.hp -= damage
      if (!allied(target, active())) {
        active().damage += damage
        s.turnDamage += damage
      }
      if (!target.hp) s.lost.push(target.name)
      else pushBody(target,b.vx / weapons[SNIPER].speed * 42 * b.power,-76 * b.power)
      event('hurt', target.x, target.y - 58, damage, b.target)
      s.result = 'HIT'
    }
    function blast(b) {
      const { x, y, item } = b,
        r = weapons[item].radius
      change(x, y, r, r)
      event(item === SHOTGUN ? 'chip' : 'pop', x, y, r)
      s.result = 'CRATER'
      for (const p of players) {
        if (!p.hp) continue
        const d = blastDistance(p, b),
          f = falloff(item, d)
        if (!f) continue
        const hit = Math.min(p.hp, damageAt(item, d))
        if (!allied(p, active())) {
          active().damage += hit
          s.turnDamage += hit
        }
        p.hp -= hit
        if (p === active()) s.secondShell = false
        if (!p.hp) s.lost.push(p.name)
        // Push away from the blast centre. An exact overlap keeps the old vertical launch.
        const nx = d ? (p.x - x) / d : 0
        const ny = d ? (bodyY(p) - y) / d : -1
        // Opening protection only limits sideways knockback.
        const kick = opening() ? 42 : weapons[item].kick
        p.vx = clamp(p.vx + nx * kick * f, -215, 215)
        p.vy = ny * weapons[item].lift * f
        beginKnockback(p)
        p.ground = false
        event('hurt', p.x, p.y - 58, hit, players.indexOf(p))
      }
      s.crates = s.crates.filter(c => Math.hypot(c.x - x, c.y - y) >= r)
    }
    function drift(b) {
      b.age += dt
      const spec = weapons[b.item]
      b.vy += spec.gravity * dt
      b.vx += s.wind * spec.wind * dt
      if (b.item === 1) b.rotation += b.spin * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
    }
    // The circular hit area can extend through a thin wall. A rifle hit
    // must have a clear path from contact to the player's centre.
    function exposed(x, y, p) {
      const dx = p.x - x, dy = p.y - 18 - y
      const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))
      for (let i = 1; i <= steps; i++)
        if (solid(x + dx*i/steps, y + dy*i/steps)) return false
      return true
    }
    // Advance the preview and the live throw over the same terrain pixels.
    function trace(b) {
      const x = b.x,
        y = b.y
      drift(b)
      const dx = b.x - x,
        dy = b.y - y
      const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) || 1
      for (let i = 1; i <= steps; i++) {
        const tx = x + (dx * i) / steps,
          ty = y + (dy * i) / steps
        if (ty >= s.tide || tx < 0 || tx >= W) {
          b.x = tx
          b.y = ty
          return 'out'
        }
        const terrain = solid(tx, ty)
        let target
        if (!terrain)
          for (const p of players) {
            if (
              p.hp &&
              (p !== active() || b.age > 0.27) &&
              (p.x - tx) ** 2 + (p.y - 18 - ty) ** 2 < 21 ** 2 &&
              (b.item !== SNIPER || exposed(tx, ty, p))
            ) {
              target = p
              break
            }
          }
        if (terrain || target) {
          b.x = tx - dx / steps
          b.y = ty - dy / steps
          return target || 'ground'
        }
      }
      return null
    }
    function bounce(b, contact, trial = false) {
      let nx = 0,
        ny = 0
      if (contact === 'ground') {
        // Fit the local edge, even when a previous throw left only a thin shelf.
        let n = 0,
          x = 0,
          y = 0,
          xx = 0,
          yy = 0,
          xy = 0
        for (let dx = -5; dx <= 5; dx++)
          for (let dy = -5; dy <= 5; dy++) {
            const u = b.x + dx,
              v = b.y + dy
            if (dx * dx + dy * dy > 26 || !solid(u, v)) continue
            if (solid(u - 1, v) && solid(u + 1, v) && solid(u, v - 1) && solid(u, v + 1)) continue
            n++
            x += dx
            y += dy
            xx += dx * dx
            yy += dy * dy
            xy += dx * dy
          }
        if (n >= 3) {
          const tangent = 0.5 * Math.atan2(2 * (n * xy - x * y), n * (xx - yy) - x * x + y * y)
          nx = Math.sin(tangent)
          ny = -Math.cos(tangent)
          if (nx * b.vx + ny * b.vy > 0) {
            nx = -nx
            ny = -ny
          }
        }
      } else {
        nx = b.x - contact.x
        ny = b.y - contact.y + 18
      }
      const length = Math.hypot(nx, ny) || 1
      nx /= length
      ny /= length
      let dot = b.vx * nx + b.vy * ny
      if (dot >= 0) {
        const speed = Math.hypot(b.vx, b.vy) || 1
        nx = -b.vx / speed
        ny = -b.vy / speed
        dot = -speed
      }
      if (!trial && dot < -85) event('bounce', b.x, b.y, Math.min(1, -dot / 500))
      // A glancing hit keeps more of its sideways speed. Rubberised shells
      // lose energy at each impact, with a softer rebound off a player.
      const tangent = contact === 'ground' ? 0.78 : 0.64
      const rebound = contact === 'ground' ? 0.48 : 0.32
      b.vx = tangent * b.vx - (tangent + rebound) * dot * nx
      b.vy = tangent * b.vy - (tangent + rebound) * dot * ny
      b.spin = clamp(b.vx / 21, -15, 15)
      if (Math.hypot(b.vx, b.vy) < 45 && ny < -0.72 && contact === 'ground') {
        b.rest = true
        b.vx = b.vy = b.spin = 0
      } else {
        b.x += nx * 1.2
        b.y += ny * 1.2
      }
    }
    function advanceShot(b, trial) {
      if (b.item === AIRSTRIKE && b.age < b.release) {
        b.age += dt
        if (b.age >= b.release) b.y = raid.height
        return null
      }
      let contact = null
      if (b.rest) b.age += dt
      else contact = trace(b)
      if (contact === 'out') return 'out'
      if ((b.item === SHOTGUN || b.item === SNIPER) && b.y < 0) return 'out'
      if (b.item === SNIPER && contact) b.target = players.indexOf(contact)
      const fuse = weapons[b.item].fuse
      // Time waiting for the plane to cross a wide map isn't time in flight.
      if (!fuse) return contact || b.age - (b.release || 0) >= 5 ? 'impact' : null
      if (b.age + 1e-9 >= fuse) return 'impact'
      if (contact) bounce(b, contact, trial)
      return null
    }
    function projectile(b) {
      const result = advanceShot(b, false)
      if (result === 'out') {
        if (b.y >= s.tide) event('splash', b.x, s.tide)
        s.result = b.y >= s.tide ? 'SPLASH' : 'WIDE'
      } else if (result === 'impact' && b.item === SNIPER) rifleHit(b)
      else if (result === 'impact') blast(b)
      else s.shots.push(b)
    }
    function drown(p) {
      p.hp = 0
      s.lost.push(p.name)
      event('splash', p.x, s.tide)
    }
    function supported(x, y, depth) {
      // Check the actual mask, including freshly cut craters and platforms.
      for (let down = -gait.step; down <= depth; down++) if (solid(x, y + down)) return true
      return false
    }
    // Sample the crater floor from the live mask. Ignore gaps and tall walls
    // so a ledge doesn't act like a ramp into the sea.
    function floorSlope(p) {
      function offset(x) {
        for (let h = -6; h <= 6; h++) {
          if (solid(x, p.y + h) && !solid(x, p.y + h - 1)) return h
        }
        return 0
      }
      return (offset(p.x + 4) - offset(p.x - 4)) / 8
    }
    function limitImpact(vx) {
      const limit = opening() ? 42 : 215
      return clamp(vx, -limit, limit)
    }
    function slideSpeed(p, vx) {
      const recoil = p === active() && s.item === SNIPER && s.phase !== 'aim'
      p.vx = Math.abs(vx) < impact.stop ? 0 : recoil ? clamp(vx,-weapons[SNIPER].recoil,weapons[SNIPER].recoil) : limitImpact(vx)
      p.knocked = p.vx !== 0
    }
    function pushBody(p, dx, dy) {
      const vx = p.vx + p.stride + dx, vy = p.vy + dy
      if (p.ground && vy >= -impact.stop) {
        if (!p.knocked && Math.abs(dx) < impact.stop) return
        beginKnockback(p)
        slideSpeed(p, vx)
      } else {
        beginKnockback(p)
        p.ground = false
        p.vx = limitImpact(vx)
        p.vy = vy
      }
    }
    // One impulse per contact. Walking and jumping alone never start a chain.
    const contacts = new Set()
    function collidePlayers() {
      if (!players.some(p => p.hp && p.knocked)) {
        if (contacts.size) contacts.clear()
        return
      }
      for (let i = 0; i < players.length; i++) {
        const a = players[i]
        for (let j = i + 1; j < players.length; j++) {
          const b = players[j], key = i * players.length + j
          if (!a.hp || !b.hp || (!a.knocked && !b.knocked)) continue
          const dx = b.x - a.x, dy = b.y - a.y, distance2 = dx * dx + dy * dy
          // Clear a terrain step before a bounce counts as a new hit.
          if (contacts.has(key)) {
            if (distance2 > (bodyDiameter + gait.step) ** 2) contacts.delete(key)
            continue
          }
          if (!distance2 || distance2 > bodyDiameter ** 2) continue
          const d = Math.sqrt(distance2)
          const nx = dx / d, ny = dy / d
          const fromA = (a.vx + a.stride) * nx + a.vy * ny
          const fromB = -(b.vx + b.stride) * nx - b.vy * ny
          const closing = fromA + fromB
          const incoming = (a.knocked && fromA > 0) || (b.knocked && fromB > 0)
          if (!incoming || closing < impact.stop) continue
          // A thin wall or platform between the centres blocks the hit.
          let step = 1
          while (step < d && !solid(a.x + nx * step, bodyY(a) + ny * step)) step++
          if (step < d) continue

          // Equal masses exchange speed along the contact normal. The floor
          // absorbs the downward part of a shove against a grounded player.
          const pinned = (ny > 0 ? b.ground : a.ground) ? ny * ny : 0
          const rebound = impact.body + (impact.floor - impact.body) * pinned
          const impulse = (1 + rebound) * closing / (2 - pinned)
          pushBody(a, -impulse * nx, -impulse * ny)
          pushBody(b, impulse * nx, impulse * ny)
          contacts.add(key)
          // Keep the camera on the receiver. Both poses need the contact
          // direction from this tick, before the next room snapshot.
          const toB = fromA > fromB
          event('bump', a.x + dx / 2, bodyY(a) + dy / 2, closing, toB ? j : i,
            { other: toB ? i : j, nx: toB ? nx : -nx, ny: toB ? ny : -ny })
        }
      }
    }
    function slide(p) {
      const slope = floorSlope(p)
      const speed = p.vx + g * dt * slope / (1 + slope * slope)
      const drag = p === active() && s.item === SNIPER ? 1.55 : impact.friction
      slideSpeed(p, Math.sign(speed) * Math.max(0, Math.abs(speed) - drag * g * dt))
    }
    function landImpact(p) {
      const slope = floorSlope(p), scale = 1 + slope * slope
      // Project onto the slope. Only a hard, inward hit leaves the ground again.
      const along = (p.vx + slope * p.vy) / scale * impact.glide
      const inward = (p.vy - slope * p.vx) / Math.sqrt(scale)
      if (inward > 200) {
        const away = inward * impact.floor / Math.sqrt(scale)
        const vy = along * slope - away
        if (vy < -impact.stop) {
          p.vx = limitImpact(along + slope * away)
          p.vy = vy
          const unit = 1 / Math.sqrt(scale)
          event('rebound', p.x, p.y, inward, players.indexOf(p),
            { surface: 'floor', nx: slope * unit, ny: -unit })
          return
        }
      }
      p.ground = true
      p.vy = 0
      slideSpeed(p, along)
    }
    function hitsCeiling(p, dest) {
      if (!p.knocked && p.jumpKind !== 'rope') return solid(p.x, dest - 32)
      for (let y = Math.floor(p.y) - 32; y >= Math.floor(dest) - 32; y--) {
        if (solid(p.x, y)) return true
      }
      return false
    }
    const settled = p => !p.hp || (p.ground && !p.knocked)
    function move(p) {
      if (!p.hp) return
      if (s.rope && p === active()) reel(p)
      const control = (s.phase === 'aim' || canRetreat()) && p === active()
      if (p.queue) {
        if (p.ground && control) {
          prepare(p, p.queue.key)
          p.queue = 0
        } else if (--p.queue.left <= 0) p.queue = 0
      }
      if (p.recovery) p.recovery--
      if (p.pivot) p.pivot--
      if (p.prep && control && !p.recovery && --p.prep.left <= 0) jump(p, p.prep.kind)
      // Airborne input can request a walk after landing but never steers the arc.
      let moving = control && s.stamina && p.ground && !p.prep && !p.recovery && !p.pivot ? s.move : 0
      const speed = Math.min(gait.walk, s.stamina / dt)
      if (moving) p.dir = moving
      // Catch a held run at a drop. A second press walks off deliberately.
      // Never catch a jumping, falling or knocked-back player.
      if (moving && canRetreat() && !p.vx && !p.crossEdge) {
        const next = p.x + moving * speed * dt
        if (!supported(next, p.y, gait.step) && !supported(next + 2 * moving, p.y, 12)) {
          p.edge = moving
          moving = 0
        }
      }
      if (p.ground && p.knocked) slide(p)
      if (p.ground) p.stride = moving * speed
      const before = p.x
      const dx = (p.stride + p.vx) * dt
      // Sweep knockback and rope travel through thin walls one pixel at a time.
      const steps = p.knocked || p.jumpKind === 'rope' ? Math.ceil(Math.abs(dx)) : 1
      for (let i = 0; dx && i < steps; i++) {
        const next = clamp(p.x + dx / steps, 2, W - 2)
        // Solidity uses whole pixels. Include the last fraction of upward travel
        // so a single sloping pixel at takeoff cannot cancel horizontal motion.
        const step = p.ground ? gait.step : p.vy < 0 ? Math.min(3, Math.ceil(-p.vy * dt)) : 0
        let up = 0
        while (up <= step && solid(next, p.y - 1 - up)) up++
        if (up <= step && ![5, 12, 20, 30].some((h) => solid(next, p.y - h - up))) {
          p.x = next
          if (p.ground) p.y -= up
        } else {
          if (p.knocked && Math.abs(p.vx) > 60) {
            event('rebound', p.x, bodyY(p), Math.abs(p.vx), players.indexOf(p),
              { surface: 'wall', nx: -Math.sign(p.vx), ny: 0 })
            p.vx *= -impact.wall
          } else p.vx = 0
          p.stride = 0
          break
        }
      }
      p.walking = !!moving && p.x !== before
      if (p.walking) {
        // Only actual footsteps count. A blocked step, fall or impulse is free.
        const walked = Math.min(Math.abs(p.x - before), Math.abs(p.stride) * dt)
        p.distance += walked
        spendStamina(walked)
      }
      if (!p.ground) p.vx *= 0.997
      else if (!p.knocked) p.vx *= 0.9
      p.vy += g * dt
      const dest = p.y + p.vy * dt
      // Sweep the whole vertical step. A thin ledge must still catch a falling player.
      let foot = Math.floor(p.y)
      const bottom = dest + (p.ground && dx ? gait.step : 0)
      while (foot <= bottom && !solid(p.x, foot)) foot++
      if (p.vy < 0 && hitsCeiling(p, dest)) {
        if (p.knocked && p.vy < -90) {
          event('rebound', p.x, p.y - 32, -p.vy, players.indexOf(p),
            { surface: 'ceiling', nx: 0, ny: 1 })
          p.vy *= -impact.floor
        } else p.vy = 0
      } else if (p.vy >= 0 && foot <= bottom) {
        p.stride = 0
        p.flip = 0
        // Record contact speed before a slide or stop clears it. A voluntary
        // jump earns its own height back for damage, even on a fast landing.
        const landed = !p.ground, speed = p.vy
        const dropSpeed = p.takeoff == null ? p.vy : Math.sqrt(2 * g * Math.max(0, foot - p.takeoff))
        p.takeoff = null
        const damaging = landed && dropSpeed > 545
        if (damaging) {
          const amount = Math.min(p.hp, Math.floor((dropSpeed - 500) / 7))
          p.hp -= amount
          if (!p.hp) s.lost.push(p.name)
          // Judge each landing separately. A lethal fall always ends control.
          const stopped = p === active() && (!p.hp || amount >= turnEndingFallDamage)
          const fall = stopped && s.phase === 'aim' ? 'turn' : stopped && canRetreat() ? 'retreat' : 'damage'
          event('hurt', p.x, foot - 40, amount, players.indexOf(p), { fall })
          if (stopped) {
            stopRetreat()
            if (s.phase === 'aim') {
              s.result = 'FALL'
              settle()
            }
          }
        }
        p.y = foot
        p.jumpKind = ''
        if (landed && p.knocked && p.hp) landImpact(p)
        else {
          p.ground = true
          p.vy = 0
        }
        if (landed && p.ground) {
          p.recovery = gait.recoverTicks
          // Damage and rebounds have their own cues. Ignore tiny terrain steps.
          if (!damaging && speed >= 100 && foot <= s.tide + 5)
            event('land', p.x, foot, speed, players.indexOf(p))
        }
      } else {
        p.y = dest
        if (p.ground) {
          // A ledge is a fall. Leave with a fraction of the last footstep.
          p.stride *= 0.35
          p.crossEdge = false
          p.edge = 0
          if (p === active()) s.tilt = 0
        }
        p.ground = false
        p.walking = false
      }
      if (s.rope && p === active() && p.ground) unhook(p)
      if (p.hp && p.y > s.tide + 5) {
        drown(p)
        s.result = 'SPLASH'
        if (p === active()) stopRetreat()
        if (s.phase === 'aim' && p === active()) {
          plan = null
          settle()
        }
      }
      for (let i = s.crates.length - 1; p.hp && i >= 0; i--) {
        const c = s.crates[i]
        const dx = p.x - c.x, dy = p.y - c.y
        if (dx * dx + dy * dy >= 41 * 41) continue
        s.crates.splice(i, 1)
        const before = p.hp
        if (c.item == null) {
          if (rules.health) p.hp = Math.min(100, p.hp + 22)
          for (const item of rules.bundle) p.ammo[item]++
        } else if (p.ammo[c.item] >= 0) p.ammo[c.item]++
        event('bonus', p.x, p.y - 55, p.hp - before, players.indexOf(p), { item: c.item })
      }
    }
    function finishIfDecided() {
      if (hasOpposition(players)) return false
      const survivor = players.find(p => p.hp)
      s.phase = 'end'
      if (!survivor) s.over = 'Draw!'
      else if (survivor.team != null) s.over = 'Team ' + 'ABCDE'[survivor.team] + ' wins!'
      else s.over = survivor.name + ' wins!'
      return true
    }
    const nextSeat = () => followingSeat(s)
    function nextTide() {
      const next = nextSeat()
      if (next < 0 || s.phase === 'tide' || s.phase === 'end') return s.tide
      if (s.circuit < 4 || (s.circuit === 4 && !endsCircuit(s, next))) return s.tide
      // The highest possible Sprout surface is y=136. It too must flood.
      return Math.max(100, s.tide - 25)
    }
    function advance() {
      plan = null
      if (finishIfDecided()) return
      // Settle the entire rise before selecting a survivor. Tide casualties
      // never acquire or consume a turn, and never trigger a second rise.
      const level = nextTide()
      if (level < s.tide) {
        s.tide = level
        s.crates = s.crates.filter(c => c.y <= s.tide)
        const previous = s.lost.length
        for (const p of players) if (p.hp && p.y > s.tide + 5) drown(p)
        s.tideLosses = s.lost.length - previous
        if (s.tideLosses) {
          s.phase = 'tide'
          s.delay = 0.85
          s.result = 'HIGH TIDE'
          return
        }
      }
      const next = nextSeat()
      takeSeat(s, next)
      s.n++
      s.turnDamage = 0
      s.result = ''
      s.lost = []
      s.tideLosses = 0
      s.phase = 'aim'
      s.clock = time
      s.stamina = maxStamina
      s.started = true
      s.age = 0
      s.item = firstAttack(active())
      s.dynamiteSide = 0
      s.secondShell = false
      active().last = active().lastPower[s.item] || 0
      s.grew = false
      s.wind = Math.round(rand() * 152 - 76)
      if (rules.every && (s.n - 1) % rules.every === 0 && !s.crates.some(c => c.item == null) && s.tide > 160)
        s.crates.push({ x: Math.floor(405 + rand() * (W - 810)), y: 110 })
    }
    // Computer turns go through the same commands as a human turn. Only the
    // candidate throws below run in isolation; no real edits, pickups or sounds.
    let plan
    const opponents = () => players.filter((q) => q.hp && !allied(q, active()))
    function headClear(x, y, height) {
      for (let h = 35; h <= height; h++) if (solid(x, y - h)) return false
      return true
    }
    function platform(p) {
      if (!p.ammo[3] || !jumpsLeft(s.stamina) || !headClear(p.x, p.y, 224)) return null
      const low = s.tide - p.y < 150
      const rim = [-65, 65].every((dx) => solid(p.x + dx, p.y - 46))
      if (!low && !rim) return null
      for (const dir of [p.x < W / 2 ? 1 : -1, p.x < W / 2 ? -1 : 1]) {
        // Set the edge just beyond the bot so it can flip onto the new shelf.
        const x = p.x + dir * 128,
          y = p.y - 80
        if (!placement(x, y, 3) || x < 100 || x > W - 100) continue
        if ([20, 55, 90].some((dx) => !headClear(p.x + dir * dx, p.y, 215))) continue
        return { dir, x, y }
      }
    }
    function needsApproach(p) {
      return p.ammo[DYNAMITE] && !p.ammo[0] && !p.ammo[1] && !p.ammo[SHOTGUN] && !p.ammo[AIRSTRIKE] && !p.ammo[SNIPER]
    }
    function walkGoal(p) {
      let best = -Infinity,
        goal = p.x
      const others = opponents()
      // With no ranged attack, close the gap on walkable land and reserve
      // enough stamina to leave the blast. Don't chase across open water.
      const approach = needsApproach(p)
      const budget = approach ? s.stamina - 180 : Math.min(84, s.stamina)
      for (const dir of [1, -1]) {
        let y = p.y
        for (let d = 0; d <= budget; d += 3) {
          const x = p.x + dir * d
          if (x < 36 || x >= W - 36) break
          let next = y - 5
          while (next <= y + 5 && !solid(x, next)) next++
          if (next > y + 5 || solid(x, next - 1) || next >= s.tide - 12 || !headClear(x, next, 39)) break
          y = next
          let score = (p.y - y) * 0.5 - d * 0.1
          if (approach) score -= Math.min(...others.map(q => Math.abs(Math.abs(q.x - x) - 54))) * 1.5
          if (!headClear(x, y, 112)) score -= 50
          // Leave room for a landing after the next hit.
          for (const side of [-1, 1]) if (!solid(x + side * 48, y + 52)) score -= 24
          const near = others.find(q => Math.hypot(q.x - x, q.y - y) < 105)
          if (near) {
            const gap = Math.abs(near.x - x)
            const canPlant = p.ammo[DYNAMITE] && gap > 40 && gap < 80 &&
              Math.abs(near.y - y) < 45 && retreatPath({ x, y }, Math.sign(x - near.x), s.stamina - d)
            score += canPlant ? 80 - Math.abs(gap - 54) : -68
          }
          if (s.crates.some(c => Math.abs(x - c.x) < 24 && Math.abs(c.y - y) < 220)) score += 90
          if (score > best) {
            best = score
            goal = x
          }
        }
      }
      return goal
    }
    function escape(p) {
      if (!p.ammo[2]) return null
      let best = -Infinity,
        spot
      const others = opponents()
      const xs = Array.from({ length: Math.ceil((W - 160) / 38) + 1 }, (_, i) => 80 + 38 * i)
      for (const c of s.crates) xs.unshift(c.x)
      for (const x of xs) {
        const at = placement(x, 155, 2)
        if (!at || Math.abs(x - p.x) < 105 || at.y > s.tide - 60) continue
        if (!solid(x - 42, at.y + 48) || !solid(x + 42, at.y + 48)) continue
        const clearance = Math.min(...others.map((q) => Math.abs(q.x - x)))
        const pickup = s.crates.some(c => c.x === x && Math.abs(c.y - at.y) < 180)
        const score = Math.min(clearance, 340) * 0.35 - at.y + (pickup ? 140 : 0)
        if (score > best) {
          spot = { x, y: 155 }
          best = score
        }
      }
      return spot
    }

    // A bot may plant only if it can walk out of the blast without jumping.
    function retreatPath(p, dir, remaining = s.stamina) {
      if (remaining < 176) return false
      let y = p.y
      for (let d = 2; d <= 176; d += 2) {
        const x = p.x + d * dir
        if (x < 25 || x > W - 25) return false
        let foot = y - 3
        while (foot <= y + 3 && !solid(x, foot)) foot++
        if (foot > y + 3 || foot > s.tide - 15 || !headClear(x, foot, 35) || solid(x, foot - 1)) return false
        y = foot
      }
      return true
    }
    // Sample a bounded number of plausible flight times per target.
    function ideas(p) {
      const choices = []
      for (const q of opponents()) {
        const dx = q.x - p.x,
          dy = q.y - p.y
        const distance = Math.hypot(dx, dy)
        const dir = dx < 0 ? -1 : 1
        if (s.secondShell || (p.ammo[SHOTGUN] && (distance < 640 || !p.ammo[0]))) {
          const angle = Math.atan2(-dy - 2, Math.abs(dx)) * 180 / Math.PI
          choices.push({ item: SHOTGUN, angle, dir, power: 1 })
        }
        if (s.secondShell) continue
        if (p.ammo[SNIPER]) {
          const angle = Math.atan2(-dy - 2, Math.abs(dx)) * 180 / Math.PI
          // Avoid full recoil with open water behind the shooter.
          const room = [30,60,90,120].every(d=>supported(p.x - d * dir, p.y, 44))
          choices.push({item:SNIPER, angle, dir, power:room ? .88 : .45})
        }
        if (p.ammo[DYNAMITE] && distance < 98 && retreatPath(p, -dir)) {
          const spot = placement(q.x, q.y, DYNAMITE)
          if (spot) choices.push({ item: DYNAMITE, ...spot })
        }
        if (p.ammo[AIRSTRIKE] && Math.abs(dx) > 240) {
          const pos = placement(q.x, q.y, AIRSTRIKE)
          choices.push({ item: AIRSTRIKE, ...pos, dir })
        }
        const rocket = weapons[0]
        if (p.ammo[0]) for (const k of [0.58, 0.82, 1, 1.23, 1.55]) {
          const t = Math.max(0.36, Math.sqrt(2 * distance / rocket.gravity)) * k
          const vx = dx / t - (s.wind * rocket.wind * t) / 2
          const vy = dy / t - (rocket.gravity * t) / 2
          const power = Math.hypot(vx, vy) / rocket.speed
          if (power > 1.07) continue
          const angle = clamp(Math.round(Math.atan2(-vy, Math.abs(vx)) * 180 / Math.PI), -65, 84)
          choices.push({ item: 0, angle, dir: vx < 0 ? -1 : 1, power: clamp(power, 0.17, 0.99) })
        }
        if (!p.ammo[1] || Math.abs(dx) <= 115) continue
        const grenade = weapons[1]
        for (const k of [0.58, 0.78, 1.1, 1.36]) {
          const t = Math.max(0.36, Math.sqrt(2 * distance / grenade.gravity)) * k
          const vx = 0.72 * dx / t, vy = dy / t - (grenade.gravity * t) / 2
          choices.push({
            item: 1,
            dir: dx < 0 ? -1 : 1,
            angle: clamp(Math.round(Math.atan2(-vy, Math.abs(vx)) * 180 / Math.PI), -50, 78),
            power: clamp(Math.hypot(vx, vy) / grenade.speed, 0.18, 0.98),
          })
        }
      }
      return choices
    }
    function evaluate(p, choice) {
      const { item, angle, dir, power } = choice
      const risksAlly = shot => p.team != null && players.some(q =>
        q !== p && q.hp && allied(p,q) && damageAt(item, blastDistance(q, shot)) > 0)
      if (item === AIRSTRIKE) {
        let score = -12
        for (const bomb of drops(choice.x)) {
          let result
          do { result = advanceShot(bomb, true) } while (!result)
          if (result === 'out') continue
          if (risksAlly(bomb)) return { score: 0, risk: 1 }
          for (const q of opponents()) {
            const d = Math.hypot(q.x - bomb.x, q.y - 18 - bomb.y)
            score += Math.min(q.hp, damageAt(item, d)) * (opening() && q.hp < 100 ? -.5 : 1)
          }
        }
        return { score, risk: 0 }
      }
      if (item === DYNAMITE) {
        if (risksAlly(choice)) return { score: 0, risk: 1 }
        const score = Math.max(...opponents().map(q =>
          damageAt(item, Math.hypot(q.x - choice.x, q.y - 18 - choice.y))))
        return { score: score - 7, risk: 0 }
      }
      const b = launch(p, item, power, angle, dir)
      let result
      do { result = advanceShot(b, true) } while (!result && !b.rest)
      if (result === 'out') return { risk: 0, score: -Infinity }
      if (item === SNIPER) {
        const target = players[b.target]
        if (!target) return {risk:0, score:-12}
        if (allied(p,target)) return {risk:1, score:0}
        const penalty = opening() && target.hp < 100 ? 90 : 12
        return {risk:0, score:Math.min(target.hp,rifleDamage(power))-penalty}
      }
      let risk = 0, benefit = 0, nearest = Infinity
      for (const q of players) {
        if (!q.hp) continue
        const d = Math.hypot(q.x - b.x, q.y - 18 - b.y)
        const expected = damageAt(item, d)
        if (allied(q, p)) {
          risk += expected
          continue
        }
        const wounded = opening() && !s.secondShell && q.hp < 100
        benefit += Math.min(q.hp, expected) * (wounded ? -0.6 : 1)
        nearest = Math.min(nearest, d + (wounded ? 155 : 0))
      }
      if (item === SHOTGUN && !s.secondShell) benefit *= 1.89
      const cost = item === 1 ? (opening() ? 9 : 3) : 0
      return { risk, score: benefit - cost - risk * 3 - Math.min(nearest, 300) * 0.05 }
    }
    function onChargeTick(choice) {
      if (!charges(choice.item)) return choice
      // Evaluate a power the bot can actually release on the rising sweep.
      const power = botPowers.find(value => value >= choice.power) ?? 1
      return { ...choice, power }
    }
    function planThrow(p) {
      // Aim is intentionally fallible. Don't resample misses until the bot hits.
      const choice = plan.best
      if (!s.secondShell && (!choice || plan.score < 0 || s.tide - p.y < 55)) {
        const spot = escape(p)
        if (spot) {
          command('select', 2)
          command('place', spot.x, spot.y)
          return
        }
      }
      if (!choice) {
        command('pass')
        return
      }
      if (!charges(choice.item)) {
        plan.throw = choice
        plan.release = s.age + 0.55
        command('select', choice.item)
        let angle = choice.item === SHOTGUN ? choice.angle + botRandom() * 4 - 2 : 0
        if (p.team != null && choice.item === SHOTGUN && evaluate(p, {...choice, angle}).risk)
          angle = choice.angle
        command('aim', choice.dir, angle)
        return
      }
      let attempt = onChargeTick({
        ...choice,
        angle: choice.item === SNIPER ? clamp(choice.angle + (botRandom()-.5)*2,-90,90) :
          clamp(choice.angle + Math.round((botRandom() - 0.5) * 7), -70, 87),
        power: clamp(choice.power + (botRandom() - 0.5) * 0.15, 0.17, 1),
      })
      if (evaluate(p, attempt).risk > 0) attempt = choice
      plan.throw = attempt
      plan.release = s.age + 0.46
      command('select', attempt.item)
      command('aim', attempt.dir, attempt.angle)
    }
    function computer(p) {
      if (s.age < 0.22) return
      if (!plan) {
        if (!p.ground) return
        const shelf = !s.secondShell && platform(p)
        plan = { goal: s.secondShell ? null : walkGoal(p), walkUntil: needsApproach(p) ? 5.7 : 1.7, score: -Infinity }
        if (shelf) {
          command('select', 3)
          command('place', shelf.x, shelf.y)
          command('aim', -shelf.dir, 40)
          command('flip')
          plan.goal = null
          return
        }
      }
      if (plan.goal != null && s.age < plan.walkUntil && p.ground && Math.abs(p.x - plan.goal) > 2) {
        command('move', Math.sign(plan.goal - p.x))
        return
      }
      plan.goal = null
      s.move = 0
      if (!p.ground || s.age < 0.8) return
      if (!plan.throw) {
        plan.choices ??= ideas(p).map(onChargeTick)
        // One trial per physics step keeps the decision off the critical frame.
        const choice = plan.choices.pop()
        if (choice) {
          const { risk, score } = evaluate(p, choice)
          const value = score + botRandom() * 9
          if (!risk && value > plan.score) {
            plan.score = value
            plan.best = choice
          }
        } else planThrow(p)
        return
      }
      if (s.age >= plan.release) {
        const shot = plan.throw
        if (shot.item === SHOTGUN) return command('fire')
        if (shot.item === DYNAMITE || shot.item === AIRSTRIKE) {
          command('place', shot.x, shot.y)
          if (shot.item === DYNAMITE) command('move', -shot.dir)
          return
        }
        if (!s.power) command('charge')
        if (s.power + 1e-8 >= plan.throw.power) command('fire')
      }
    }
    function tick() {
      if (s.phase === 'end') return
      for (const p of players) move(p)
      collidePlayers()
      for (let i = s.crates.length - 1; i >= 0; i--) {
        const c = s.crates[i]
        if (!solid(c.x, c.y)) c.y += solid(c.x, c.y + 1) ? 1 : 2
        if (c.y > s.tide) s.crates.splice(i, 1)
      }
      if (s.phase === 'aim') {
        if (s.tilt) {
          s.tiltAge += dt
          if (s.tiltAge > 0.14) {
            const speed = 19 + 43 * clamp((s.tiltAge - 0.34) / 0.46, 0, 1)
            active().angle = clamp(active().angle + s.tilt * dt * speed, -90, 90)
          }
        }
        if (s.started || active().bot) {
          s.clock -= dt
          s.age += dt
        }
        if (active().bot) computer(active())
        if (s.power) advanceCharge(s)
        if (s.clock <= 0) {
          s.result = 'TIME UP'
          settle(0.5)
          plan = null
        }
      } else if (s.phase === 'fly') {
        if (s.retreat > 0 && (s.retreat -= dt) <= 0) stopRetreat()
        if (active().bot && s.item === DYNAMITE && s.move &&
          Math.abs(active().x - s.shots[0].x) >= damageRange(DYNAMITE) + 4) stopRetreat()
        const prev = s.shots
        s.shots = []
        prev.forEach(projectile)
        if (!s.shots.length) {
          // The second shell is part of the same turn, even if the first missed.
          if (s.secondShell && active().hp && opponents().length) {
            if ((s.delay -= dt) > 0 || !players.every(settled)) return
            s.phase = 'aim'
            s.clock = 6
            s.age = 0
            plan = null
            event('pump', active().x, active().y)
            return
          }
          const miss = (s.result === 'WIDE' || s.result === 'SPLASH') && !s.lost.length && !s.turnDamage
          settle(miss ? 0.55 : 1)
        }
      } else if ((s.delay -= dt) <= 0 && players.every(settled)) advance()
    }
    return {
      s,
      rules,
      width: W, height: H, sea,
      mask,
      heights,
      solid,
      placement,
      command,
      tick,
      launch,
      drift,
      trace,
      opening,
      nextTide,
      nextSeat,
      canRetreat,
    }
  }
  return { make, turnPreview, openingMatch, demoMatch, CORAL, EMBER, GROVE, ROPE, SNIPER, charges, rifleDamage,
    ropeRange, ropeMin, ropeDistance, ropePoint,
    defaultRules, validRules, gait, maxStamina, jumpCost, jumpsLeft, jumps, turnEndingFallDamage, ground, edit, W, H, dt, g, sea, names, colors, maps, dimensions, AURORA, items, weapons, SHOTGUN, DYNAMITE, AIRSTRIKE, raid, drops, damageRange, inBlast, rng, clamp, beginCharge, advanceCharge }
})()
if (typeof module !== 'undefined') module.exports = Tide
