// Night Shift live view and local replays.
;(() => {
  const {screen:g,rect,line,cross,disc,black:K,sun:Y,cream:F,print,shades,weapon,voice,icons}=night
  const {round:R,sin,cos,PI}=Math, main=document.querySelector('main')
  const {SHOTGUN,DYNAMITE,AIRSTRIKE,SNIPER,GOLF,KATANA,isSwing,raid}=Tide
  const {backdrop}=night
  const playerInk=(p,i)=>p.team==null?shades[p.look?.color?p.look.color-1:i][0]:night.teams.kits[p.team].ink
  const liveFrame=frame
  const solo=Tide.openingMatch
  // Sample shots use the live simulation and mouse charge curve on the opening island.
  function openingShot(item){
    const demo=Tide.make(s.map===solo.map?solo:Tide.demoMatch),frames=[],st=demo.s,cmd=demo.command,p=st.players[0]
    cmd('select',item)
    if(isSwing(item)){
      // Bring one player within reach only in the isolated sample.
      const target=st.players[1]
      target.x=p.x+55
      target.y=demo.heights[target.x]
      cmd('aim',1,item===KATANA?0:st.map===Tide.CORAL?23:16)
      if(Tide.charges(item))cmd('charge','mouse')
    }
    if(item<2){
      // Aim across the opening channel at the far ridge on Coral Keys.
      const angle=st.map===Tide.CORAL?(item?77:37):(item?26:69)
      cmd('aim',p.dir,angle)
      cmd('charge','mouse')
    }
    let eventID=0
    for(let i=1;i<960;i++){
      demo.tick()
      if(isSwing(item)&&i===(item===KATANA?96:188))cmd('fire')
      if(item<2&&i===117)cmd('fire')
      if(item===SNIPER && i===1){
        const target=st.players[st.map===Tide.CORAL?3:5]
        cmd('aim',Math.sign(target.x-p.x),Math.atan2(p.y-2-target.y,Math.abs(target.x-p.x))*180/PI)
        cmd('charge','mouse')
      }
      if(item===SNIPER && i===189)cmd('fire')
      if(item===SHOTGUN){
        const target=st.players[5]
        if(i===1||i===157)cmd('aim',Math.sign(target.x-p.x),Math.atan2(p.y-2-target.y,Math.abs(target.x-p.x))*180/PI)
        if(i===59||i===201)cmd('fire')
      }
      if(item===DYNAMITE){
        // Run across the opening island and let go at the far lip.
        if(i===57)cmd('place',p.x+(st.map===Tide.CORAL?-50:50),p.y)
        if(i===91)cmd('move',1)
        if(st.move&&p.x>=(st.map===Tide.CORAL?2495:720))cmd('move',0)
      }
      if(item===AIRSTRIKE&&i===59)cmd('place',st.map===Tide.CORAL?st.players[5].x:1028,500)
      if(st.n>0||st.scene)break
      if(!(i%2))continue
      const events=st.events.filter(e=>e.id>eventID)
      eventID=st.serial
      frames.push({at:i/120,t:i*1000/120,d:1/60,events,state:structuredClone(st)})
    }
    return {frames,example:true}
  }
  const samples=[]
  let fold=false,activeGame,grounded=[],lastSerial=0,patched=0
  let sparks=[],hits=[],shocks=[],kick=0,rattle=0,step=0,alarmAt=-10,lastTurn=-1
  let capture=null,clip=null,replay=null,flyover=null
  let smoke=[],pullback=0,jolt=null
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  for(const [i,b] of buttons.entries()){
    const p=b.querySelector('canvas').getContext('2d')
    p.imageSmoothingEnabled=false
    p.save();p.translate(48,50);p.rotate(i===0||i===SHOTGUN||i===SNIPER ? -.55 : i===1 ? .23 : 0)
    p.drawImage(icons[i],-48,-48,96,96);p.restore()
  }
  function stash(){
    if(replay)return
    fold=!fold;main.classList.toggle('fold',fold)
    $('tray').textContent=fold?'+':'−';tip=''
  }
  $('tray').onclick=stash
  let click
  canvas.addEventListener('pointerdown',e=>{click=e.button===2?coords(e):null})
  window.addEventListener('pointerup',e=>{
    if(click&&e.button===2){
      const q=coords(e)
      if(Math.hypot(q.x-click.x,q.y-click.y)<4)stash()
      click=null
    }
  })
  window.addEventListener('keydown',e=>{
    if(panel.open||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.target.closest?.('#mixer')&&/^(Arrow\w+|PageUp|PageDown|Home|End|Space|Enter|Tab)$/.test(e.code))return
    if(e.code==='KeyI'||e.code==='KeyR'||replay){
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(replay){if(e.code==='KeyR'||e.code==='Escape')leaveReplay();return}
      if(e.code==='KeyI')stash()
      if(e.code==='KeyR')watch()
    }
  },true)
  for(const ev of ['pointermove','pointerdown','pointerup','wheel','keyup','click'])
    window.addEventListener(ev,e=>{
      if(replay&&!e.target.closest('#review,#mixer,#fullscreen')){e.preventDefault();e.stopImmediatePropagation()}
    },{capture:true,passive:false})
  function resetVisuals(){
    sparks=[];hits=[];shocks=[];grounded=[];flyover=null;smoke=[];pullback=0;kick=0;rattle=0;step=0
    lastTurn=-1;lastSerial=0;alarmAt=-10;patched=0;jolt=null
  }
  const clean=[night.make(W,H),night.make()],live=[night.make(W,H),night.make()]
  const island=[night.terrain,night.front]
  function copyIsland(from,to){
    to.forEach((g,i)=>{
      night.resize(g,from[i].canvas.width,from[i].canvas.height)
      g.save()
      g.globalCompositeOperation='copy'
      g.drawImage(from[i].canvas,0,0)
      g.restore()
    })
  }
  function rebuild(st){
    resetVisuals()
    night.ground(st.changes.length?{s:st,...Tide.ground(st.map,st.seed)}:game)
    copyIsland(island,clean)
  }
  function patch(st){
    while(patched<st.changes.length){
      const cut=st.changes[patched++]
      // Only fresh explosions sample terrain. Reconnects also patch older holes.
      const blast=shocks.find(q=>q.cut&&q.age===0&&q.x===cut.x&&q.y===cut.y&&q.radius===cut.rx)
      night.patch(cut,blast?.cut)
    }
  }
  // A local replay stores a small set of drawing inputs. No second simulation and no game-state writes.
  function record(t,d,events){
    if(online)return
    if(s.ghost||s.scene){
      if(capture){clip=capture;capture=null}
      return
    }
    if(events.some(e=>e.k==='fire')&&capture?.turn!==s.n){
      capture={turn:s.n,frames:[],elapsed:0}
    }
    if(!capture)return
    if(s.n!==capture.turn||capture.elapsed>11||s.phase==='end'){
      clip=capture;capture=null;return
    }
    const {players,turn,phase,n,move,clock,stamina,tide,seed,map,shots,item,retreat,changes,wind,crates,result,lost,turnDamage}=s
    capture.elapsed+=d
    capture.frames.push({t,at:capture.elapsed,d,events,state:{
      ticks:s.ticks,deaths:s.deaths.slice(),
      players:players.map(p=>({...p,ammo:p.ammo.slice()})),n,turn,phase,move,clock,stamina,tide,seed,map,circuit:s.circuit,shots:shots.map(q=>({...q})),
      item,retreat,swing:s.swing,contactAngle:s.contactAngle,secondShell:s.secondShell,changes:changes.slice(),wind,crates:crates.map(c=>({...c})),result,lost:lost.slice(),turnDamage
    }})
    // A replay is already useful once the impact is visible. Keep recording
    // through the landing when the player lets the turn continue.
    if(phase==='settle'&&s.delay<.82){
      clip=capture
      if(s.delay<.27&&!players.some(p=>p.hp&&p.knocked))capture=null
    }
  }
  function watch(){
    if(replay)return leaveReplay()
    if(s.ghost||s.scene)return
    // A shortcut can arrive before the first animation frame of a match.
    if(!panel.open)prepareScene()
    if(!clip||(capture&&clip!==capture)||online||held||s.power||panel.open||s.move||s.tilt)return
    if(clip.example){
      if(!Tide.weapons[s.item]||s.phase!=='aim')return
      clip=samples[s.map*items.length+s.item]??=openingShot(s.item)
    }
    release();audioStart()
    replay={frames:clip.frames,time:0,pos:0,view:{cx,cy,zoom},example:clip.example,grounded}
    zoom=fitZoom();cx=game.width/2;cy=game.height/2
    $('review').textContent='Exit  [R]'
    main.classList.add('reviewing')
    copyIsland(island,live)
    copyIsland(clean,island)
    resetVisuals()
  }
  function leaveReplay(){
    if(!replay)return
    const livePoses=replay.grounded
    ;({cx,cy,zoom}=replay.view)
    replay=null
    main.classList.remove('reviewing')
    $('review').textContent=reviewLabel()
    voice.hush();copyIsland(live,island);resetVisuals()
    grounded=livePoses
    patched=s.changes.length;lastSerial=s.serial
    last=performance.now()
  }
  $('review').onclick=watch
  frame=function(t){
    if(!replay)return liveFrame(t)
    const step=Math.max(0,Math.min(.1,(t-last)/1000))*.78
    replay.time+=step
    last=t
    const {frames}=replay
    // The turn can change on the tick a skid stops. Let the sprite stand
    // during the existing end hold without recording the next player's turn.
    if(replay.pos===frames.length&&grounded.some(r=>r?.ground&&r.pose)){
      const f=frames.at(-1)
      replay.rest??={...f.state,players:f.state.players.map(p=>
        p.knocked&&p.ground?{...p,knocked:false,vx:0}:p)}
      draw(replay.rest,f.t+(replay.time-f.at)*1000,step,[])
    }
    while(replay.pos<frames.length&&frames[replay.pos].at<=replay.time){
      const f=frames[replay.pos++]
      // Lead the projectile, then follow the victim through the landing.
      if(!reduced){
        const st=f.state, p=st.players[st.turn], shots=st.shots
        const b=shots[Math.floor(shots.length/2)]
        followContacts(replay,st.players,f.events)
        replay.zoom=isSwing(st.item)?1.92:st.item===AIRSTRIKE?1.16:b||st.phase==='settle'?1.54:1.18
        const hit=!b&&impactTarget(replay,st.players)
        const goal=b?.item===AIRSTRIKE?{x:b.x,y:Math.max(game.height/4,b.y)}:
          b?{x:b.x+.18*b.vx,y:b.y+.14*b.vy}:hit||st.players[replay.player]||st.changes.at(-1)||p
        const amount=1-Math.exp(-f.d*6)
        const targetZoom=hit?Math.max(fitZoom(),hit.scale):replay.zoom
        zoom+=(targetZoom-zoom)*amount
        cx+=(goal.x-cx)*amount;cy+=(goal.y-(hit?0:45)-cy)*amount
        // A replay follows the shell into the sky, above the terrain texture.
        if(b?.item<2){
          cx=clamp(cx,800/zoom,game.width-800/zoom)
          cy=Math.min(cy,game.height-450/zoom)
        }else clampCamera()
      }
      draw(f.state,f.t,f.d,f.events)
    }
    if(replay.pos===frames.length&&replay.time>frames[frames.length-1].at+.32)leaveReplay()
    requestAnimationFrame(frame)
  }
  function burst(x,y,count,cols,speed,lift,gravity){
    for(let j=0;j<count;j++){
      let a=Math.random()*PI*2,r=speed*(.25+Math.random()*.75)
      sparks.push({x,y,vx:r*cos(a),vy:r*sin(a)-lift,gravity,life:.3+Math.random()*.52,
        color:cols[j%cols.length],size:1+R(Math.random()*2)})
    }
  }
  function contact(e,st,events){
    const body=e.k==='bump',surface=body?'body':e.surface
    // Compare each contact to a hard hit of its own kind. A wall stops
    // horizontal motion, which has a much lower speed limit than a fall.
    const weight=clamp(surface==='floor'?(e.v-150)/340:
      e.v/(body?250:surface==='wall'?215:370),.08,1)
    const hurt=events.some(q=>q.k==='hurt'&&q.player===e.player)
    voice.event({...e,weight,hurt},st)
    // Older room servers can send a bump without a contact normal.
    if(reduced||!surface||e.nx==null||e.ny==null)return
    // One directional kick per hard contact, even when two actors react.
    if(weight>.58&&(!jolt||jolt.age>.06||weight>jolt.weight)){
      jolt={nx:e.nx,ny:e.ny,weight,age:0}
    }
    function reactBody(i,sign){
      if(!st.players[i]?.hp)return
      const rec=grounded[i]??={step:0}
      if(rec.contact?.age<.065&&rec.contact.weight>weight)return
      rec.contact={surface,weight,heavy:weight>.76,age:0,nx:e.nx*sign,ny:e.ny*sign,
        x:e.x/2,y:e.y/2,mark:sign===1}
    }
    reactBody(e.player,1)
    if(body)reactBody(e.other,-1)
  }
  function react(e,st,events){
    const {k,v,player}=e,x=e.x/2,y=e.y/2
    if(k==='bump'||k==='rebound'){
      contact(e,st,events)
      return
    }
    if(k==='land'||e.fall){
      // The server records touchdown once, even if it falls between snapshots.
      // A simultaneous wall hit or floor rebound already provides the thud.
      const weight=e.fall?1:.16+.68*clamp((v-275)/260,0,1)**1.4
      if(!events.some(q=>q.k==='rebound'&&q.player===player))voice.event({k:'land',v:weight},st)
      const rec=grounded[player]??={step:0}
      rec.land={x,y:e.fall?y+20:y,weight,age:0,fall:e.fall,snow:st.map===Tide.AURORA}
      if(k==='land')return
    }
    voice.event(e,st)
    if(k==='smack'){
      rattle=Math.max(rattle,2+4*v)
      burst(x,y,16,[Y,F,'#ff812d'],95+95*v,0,260)
      shocks.push({x,y,age:0,life:.18,kind:k})
    }
    if(k==='fire'){
      kick=1
      const p=st.players[st.turn],a=p.angle*PI/180
      if(v===AIRSTRIKE)flyover=0
      if(v===SNIPER){
        rattle=Math.max(rattle,2+p.last*3)
        burst(x+39*cos(a)*p.dir,y-10-39*sin(a),8,[F,'#80faff',Y],150,0,65)
      }
      if(v===SHOTGUN){
        rattle=Math.max(rattle,2.6)
        burst(x+27*cos(a)*p.dir,y-10-27*sin(a),13,[F,Y,'#ff9233'],91,4,140)
      }
      if(v===0)burst(x+27*cos(a)*p.dir,y-10-27*sin(a),11,[F,Y,'#ff9233'],65,4,75)
    }
    if(k==='pump'){
      sparks.push({x:x+6,y:y-13,life:.5,vx:-43,vy:-68,gravity:320,color:Y,size:3})
    }
    if(k==='chip'){
      const p=st.players[st.turn]
      shocks.push({x,y,u:(e.fromX??p.x)/2,v:(e.fromY??(p.y-20))/2,age:0,life:.16,kind:k})
      burst(x,y,16,[F,'#fff7a7','#ffae45','#963634'],116,50,472)
    }
    if(k==='pop'){
      shocks.push(night.blast(e,st,reduced))
      rattle=Math.max(rattle,v/19)
    }
    if(k==='hurt'){
      const old=!e.fall&&hits.find(a=>a.id===player&&!a.fall&&a.age<.4)
      if(old)old.hp+=v
      else hits.push({id:player,age:0,hp:v,fall:e.fall,turn:st.n})
      if(!st.players[player].hp)burst(x,y+15,16,[playerInk(st.players[player],player),F],116,110,360)
    }
    if(k==='delivered')burst(x,y-8,16,['#dcb7ff','#94ffec',F],58,42,160)
    if(k==='splash'||k==='wash'){
      burst(x,y,30,['#59e6ff','#ddeeff','#fff','#3492da'],103,80,414)
    }
    if(k==='jump'||k==='bounce')burst(x,y,6,['#fff8aa','#f3bc60'],34,36,290)
    if(['blink','grow','bonus'].includes(k)){
      burst(x,y,21,k==='grow'?['#99e34a','#74bb46']:[F,'#63efff',Y],68,45,170)
      if(k==='bonus')shocks.push({x,y,age:0,life:1,kind:k,item:e.item,healed:v})
    }
  }
  function explosions(d){
    for(const q of shocks){
      const {x,y,age}=q
      if(q.kind==='smack'){
        const fade=age/q.life
        for(let i=0;i<9;i++){
          const a=i*2*PI/9+.14,u=cos(a),v=sin(a)
          const inner=4+24*fade,outer=inner+(i%2?9:16)*(1-fade)
          line(x+u*inner,y+v*inner,x+u*outer,y+v*outer,i%2?Y:F,fade<.5?3:1)
        }
      }else if(q.kind==='chip'){
        if(age<.084){
          line(q.u,q.v,x,y,'#fff7a077',2)
          line(q.u,q.v,x,y,F)
        }
        if(age<.16){cross(x,y,'#ff8c27',R(14-age*76));cross(x,y,'#fff9c7',R(8-age*46))}
      }
      else if(q.kind!=='bonus')q.draw()
      q.age+=d
    }
    shocks=shocks.filter(q=>q.age<q.life)
  }
  function particles(d){
    for(const e of sparks){
      e.life-=d
      if(e.life<0)continue
      const a=e.x,b=e.y
      e.x+=e.vx*d;e.y+=e.vy*d;e.vy+=d*e.gravity
      line(a,b,e.x,e.y,e.color,e.life<.18?1:e.size)
    }
    sparks=sparks.filter(q=>q.life>0)
  }
  const safeGreen='#80ffab', dangerRed='#ff7959'
  function outsideCharge(st){
    const b=st.shots[0]
    return b?.item===DYNAMITE&&!Tide.inBlast(st.players[st.turn],b)
  }
  function dangerRing(at,{scale,left,top},color='#ffc355b8'){
    const x=left+at.x*scale/2,y=top+at.y*scale/2
    const r=Tide.damageRange(DYNAMITE)*scale/2
    for(let i=0;i<72;i++){
      const a=i*PI/36
      const u=x+r*cos(a),v=y+r*sin(a)
      rect(u-1,v-1,4,4,'#21142d69')
      rect(u,v,2,2,color)
    }
  }
  function timerOffset(st,x,y,{scale=1,left=0,top=0}={}){
    // Keep the digits off nearby faces, especially when planting at someone's feet.
    const offsets=[[0,-23],[-20,-23],[20,-23],[-19,-8],[19,-8]]
    return offsets.find(([u,v])=>x+u>10&&x+u<790&&st.players.every(p=>
      !p.hp||Math.abs(x+u-left-p.x*scale/2)>22||Math.abs(y+v-top-(p.y/2-11)*scale)>19))||offsets[0]
  }
  function dynamiteTimer(st,at,camera){
    const x=camera.left+at.x*camera.scale/2,y=camera.top+at.y*camera.scale/2
    const left=Tide.weapons[DYNAMITE].fuse-(at.age||0)
    const [dx,dy]=timerOffset(st,x,y,camera)
    if(dx)line(x+Math.sign(dx)*7,y-12,x+dx*.73,y+dy,'#ffeb9a')
    print((Math.ceil(left*10-1e-8)/10).toFixed(1),x+dx,y+dy,left<=1?'#ff6459':Y,1,1)
  }
  function dynamitePreview(st){
    if(replay||st.item!==DYNAMITE||st.phase!=='aim')return null
    const p=st.players[st.turn]
    if(!p.ground||p.prep)return null
    if(myTurn())return game.placement(world().x,p.y,DYNAMITE)
    if(!online||!st.dynamiteSide)return null
    return game.placement(p.x+st.dynamiteSide,p.y,DYNAMITE)
  }
  function swingGuide(st,{scale,left,top}){
    const p=st.players[st.turn],club=Tide.weapons[st.item]
    if(!isSwing(st.item)||st.phase!=='aim'||!p.ground||p.prep||replay)return
    const target=game.swingTarget(p)
    const friendly=target&&p.team!=null&&p.team===target.team
    const ink=friendly?dangerRed:target?safeGreen:Y
    const x=left+p.x*scale/2,y=top+(p.y-18)*scale/2,r=club.reach*scale/2
    const center=Tide.swingAim(st.item,p.angle)
    const start=-Math.min(90,center+club.arc)*PI/180,end=-Math.max(-90,center-club.arc)*PI/180
    // Keep the sector behind the characters and the direction arrow in front.
    const bg=backdrop
    bg.save()
    bg.translate(x,y);bg.scale(p.dir,1)
    bg.beginPath();bg.moveTo(0,0);bg.arc(0,0,r,start,end);bg.closePath()
    bg.fillStyle=ink+'29';bg.fill()
    bg.setLineDash([4,3]);bg.strokeStyle=K;bg.lineWidth=3;bg.stroke()
    bg.strokeStyle=ink;bg.lineWidth=1.5;bg.stroke()
    bg.restore()
    g.save()
    g.translate(x,y);g.scale(p.dir,1)
    g.rotate(-(club.loft??p.angle)*PI/180)
    g.beginPath();g.moveTo(r+8,0);g.lineTo(r-2,-5);g.lineTo(r-2,5);g.closePath()
    g.lineWidth=3;g.strokeStyle=K;g.stroke();g.fillStyle=ink;g.fill()
    g.restore()
    if(target){
      const u=left+target.x*scale/2,v=top+(target.y-18)*scale/2
      const radius=15*scale+3
      for(const dx of [-1,1])for(const dy of [-1,1]){
        const a=u+dx*radius,b=v+dy*radius
        line(a,b,a-5*dx,b,K,3);line(a,b,a,b-5*dy,K,3)
        line(a+1,b+1,a+1-5*dx,b+1,ink);line(a+1,b+1,a+1,b+1-5*dy,ink)
      }
    }
    return {target,friendly}
  }
  function aim(p,t,s,preview){
    if(isSwing(s.item))return
    if(!p.ground || (p.walking&&s.item!==DYNAMITE) || p.prep) return
    if(!Tide.charges(s.item)&&s.item!==SHOTGUN){
      if(replay||(!myTurn()&&!preview))return
      const {x,y}=world(),pos=s.item===DYNAMITE?preview:game.placement(x,y,s.item)
      if(!pos)print('X',s.item===DYNAMITE?p.x/2+(x>=p.x?17:-17):x/2,s.item===DYNAMITE?p.y/2-7:y/2,'#ff4435',2)
      else if(s.item===AIRSTRIKE){
        // Five drop lines stop at the first layer of cover. Show the row even over water.
        for(const b of Tide.drops(pos.x)){
          let ground=raid.height
          while(ground<s.tide&&!game.solid(b.x,ground))ground++
          const u=b.x/2,v=ground/2,center=b.x===pos.x
          const color=center?'#ff6241':Y
          for(let j=raid.height/2+(t*25)%8;j<v-10;j+=8)rect(u,j,1,4,center?'#fff7c8bb':'#ffefb76b')
          for(let j=0;j<6;j++){
            const h=v-12+j+R(1.5*sin(t*6))
            rect(u-6+j,h,13-2*j,2,K)
            rect(u-5+j,h,11-2*j,1,color)
          }
          rect(u-5,v-2,11,3,K);rect(u-4,v-1,9,1,color)
        }
        const half=raid.spacing,x=pos.x/2,y=pos.y/2
        for(let d of [-1,1]){
          rect(x+d*(half+8),y-8,2,16,F)
          rect(x+(d<0?-half-8:half+1),y-8,9,2,F)
          rect(x+(d<0?-half-8:half+1),y+6,9,2,F)
        }
        cross(x,y,K,7);cross(x,y,Y,5)
      }else if(s.item===DYNAMITE){
        const u=pos.x/2,v=pos.y/2
        g.globalAlpha=.75;weapon(DYNAMITE,u,v-7,.82);g.globalAlpha=1
      }
      else if(s.item===2)weapon(2,pos.x/2,pos.y/2-11)
      else{
        disc(x/2,y/2,48,9,'#bbff7c8c')
        line(x/2-42,y/2-6,x/2+42,y/2-6,'#e5ff91')
      }
      return
    }
    const direct=s.item===SHOTGUN||s.item===SNIPER
    if(!replay&&(s.practice||direct)){
      const b=game.launch(p,s.item,direct?1:s.power||p.last||.83)
      for(let j=0;j<480;j++){
        const hit=game.trace(b)
        if(hit){
          if(hit!=='out'&&b.y>=0)for(let i=0;i<22;i++)rect(b.x/2+6*sin(i*.286),b.y/2+6*cos(i*.286),2,2,Y)
          break
        }
        if(direct){
          if(b.y<0)break
          if(j>1)rect(b.x/2,b.y/2,3,2,s.item===SNIPER?'#a7ffff':'#fff3ada6')
        }else if(j>4&&j%5===0){disc(b.x/2,b.y/2,2,2,K);disc(b.x/2,b.y/2,1,1,j>39?Y:F)}
      }
    }
    const a=p.angle*PI/180,x=p.x/2,y=p.y/2-10
    return {x:x+cos(a)*p.dir*63,y:y-sin(a)*63}
  }
  function chargeMeter(st,{scale,left,top},sight){
    const p=st.players[st.turn],rising=st.chargeDir>0
    const x=clamp(R(left+p.x*.5*scale)-57,3,683)
    let feet=R(top+p.y*.5*scale)
    if(isSwing(st.item))for(const q of st.players){
      if(q.hp&&Math.hypot(q.x-p.x,q.y-p.y)<=Tide.weapons[st.item].reach)
        feet=Math.max(feet,R(top+q.y*.5*scale)+9)
    }
    const overlaps=y=>sight&&Math.abs(sight[0]-x-57)<66&&Math.abs(sight[1]-y-9)<19
    // Stay below the reticle when aiming down, or above the name at the bottom edge.
    let y=Math.max(33,feet+7)
    if(overlaps(y))y=sight[1]+11
    if(y>369){
      y=clamp(feet-57-R(36*scale),33,369)
      if(overlaps(y))y=sight[1]-29
    }
    plate(x,y,114,19)
    const bar=x+15,width=68,fill=R(st.power*width)
    rect(bar-1,y+5,width+2,9,K)
    rect(bar,y+6,width,6,'#50435d')
    rect(bar,y+6,fill,6,'#a3f441')
    if(fill>40)rect(bar+40,y+6,fill-40,6,Y)
    if(fill>56)rect(bar+56,y+6,fill-56,6,'#ff6246')
    for(let i=3;i<width;i+=4)rect(bar+i,y+6,1,6,'#16132c88')
    rect(bar+fill-1,y+5,1,8,F)
    if(p.last)rect(bar+R((width-1)*p.last),y+4,1,11,Y)
    const ink=rising?Y:'#80f9ff'
    for(let i=0;i<4;i++)rect(x+6+(rising?i:3-i),y+6+i,2,7-2*i,ink)
    print(R(st.power*100)+'%',x+110,y+10,F,1,0,1)
  }
  // Draw on the screen pixel grid so zooming never magnifies the crosshair.
  function reticle(at,{scale,left,top},charging){
    const x=R(left+at.x*scale),y=R(top+at.y*scale)
    const color=charging?'#ff7558':Y
    for(const d of [-5,5]){
      rect(x+d-2,y-1,5,3,K);rect(x+d-1,y,3,1,color)
      rect(x-1,y+d-2,3,5,K);rect(x,y+d-1,1,3,color)
    }
    rect(x-1,y-1,3,3,K);rect(x,y,1,1,'#ff6041')
    return [x,y,15,15]
  }
  function supplies(st,t,{scale,left,top}){
    const boxes=[]
    // The old room host may still be serving a single supply during rollout.
    for(const c of st.crates??(st.crate?[st.crate]:[])){
      const x=R(left+c.x*scale/2),y=R(top+c.y*scale/2)
      const size=Math.max(.67,scale*.8)*(c.contested?1.14:1)
      if(x < -23*size||x>800+23*size||y<0||y>450+26*size)continue
      night.crateAt(c,x,y,size,reduced?0:t)
      boxes.push({x,y,size,item:c.item})
    }
    return boxes
  }
  function tagSet(st,t,preview,{scale,left,top},sight,boxes){
    const busy=st.players.filter(p=>p.hp).map(p=>[
      left+p.x*.5*scale,top+(p.y*.5-11)*scale,28*scale,27*scale
    ])
    // A neighbour's name can otherwise cover a mark during a jump.
    const radius=8*night.teams.markSize(scale)*scale
    for(const p of st.players)if(p.hp&&p.team!=null)
      busy.push([left+p.x*.5*scale,top+p.y*.5*scale+radius,2*radius,2*radius])
    if(sight)busy.push(sight)
    for(const {x,y,size} of boxes)busy.push([x,y-13*size,29*size,25*size])
    // Reserve space for both the damage number and its cause. At full-map
    // zoom the neighbouring player's name might otherwise sit underneath it.
    for(const q of hits){
      if(q.x>=0&&q.x<=800)busy.push([clamp(q.x,20,780),q.y-(q.fall?5:0),40,q.fall?32:21])
    }
    if(st.item===DYNAMITE){
      const at=preview||st.shots[0]
      if(at){
        const x=left+at.x*scale/2,y=top+at.y*scale/2,[dx,dy]=timerOffset(st,x,y,{scale,left,top})
        busy.push([x+dx,y+dy,22,14],[x,y-8,16,17])
      }
    }
    const order=st.players.map((p,i)=>i).filter(i=>i!==st.turn)
    order.unshift(st.turn)
    for(const i of order){
      const p=st.players[i]
      if(!p.hp)continue
      const active=i===st.turn&&st.phase==='aim'
      const escaping=i===st.turn&&st.retreat>0&&!p.bot
      const label=p.name+' '+p.hp
      const width=night.measure(label)
      const offset=active&&(p.angle>46||isSwing(st.item))&&p.ground&&!p.prep&&!p.walking&&(Tide.charges(st.item)||Tide.instant(st.item))
        ? -(width/2+13)*p.dir:0
      const centre=R(left+p.x*.5*scale)
      if(centre<0||centre>800)continue
      const x=clamp(centre+R(offset),width/2+2,798-width/2)
      let y=R(top+(p.y*.5-(active&&st.item===1?36:27))*scale)-8
      if(hits.some(q=>q.id===i&&q.age<1.05))continue
      if(st.item!==DYNAMITE&&st.shots.some(b=>Math.abs(left+b.x*.5*scale-x)<width/2+12&&Math.abs(top+b.y*.5*scale-y)<(b.item===1?37:23)))continue
      for(let j=0;j<10;j++){
        const q=busy.find(([u,v,w,h])=>Math.abs(x-u)<(width+w)/2+2&&Math.abs(y-v)<(11+h)/2)
        if(!q)break
        y=R(q[1]-q[3]/2-8)
      }
      busy.push([x,y,width,active||escaping?24:13])
      print(label,x,y,playerInk(p,i))
      if(active||escaping){
        const clear=escaping&&outsideCharge(st)
        // The label shifts sideways for steep shots. Keep its arrow centred
        // on the player, with clearance above the raised muzzle at full zoom.
        const above=offset?Math.min(y-16,R(top+(p.y*.5-42)*scale)-11):y-16
        const h=above+R(2*sin(t*5))
        const marker=centre
        for(let j=0;j<7;j++){
          rect(marker-7+j,h+j,15-2*j,2,K)
          if(j>0)rect(marker-6+j,h+j,13-2*j,1,clear?safeGreen:j<4?'#fff397':'#ffa724')
        }
      }
    }
    // Use screen pixels for the description and receipt, even on Aurora.
    function supplyLabel(item,x,y,pickup,healed=22){
      const {health,bundle}=game.rules
      const contents=item==null?bundle:[item]
      const parts=contents.map(i=>'+1 '+items[i][0])
      if(item==null && health && healed)parts.unshift('+'+healed+' HP')
      const text=parts.join('  ') || 'Full health'
      const bold=night.measure(text,1)+14>796?0:1
      const w=night.measure(text,bold)+14
      if(x<0||x>800||y<0||y>450)return
      x=clamp(x,w/2+2,798-w/2)
      for(let j=0;j<10;j++){
        const q=busy.find(([u,v,a,b])=>Math.abs(x-u)<(a+w)/2+2&&Math.abs(y-v)<(18+b)/2+2)
        if(!q)break
        y=q[1]-q[3]/2-12
      }
      y=Math.max(32,y)
      busy.push([x,y,w,18])
      plate(R(x-w/2),R(y-9),w,18)
      print(text,x,y,pickup?safeGreen:Y,1,bold)
    }
    if(!replay&&!drag&&!st.power&&st.phase==='aim'){
      const box=boxes.find(b=>Math.abs(mouse.x/2-b.x)<=15*b.size&&Math.abs(mouse.y/2-b.y+13*b.size)<=13*b.size)
      if(box)supplyLabel(box.item,box.x,box.y-26*box.size-13,false)
    }
    for(const q of shocks)if(q.kind==='bonus'){
      supplyLabel(q.item,left+q.x*scale,top+q.y*scale-23-(reduced?0:q.age*18),true,q.healed)
    }
  }
  // A pose belongs to this view, never to the player in the simulation.
  // Live play, room snapshots and replays all supply the same velocities.
  function impactPose(pose,contact){
    if(!contact)return pose
    const {age,weight}=contact
    const f=clamp(age/(.15+.15*weight),0,1)
    const force=.08+.32*weight+.16*clamp((weight-.76)/.2,0,1)
    const pulse=f<.16 ? .88+.12*sin(PI*f/.32) : f<.52 ?
      .5+.5*cos(PI*(f-.16)/.36) : -.29*sin(PI*(f-.52)/.48)**2
    // A planted player can take a hit without starting a tumble.
    return {angle:0,spin:0,...pose,contact,squash:force*pulse}
  }
  function tumble(p,pose,d,damage){
    if(!p.knocked&&!pose&&!damage)return null
    if(!pose){
      const side=Math.sign(p.vx)||-p.dir
      const force=clamp(Math.max(Math.hypot(p.vx,p.vy)/280,damage/52),0,1)
      pose={angle:side*force*.32,spin:side*(1+10*force),vx:p.vx,vy:p.vy}
    }
    if(p.ground){
      // Keep the boots ahead of a skid, then take the short way back upright.
      const lean=-Math.sign(p.vx)*(.39+Math.min(.55,Math.abs(p.vx)/260))
      const delta=lean-pose.angle
      const turn=Math.atan2(sin(delta),cos(delta))
      if(!p.knocked&&Math.abs(turn)<.025)return null
      pose.angle+=clamp(turn*(1-Math.exp(-23*d)),-19*d,19*d)
      pose.spin=0
    }else{
      // A rebound can reverse velocity without a single grounded frame.
      if(pose.vy-p.vy>90||Math.abs(pose.vx-p.vx)>85){
        pose.spin=(Math.sign(p.vx)||Math.sign(pose.spin))*
          Math.min(8,2.5+Math.hypot(p.vx,p.vy)/40)
      }
      if(!pose.spin)pose.spin=(Math.sign(p.vx)||-p.dir)*4
      const drag=Math.exp(-.48*d)
      pose.angle+=pose.spin*(1-drag)/.48
      pose.spin*=drag
    }
    pose.vx=p.vx;pose.vy=p.vy
    return pose
  }
  function players(st,t,d){
    // One flash per collision, behind both actors.
    for(const [i,rec] of grounded.entries()){
      if(rec?.contact?.mark&&st.players[i].hp)night.impactMark(rec.contact)
    }
    st.players.forEach((p,i)=>{
      if(!p.hp){grounded[i]=null;return}
      const active=i===st.turn,walking=active&&p.walking
      const rec=grounded[i]??={step:0}
      const foot=Math.floor(p.distance/14)
      const running=walking&&st.retreat>0
      if(walking&&rec.step!==foot){
        voice.event({k:'step',v:foot},st)
        if(running&&!reduced)burst(p.x/2-6*p.dir,p.y/2-1,3,['#ffedba','#d18a5c'],18,19,160)
      }
      const clear=active&&p.ground&&st.retreat>0&&outsideCharge(st)
      if(clear&&!rec.clear)voice.event({k:'clear'},st)
      rec.clear=clear
      rec.step=foot
      if(p.knocked&&p.ground&&Math.abs(p.vx)>24){
        if(rec.skid==null||Math.abs(p.x-rec.skid)>=16){
          rec.skid=p.x
          const speed=Math.min(1,Math.abs(p.vx)/190),snow=st.map===Tide.AURORA
          voice.event({k:'skid',v:speed,snow},st)
          if(!reduced)(rec.scuffs??=[]).push({x:p.x/2,y:p.y/2,side:-Math.sign(p.vx),speed,snow,age:0})
        }
      }else rec.skid=null
      if(rec.scuffs?.length){
        for(const scuff of rec.scuffs){night.scuff(scuff);scuff.age+=d}
        while(rec.scuffs[0]?.age>=.24)rec.scuffs.shift()
      }
      rec.ground=p.ground
      const q=st.shots.reduce((best,b)=>!best||Math.hypot(b.x-p.x,b.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?b:best,null)
      const alarm=q&&Math.hypot(q.x-p.x,q.y-p.y+20)<153&&q.age>.27
      if(alarm&&(t-alarmAt)>1.6){voice.call(i,true);alarmAt=t}
      const look=q?[(q.x-p.x)/54,(q.y-p.y+20)/55]:active?[p.dir,-p.angle/60]:[(st.players[st.turn].x-p.x)/200,0]
      const hit=hits.find(q=>q.id===i&&!q.fall&&q.age<.84)
      const hurt=p.knocked||!!hit
      const inControl=walking||p.prep||(!p.knocked&&(!p.ground||(active&&st.phase==='aim')))
      rec.pose=reduced||inControl?null:tumble(p,rec.pose,d,hit?.age===0?hit.hp:0)
      if(inControl)rec.contact=null
      night.actor(p,i,t,{active,walking,running,alarm,hurt,pose:impactPose(rec.pose,rec.contact),
        swing:active&&isSwing(st.item)&&st.phase==='fly'?st.swing/Tide.weapons[st.item].duration:undefined,
        contactAngle:st.contactAngle,
        recoil:active&&(!rec.pose||st.item===SNIPER)?kick:0,land:rec.land,reduced,look,
        phase:st.phase,charge:active?st.power||0:0,item:st.item})
      if(rec.contact){
        rec.contact.age+=d
        const duration=rec.contact.heavy ? .36 : .16+.18*rec.contact.weight
        if(rec.contact.age>duration)rec.contact=null
      }
      if(rec.land){
        rec.land.age+=d
        if(rec.land.age>.5)rec.land=null
      }
    })
  }
  function plate(x,y,w,h){
    rect(x+2,y,w-4,h,K);rect(x,y+2,w,h-4,K)
    rect(x+2,y+2,w-4,h-5,'#25223e')
    rect(x+3,y+2,w-6,1,'#625978')
    rect(x+3,y+h-5,w-6,2,'#16132c')
  }
  function updateTray(st){
    const p=st.players[st.turn]
    buttons.forEach((el,i)=>{
      el.classList.toggle('selected',st.item===i)
      const loaded=st.secondShell&&i===SHOTGUN
      el.disabled=!myTurn()||!!st.power||(st.secondShell?!loaded:!p.ammo[i])||(i===3&&st.grew)
      const v=loaded?'1/2':p.ammo[i]<0?'∞':String(p.ammo[i])
      if(el.children[1].textContent!==v)el.children[1].textContent=v
    })
  }
  function escapeInfo(st){
    const p=st.players[st.turn], charge=st.item===DYNAMITE
    const clear=outsideCharge(st)
    const color=clear?safeGreen:charge?dangerRed:Y
    const status=clear?'OUT OF RANGE':charge?'IN BLAST RANGE':'RETREAT'
    const jumps=Tide.jumpsLeft(st.stamina)
    const hint=!st.stamina?'Out of stamina':p.edge
      ? !clear&&charge?'Edge! Hold '+(p.edge<0?'D':'A')+' to turn back':'Edge  /  Press '+(p.edge<0?'A':'D')+' again to drop'
      : jumps?'A/D run  /  W or Space jump  /  S flip':'A/D run  /  Not enough stamina to jump'
    return {status,color,hint}
  }
  const retreatTime=st=>(Math.ceil(st.retreat*10-1e-8)/10).toFixed(1)+'s'
  function escapeHud(st){
    const {status,color,hint}=escapeInfo(st)
    const duration=st.item===DYNAMITE?Tide.weapons[DYNAMITE].fuse:2
    plate(258,400,284,41)
    print(status,267,411,color,1,1,0)
    print(retreatTime(st),533,411,F,1,1,1)
    rect(267,418,266,4,'#534564')
    rect(267,418,266*st.retreat/duration,4,color)
    print(hint,400,431,F,1)
  }
  function mapGuide(st){
    if(game.width===W||st.phase!=='aim'||st.power||replay||followFlight?.returning)return
    if(zoom===fitZoom()){
      print('Scroll to zoom  /  Right-drag to pan  /  F full map',790,38,'#9df9ff',1,0,1)
      return
    }
    // Locator only. Keep the aiming area clear when looking into this corner.
    if(mouse.x>1290&&mouse.y<270)return
    const x=656,y=36,w=128,h=72,k=w/game.width
    const u=R(x+(cx-W/2/zoom)*k),v=R(y+(cy-H/2/zoom)*k)
    const rw=R(W*k/zoom),rh=R(H*k/zoom)
    if(st.players.some(p=>{
      const screenX=400+(p.x-cx)*zoom/2,screenY=225+(p.y-cy)*zoom/2
      return p.hp&&screenX>623&&screenX<822&&screenY>25&&screenY<152
    }))return
    plate(x-5,y-5,w+10,h+24)
    rect(x,y,w,h,'#141333')
    g.drawImage(night.terrain.canvas,x,y,w,h)
    rect(x,y+st.tide*k,w,h-st.tide*k,'#1975a5')
    rect(u,v,rw,rh,'#eeffff26')
    rect(u,v,rw,1,F);rect(u,v+rh-1,rw,1,F);rect(u,v,1,rh,F);rect(u+rw-1,v,1,rh,F)
    st.players.forEach((p,i)=>{
      if(!p.hp)return
      const a=x+p.x*k,b=y+p.y*k-1
      if(p.team==null){disc(a,b,3,3,K);disc(a,b,2,2,playerInk(p,i))}
      else night.teams.mark(g,p.team,a,b,.47)
      if(i===st.turn)rect(a-2,b-6,5,2,Y)
    })
    print(R(zoom*100)+'%',x,y+h+9,'#9df9ff',1,0,0)
    print('F full map',x+w,y+h+9,F,1,0,1)
  }
  function staminaBar(remaining){
    const jumps=Tide.jumpsLeft(remaining)
    const ink=jumps?'#65f6da':remaining?Y:'#ff7959'
    const label=jumps?jumps+(jumps===1?' jump':' jumps'):remaining?'Walk only':'Empty'
    rect(17,421,158,1,'#494063')
    print('STAMINA',17,430,F,1,0,0)
    for(let i=0;i<3;i++){
      const x=61+i*21
      const part=remaining/Tide.jumpCost-i
      // Only a full section guarantees another jump. Keep the last step visible.
      const fill=i<jumps?19:part>1e-8?clamp(Math.floor(part*19),1,18):0
      rect(x-1,425,21,9,K)
      rect(x,426,19,7,'#49415b')
      if(fill){
        rect(x,426,fill,7,jumps?'#167b83':'#a8552a')
        rect(x,426,fill,5,ink)
        rect(x,426,fill,1,jumps?'#cefff3':'#fff4bb')
      }
    }
    print(label,175,430,ink,1,0,1)
  }
  function ui(st,t,swing){
    mapGuide(st)
    const p=st.players[st.turn],aiming=st.phase==='aim'
    const color=playerInk(p,st.turn)
    main.classList.toggle('fired',!aiming||p.bot)
    if(night.delivery.draw(st,t,reduced))return
    const meter=aiming?st.power:p.last
    const power=Math.round(100*(meter||0))+'%'
    const wind=st.wind
    plate(10,389,173,52)
    rect(49,395,1,24,'#494063')
    const escaping=st.retreat>0&&!p.bot
    if(escaping)print(st.stamina?'RUN':retreatTime(st),30,407,Y,1,1)
    else print(Math.max(0,Math.ceil(st.clock)),30,407,st.clock<6?'#ff584a':Y,2)
    if(p.team!=null){
      plate(10,370,173,17)
      night.teams.mark(g,p.team,21,378,.78)
      print(night.teams.kits[p.team].name.toUpperCase(),31,378,color,1,1,0)
      print('ROUND '+st.circuit,175,378,F,1,0,1)
      if(online && st.players[seat]?.team!=null){
        const yours=st.players[seat].team
        if(seat===st.turn&&aiming)print('YOUR TURN',99,378,color,1,1)
        else{
          print('YOU',96,378,night.teams.kits[yours].ink,1,1)
          night.teams.mark(g,yours,115,378,.78)
        }
      }else if(p.bot)print('CPU',92,378,F)
    }
    print(p.name+(p.bot&&p.team==null?' / CPU':''),56,401,color,1,1,0)
    print('TURN '+(st.n+1),175,401,F,1,0,1)
    print(Tide.charges(st.item)?Math.round(Tide.weapons[st.item].loft??p.angle)+'°  '+power:items[st.item][0],56,414,F,1,0,0)
    if(Tide.charges(st.item)){
      rect(113,410,62,7,K);rect(114,411,60,4,'#49415b')
      if(meter)rect(114,411,60*meter,4,meter>.9?'#ff5141':'#a3f441')
      if(p.last)rect(114+59*p.last,409,1,9,Y)
    }
    staminaBar(st.stamina)
    plate(650,403,140,38)
    print('WIND',660,415,F,1,0,0)
    print((wind<0?'< ':'')+Math.abs(wind)+(wind>0?' >':''),742,415,Y,1,1)
    for(let i=-9;i<=9;i++){
      const on=wind*i>0&&Math.abs(i)-1<Math.abs(wind)/8.5
      const u=717+i*6
      rect(u,425,5,7,K);rect(u+1,426,4,5,!i?F:on?Math.abs(i)<7?'#4ef2d4':'#ff9953':'#50435d')
    }
    if(replay){
      print(items[st.item][0]+'   /   '+(replay.example?'SAMPLE':'REPLAY')+'   /   R TO RETURN',400,422,Y)
      return
    }
    updateTray(st)
    const rise=game.nextTide()<st.tide
    if(rise||st.tide<game.sea)print(rise?'TIDE RISING':'HIGH TIDE',400,28,Y,1,1)
    if(escaping)return escapeHud(st)
    if(aiming&&!p.bot) {
      const title=isSwing(st.item)?
        (!swing?items[st.item][0]:!swing.target?items[st.item][0]+'  /  No target':
          (swing.friendly?'Teammate  /  ':'In reach  /  ')+swing.target.name+
          (st.power||st.item===KATANA?'  /  '+Tide.swingDamage(st.item,st.power)+' damage':'')):[
        'Rocket Launcher  /  Explodes on impact','Grenade  /  3s fuse  /  No wind',
        'Blink  /  Teleport and end turn','Sprout  /  Grow a platform',
        st.secondShell?'Shotgun  /  One shell left':'Shotgun  /  Two shots',
        'Dynamite  /  4s fuse','Air Strike  /  Five bombs',
        st.power?'Sniper Rifle  /  '+Tide.rifleDamage(st.power)+' damage':'Sniper Rifle  /  Up to 80 damage',
      ][st.item]
      const note=st.secondShell?title:tip||(st.practice&&st.item<2?'Practice aim':title)
      print(note,400,fold?423:397,swing?.friendly?dangerRed:Y,1,1)
      const hint=st.power&&isSwing(st.item)?'Hold to cycle power  /  Release to swing  /  Esc to cancel':
        st.power?'Hold to cycle power  /  Release to fire  /  Esc to cancel':
        st.item===KATANA?(swing?.target?'Click to slash now  /  Low knockback':'Move close and face a player  /  A miss costs a slash'):
        st.item===GOLF?(swing?.target?'Face left or right  /  Hold to drive farther  /  Release to swing':'Move close and face a player  /  A miss costs a swing'):
        isSwing(st.item)?(swing?.target?'Aim to launch  /  Hold to charge  /  Release to swing':'Move close and aim  /  A miss costs a swing'):
        st.item===SNIPER?'Hold to charge damage and recoil  /  Fire down to launch yourself':
        !st.stamina&&st.item===DYNAMITE?'No stamina to retreat  /  Click to plant anyway':
        !st.stamina?'Out of stamina  /  Aim and fire or press P to pass':
        st.item===SHOTGUN?(st.secondShell?'Aim again and click for your second shot':'Click to fire  /  Aim again after the pump'):
        st.item===DYNAMITE?'Save stamina to retreat  /  Click to plant  /  A or D to run':
        st.item===AIRSTRIKE?'Click to bomb the marked strip  /  Cover blocks the bombs':
        st.item>=2?'Left click to place':
        !Tide.jumpsLeft(st.stamina)?'A/D walk  /  Not enough stamina to jump  /  Hold left click to charge':
        'A/D walk  /  W or Space jump  /  S flip  /  Mouse aim  /  Hold left click to charge'
      print(hint,12,17,F,1,0,0)
    }else{
      const next=game.nextSeat()
      const stopped=hits.find(q=>q.turn===st.n&&q.id===st.turn&&q.fall==='retreat')
      let msg=st.secondShell?'RELOADING':p.bot?(accelerating()?'FAST FORWARD':'Hold E to speed up'):items[st.item][0]
      if(st.phase==='settle'&&next!==-1)msg='NEXT  '+(p.team==null?'':night.teams.kits[st.players[next].team].name+' / ')+st.players[next].name
      if(st.result==='FALL')msg='FALL  /  TURN ENDED    '+msg
      if(isSwing(st.item)&&st.result==='MISS')msg='MISS  /  '+msg
      if(stopped)msg='FALL  /  RETREAT ENDED'
      if(st.lost.length)msg=st.lost.join(' + ')+' out!'
      print(msg,400,424,Y,1,1)
    }
  }
  // The island texture ends at world y=0. Project the flight separately so
  // the projectile, smoke and fuse can use the full visible sky above it.
  function flightView(st,d,dx,dy){
    const b=st.shots[0]
    const flying=b?.item<2
    const auto=!!replay||(!drag&&!manualView)
    const fit=fitZoom()
    const wide=zoom===fit&&auto&&(flying||pullback>0&&st.phase==='settle')
    if(wide){
      // Ease into a wider view on the way up. Keep the bottom of the map fixed
      // so a player can see where to walk during the retreat window.
      if(flying){
        const gap=185/fit-b.y
        pullback=gap>135?gap:Math.max(0,gap+135)**2/540
      }else{
        pullback*=Math.exp(-d*10)
        if(pullback<.5)pullback=0
      }
      const scale=H/(game.height+pullback)
      return {scale,left:R(400*(1-scale/fit)+dx),top:R(450*(1-scale/fit)+dy)}
    }
    pullback=0
    let left=R(400+dx-cx*.5*zoom)
    let top=R(225+dy-cy*.5*zoom)
    if(flying&&auto){
      left=R(clamp(left,35-b.x*.5*zoom,765-b.x*.5*zoom))
      top=R(clamp(top,65-b.y*.5*zoom,377-b.y*.5*zoom))
    }
    // A drive off a high ridge can carry the player above the island
    // texture. Ease in extra sky at the apex, including during replays.
    if(auto&&st.item===GOLF&&st.phase!=='aim'){
      for(const p of st.players)if(p.hp&&p.knocked){
        const gap=42-(top+(p.y-48)*.5*zoom)
        if(gap>-32)top+=R(gap>=32?gap:(gap+32)**2/128)
      }
    }
    return {scale:zoom,left,top}
  }
  function skyShot(st,t,d,{scale,left,top}){
    const b=st.shots[0]
    if(!smoke.length&&!(b?.item<2))return
    g.save()
    g.translate(left,top)
    g.scale(scale,scale)
    for(const e of smoke){
      e.life-=d
      if(e.life<=0)continue
      const r=1+(.42-e.life)*10
      g.globalAlpha=Math.min(.85,e.life*2.1)
      disc(e.x,e.y,r,r,'#fff6dc')
      e.x+=e.vx*d;e.y+=e.vy*d;e.vy-=12*d
    }
    g.globalAlpha=1
    smoke=smoke.filter(e=>e.life>0)
    if(b?.item<2){
      const x=b.x*.5,y=b.y*.5,p=st.players[st.turn]
      const clearance=Math.hypot(x-p.x*.5,y-p.y*.5+10)
      // Keep a readable sprite and fuse even at the widest point of the arc.
      const size=1/Math.min(1,scale)
      if(b.item===0&&(b.age>=.16||clearance>=28)){
        const a=Math.atan2(b.vy,b.vx)
        smoke.push({x:x-size*10*cos(a),y:y-size*10*sin(a),life:.42,vx:st.wind*.24,vy:-15})
        weapon(0,x,y,.91*size,a,5+R(2*sin(t*51)))
      }else if(b.item===1&&(b.age>=.12||clearance>=15)){
        const remaining=Tide.weapons[1].fuse-b.age
        const h=y-(b.rest?6:0)
        const flash=remaining<1.2&&Math.floor(remaining*12)%2
        weapon(1,x,h,.88*size,b.rotation,flash)
        print((Math.ceil(remaining*10-1e-8)/10).toFixed(1),x,h-15*size,remaining<=1?'#ff6459':Y,size,1)
      }
    }
    g.restore()
  }
  function draw(st,ms,d,events){
    const t=ms/1000
    if(st.n!==lastTurn){lastTurn=st.n;alarmAt=t-2}
    for(const e of events)react(e,st,events)
    patch(st)
    voice.sense(st)
    let dx=reduced?0:R(rattle*(Math.random()-.5)),dy=reduced?0:R(rattle*(Math.random()-.5))
    if(jolt){
      const f=jolt.age/.155
      const push=(jolt.weight-.58)*10*cos(f*PI*2)*(1-f)**2
      if((replay||(followFlight&&!manualView&&!drag))&&st.phase!=='aim'){
        dx+=R(jolt.nx*push);dy+=R(jolt.ny*push)
      }
      jolt.age+=d
      if(jolt.age>=.155)jolt=null
    }
    const camera=flightView(st,d,dx,dy)
    // Sandwich the full-resolution cast between two pixel layers. The same
    // camera applies to all three, including shake and high-flight pullback.
    g.clearRect(0,0,800,450)
    backdrop.clearRect(0,0,800,450)
    night.weather(t,st.wind)
    const {scale,left,top}=camera
    backdrop.save();backdrop.translate(left,top);backdrop.scale(scale,scale)
    backdrop.drawImage(night.terrain.canvas,0,0,game.width/2,game.height/2)
    backdrop.drawImage(night.front.canvas,0,0)
    night.remains.ground(backdrop,st,reduced,scale)
    backdrop.restore()
    const preview=dynamitePreview(st),charge=st.shots[0]
    if(charge?.item===DYNAMITE)dangerRing(charge,camera,outsideCharge(st)?safeGreen:dangerRed)
    else if(preview)dangerRing(preview,camera)
    const boxes=supplies(st,t,camera)
    const swing=swingGuide(st,camera)
    g.save();g.translate(left,top);g.scale(scale,scale)
    backdrop.save();backdrop.translate(left,top);backdrop.scale(scale,scale)
    explosions(d)
    backdrop.restore()
    night.target(g)
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(backdrop.canvas,0,0,W,H)
    ctx.save()
    ctx.translate(2*left,2*top);ctx.scale(2*scale,2*scale)
    ctx.lineCap=ctx.lineJoin='round'
    night.teamMarks(st.players,scale)
    players(st,t,d)
    ctx.restore()
    const target=st.phase==='aim'&&aim(st.players[st.turn],t,st,preview)
    particles(d)
    night.remains.air(g,st,reduced,scale)
    if(flyover!==null){
      const b=st.shots[0]
      flyover=b?.item===AIRSTRIKE?b.age:flyover+d
      const planeX=raid.start+flyover*raid.speed
      if(planeX>game.width+108)flyover=null
      else night.bomber(planeX/2,raid.height/2-6,t)
    }
    for(const b of st.shots){
      const x=b.x*.5,y=b.y*.5
      const owner=st.players[st.turn]
      if(b.item===AIRSTRIKE){
        if(b.age>=b.release)night.bomb(x,y)
      }else if(b.item===SNIPER){
        line(b.fromX/2,b.fromY/2,x,y,'#86fffe75',2)
        line(x-b.vx*.003,y-b.vy*.003,x,y,F,2)
        cross(x,y,'#ccffff',3)
      }else if(b.item===SHOTGUN){
        line(owner.x/2,owner.y/2-10,x,y,'#ffe9adba')
        disc(x,y,3,2,Y);rect(x-1,y-1,3,3,F)
      }else if(b.item===DYNAMITE){
        weapon(DYNAMITE,x,y-7,.88)
        cross(x+5,y-15,Math.floor(t*20)%2?F:Y,2+R(sin(t*38)))
        if(!reduced)burst(x+5,y-16,1,[Y],16,23,102)
      }
    }
    if(scale>=1)night.waves(t,st.tide*.5,game.width/2)
    g.restore()
    if(scale<1)night.waves(t,top+st.tide*.5*scale)
    if(!replay&&game.nextTide()<st.tide&&st.phase==='aim'){
      const water=top+game.nextTide()*.5*scale
      for(let x=0;x<800;x+=11){
        rect(x,water,7,2,'#163457')
        rect(x,water,7,1,F)
      }
    }
    const sight=target&&reticle(target,camera,st.power)
    for(const [index,q] of hits.entries()){
      const p=st.players[q.id]
      q.age+=d
      // Keep fall damage separate from a recent blast, including during a rebound.
      const stacked=hits.some((other,j)=>j>index&&other.id===q.id)
      q.x=left+p.x*.5*scale
      q.y=Math.max(30,top+(p.y*.5-28)*scale-10-17*q.age-(stacked?35:0))
    }
    tagSet(st,t,preview,camera,sight,boxes)
    if(st.power)chargeMeter(st,camera,sight)
    if(st.item===DYNAMITE&&(preview||charge))dynamiteTimer(st,preview||charge,camera)
    for(const q of hits){
      if(q.age<=.08||q.x<0||q.x>800)continue
      const u=clamp(q.x,20,780)
      if(q.fall)print('FALL',u,q.y-15,dangerRed,1,1)
      print('-'+q.hp,u,q.y,q.age<.25?F:Y,q.age<.8?2:1)
    }
    hits=hits.filter(q=>q.age<1.05)
    kick=Math.max(0,kick-4*d);rattle=Math.max(0,rattle-16*d)
    skyShot(st,t,d,camera)
    const b=st.shots[0]
    if(b&&b.item!==AIRSTRIKE&&b.y*scale/2+top<0)
      print('^ '+R(-top*2/scale-b.y),clamp(left+b.x*scale/2,25,775),34,Y,1,1)
    ui(st,t,swing)
    ctx.drawImage(g.canvas,0,0,W,H);ctx.imageSmoothingEnabled=true
  }
  function reviewLabel(){
    if(!clip?.example)return 'Replay  [R]'
    return s.item===KATANA?'Watch slash  [R]':isSwing(s.item)?'Watch swing  [R]':'Watch shot  [R]'
  }
  function prepareScene(){
    if(activeGame!==game){
      activeGame=game;capture=null;clip=!opts.teamCount&&s.seed===solo.seed&&(s.map===solo.map||s.map===Tide.demoMatch.map)&&s.players.length===6?{example:true}:null;rebuild(s)
      // A rejoining client receives old impacts in the first snapshot.
      if(online)lastSerial=s.serial
    }
  }
  const sting=$('strike'), splash=$('drowning-sound'), skip=$('skip-scene')
  skip.onclick=()=>{
    if (!s.scene || skip.hidden || panel.open) return
    if (!online) game.skipScene()
    else if (ready) send({type:'skipScene',round,turn:s.n})
  }
  let playing=null
  function stopCue(){
    playing?.pause()
    playing=null
  }
  window.stopSceneAudio=stopCue
  // Local dialogs freeze the simulation. Room menus keep running.
  panel.addEventListener('beforetoggle',e=>{
    if(e.newState==='open' && (!online || !ready))stopCue()
  })
  // Use the simulation clock, including when a client reconnects mid-scene.
  function showScene(scene) {
    if (!scene) {
      if (!skip.hidden) skip.hidden=true
      if (playing) stopCue()
      return false
    }
    if (skip.hidden) {
      $('review').hidden=true
      main.classList.add('fired')
    }
    // Older room servers still control playback but do not accept votes.
    const canSkip=!online || Array.isArray(scene.skipVotes)
    if (skip.hidden===canSkip) skip.hidden=!canSkip
    if (canSkip) {
      const voted=online && scene.skipVotes.includes(seat)
      const label=online ? (voted?'Voted':'Vote to skip')+'  '+scene.skipVotes.length+'/'+scene.skipNeeded : 'Skip'
      if (skip.firstChild.textContent!==label) skip.firstChild.textContent=label
      if (skip.disabled!==voted) skip.disabled=voted
      if (!reduced) skip.style.setProperty('--left',100*(1-scene.elapsed/scene.duration)+'%')
    }
    // Motorcade is silent. Only its winner reveal gets the four-second sting.
    // The drowning gag has its own effects. Bowling hits at 40%.
    const inWater=scene.drowning && scene.elapsed<Tide.sceneSeconds.water
    const audio=inWater?splash:sting
    const cueStart=scene.motorcade ? Tide.sceneSeconds.sniper :
      scene.drowning ? (inWater?0:Tide.sceneSeconds.water) : scene.duration*.4-1.6
    const cueTime=scene.elapsed-cueStart
    if (playing && playing!==audio) stopCue()
    if (cueTime>=0 && cueTime<(inWater?Tide.sceneSeconds.water:4)) {
      audio.volume=muted?0:(inWater ? .67 : .38)*lastVolume/100
      if (!playing) {
        playing=audio
        audio.currentTime=cueTime
        audio.play().catch(()=>{})
      } else if (Math.abs(audio.currentTime-cueTime)>.25) {
        audio.currentTime=cueTime
      }
    } else if (playing) stopCue()
    night.cinema.draw(ctx,scene,reduced,s.players)
    return true
  }
  window.paintGame=function(t,d){
    night.delivery.sync()
    prepareScene()
    const events=s.events.filter(e=>e.id>lastSerial)
    lastSerial=s.serial
    trackCamera(d,events,reduced)
    const view=night.syncInput?.()||s
    record(t,d,events)
    if(showScene(s.scene))return
    if(clip&&$('review').textContent!==reviewLabel())$('review').textContent=reviewLabel()
    $('review').hidden=!!s.ghost||!clip||online||!!capture&&clip!==capture||!!clip.example&&!Tide.weapons[s.item]
    draw(view,t,d,events)
  }
  requestAnimationFrame(frame)
})()
