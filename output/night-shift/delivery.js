// The arena owns the flight, countdown and landing. All viewers draw the
// same path, including a guest who joins partway through a descent.
night.delivery = (() => {
  const {screen:g, print, icons, black, cream, sun} = night
  const bar = $('delivery'), gifts = $('gifts'), drop = $('drop-gift'), trial = $('try-ghost')
  const directions = new Map([['KeyA',-1],['ArrowLeft',-1],['KeyD',1],['ArrowRight',1]])
  const down = new Set()
  let practice, current, display

  function setText(el,value) {
    if (el.textContent!==value) el.textContent=value
  }

  function canTry() {
    return !online && game.rules.ghosts && !s.started && !s.ghost && s.phase==='aim' && !s.power &&
      s.map===Tide.openingMatch.map && s.seed===Tide.openingMatch.seed && !who().bot
  }
  function demo() {
    if (!canTry() || panel.open || document.querySelector('main.reviewing')) return
    audioStart()
    // Play the real handoff on a separate island, leaving the live players,
    // terrain, random number streams and supplies untouched.
    const sandbox=Tide.make({...Tide.openingMatch,humans:6})
    const st=sandbox.s
    st.players[0].hp=0
    st.turn=st.n=5
    st.wind=55
    sandbox.command('pass')
    for(let i=0;i<120 && !st.ghost;i++) sandbox.tick()
    if(!st.ghost)return
    practice={original:game,sandbox,cx,cy,zoom,manualView}
    game=sandbox
    s=st
    turnNumber=st.n
    home()
  }
  function leaveDemo() {
    if (!practice) return
    if (game===practice.sandbox) {
      game=practice.original
      s=game.s
      turnNumber=s.n
      ;({cx,cy,zoom,manualView}=practice)
      keys.clear()
      tip=''
    }
    practice=null
  }
  trial.onclick=demo
  $('menu').addEventListener('click',leaveDemo,true)
  function sync() {
    if(practice && (practice.sandbox!==game || !s.ghost))leaveDemo()
    if(!s.ghost || s.ghost.parcel || panel.open)down.clear()
    const available=canTry()
    if (trial.hidden===available) trial.hidden=!available
  }
  function key(e,pressed) {
    const k=e.code
    if (pressed && !e.repeat && k==='KeyG' && canTry()) { demo(); return true }
    if (!s.ghost) return false
    if (pressed && k==='Escape' && practice) { leaveDemo(); return true }
    if (k==='KeyH'||k==='Escape'||k==='KeyE'&&!myGhost()) return false
    if (e.target.closest?.('#delivery button') && (k==='Enter'||k==='Space')) return true
    if (k==='Space'||k.startsWith('Arrow')) e.preventDefault()
    if (!myGhost() || s.ghost.parcel || e.repeat) return true
    if (directions.has(k)) {
      if (pressed) down.add(k)
      else down.delete(k)
      cmd('ghostMove',directions.get([...down].at(-1))||0)
    } else if (pressed) {
      audioStart()
      if (/^Digit[123]$/.test(k)) cmd('ghostChoice',Number(k.at(-1))-1)
      if (k==='Space') cmd('ghostDrop')
      if (k==='KeyP') cmd('ghostPass')
    }
    return true
  }
  window.addEventListener('blur',()=>down.clear())
  drop.onclick=()=>{audioStart();cmd('ghostDrop')}
  function cards(gh,enabled) {
    const key=gh.items.join(',')
    if (current!==key) {
      current=key
      gifts.replaceChildren(...gh.items.map((item,i)=>{
        const button=document.createElement('button')
        const icon=document.createElement('img')
        icon.alt=''
        icon.src=icons[item].toDataURL()
        const number=document.createElement('kbd')
        number.textContent=i+1
        button.append(number,icon,items[item][0])
        button.onclick=e=>{
          audioStart()
          cmd('ghostChoice',i)
          // After a mouse pick Space drops. Keyboard focus keeps its native action.
          if(e.detail)button.blur()
        }
        return button
      }))
    }
    const state=key+':'+gh.choice+':'+enabled
    if (display===state) return
    display=state
    for (const [i,b] of [...gifts.children].entries()) {
      b.disabled=!enabled
      b.setAttribute('aria-pressed',String(gh.choice===i))
    }
  }
  function draw(st,t,reduced) {
    const gh=st.ghost
    if (bar.hidden===!!gh) bar.hidden=!gh
    if (!gh) return false
    const p=st.players[gh.seat], owner=myGhost(), enabled=owner&&!gh.parcel
    const scale=800/game.width
    const x=gh.x*scale,y=gh.y*scale, end=gh.landing
    const u=end.x*scale,v=end.y*scale
    const wet=end.wet, ink=wet?'#ff907b':'#95ffdf'
    const clock=Math.ceil(gh.left-1e-8)
    const label=practice?'PRACTICE':online && owner?'YOUR DELIVERY':'GHOST DELIVERY'
    setText($('delivery-title'),label)
    const team=p.team==null?'':night.teams.kits[p.team].symbol+' '
    setText($('pilot-name'),team+p.name+(p.bot?' (CPU)':''))
    $('pilot-name').style.color=p.team==null?night.shades[p.look?.color?p.look.color-1:gh.seat][0]:night.teams.kits[p.team].ink
    cards(gh,enabled)
    if (drop.disabled===enabled) drop.disabled=!enabled
    setText(drop,gh.resolved?(wet?'Lost':'Landed'):gh.parcel?'In flight':(owner?'Drop  ':'')+clock+'s')
    drop.classList.toggle('urgent',clock<=3&&!gh.parcel)
    const hint=gh.resolved?(wet?'Parcel lost at sea':items[gh.parcel.item][0]+' delivered'):
      gh.parcel?'Parachute away  /  Anyone can collect':
      owner?'A/D fly   '+(gh.items.length>1?'1-'+gh.items.length+' choose   ':'')+'Space drop   P skip':
      p.name+' is choosing a gift  /  Anyone can collect'
    const line=y<49 ? 378 : 17
    print(hint,12,line,cream,1,0,0)
    const wind=st.wind<0?'< '+(-st.wind):st.wind>0?st.wind+' >':'0'
    print('WIND  '+wind,400,line,sun,1,1)
    if(!gh.parcel){
      g.save()
      g.setLineDash([3,5])
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v)
      g.lineWidth=3;g.strokeStyle=black;g.stroke()
      g.lineWidth=1.5;g.strokeStyle=ink;g.stroke()
      g.restore()
      g.save();g.translate(u,v)
      for(const [color,width] of [[black,5],[ink,2]]){
        g.strokeStyle=color;g.lineWidth=width
        g.beginPath()
        if(wet){g.moveTo(-5,-5);g.lineTo(5,5);g.moveTo(5,-5);g.lineTo(-5,5)}
        else g.ellipse(0,0,11,4,0,0,Math.PI*2)
        g.stroke()
      }
      g.restore()
      night.ghostAt(g,x,y,gh.seat,p,gh.dir,t,reduced)
      print(wet?'WATER':'DROP',clamp(x,28,772),y+31,ink,1,1)
    }else if(!gh.resolved){
      const box=gh.parcel
      night.parcelAt(g,box.x*scale,box.y*scale,box.item,t,reduced)
    }
    return true
  }
  return {key,draw,sync}
})()
