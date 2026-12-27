// Match setup and the shared pre-game room. Keep the animated preview alive
// when the roster or vote totals change.
night.lobby = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const choices = [2, 3, 4, 5, 6]
  const times = [20, 35, 60].map(t => [t, t + ' seconds'])
  const art = {
    flag: '<path d="M4 21V4m0 1c5-6 11 5 17-1v11c-6 6-12-5-17 1" fill="#ff7158"/><path d="M4 4v17" stroke="#fff2cb"/>',
    gamepad: '<path d="M8 5h8c3 0 4 2 5 6l1 6c0 3-3 3-5 1l-3-3h-4l-3 3c-2 2-5 2-5-1l1-6c1-4 2-6 5-6ZM8 9v4m-2-2h4m5 0h.1m2-2h.1"/>',
    friends: '<path d="M6 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-5 9v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-16a4 4 0 0 1 0 7m1 2a6 6 0 0 1 6 6v1"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 0v3m6 2 2-2m-8 4v5l3 1"/>',
    play: '<path d="M7 4 19 12 7 20Z" fill="currentColor"/>',
    restart: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    link: '<path d="m10 13 4-4m-5-1 3-3a5 5 0 0 1 7 7l-3 3m-1 1-3 3a5 5 0 0 1-7-7l3-3"/>',
    crown: '<path d="m3 6 4 5 5-7 5 7 4-5-2 12H5Z" fill="currentColor"/><path d="M6 21h12"/>',
    check: '<path d="m5 12 5 5L20 6"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    dice: '<g transform="rotate(-12 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.1m8 0h.1M12 12h.1m-4 4h.1m8 0h.1"/></g>',
    ballot: '<path d="M4 13V3h16v10M8 8l3 3 5-5M4 13l-2 4v4h20v-4l-2-4M3 17h18"/>',
    trophy: '<path d="M6 3h12v5c0 5-3 8-6 8s-6-3-6-8ZM6 5H2c0 5 2 7 5 7m11-7h4c0 5-2 7-5 7m-5 4v5m-5 0h10"/>',
  }
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24">' + art[name] + '</svg>'
  const face = i => '<img class="portrait" alt="" draggable="false" src="' + night.portrait(i) + '">'
  const volume = '<div class="volume-row"></div>'
  const islandChoices = maps.map((m, i) => [i, m])
  let cacheSeed, scenes = [], currentMap

  function scene(map) {
    return scenes[map] ??= night.islandPreview(map, cacheSeed)
  }
  function preview(seed, map) {
    if (seed !== cacheSeed) {
      cacheSeed = seed
      scenes = []
    }
    const screen = $('island-view')
    const out = screen.getContext('2d')
    out.imageSmoothingEnabled = false
    selectMap(map)
    let last = performance.now()
    function refresh(now) {
      if (!screen.isConnected || !panel.open) return
      if (now - last >= 65) {
        night.drawPreview(out, scene(currentMap), reduced.matches ? 0 : now / 1000)
        last = now
      }
      if (!reduced.matches) requestAnimationFrame(refresh)
    }
    if (!reduced.matches) requestAnimationFrame(refresh)
    // Build one thumbnail at a time, reusing the selected terrain above.
    const tiles = [...panel.querySelectorAll('.island canvas')]
    function thumbnail() {
      const tile = tiles.shift()
      if (!tile?.isConnected || !panel.open) return
      const g = tile.getContext('2d')
      g.scale(tile.width / 800, tile.height / 450)
      night.drawPreview(g, scene(+tile.dataset.map), 0)
      if (tiles.length) requestAnimationFrame(thumbnail)
    }
    requestAnimationFrame(thumbnail)
  }
  function selectMap(map) {
    currentMap = map
    const {width, height} = Tide.dimensions(map)
    $('map').value = map
    $('map-name').textContent = maps[map]
    $('dimensions').textContent = width + ' × ' + height
    $('island-view').setAttribute('aria-label', maps[map] + ' terrain, ' + width + ' by ' + height)
    for (const button of panel.querySelectorAll('.island'))
      button.setAttribute('aria-pressed', String(+button.dataset.map === map))
    night.drawPreview($('island-view').getContext('2d'), scene(map), reduced.matches ? 0 : performance.now()/1000)
  }
  function stage(map, room) {
    const controls = !room || (host && roomOpts.selection)
    return '<section class="islands" aria-label="Island preview">' +
      '<div class="landscape"><canvas id="island-view" width="800" height="450" role="img"></canvas>' +
        '<div class="map-heading" aria-live="polite"><h2 id="map-name"></h2><span id="dimensions"></span></div>' +
        field('map', 'Island', islandChoices, map) +
        (controls ? '<div class="map-actions">' +
          '<button id="random-island">'+icon('dice')+'Random</button>' +
          (room ? '<button id="open-vote">'+icon('ballot')+'Start vote</button>' +
            '<button id="cancel-vote" hidden>Cancel vote</button>' +
            '<button id="edit-island" hidden>Change map</button>' : '') + '</div>' : '') +
        '<div id="map-notice" role="status"></div></div>' +
      '<div class="island-strip" role="group" aria-label="Islands">' +
        maps.map((name,i) =>
          '<button class="island" data-map="'+i+'">' +
          '<canvas aria-hidden="true" width="256" height="144" data-map="'+i+'"></canvas>' +
          '<span>'+name+'</span><b class="vote-count"></b>'+icon('check')+'</button>'
        ).join('') +
      '</div></section>'
  }
  function layout(title, settings, side, actions, choose, waiting = false) {
    dialog(title, volume + '<div class="lobby-body">' + stage(settings.map, waiting) +
      '<section class="players-panel">' + side + '</section></div>' +
      '<footer>' + actions + '</footer>', !waiting)
    panel.classList.add('lobby')
    panel.setAttribute('aria-labelledby', 'lobby-heading')
    const heading = panel.querySelector('h1')
    heading.id = 'lobby-heading'
    heading.insertAdjacentHTML('afterbegin', icon('flag'))
    const picker = $('map')
    picker.onchange = () => choose(+picker.value)
    for (const tile of panel.querySelectorAll('.island')) tile.onclick = () => choose(+tile.dataset.map)
    preview(settings.seed, settings.map)
  }

  function randomNotice() {
    $('map-notice').innerHTML = icon('dice') + 'Random pick'
  }

  function setup() {
    const draft = {teamCount:0, turnOrder:'teams', ...opts, teams:opts.teams?.slice() || null,
      looks:opts.looks?.slice() || [],
      openingDraw:Math.floor(Math.random()*2**32), matchIndex:0,
      rules:opts.rules || Tide.defaultRules, seed: Math.floor(Math.random()*100000)}
    const names = Tide.names.map((name,i) => opts.names?.[i] || name)
    let nickname = connectedName
    function form(privateRoom) {
      const modes = location.protocol.startsWith('http') ?
        '<div class="modes"><button id="local" aria-pressed="'+!privateRoom+'">'+icon('gamepad')+'Local</button>' +
        '<button id="room" aria-pressed="'+privateRoom+'">'+icon('friends')+'Private room</button></div>' :
        '<h2>Local players</h2>'
      const side = privateRoom ?
        '<div class="host-setup"><div class="trio">'+face(2)+face(0)+face(1)+'</div>' +
        '<h2>Play with friends</h2><p>Create a room and share the link with up to five friends.</p>' +
        '<label>Your name<input id="name" maxlength="10" autocomplete="off" placeholder="Pip"></label></div>' :
        '<div class="counts">'+field('count','Players',choices.map(n=>[n,n]),draft.count)+
        field('humans','On this PC',[],0)+'</div><div id="names"></div>'
      const actions = '<div class="time-field">'+icon('timer')+field('time','Turn length',times,draft.time)+'</div>' +
        '<button id="show-rules"></button>' +
        (privateRoom ? '<button id="join" class="primary">Create room'+icon('arrow')+'</button>' :
        '<div class="play-actions"><button id="again">'+icon('restart')+'<span>Restart<span id="restart-first"></span></span></button>' +
        '<button class="primary" id="play">'+icon('play')+'<span>New match<span id="new-first" aria-live="polite"></span></span></button></div>')
      function choose(map) {
        draft.map = map
        selectMap(map)
        $('map-notice').replaceChildren()
      }
      layout('Match setup', draft, modes+side, actions, choose)
      $('random-island').onclick = () => {
        choose(Math.floor(Math.random() * maps.length))
        randomNotice()
      }
      function refreshRules() {
        $('time').value = draft.time
        $('show-rules').textContent = 'Rules · ' + night.rules.summary(draft)
      }
      refreshRules()
      $('time').onchange = () => { draft.time = +$('time').value; refreshRules() }
      $('show-rules').onclick = () => night.rules.open(draft, changes => {
        Object.assign(draft, changes)
        refreshRules()
      })
      if ($('room')) {
        $('room').onclick = () => { if (!privateRoom) form(true) }
        $('local').onclick = () => { if (privateRoom) form(false) }
      }
      if (privateRoom) {
        night.teams.setup(draft, null)
        $('name').value = nickname
        $('name').oninput = () => { nickname = $('name').value }
        $('join').onclick = () => joinRoom('', nickname, {map:draft.map, time:draft.time, rules:draft.rules,
          teamCount:draft.teamCount, turnOrder:draft.turnOrder})
        $('name').onkeydown = e => { if (e.key === 'Enter') $('join').click() }
        $('name').focus()
        return
      }
      const updateTeams = night.teams.setup(draft, names)
      function players() {
        draft.count = +$('count').value
        draft.humans = Math.min(draft.count,draft.humans)
        $('humans').replaceChildren(...Array.from({length:draft.count},(_,i)=>new Option(i+1,i+1)))
        $('humans').value = draft.humans
        $('names').innerHTML = names.slice(0,draft.count).map((_,i) =>
          '<div class="player-slot" style="--team:'+colors[i]+'">'+face(i)+
          '<input maxlength="10" autocomplete="off" aria-label="Player '+(i+1)+' name">' +
          '<span class="role">'+(i<draft.humans?'P'+(i+1):'CPU')+'</span></div>'
        ).join('')
        $('names').querySelectorAll('input').forEach((input,i)=>{
          input.value=names[i]
          input.placeholder=Tide.names[i]
          input.oninput=()=>{names[i]=input.value; updateTeams()}
        })
        updateTeams()
      }
      $('count').onchange = players
      $('humans').onchange = () => { draft.humans=+$('humans').value; players() }
      players()
      $('restart-first').textContent = s.players[Tide.nextMatch(opts).starter].name+' starts'
      $('again').onclick = rematch
      $('play').onclick = () => {
        draft.names = names.slice(0,draft.count).map((name,i)=>name.replace(/[^a-zA-Z0-9 _-]/g,'').trim()||Tide.names[i])
        start(draft)
        panel.close()
      }
    }
    form(false)
  }
  function invitation(id) {
    dialog('Join private room', '<div class="trio">'+face(2)+face(0)+face(1)+'</div>' +
      '<label>Your name<input id="name" maxlength="10" autocomplete="off" placeholder="Pip"></label>' +
      volumeRow + '<button id="join" class="primary">Join lobby'+icon('arrow')+'</button>')
    panel.classList.add('joining')
    $('join').onclick = () => joinRoom(id,$('name').value)
    $('name').onkeydown = e => { if(e.key==='Enter') $('join').click() }
    $('name').focus()
  }
  function chooseIsland(map) {
    const selection = roomOpts.selection
    if (selection?.mode === 'voting') send({type:'vote', id:selection.id, map})
    else if (host) send({type:'island', map})
  }

  function updateSelection(settings) {
    const { mode, counts, mine, tied } = settings.selection || {mode:'host'}
    const voting = mode === 'voting', result = mode === 'result'
    const canPick = host && roomOpts.seed != null && !voting && !result
    const total = counts?.reduce((sum,n) => sum+n,0) || 0
    // During voting each person previews their own pick. Once closed the
    // server's winning island becomes the shared preview again.
    const map = mine ?? settings.map
    if (currentMap !== map) selectMap(map)
    panel.querySelector('.islands').dataset.mode = mode
    $('map').disabled = !canPick
    for (const tile of panel.querySelectorAll('.island')) {
      const i = +tile.dataset.map
      tile.disabled = !voting && !canPick
      tile.setAttribute('aria-pressed', String(i === (voting ? mine : map)))
      const n = counts?.[i]
      const votes = counts ? n + (n === 1 ? ' vote' : ' votes') : ''
      tile.querySelector('.vote-count').textContent = counts ? n : ''
      tile.setAttribute('aria-label', (voting ? 'Vote for ' : '') + maps[i] + (votes ? ', '+votes : ''))
    }
    const notice = $('map-notice')
    if (voting) {
      notice.innerHTML = icon('ballot') +
        (mine == null ? 'Pick an island to vote' : 'Your vote · '+maps[mine]) +
        '<strong>'+total+' / '+roster.length+' voted</strong>'
    } else if (result) {
      const score = total === 1 ? '1 vote' : counts[map]+' of '+total+' votes'
      notice.innerHTML = icon('trophy') + maps[map]+' wins' +
        '<strong>'+(tied ? 'Random tiebreak' : score)+'</strong>'
    } else if (mode === 'random') randomNotice()
    else notice.replaceChildren()

    if (!host) {
      panel.querySelector('.waiting-text').textContent = voting ?
        (mine == null ? 'Cast your vote' : 'Vote placed') : 'Waiting for host…'
      return
    }
    if ($('open-vote')) {
      $('random-island').hidden = $('open-vote').hidden = voting || result
      $('cancel-vote').hidden = !voting
      $('edit-island').hidden = !result
    }
    $('close-vote').hidden = !voting
    $('close-vote').disabled = !total
    $('begin').hidden = voting
    $('begin').disabled = roster.length<2 || roster.some(p=>!p.online)
    $('begin').lastChild.textContent = roster.length<2?'Waiting for players':'Start match'
  }

  function room() {
    const settings = {...roomOpts, seed:roomOpts.seed ?? 0}
    if (!$('roster') || !!$('begin') !== host || cacheSeed !== settings.seed) {
      const side = '<div class="roster-title"><h2>Players</h2><span id="room-first" aria-live="polite"></span><span id="occupancy"></span></div>' +
        '<div id="roster" aria-live="polite"></div><button id="show-rules" aria-live="polite"></button>'
      const actions = '<div class="invitation"><input id="invite" aria-label="Room link" readonly>' +
        '<button id="copy">'+icon('link')+'<span>Copy link</span></button></div>' +
        '<button id="leave">Leave</button>' +
        (host ? '<button id="close-vote" class="primary" hidden>'+icon('check')+'Close vote</button>' +
          '<button id="begin" class="primary">'+icon('play')+'Start match</button>' :
        '<span class="waiting-text">Waiting for host…</span>')
      layout('Private lobby',settings,side,actions,chooseIsland,true)
      $('invite').value=location.href
      $('invite').onclick=()=> $('invite').select()
      $('copy').onclick=async()=>{
        const feedback=$('copy').querySelector('span')
        $('invite').select()
        try {
          await navigator.clipboard.writeText(location.href)
          feedback.textContent='Copied!'
        } catch { feedback.textContent='Ctrl+C' }
        setTimeout(()=>{feedback.textContent='Copy link'},1800)
      }
      $('leave').onclick=leave
      $('show-rules').onclick = () => night.rules.open(roomOpts,
        host && roomOpts.rules ? changes => send({type:'rules', ...changes}) : null)
      if(host) $('begin').onclick=()=>send({type:'restart'})
      if ($('open-vote')) {
        $('random-island').onclick = () => send({type:'randomIsland'})
        $('open-vote').onclick = () => send({type:'openVote'})
        $('cancel-vote').onclick = () => send({type:'cancelVote', id:roomOpts.selection.id})
        $('close-vote').onclick = () => send({type:'closeVote', id:roomOpts.selection.id})
        $('edit-island').onclick = () => send({type:'editIsland'})
      }
    }
    updateSelection(settings)
    const label = (host ? 'Rules' : 'View rules') + ' · ' + night.rules.summary(settings) + ' · ' + settings.time + 's'
    if ($('show-rules').textContent !== label) $('show-rules').textContent = label
    night.rules.refresh(settings)
    // Don't rebuild portraits or re-announce the roster on every vote.
    const key = JSON.stringify([seat,roster])
    if ($('roster').dataset.key === key) return night.teams.room(settings)
    $('roster').dataset.key = key
    $('occupancy').textContent = roster.length+' / 6'
    $('roster').innerHTML = Tide.names.map((_,i)=>{
      const p=roster[i]
      if(!p)return '<div class="player-slot open-seat">'+icon('plus')+'Open seat</div>'
      return '<div class="player-slot" style="--team:'+colors[i]+'">'+face(i)+
        '<span class="player-name"></span>'+(i===seat?'<span class="you">You</span>':'')+
        (p.host?'<span class="crown">'+icon('crown')+'Host</span>':'')+'</div>'
    }).join('')
    $('roster').querySelectorAll('.player-name').forEach((el,i)=>{el.textContent=roster[i].name})
    night.teams.room(settings)
  }
  return {setup,invitation,room}
})()
