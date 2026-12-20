// Keep the same roster and island controls visible while teams are edited.
// A room always renders the server's assignment, including during a vote.
night.teams = (() => {
  const palette = ['#ff8d80','#79deff','#80efad','#ffdc69','#d3abff']
  const letters = 'ABCDE'
  const orders = [['teams','Alternate teams'],['players','Individual turns']]

  function mount(edit, creating) {
    const heading = $('lobby-heading')
    const bar = document.createElement('div')
    bar.className = 'team-heading'
    heading.before(bar)
    bar.append(heading)
    bar.insertAdjacentHTML('beforeend','<select id="team-count" aria-label="Match format">' +
      '<option value="0">Free-for-all</option>' +
      palette.slice(1).map((_,i)=>'<option value="'+(i+2)+'">'+(i+2)+' teams</option>').join('') + '</select>')
    $('team-count').disabled = !edit
    const list = $('names') || $('roster') || panel.querySelector('.host-setup')
    list.insertAdjacentHTML('beforebegin','<div id="team-controls" hidden>' +
      '<select id="turn-order" aria-label="Turn order">' +
      orders.map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')+'</select>' +
      (creating ? '<span>Friendly fire on</span>' : edit ?
        '<button id="shuffle-teams" title="Randomly split players into balanced teams">Shuffle teams</button>' :
        '<span>Pick your team</span>')+'</div>')
    $('turn-order').disabled = !edit
    if (!creating) panel.querySelector('.islands').insertAdjacentHTML('beforeend',
      '<div id="rotation" hidden><div class="turn-heading"><span id="turn-title"></span>' +
      '<span id="team-sizes"></span><span>Friendly fire on</span></div>' +
      '<div id="turn-list" aria-live="polite"></div></div>')
  }

  function draw(settings, names, assign) {
    const {teamCount, turnOrder, teams} = settings
    $('team-count').value = teamCount || 0
    $('team-controls').hidden = !teamCount
    $('turn-order').value = turnOrder || 'teams'
    if (!names) return
    const playing = !!teamCount
    const inRoom = !!$('roster')
    const sizes = Array.from({length:teamCount}, (_,i) => teams.filter(t => t===i).length)
    const missing = sizes.findIndex(n=>!n)
    $('rotation').hidden = !playing
    panel.querySelector('.lobby-body').classList.toggle('team-game',playing)
    if ($('play')) $('play').disabled = missing !== -1
    if ($('begin') && missing !== -1) {
      $('begin').disabled = true
      $('begin').lastChild.textContent = 'Fill Team '+letters[missing]
    }
    if ($('shuffle-teams')) $('shuffle-teams').disabled = names.length < 2

    const rows = panel.querySelectorAll('.player-slot:not(.open-seat)')
    rows.forEach((row,i) => {
      row.style.setProperty('--team', playing ? palette[teams[i]] : colors[i])
      let badge = row.querySelector('.team-badge')
      if (!playing) { badge?.remove(); return }
      const canPick = !inRoom || host || seat === i
      if (!badge) {
        badge = document.createElement(canPick ? 'select' : 'span')
        badge.className = 'team-badge'
        row.append(badge)
      }
      const name = names[i] || Tide.names[i]
      if (canPick) {
        if (badge.options.length !== teamCount)
          badge.replaceChildren(...sizes.map((_,t)=>new Option(letters[t],t)))
        badge.setAttribute('aria-label',inRoom && seat===i ? 'Your team' : 'Team for '+name+' (player '+(i+1)+')')
        badge.value = teams[i]
        badge.onchange = () => assign(i, +badge.value)
      } else {
        badge.textContent = letters[teams[i]]
        badge.setAttribute('aria-label','Team '+letters[teams[i]])
      }
    })
    if (!playing) return
    $('team-sizes').textContent = sizes.map((n,i)=>letters[i]+' '+n).join('  ·  ')
    const list = $('turn-list')
    $('turn-title').textContent = missing === -1 ? 'First 6 turns' : 'Team setup'
    if (missing !== -1) {
      list.textContent = 'Team '+letters[missing]+' needs a player before the match can start.'
      return
    }
    const preview = Tide.turnPreview(teams,turnOrder,6)
    const slots = preview.map(i=>{
      const el = document.createElement('span')
      el.style.color = palette[teams[i]]
      const img = document.createElement('img')
      img.src = night.portraits[i]
      img.alt = names[i] || Tide.names[i]
      el.title = img.alt + ' · Team ' + letters[teams[i]]
      el.append(img, letters[teams[i]])
      return el
    })
    list.replaceChildren(...slots)
  }

  // Local team choices remain a draft until New match. Private rooms reserve
  // no seats in advance and assign each new player to a smallest team.
  function setup(draft, names) {
    mount(true,!names)
    function update() {
      if (names) {
        for (const option of $('team-count').options) option.disabled = +option.value > draft.count
        draft.teamCount = Math.min(draft.teamCount,draft.count)
        if (!draft.teamCount) draft.teams = null
        else {
          // Adding a seat should not undo a hand-picked uneven lineup.
          if (!draft.teams || draft.teams.some(t=>t>=draft.teamCount)) draft.teams = []
          if (draft.teams.length > draft.count) draft.teams.length = draft.count
          while (draft.teams.length < draft.count) {
            const sizes = Array(draft.teamCount).fill(0)
            for (const team of draft.teams) sizes[team]++
            draft.teams.push(sizes.indexOf(Math.min(...sizes)))
          }
        }
      }
      draw(draft,names?.slice(0,draft.count),(i,team)=>{draft.teams[i]=team; update()})
    }
    $('team-count').onchange = e => {
      draft.teamCount = +e.target.value
      draft.teams = null
      update()
    }
    $('turn-order').onchange = e => { draft.turnOrder = e.target.value; update() }
    if (names) {
      $('shuffle-teams').onclick = () => {
        const teams = Array.from({length:draft.count},(_,i)=>i % draft.teamCount)
        for (let i=teams.length-1;i>0;i--) {
          const j = Math.floor(Math.random()*(i+1))
          ;[teams[i],teams[j]] = [teams[j],teams[i]]
        }
        draft.teams = teams
        update()
      }
    } else update()
    return update
  }

  function room(settings) {
    if (settings.teamCount == null) return
    if (!$('team-count')) {
      mount(host,false)
      if (host) {
        $('team-count').onchange = e => send({type:'teamCount',teamCount:+e.target.value})
        $('turn-order').onchange = e => send({type:'turnOrder',turnOrder:e.target.value})
        $('shuffle-teams').onclick = () => send({type:'shuffleTeams'})
      }
    }
    const key = JSON.stringify([$('roster').dataset.key,settings.teamCount,settings.turnOrder,settings.teams])
    // Ballots and rules updates shouldn't redraw or re-announce the turn list.
    if ($('roster').dataset.formation === key && (!settings.teamCount || new Set(settings.teams).size===settings.teamCount)) return
    $('roster').dataset.formation = key
    draw(settings,roster.map(p=>p.name),(i,team)=>send({type:'team',memberId:roster[i].memberId,team}))
  }
  return {setup,room,colors:palette}
})()
