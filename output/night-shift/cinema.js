// The server owns the timeline. Evaluate every pose from that time so a
// returning spectator can cut straight to the same frame as the players.
night.cinema = (() => {
  const {sin,cos,PI,max,min,pow} = Math
  const tau=2*PI, unit=x=>max(0,min(1,x))
  const ink='#130c35', gold='#ffdf5d', ice='#80fbff'
  const titles={water:'DIVE HARD!',fall:'DROP ZONE!',shot:'HOT SHOT!',blast:'BLOWN AWAY!',slash:'CUT & RUN!',smash:'SMASH HIT!'}
  function gradient(g,y,h,stops) {
    const fill=g.createLinearGradient(0,y,0,y+h)
    for(const [at,color] of stops)fill.addColorStop(at,color)
    return fill
  }
  function shape(g,color,points) {
    g.beginPath()
    for(const p of points)g.lineTo(p[0],p[1])
    g.closePath()
    g.fillStyle=color
    g.fill()
  }
  function star(g,x,y,r,color) {
    g.save()
    g.translate(x,y)
    g.scale(r,r)
    g.fillStyle=color
    g.fill(spark)
    g.restore()
  }
  const spark=new Path2D('M0 -1Q.08 -.08 .8 0Q.08 .08 0 1Q-.08 .08 -.8 0Q-.08 -.08 0 -1')
  // Distant scenery is one painted cyclorama, independent of the dolly.
  let skyline
  function sunset(){
    const g=night.make(1600,360),roll=Tide.rng(128)
    g.fillStyle=gradient(g,0,316,[[0,'#15084c'],[.45,'#5e18b4'],[.8,'#e52f99'],[1,'#ff9453']])
    g.fillRect(0,0,1600,360)
    for(let i=0;i<85;i++)star(g,roll()*1600,roll()*230,2+roll()**5*14,'#ffe9f7')
    g.save()
    g.beginPath()
    g.arc(800,237,184,0,tau)
    g.clip()
    g.fillStyle=gradient(g,50,250,[[0,'#fffe9c'],[.54,'#ffc436'],[1,'#ff485d']])
    g.fillRect(600,50,400,110)
    for(let y=160;y<320;y+=20)g.fillRect(600,y,400,18-(y-160)/11)
    g.restore()
    for(let x=0;x<1600;x+=23){
      const y=306-30*roll()-min(1,Math.abs(x-800)/540)*roll()*111
      g.fillStyle=roll()<.6?'#2e1769':'#422481'
      g.fillRect(x,y,28,340-y)
      for(let j=y+6;j<300;j+=9){
        g.fillStyle=roll()<.5?'#ff719c':'#5a61e4'
        if(roll()>.5)g.fillRect(x+4,j,16,3)
      }
    }
    // Palm silhouettes and the lights at the end of the lane.
    for(const side of [-1,1]){
      g.save()
      g.translate(800,310)
      g.scale(side,1)
      for(const [x,h] of [[405,.62],[570,1.05],[730,.74]]){
        g.save()
        g.translate(x,0)
        g.scale(h,h)
        g.fillStyle=ink
        g.fill(new Path2D('M-16 0Q54 -130 7 -199Q67 -133 12 0Z'))
        g.translate(7,-199)
        for(let i=0;i<8;i++){
          g.save()
          g.rotate(-.44+i*.66)
          g.fill(new Path2D('M0 0Q68 -58 125 8L86 -4L90 3L67 -6L68 0L46 -6L47 -1Q19 -6 0 0'))
          g.restore()
        }
        g.restore()
      }
      g.restore()
    }
    g.fillStyle=ink;g.fillRect(0,303,1600,57)
    for(let x=0;x<1600;x+=32){
      g.fillStyle=x%64?ice:'#ff97e5'
      g.fillRect(x,310,18,5)
    }
    return g.canvas
  }
  function lane(g,project,time) {
    g.drawImage(skyline??=sunset(),0,0)
    g.fillStyle=gradient(g,324,576,[[0,'#381673'],[.27,'#160b36'],[1,'#08082c']])
    g.fillRect(0,324,1600,576)
    // Planks, gutters and chase lights converge at the vanishing point.
    const plank=(a,b,y,color,far=55,near=-8)=>shape(g,color,[
      project(a,y,far),project(b,y,far),project(b,y,near),project(a,y,near)])
    const light=gradient(g,320,580,[[0,'#ffa157'],[.24,'#e4508c'],[.58,'#8b3e8d'],[1,'#281751']])
    plank(-6,6,0,light)
    for(let i=-12;i<12;i++){
      if(i%2)plank(i/2,(i+1)/2,0,'#ffe2c321')
      plank(i/2,i/2+.015,0,'#44063955')
    }
    for(const d of [-1,1]){
      plank(5.98*d,6.08*d,.04,ice)
      plank(6.08*d,6.7*d,0,'#150f48')
      plank(6.62*d,7.25*d,.08,'#7a36b5')
      plank(6.62*d,6.74*d,.1,'#fc82f6')
      plank(7.24*d,7.33*d,.1,'#5820a4')
      for(let i=-4;i<=26;i+=2){
        const z=i+time*6%2
        plank(6.81*d,7.13*d,.1,ice,z+1,z)
      }
      for(let i=1;i<5;i++){
        const x=i*d, z=-2.45-i*.44
        shape(g,'#470e5888',[project(x,0,z+.7),project(x-.19,0,z),project(x+.19,0,z)])
      }
    }
  }

  // A lathed pin mesh. Revolve the profile around local Y and retain a
  // normal per quad for the lavender fill, warm rim and two studio lights.
  const profile=[[0,-1.95],[.56,-1.95],[.7,-1.88],[.86,-1.54],[.93,-1.12],[.89,-.74],[.76,-.38],
    [.55,.07],[.46,.32],[.43,.46],[.4,.59],[.4,.73],[.41,.88],[.52,1.12],[.55,1.38],
    [.51,1.56],[.4,1.74],[.22,1.88],[0,1.92]]
  const sides=20, vertices=[], faces=[]
  profile.forEach(([r,y],j)=>{
    for(let i=0;i<sides;i++){
      const a=i*tau/sides
      vertices.push([r*sin(a),y,-r*cos(a)])
      if(!j)continue
      const v=j*sides+i,w=j*sides+(i+1)%sides
      const [r0,y0]=profile[j-1], length=Math.hypot(r-r0,y-y0)
      const b=a+PI/sides
      faces.push({indices:[v,w,w-sides,v-sides],stripe:j===9||j===11,
        normal:[sin(b)*(y-y0)/length,(r0-r)/length,-cos(b)*(y-y0)/length]})
    }
  })
  function gloss(x,y,z,red){
    const diffuse=unit(.55+.36*y-.23*x-.1*z)
    const shine=pow(unit(-.43*x+.35*y-.833*z),22)+.6*pow(unit(.8*x+.2*y-.566*z),14)
    const base=red?[147,12,52]:[65,52,117],light=red?[143,36,18]:[190,208,146]
    return 'rgb('+base.map((v,i)=>Math.round(v+diffuse*light[i]+shine*173)).join(',')+')'
  }
  const lens=new Path2D('M.045 -.08L.48 -.09Q.46 .22 .26 .19Q.045 .18 .045 -.08')
  function pin(g,project,x,y,z,roll,tilt){
    const a=cos(roll),b=sin(roll),c=cos(tilt),d=sin(tilt)
    function rotate([u,v,w]){
      const h=v*c-w*d
      return [u*a-h*b,u*b+h*a,v*d+w*c]
    }
    const points=vertices.map(v=>{
      const [i,j,k]=rotate(v)
      return project(x+i,y+j,z+k)
    })
    // A pin's shoulders are concave. Draw the back rings first.
    const [cx,cy]=project(x,y,z)
    const view=[(800-cx)/1080,(cy-276)/1080,-1]
    const reverse=c*(a*view[1]-b*view[0])-d>0
    g.lineWidth=.75
    for(let i=0;i<faces.length;i++){
      const face=faces[reverse?i:faces.length-i-1]
      const [u,v,w]=rotate(face.normal)
      if(u*view[0]+v*view[1]-w<-.03)continue
      const color=gloss(u,v,w,face.stripe)
      shape(g,color,face.indices.map(n=>points[n]))
      g.strokeStyle=color
      g.stroke()
    }
    // The stunt crew wear mirrored shades.
    const [hx,hy,hz]=rotate([0,1.39,-.54])
    const [ex,ey,r]=project(x+hx,y+hy,z+hz)
    if(c>.5){
      g.save()
      g.translate(ex,ey)
      g.scale(r,r*c)
      g.rotate(-roll)
      g.fillStyle=ink
      g.fillRect(-.5,-.07,1,.09)
      for(const side of [-1,1]){
        g.save()
        g.scale(side,1)
        g.fill(lens)
        shape(g,ice,[[.11,-.05],[.23,-.05],[.15,.08],[.12,.04]])
        g.restore()
      }
      g.restore()
    }
  }

  function shadow(g,project,x,z,w,opacity){
    const [u,v,s]=project(x,.01,z)
    g.save()
    g.translate(u,v)
    g.scale(s*w,s*w*.24)
    g.globalAlpha=opacity
    const soft=g.createRadialGradient(0,0,0,0,0,1.5)
    soft.addColorStop(0,ink)
    soft.addColorStop(1,'#14073900')
    g.fillStyle=soft
    g.fillRect(-1.5,-1.5,3,3)
    g.restore()
  }
  function ball(g,project,x,y,z,spin,cause,approach){
    const [u,v,s]=project(x,y,z)
    g.save()
    g.translate(u,v)
    g.scale(s*1.37,s*1.37)
    const fill=g.createRadialGradient(-.35,-.44,.02,0,0,1.05)
    const colors=cause==='water'?['#e6fff4','#1acbf6','#2264da','#051341','#44ecff']:
      cause==='shot'?['#fffade','#d9f9ff','#5680b3','#10123d','#ff8d62']:
      ['#ffc1e0','#954dff','#4d1bc2','#100a34','#ee48d8']
    for(const [i,stop] of [0,.25,.58,.9,1].entries())fill.addColorStop(stop,colors[i])
    if(approach<1&&(cause==='blast'||cause==='smash')){
      const d=cause==='smash'?1:-1
      g.save()
      g.scale(d,1)
      const path=new Path2D('M.62 -.6Q.95 -1.55 1.35 -1.25')
      g.strokeStyle=ink;g.lineWidth=.12;g.stroke(path)
      g.strokeStyle='#ffd077';g.lineWidth=.045;g.stroke(path)
      star(g,1.35,-1.25,.47+.09*sin(spin*8),'#ff8515')
      star(g,1.35,-1.25,.28,'#fffec2')
      g.restore()
    }else if(cause==='shot'||cause==='fall'){
      g.save()
      g.rotate(cause==='shot'?-2.36:0)
      for(const n of [-1,0,1]){
        const a=.7*n
        shape(g,n?'#ffe96288':'#fff8b9',[[a-.14,-.52],[a,-2.3-n*1.2],[a+.17,-.52]])
      }
      g.restore()
    }
    g.save()
    g.fillStyle=fill
    g.beginPath()
    g.arc(0,0,1,0,tau)
    g.fill()
    g.clip()
    // The holes roll away around the axle, shrinking at grazing angles.
    for(const [i,offset] of [[-.24,.25],[.24,.25],[0,-.19]]){
      const a=spin+offset
      if(cos(a)<=0)continue
      g.save()
      g.translate(i,sin(a)*Math.sqrt(1-i*i))
      g.scale(1,cos(a))
      g.beginPath()
      g.arc(0,0,.128,0,tau)
      g.fillStyle=ink;g.fill()
      g.lineWidth=.017;g.strokeStyle='#fbcbff';g.stroke()
      g.restore()
    }
    g.fillStyle='#fffaffcb'
    g.fill(new Path2D('M-.67 -.58Q-.24 -1.07 .27 -.8Q-.12 -.8 -.49 -.46Z'))
    g.fillStyle='#87f8ffaa'
    g.fill(new Path2D('M.74 -.46Q1.15 .22 .33 .78Q.98 .16 .74 -.46'))
    star(g,-.4,-.65,.23,'white')
    g.restore()
    if(cause==='water'){
      for(let i=0;i<21;i++){
        const f=(i*.27+approach*2.6)%1
        const u=(1+f*.9)*(i%2?1:-1)
        const v=1.1-4*f*(1-f)*(.4+.2*sin(i))
        g.beginPath()
        g.arc(u,v,.08*(1-f),0,tau)
        g.fillStyle=i%2?ice:'white'
        g.fill()
      }
    }
    g.restore()
  }
  function fireworks(g,x,y,time,seed){
    if(time<=0||time>=1)return
    const roll=Tide.rng(seed)
    g.save()
    g.globalAlpha=1-time*time
    for(let i=0;i<36;i++){
      const a=roll()*tau,dist=(130+roll()*120)*(1-(1-time)**2)
      star(g,x+cos(a)*dist,y+sin(a)*dist+time*time*135,5+roll()*18,i%2?gold:ice)
    }
    g.restore()
  }
  function action(g,t,cause,final){
    const hit=unit((t-.4)/.6),approach=unit(t/.4)
    const cameraZ=13.6-3.1*approach+2.2*hit
    const cameraX=1.45*(1-approach)-.45*sin(hit*PI)
    const cameraY=3.64-1.03*approach+.65*hit
    const project=(x,y,z)=>{
      const p=1080/(z+cameraZ)
      return [800+(x-cameraX)*p,276+(cameraY-y)*p,p]
    }
    lane(g,project,t)
    const fly=unit(hit*1.7)
    const pins=[-2,2,-1,1,0].map(i=>{
      const d=i<0?-1:1,n=Math.abs(i)
      return {x:i*1.8+d*hit*(11-n),y:1.95+(1.7+n*.6)*4*fly*(1-fly)-max(0,hit-.57)*6,
        z:n*1.55+(n-1)*fly*3.5,roll:d*fly*(5.5+n),tilt:d*fly*1.27}
    })
    const wet=cause==='water', fall=cause==='fall'
    const x=(cause==='smash'?6:cause==='shot'?-5:-.85)*(1-approach)
    const z=fall?-1.8+hit*15:-8+6.2*approach+hit*15
    const y=1.37+(fall?5*(1-approach*approach):.15*sin(approach*PI))+.8*sin(hit*PI)
    for(const p of pins)shadow(g,project,p.x,p.z,1.1,.85-.45*fly)
    shadow(g,project,x,z,1.8,.83)
    for(const p of pins)pin(g,project,p.x,p.y,p.z,p.roll,p.tilt)
    ball(g,project,x,y,z,(approach-.5)*4+hit*9,cause,approach)
    if(cause==='slash' && t>.29 && t<.5){
      const a=(t-.29)/.21
      g.save()
      g.globalAlpha=sin(a*PI)
      for(const d of [-1,1]){
        const y=240+a*230
        shape(g,ice,[[90,450+d*330],[800,y+52],[1510,450-d*330],[800,y-52]])
        shape(g,'white',[[90,450+d*330],[800,y+26],[1510,450-d*330],[800,y-26]])
      }
      g.restore()
    }
    if(hit>0){
      if(hit<.32){
        const [u,v]=project(0,1.4,-1.8)
        const a=hit/.32
        const ring=Array.from({length:32},(_,i)=>{
          const r=(i%2?560:210)*Math.sqrt(a)
          return [u+cos(i*tau/32)*r,v+sin(i*tau/32)*r*.69]
        })
        g.save()
        g.globalAlpha=(1-a)*.85
        shape(g,wet?ice:gold,ring)
        g.restore()
      }
      const roll=Tide.rng(733)
      const colors=wet?['white','#55ddff','#91fff8']:['#ffe3ae',gold,'#ff6758',ice,'#ff86c4']
      for(let i=0;i<(final?76:48);i++){
        const a=roll()*tau,speed=roll()*8+5
        const [u,v,s]=project(cos(a)*speed*hit,1.1+hit*(11+sin(a)*speed-17*hit),sin(a)*hit*3.2)
        const size=s*(.08+.15*roll()),color=colors[i%colors.length]
        if(i%4===0)star(g,u,v,2*size,color)
        else{
          g.save()
          g.translate(u,v)
          g.rotate(a+hit*13)
          g.fillStyle=color
          g.fillRect(-size,-size/2,2*size,size)
          g.restore()
        }
      }
    }
    if(final){
      fireworks(g,285,156,(hit-.16)*1.6,742)
      fireworks(g,1305,153,(hit-.36)*1.55,578)
      fireworks(g,665,73,(hit-.65)*1.7,175)
    }
  }

  function caption(g,title,scale,final){
    g.save()
    g.translate(800,370)
    g.rotate(-.078)
    g.scale(scale,scale)
    g.transform(1,0,-.19,1,0,0)
    g.textAlign='center'
    g.font='190px Pop, sans-serif'
    g.lineJoin='round'
    const width=min(1280,g.measureText(title).width)
    g.lineWidth=41;g.strokeStyle=ink;g.strokeText(title,0,80,width)
    g.lineWidth=21;g.strokeStyle='#532381'
    for(let j=30;j>0;j-=6)g.strokeText(title,0,46+j,width)
    g.lineWidth=27;g.strokeStyle=ink;g.strokeText(title,0,46,width)
    g.lineWidth=8;g.strokeStyle='#fffaea';g.strokeText(title,0,46,width)
    g.fillStyle=gradient(g,-95,145,final?
      [[0,'white'],[.26,'#fff88d'],[.49,'#ff912e'],[.5,'#d75411'],[.67,'#ffb920'],[1,'#fffca7']]:
      [[0,'white'],[.26,'#71ffff'],[.49,'#337edb'],[.5,'#37199e'],[.67,'#ff70ef'],[1,'#ffedb3']])
    g.fillText(title,0,46,width)
    star(g,-width/2,-64,55,'white')
    star(g,width/2,28,39,'white')
    g.restore()
  }
  function roster(g,victims){
    const count=victims.length,width=min(345,1490/count)
    g.fillStyle=gradient(g,570,330,[[0,'#10053100'],[.55,'#110637ec'],[1,'#080426']])
    g.fillRect(0,570,1600,330)
    g.textAlign='center'
    g.fillStyle=gold
    g.font='36px Pop, sans-serif'
    g.fillText('ELIMINATED',800,691)
    for(const [i,v] of victims.entries()){
      const x=800+width*(i-(count-1)/2),kit=night.teams.kits[v.team]
      const color=kit?.ink||night.shades[(v.look?.color||v.seat+1)-1][0]
      g.font='49px Pop, sans-serif'
      const label=v.name
      const w=min(width-97,g.measureText(label).width)
      const left=x-(w+88)/2
      g.fillStyle=color
      g.fillText(label,left+88+w/2,789,w)
      night.modelAt(g,left+40,777,2.45,v.seat,v.team,v.look,0)
      if(kit)night.teams.mark(g,v.team,left+67,796,1.7)
    }
  }
  function cast({name,team,look},seat){
    const swatch=night.teams.kits[team]?.swatch ?? ((look?.color || seat+1)-1)
    return {name,seat,team,look,swatch}
  }
  function motorcadeStill(g,shooter,rider){
    const still=document.getElementById('motorcade-still')
    if(!still.naturalWidth)return
    // The neutral plate has empty spaces behind the fence and car door.
    g.save()
    g.translate(200,0)
    g.scale(1200/1280,900/960)
    g.drawImage(still,0,0)
    function sprite(p,x,y,scale,edge){
      g.save()
      g.beginPath();g.rect(0,0,1280,edge);g.clip()
      g.translate(x,y);g.scale(-1,1)
      night.modelAt(g,0,0,scale,p.seat,p.team,p.look,0)
      g.restore()
    }
    sprite(rider,732,437,5.5,489)
    sprite(shooter,967,208,4.5,252)
    g.translate(903,258)
    g.rotate(-.32)
    g.scale(-1,1)
    g.drawImage(night.icons[Tide.SNIPER],-75,-75,150,150)
    g.restore()
  }
  function motorcade(g,shooter,rider,seconds,reduced){
    // Preserve the entire 4:3 frame in the 16:9 game. Hold just before
    // the flash for reduced motion, even during a match-ending shot.
    const pose=window.EmptyHat?.pose(rider,reduced?57/18:seconds,shooter)
    g.fillStyle='#0c0909'
    g.fillRect(0,0,1600,900)
    if(pose)g.drawImage(pose,200,0,1200,900)
    else motorcadeStill(g,shooter,rider)
    credit(g,shooter,rider,'SNIPED',200)
  }
  function rooftopStill(g,shooter,rider,shell){
    g.fillStyle='#122236'
    g.fillRect(0,0,1600,900)
    g.drawImage(skyline??=sunset(),0,0,1600,590)
    g.fillStyle='#00827780'
    g.fillRect(0,0,1600,590)
    for(const x of [313,1162]){
      g.fillStyle='#081126'
      g.beginPath()
      g.ellipse(x,677,185,31,0,0,tau)
      g.fill()
    }
    night.modelAt(g,313,559,11,shooter.seat,shooter.team,shooter.look,0,
      {item:Tide.SHOTGUN,angle:shell===1?24:1})
    g.save()
    g.translate(1183,541)
    g.rotate(1.03)
    g.scale(-1,1)
    night.modelAt(g,0,0,10,rider.seat,rider.team,rider.look,0)
    g.restore()
    for(let i=0;i<7;i++){
      const x=760+i*55,y=shell===1?(i===3?511:298+sin(i*4)*65):556+sin(i*4)*58
      g.fillStyle=gold
      g.fillRect(x-76,y-2,76,5)
      g.beginPath()
      g.arc(x,y,13,0,tau)
      g.fill()
    }
  }
  function shotgun(g,shooter,rider,seconds,reduced,shell){
    const t=reduced?(shell===1?2.8:4.7):seconds
    const pose=window.EmptyHat?.pose(rider,t,shooter,shell)
    if(pose)g.drawImage(pose,0,0,1600,900)
    else rooftopStill(g,shooter,rider,shell)
    credit(g,shooter,rider,'BLASTED',0)
  }
  function credit(g,shooter,rider,label,inset){
    g.fillStyle=gradient(g,741,159,[[0,'#0c090900'],[.62,'#0c0909da'],[1,'#0c0909']])
    g.fillRect(inset,741,1600-2*inset,159)
    g.textAlign='center'
    g.font='34px Pop, sans-serif'
    g.fillStyle=gold
    g.fillText(label,800,858)
    g.font='46px Pop, sans-serif'
    for(const p of [shooter,rider]){
      const kit=night.teams.kits[p.team]
      const width=min(370,g.measureText(p.name).width)
      const left=p===shooter?627-width:881
      night.modelAt(g,left+38,849,2.12,p.seat,p.team,p.look,0)
      if(kit)night.teams.mark(g,p.team,left+64,861,1.65)
      g.fillStyle=kit?.ink||night.shades[p.swatch][0]
      g.fillText(p.name,left+88+width/2,859,width)
    }
  }
  // A compact credit keeps the face, both valves and the floating hat clear.
  function drowning(g,victim,seconds,reduced){
    const kit=night.teams.kits[victim.team]
    const actor=cast(victim,victim.seat)
    const pose=window.EmptyHat?.pose(actor,reduced?2.5:seconds)
    const still=document.getElementById('drowning-still')
    if(pose || still.naturalWidth)g.drawImage(pose||still,0,0,1600,900)
    else {
      g.fillStyle=ink
      g.fillRect(0,0,1600,900)
    }
    g.fillStyle=gradient(g,754,146,[[0,'#10053100'],[.56,'#100531da'],[1,'#080426']])
    g.fillRect(0,754,1600,146)
    g.font='46px Pop, sans-serif'
    const width=min(430,g.measureText(victim.name).width)
    const left=800-(width+281)/2
    night.modelAt(g,left+39,854,2.12,victim.seat,victim.team,victim.look,0)
    if(kit)night.teams.mark(g,victim.team,left+64,866,1.65)
    g.textAlign='left'
    g.fillStyle=kit?.ink||night.shades[actor.swatch][0]
    g.fillText(victim.name,left+88,861,width)
    g.font='33px Pop, sans-serif'
    g.fillStyle=gold
    g.fillText('ELIMINATED',left+104+width,859)
  }
  function result(g,winner,elapsed,reduced){
    const t=reduced?1:unit(elapsed/.42)
    const name=winner.team==null?winner.name:night.teams.label(winner.team)
    g.save()
    g.fillStyle=gradient(g,0,470,[[0,'#100531bb'],[1,'#10053100']])
    g.fillRect(0,0,1600,470)
    if(!reduced){
      fireworks(g,219,192,(elapsed-.18)/1.45,348)
      fireworks(g,1380,160,(elapsed-.6)/1.64,832)
      fireworks(g,421,110,(elapsed-1.85)/1.34,672)
      fireworks(g,1210,144,(elapsed-2.46)/1.43,645)
    }
    g.translate(0,-171)
    caption(g,name+' wins!',.75*(1-pow(1-t,3)+.18*sin(PI*t)),true)
    g.restore()
  }
  function featureSeconds(scene){
    if(scene.shotgunShell)return Tide.sceneSeconds.shotgun
    if(scene.motorcade)return Tide.sceneSeconds.sniper
    if(scene.drowning)return Tide.sceneSeconds.water
    return 0
  }
  function draw(g,scene,reduced,players){
    const {victims,final}=scene
    const t=reduced ? .64 : unit(scene.elapsed/scene.duration)
    const cause=victims[0].cause
    g.save()
    g.clearRect(0,0,1600,900)
    g.imageSmoothingEnabled=true
    g.lineJoin='round'
    const length=featureSeconds(scene)
    if(length){
      const victim=victims[0]
      if(scene.drowning)drowning(g,victim,scene.elapsed,reduced)
      else{
        const shooter=cast(players[victim.attacker],victim.attacker)
        const play=scene.shotgunShell?shotgun:motorcade
        play(g,shooter,cast(victim,victim.seat),scene.elapsed,reduced,scene.shotgunShell)
      }
      if(final && scene.elapsed>=length){
        const winner=players.find(p=>p.hp)
        if(winner)result(g,winner,scene.elapsed-length,reduced)
      }
      g.restore()
      return
    }
    action(g,t,cause,final)
    if(t>.4){
      const bounce=unit((t-.4)*6)
      const title=final?'FINAL STRIKE!':victims.length>1?'WIPEOUT!':titles[cause]||'K.O.!'
      caption(g,title,1-pow(1-bounce,3)+.2*sin(PI*bounce),final)
    }
    roster(g,victims)
    g.restore()
  }
  return {draw,featureSeconds}
})()
