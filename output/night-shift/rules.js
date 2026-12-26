// The lobby owns the applied settings. This modal owns an isolated draft.
// Only the values travel to the server. Preset names stay in this browser.
night.rules = (() => {
  const key = 'pop-tide.rules.v'+Tide.defaultRules.version
  function readPresets() {
    // Keep originals intact. Only v1 can contain the retired rope trial.
    let version = Tide.defaultRules.version
    let data = localStorage.getItem(key)
    while (data === null && version > 1) data = localStorage.getItem('pop-tide.rules.v'+(--version))
    const entries = JSON.parse(data ?? '[]')
    if (!Array.isArray(entries)) return []
    if (version < Tide.defaultRules.version) for (const entry of entries) {
      const r = entry?.rules
      if (!Array.isArray(r?.ammo)) continue
      if (version === 1 && r.ammo.length === 9 && Array.isArray(r.gold) && Array.isArray(r.bundle)) {
        const remap = i => i === 8 ? Tide.SNIPER : i
        r.ammo.splice(7,1)
        r.nearby = r.nearby === 7 ? -1 : remap(r.nearby)
        for (const pool of ['gold','bundle']) r[pool] = r[pool].filter(i=>i!==7).map(remap)
        if (!r.health && !r.bundle.length) r.every = 0
      }
      // Keep prior equipment and supply choices. New items start off.
      const slots = {1:[7,8], 2:[8], 3:[9], 4:[10], 5:[11], 6:[11]}
      if (slots[version]?.includes(r.ammo.length)) {
        while (r.ammo.length < items.length) r.ammo.push(0)
        if (version<6) r.ghosts = Tide.defaultRules.ghosts
        r.cutscenes = Tide.defaultRules.cutscenes
        r.version = Tide.defaultRules.version
      }
    }
    return entries.filter(p => typeof p?.name === 'string' && p.name.length <= 24 &&
      times.includes(p.time) && Tide.validRules(p.rules))
  }
  const times = [20, 35, 60]
  const single = item => ({
    ...Tide.defaultRules,
    ammo: items.map((_, i) => i === item ? -1 : 0),
    nearby: -1, gold: [], every: 0, health: false, bundle: [],
  })
  const presets = [
    { name: 'Standard', time: 35, rules: Tide.defaultRules },
    { name: 'Shotguns only', time: 35, rules: single(Tide.SHOTGUN) },
    { name: 'Grenades only', time: 35, rules: single(1) },
  ]
  const settingsOf = o => ({time: o.time, rules: o.rules || Tide.defaultRules})
  // Migrated presets can have a different property order.
  const same = (a,b) => a.time === b.time && Object.keys(Tide.defaultRules).every(k =>
    JSON.stringify((a.rules || Tide.defaultRules)[k]) === JSON.stringify((b.rules || Tide.defaultRules)[k]))
  const summary = o => presets.find(p => same(p,o))?.name || 'Custom'
  const ammoOptions = [['off','Off'], [0,'Crates only'], ...Array.from({length:9},(_,i)=>[i+1,i+1]), [-1,'Unlimited']]
  const frequency = [[0,'Off'],[1,'Every turn'],...[2,3,4,5,6].map(n=>[n,'Every '+n+' turns'])]
  const hasSupply = (r,i) => r.nearby === i || r.gold.includes(i) || (r.every && r.bundle.includes(i))
  function open(settings, apply) {
    const book = document.createElement('dialog')
    book.id = 'rulebook'
    book.className = 'rulebook'
    book.setAttribute('aria-labelledby', 'rule-title')
    const editing = !!apply
    let draft = structuredClone(settingsOf(settings))
    let saved = []
    if (editing) {
      try {
        saved = readPresets()
      } catch { /* Private browsing can block storage. Applying rules still works. */ }
    }
    const presetBar = '<div class="preset-bar"><label>Preset<select id="preset"></select></label>' +
      '<button id="save-as">Save as…</button><button id="remove-preset" hidden>Delete</button></div>' +
      '<form id="save-form" hidden><input id="preset-name" aria-label="Preset name" maxlength="24" placeholder="Preset name" required>' +
      '<button>Save on this browser</button><button type="button" id="dismiss-save">Cancel</button></form>'
    const rows = items.map(([name],i) =>
      '<div class="gear-row"><span><img alt="" src="'+buttons[i].querySelector('canvas').toDataURL()+'">'+name+'</span>' +
      '<select id="ammo-'+i+'" aria-label="'+name+' starting ammo"></select>' +
      '<label><input type="checkbox" id="gold-'+i+'" aria-label="'+name+' in gold crates"></label>' +
      '<label><input type="checkbox" id="bundle-'+i+'" aria-label="'+name+' in winged drops"></label></div>'
    ).join('')
    book.innerHTML = '<header><h1 id="rule-title">Match rules</h1>' +
      (editing ? presetBar : '<span id="rules-status" role="status"></span>') + '</header>' +
      '<div class="rule-body"><section aria-label="Weapons and abilities">' +
        '<div class="gear-row columns"><span>Equipment</span><span>Start with</span><span>Gold</span><span>Winged</span></div>' +
        rows + '<p id="gear-tip"></p></section>' +
      '<aside>' + field('rule-time','Turn length',times.map(t=>[t,t+' seconds']),draft.time) +
        '<label class="match-option"><input type="checkbox" id="ghosts" aria-describedby="ghost-info">Ghost deliveries</label>' +
        '<p id="ghost-info"></p>' +
        '<label class="match-option"><input type="checkbox" id="cutscenes" aria-describedby="scene-info">Elimination cutscenes</label>' +
        '<p id="scene-info"></p>' +
        field('nearby','Crate near each player',[[-1,'None'],...items.map(([name],i)=>[i,name])],draft.rules.nearby) +
        '<h2>Gold crates</h2><p id="gold-info"></p>' +
        field('every','Winged drops',frequency,draft.rules.every) +
        '<label class="hp"><input type="checkbox" id="health">Include up to 22 HP</label>' +
        '<p id="drop-info"></p></aside></div>' +
      '<footer><button id="back-rules">'+(editing?'Cancel':'Close')+'</button><span role="status" id="rule-feedback"></span>' +
      (editing ? '<button class="primary" id="apply-rules">Apply rules</button>' : '') + '</footer>'
    panel.after(book)
    book.onclose = () => book.remove()
    $('back-rules').onclick = () => book.close()
    const feedback = $('rule-feedback')
    const controls = book.querySelector('.rule-body')
    function update() {
      const {rules:r, time} = draft
      $('rule-time').value = time
      $('nearby').value = r.nearby
      $('every').value = r.every
      $('health').checked = r.health && !!r.every
      $('health').disabled = !editing || !r.every
      const melee = [Tide.DYNAMITE,Tide.BAT,Tide.GOLF,Tide.KATANA]
      $('gear-tip').textContent = melee.some(i=>r.ammo[i]) && !r.ammo.some((n,i)=>n && Tide.weapons[i] && !melee.includes(i)) ?
        'For close combat with bots, try Hollow Hills. Bots need a walkable route to their target.' :
        'One shotgun use gives two shots. Each crate item adds one use.'
      $('gold-info').textContent = r.gold.length ? 'Each holds one random item marked Gold.' : 'Off. No gold crates on the island.'
      $('drop-info').textContent = r.every ?
        'First drop after turn 1. Each carries all marked items. One drop on the map at a time.' :
        'Off. No winged drops.'
      $('cutscenes').checked = r.cutscenes
      $('scene-info').textContent = r.cutscenes ?
        `Skippable. ${Tide.sceneSeconds.single}–${Tide.sceneSeconds.water}s for one, ${Tide.sceneSeconds.multi}s for several, ${Tide.sceneSeconds.final}s for the finale.` :
        'Off. Keep the action on the battlefield.'
      $('ghosts').checked = r.ghosts
      $('ghost-info').textContent = !r.ghosts ? 'Off. Skip the delivery between rounds.' :
        Tide.ghostPool(r).length ?
        'Eliminated players share one '+Tide.ghostSeconds+'-second drop between rounds.' :
        'No limited or crate-only gear to deliver.'
      for (const [i,n] of r.ammo.entries()) {
        const ammo = $('ammo-'+i)
        ammo.value = n || (hasSupply(r,i) ? 0 : 'off')
        ammo.parentNode.dataset.ammo = ammo.value
        $('nearby').options[i+1].disabled = n === -1
        for (const group of ['gold','bundle']) {
          const box = $(group+'-'+i)
          const inactive = n === -1 || (group === 'bundle' && !r.every)
          box.checked = !inactive && r[group].includes(i)
          box.disabled = !editing || inactive
          box.parentNode.classList.toggle('inactive',inactive)
        }
      }
      if (!editing) {
        $('rules-status').textContent = summary(draft) + (ready ? ' · Clock keeps running' : ' · Host sets the rules')
        return
      }
      // Removing an item can make two named loadouts identical. Keep
      // the selected name so Delete always applies to the chosen preset.
      const matches = [...presets,...saved].filter(p => same(p,draft))
      const match = matches.find(p => p.name === $('preset').value) || matches[0]
      $('preset').value = match?.name || ''
      $('remove-preset').hidden = !saved.includes(match)
      const valid = Tide.validRules(r)
      $('apply-rules').disabled = $('save-as').disabled = !valid
      feedback.textContent = valid ? '' : r.every && !r.health && !r.bundle.length ?
        'Add health or an item to winged drops, or switch drops off.' :
        'Set one attack to Unlimited. Blink and Sprout are utilities.'
    }
    for (const [i] of items.entries()) {
      const select = $('ammo-'+i)
      for (const [id,name] of ammoOptions) select.add(new Option(name,id))
      if (!editing) continue
      select.onchange = () => {
        const r = draft.rules
        r.ammo[i] = Number(select.value) || 0
        if (select.value === 'off' || r.ammo[i] === -1) {
          r.gold = r.gold.filter(x=>x!==i)
          r.bundle = r.bundle.filter(x=>x!==i)
          if (r.nearby === i) r.nearby = -1
        } else if (!r.ammo[i] && !hasSupply(r,i)) r.gold.push(i)
        update()
      }
      for (const group of ['gold','bundle']) {
        const box = $(group+'-'+i)
        box.onchange = () => {
          const pool = draft.rules[group]
          draft.rules[group] = box.checked ? [...pool,i] : pool.filter(x=>x!==i)
          update()
        }
      }
    }
    if (editing) {
      $('rule-time').onchange = e => { draft.time = +e.target.value; update() }
      $('nearby').onchange = e => { draft.rules.nearby = +e.target.value; update() }
      $('every').onchange = e => {
        const r = draft.rules
        r.every = +e.target.value
        if (r.every && !r.health && !r.bundle.length) r.health = true
        update()
      }
      $('cutscenes').onchange = e => { draft.rules.cutscenes = e.target.checked; update() }
      $('ghosts').onchange = e => { draft.rules.ghosts = e.target.checked; update() }
      $('health').onchange = e => { draft.rules.health = e.target.checked; update() }
      $('apply-rules').onclick = () => {
        if (!Tide.validRules(draft.rules)) return
        apply(draft)
        book.close()
      }
      function choices() {
        const custom = new Option('Custom','')
        custom.disabled = true
        $('preset').replaceChildren(custom,...[...presets,...saved].map(p=>new Option(p.name,p.name)))
      }
      function saving(on) {
        $('save-form').hidden = !on
        book.querySelector('.preset-bar').hidden = on
        if (on) $('preset-name').focus()
      }
      function store(next) {
        try { localStorage.setItem(key,JSON.stringify(next)) }
        catch {
          feedback.textContent = 'Could not save in this browser. You can still apply rules.'
          return false
        }
        saved = next
        saving(false)
        choices()
        update()
        return true
      }
      choices()
      $('preset').onchange = e => {
        draft = structuredClone(settingsOf([...presets,...saved].find(p=>p.name===e.target.value)))
        update()
      }
      $('save-as').onclick = () => saving(true)
      $('dismiss-save').onclick = () => { saving(false); update() }
      $('save-form').onsubmit = e => {
        e.preventDefault()
        if (!Tide.validRules(draft.rules)) return
        const name = $('preset-name').value.trim()
        if (!name || name.toLowerCase() === 'custom' || [...presets,...saved].some(p=>p.name.toLowerCase()===name.toLowerCase()))
          return void (feedback.textContent = 'Choose a new preset name.')
        const existing = [...presets,...saved].find(p=>same(p,draft))
        if (existing) return void (feedback.textContent = 'Already saved as '+existing.name+'.')
        if (store([...saved, {name,...structuredClone(draft)}])) {
          $('preset-name').value = ''
          feedback.textContent = 'Preset saved in this browser.'
        }
      }
      $('remove-preset').onclick = () => {
        const name = $('preset').value
        if (confirm('Delete “'+name+'” from this browser?')) store(saved.filter(p=>p.name!==name))
      }
    } else {
      for (const input of controls.querySelectorAll('input,select')) input.disabled = true
      book.refresh = settings => {
        if (same(settings,draft)) return
        draft = settingsOf(settings)
        update()
        feedback.textContent = 'Host updated the rules.'
      }
    }
    update()
    book.showModal()
  }
  return {open, summary, refresh: settings => $('rulebook')?.refresh?.(settings)}
})()
