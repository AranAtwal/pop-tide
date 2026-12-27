// Night Shift owns movement and shooting. Keep the shared menus and camera.
;(() => {
  const { DYNAMITE } = Tide
  const canAim = () => Tide.charges(s.item) || Tide.instant(s.item) || s.item === DYNAMITE
  const previousDown = window.onkeydown
  const previousUp = window.onkeyup
  const pan = canvas.onpointermove
  const press = canvas.onpointerdown
  const jumpKeys = {
    Space: 'jump', KeyW: 'jump', KeyS: 'flip',
    Enter: 'enter', NumpadEnter: 'enter', Backspace: 'backspace',
  }
  let tracking = false
  let pointerGame, pointerTurn
  let lastSide = 0
  let meter = null

  // Show the local hold immediately. The server still decides launch power.
  function chargeView() {
    if (!meter) return s
    if (!online || !myTurn() || meter.game !== game || meter.turn !== s.n ||
        meter.item !== s.item || (!held && !s.power)) {
      meter = null
      return s
    }
    if (held) {
      const elapsed = Math.floor((performance.now() - meter.start) / (Tide.dt * 1000))
      while (meter.ticks < elapsed) {
        Tide.advanceCharge(meter)
        meter.ticks++
      }
      meter.practice = keys.has('ShiftLeft') || keys.has('ShiftRight')
    }
    return {...s, power:meter.power, chargeDir:meter.chargeDir, practice:meter.practice}
  }

  // A second direction takes priority immediately, including during escape.
  // Releasing it resumes the direction that is still held.
  movement = function () {
    let dir = 0
    for (const key of keys) {
      if (key === 'KeyA' || key === 'ArrowLeft') dir = -1
      if (key === 'KeyD' || key === 'ArrowRight') dir = 1
    }
    cmd('move',dir)
  }

  function aimAtCursor(e) {
    mouse = coords(e)
    tracking = true
    pointerGame = game
    pointerTurn = s.n
    if (myTurn() && canAim() && (!s.move || held)) point()
  }
  // Movement chooses takeoff direction. Once planted, keep sighted on the cursor
  // even if the target hasn't moved since the player jumped or walked.
  night.syncInput = () => {
    if (game !== pointerGame || s.n !== pointerTurn) tracking = false
    // Placement only needs a side. Facing can differ while walking or turning.
    if (online && myTurn() && s.item === DYNAMITE) {
      const side = world().x >= who().x ? 1 : -1
      // A quick switch away and back can fit between two snapshots.
      if (side !== lastSide || s.dynamiteSide === 0) cmd('dynamiteSide',side)
      lastSide = side
    } else lastSide = 0
    if (held && !s.power && (!online || !myTurn())) {
      held = false
      if (retreating()) movement()
    }
    if (tracking && myTurn() && !drag && canAim() && !s.move && !s.tilt) point()
    return chargeView()
  }
  canvas.onpointermove = e => {
    if (s.ghost) return
    if (drag) pan(e)
    else aimAtCursor(e)
  }
  canvas.onpointerleave = () => { if (!held) tracking = false }
  canvas.onpointerdown = e => {
    if (s.ghost) {
      if (e.button === 0 && myGhost()) { audioStart(); cmd('ghostDrop') }
      return
    }
    if (e.button !== 0) {
      tracking = false
      press(e)
      return
    }
    if (drag || !myTurn() || s.power || !who().ground || who().prep) return
    audioStart()
    if (Tide.instant(s.item)) {
      aimAtCursor(e)
      point()
      cmd('fire')
      return
    }
    if (!Tide.charges(s.item)) {
      mouse = coords(e)
      const {x,y} = world()
      cmd('place',x,y)
      return
    }
    aimAtCursor(e)
    if (online) {
      meter = {game,turn:s.n,item:s.item,start:performance.now(),ticks:0,practice:e.shiftKey}
      Tide.beginCharge(meter,!e.shiftKey)
    }
    cmd('charge', e.shiftKey ? 'precision' : 'mouse')
    held = online || !!s.power
    if (held) {
      point()
      canvas.setPointerCapture(e.pointerId)
    }
  }
  window.onpointerup = e => {
    if (e.button !== 0) {
      drag = null
      return
    }
    if (!held) return
    aimAtCursor(e)
    held = false
    if (online || s.power) cmd('fire')
    if (retreating()) movement()
  }
  canvas.onpointercancel = () => { tracking = false; release() }
  window.addEventListener('blur', () => { tracking = false })

  window.onkeydown = e => {
    if (panel.open || e.ctrlKey || e.altKey || e.metaKey) return
    const key = e.code
    // Preserve native activation when a player tabs to the match controls.
    if (['Space','Enter','NumpadEnter'].includes(key) && e.target?.closest?.('nav')) return
    // A network snapshot can end the clip just before the next paint.
    if ((key==='Space' || key==='Enter') && (s.scene || !$('skip-scene').hidden)) {
      e.preventDefault()
      if (!e.repeat && (key==='Space' || e.target===$('skip-scene'))) $('skip-scene').click()
      return
    }
    if (night.delivery.key(e,true)) return
    const jump = jumpKeys[key]
    if (jump || key.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    const slot = /^(Digit[0-9]|Key[A-Z])$/.test(key) ? Tide.shortcuts.indexOf(key.at(-1)) : -1
    if (slot >= 0 && slot < items.length) {
      if (myTurn()) {
        audioStart()
        tip = ''
        select(slot)
      }
      return
    }
    if (jump) {
      if ((myTurn() || retreating()) && !s.power) {
        audioStart()
        cmd('jump',jump)
      }
      return
    }
    if (key === 'ArrowUp' || key === 'ArrowDown') tracking = false
    previousDown(e)
  }
  window.onkeyup = e => {
    if (night.delivery.key(e,false)) return
    // The shared client fires on Space release. Here Space only jumps.
    if (e.code !== 'Space') previousUp(e)
  }
  // A dialog restores its opener's focus on close. A pointer click on
  // Match should return Space to the game, while Tab keeps native controls.
  document.querySelector('nav').addEventListener('click', e => {
    if (e.detail) e.target.closest('button')?.blur()
  }, true)
  document.querySelector('main').addEventListener('click', e => {
    if (!panel.open && e.detail) e.target.closest('button')?.blur()
  })
  window.help = function () {
    dialog('How to play', `
      <table><tr><th>Action</th><th>Control</th></tr>
      <tr><td>Walk</td><td>A / D</td></tr>
      <tr><td>Jump</td><td>W or Space</td></tr>
      <tr><td>Backflip</td><td>S</td></tr>
      <tr><td>Aim</td><td>Move the mouse</td></tr>
      <tr><td>Fire</td><td>Left click</td></tr></table>
      <p><strong>Teams</strong> &nbsp; Choose the number of teams beside Match setup. Teammates share a colour and the same symbol underfoot. Friendly fire is on. The last team with anyone alive wins.</p>
      <p><strong>First round</strong> &nbsp; Hits knock players sideways less while everyone gets their first turn. You can still fall into the water.</p>
      <p><strong>Turn order</strong> &nbsp; New matches pick a random starter. Rematches rotate the starting player or team, taking turns within each team. Alternate teams gives each side a turn and rotates through its survivors. In a 1v3 the solo player acts between each opponent. Individual turns follows the player list instead. Press P to pass.</p>
      <p><strong>Rounds</strong> &nbsp; With alternating teams, a round ends when every survivor has played and the teams finish that rotation. After four rounds the tide rises at every handoff. Winged drops count turns.</p>
      <p><strong>Stamina</strong> &nbsp; Each turn gives you eight seconds of walking or three jumps. Walking drains the bar as you move. A jump or backflip costs one full section. Aiming and firing are free. Save stamina for your retreat.</p>
      <p>Hold A or D as you jump to travel left or right. Your path is set at takeoff. During retreat you run automatically with A or D. At a drop, jump or press the direction again to step off.</p>
      <p><strong>Falls</strong> &nbsp; Losing ${Tide.turnEndingFallDamage} HP or more in one landing ends your turn or stops your retreat. Survive a smaller fall and you can keep going.</p>
      <p><strong>1 Rocket Launcher</strong> and <strong>2 Grenade</strong> &nbsp; Tap for a short shot. Hold left click to cycle power up and down. Release to fire on either pass. Esc cancels. Hold Shift for a slower charge and a practice arc.</p>
      <p>Rockets follow the wind and explode on contact. Grenades bounce for three seconds. You can move for up to two seconds after firing.</p>
      <p><strong>3 Blink</strong> teleports you. <strong>4 Sprout</strong> grows a platform. Click to place either.</p>
      <p><strong>Elimination cutscenes</strong> &nbsp; Click Skip or press Space during a clip. In a private room, a majority of connected players must vote to skip. Everyone returns together.</p>
      <p><strong>Ghost deliveries</strong> &nbsp; Between rounds, one eliminated player has ${Tide.ghostSeconds} seconds to send a gift. Pick an item with 1–3, fly with A/D or the arrow keys, then click or press Space to drop. The dotted line shows wind drift. Water swallows the parcel. P skips. Anyone can collect the purple case. Press G before the opening shot on Coral Keys to practise.</p>
      <p><strong>Supplies</strong> &nbsp; Walk over a crate to collect it. Teal and gold crates give one use of the item shown. Winged drops can carry health and several items. Hover to see the contents. Match rules set the starting ammo and supplies for everyone.</p>
      <p><strong>5 Shotgun</strong> &nbsp; Aim and click for each of two straight shots. After the pump you have six seconds for the second shot.</p>
      <p><strong>6 Dynamite</strong> &nbsp; Click either side to plant, then hold A or D to run. You have four seconds. Get outside the dotted circle and stay clear until the blast.</p>
      <p><strong>7 Air Strike</strong> &nbsp; Click to call five bombs over the marked strip. They hit the first thing below them.</p>
      <p><strong>8 Sniper Rifle</strong> &nbsp; Aim along the dotted line. Hold left click to cycle damage and recoil, then release. A full shot deals 80 HP. Fire down to launch yourself upwards. Cover stops the shot. Esc cancels.</p>
      <p><strong>9 Baseball Bat</strong> &nbsp; Move close and aim to highlight the nearest player in the arc. Aim higher to lift them. Hold left click to charge damage and distance, then release to swing. A miss costs a use and ends your turn. Friendly fire is on. Esc cancels before release.</p>
      <p><strong>0 Golf Club</strong> &nbsp; Face a nearby player to drive them high and far. Hold left click to charge distance, then release. The loft is fixed. Friendly fire applies. A miss costs a swing and your turn. Esc cancels.</p>
      <p><strong>K Katana</strong> &nbsp; Get close and face left or right. Click once to slash the highlighted player for ${Tide.weapons[Tide.KATANA].damage} damage with little knockback. Cover blocks the blade. Friendly fire applies. A miss spends a use and ends your turn.</p>
      <p class="mini">Each turn starts with the whole map in view. Scroll over a target to zoom, right-drag to pan and press F for the full map. Right click toggles the tray. Hold E to speed up bots. P passes. Press R to preview the selected weapon on the opening island, or replay the last shot.</p>`)
  }
  $('help').onclick = help
})()
