// Keep the same roster and island controls visible while teams are edited.
// A room always renders the server's assignment, including during a vote.
night.teams = (() => {
  // The swatch selects a shaded body palette from the original cast.
  // Brighter ink keeps names legible against the dark UI.
  const kits = [
    {name:'Coral', symbol:'◆', ink:'#ff8d80', swatch:0, path:new Path2D('M0 -7L7 0L0 7L-7 0Z')},
    {name:'Sky',   symbol:'●', ink:'#79deff', swatch:5, path:new Path2D('M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z')},
    {name:'Mint',  symbol:'▲', ink:'#80efad', swatch:2, path:new Path2D('M0 -7L7 5H-7Z')},
    {name:'Sun',   symbol:'■', ink:'#ffdc69', swatch:1, path:new Path2D('M-5.5 -5.5H5.5V5.5H-5.5Z')},
    {name:'Lilac', symbol:'✚', ink:'#d3abff', swatch:4, path:new Path2D('M-6 -2H-2V-6H2V-2H6V2H2V6H-2V2H-6Z')}
  ]
  const label = team => kits[team].symbol+' '+kits[team].name
  // World-space units, clamped so the marks remain distinct at full map.
  const markSize = scale => Math.max(.86,.81/scale)
  function mark(c,team,x,y,scale,fill=kits[team].ink) {
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    c.lineJoin='round'
    c.lineWidth=2
    c.strokeStyle='#19132e'
    c.fillStyle=fill
    c.fill(kits[team].path)
    c.stroke(kits[team].path)
    c.restore()
  }
  const orders = [['teams','Alternate teams'],['players','Individual turns']]

  function mount(edit, creating) {
    const heading = $('lobby-heading')
    const bar = document.createElement('div')
    bar.className = 'team-heading'
    heading.before(bar)
    bar.append(heading)
    bar.insertAdjacentHTML('beforeend','<select id="team-count" aria-label="Match format">' +
      '<option value="0">Free-for-all</option>' +
      kits.slice(1).map((_,i)=>'<option value="'+(i+2)+'">'+(i+2)+' teams</option>').join('') + '</select>')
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

  function draw(settings, names, assign, wear) {
    const {teamCount, turnOrder, teams} = settings
    $('team-count').value = teamCount || 0
    $('team-controls').hidden = !teamCount
    $('turn-order').value = turnOrder || 'teams'
    if (!names) return
    const playing = !!teamCount
    const inRoom = !!$('roster')
    const sizes = Array.from({length:teamCount}, (_,i) => teams.filter(t => t===i).length)
    const missing = sizes.findIndex(n=>!n)
    const first = missing < 0 ? settings.starter : null
    const notice = inRoom ? $('room-first') : $('new-first')
    const name = first == null ? '' : names[first]?.replace(/[^a-zA-Z0-9 _-]/g,'').trim() || Tide.names[first]
    notice.textContent = name ? name+' starts' : ''
    $('rotation').hidden = !playing
    panel.querySelector('.lobby-body').classList.toggle('team-game',playing)
    if ($('play')) $('play').disabled = missing !== -1
    if ($('begin') && missing !== -1) {
      $('begin').disabled = true
      $('begin').lastChild.textContent = 'Fill '+label(missing)
    }
    if ($('shuffle-teams')) $('shuffle-teams').disabled = names.length < 2

    const rows = panel.querySelectorAll('.player-slot:not(.open-seat)')
    rows.forEach((row,i) => {
      row.classList.toggle('starts', i === first)
      const team = playing ? teams[i] : null
      const kit = kits[team]
      const look = settings.looks?.[i]
      const name = names[i] || Tide.names[i]
      row.style.setProperty('--team', kit ? kit.ink : colors[look?.color ? look.color-1 : i])
      const portrait = row.querySelector('.portrait')
      const src = night.portrait(i,team,look)
      if (portrait.src !== src) portrait.src = src
      if (!inRoom || seat===i)
        night.wardrobe.bind(portrait,i,name,team,look,choice=>wear(i,choice))
      let badge = row.querySelector('.team-badge')
      if (!playing) { badge?.remove(); return }
      const canPick = !inRoom || host || seat === i
      if (!badge) {
        badge = document.createElement(canPick ? 'select' : 'span')
        badge.className = 'team-badge'
        row.append(badge)
      }
      badge.title = label(team)
      if (canPick) {
        if (badge.options.length !== teamCount)
          badge.replaceChildren(...sizes.map((_,t)=>{
            const option = new Option(kits[t].symbol,t)
            option.title = kits[t].name
            option.setAttribute('aria-label',kits[t].name)
            option.style.color = kits[t].ink
            return option
          }))
        badge.setAttribute('aria-label',inRoom && seat===i ? 'Your team' : 'Team for '+name+' (player '+(i+1)+')')
        badge.value = teams[i]
        badge.onchange = () => assign(i, +badge.value)
      } else {
        badge.textContent = kit.symbol
        badge.setAttribute('role','img')
        badge.setAttribute('aria-label','Team '+kit.name)
      }
    })
    if (!playing) return
    $('team-sizes').replaceChildren(...sizes.map((n,i)=>{
      const size = document.createElement('span')
      size.style.color = kits[i].ink
      size.textContent = kits[i].symbol+' '+n
      size.title = kits[i].name
      size.setAttribute('role','img')
      size.setAttribute('aria-label',kits[i].name+' '+n)
      return size
    }))
    const list = $('turn-list')
    $('turn-title').textContent = missing === -1 ? 'First 6 turns' : 'Team setup'
    if (missing !== -1) {
      list.textContent = label(missing)+' needs a player before the match can start.'
      return
    }
    const preview = Tide.turnPreview(teams,turnOrder,6,first)
    const slots = preview.map(i=>{
      const el = document.createElement('span')
      el.style.color = kits[teams[i]].ink
      const img = document.createElement('img')
      img.src = night.portrait(i,teams[i],settings.looks?.[i])
      img.alt = names[i] || Tide.names[i]
      el.title = img.alt + ' · ' + label(teams[i])
      el.append(img, kits[teams[i]].symbol)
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
      if (names) draft.starter = draft.teams && new Set(draft.teams).size !== draft.teamCount ?
        null : Tide.openingSeat(draft.count, draft.teams, draft.openingDraw)
      draw(draft,names?.slice(0,draft.count),
        (i,team)=>{draft.teams[i]=team; update()},
        (i,look)=>{draft.looks[i]=look; update()})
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
    const key = JSON.stringify([$('roster').dataset.key,settings.teamCount,settings.turnOrder,settings.teams,settings.looks,settings.starter])
    // Ballots and rules updates shouldn't redraw or re-announce the turn list.
    if ($('roster').dataset.formation === key && (!settings.teamCount || new Set(settings.teams).size===settings.teamCount)) return
    $('roster').dataset.formation = key
    draw(settings,roster.map(p=>p.name),
      (i,team)=>send({type:'team',memberId:roster[i].memberId,team}),
      (_,look)=>send({type:'look',look}))
  }
  return {setup,room,kits,label,mark,markSize}
})()
