// Cosmetic only. The match log supplies the impact and the terrain revision.
// Replays and reconnects reconstruct the same spray without consuming game RNG.
night.remains = (() => {
  const {round, floor, min, max, sin, cos, PI} = Math
  const {black:ink, cream, sun} = night
  const keyFor=(st,d)=>[st.map,st.seed,d.seat,d.tick,d.cut,d.x,d.y,d.cause].join('/')
  let owner, records
  function terrain(st,cut) {
    if (st.map===s.map && st.seed===s.seed && cut===s.changes.length) return game.mask
    // A rejoin or an old replay can skip directly past later craters.
    const {mask}=Tide.ground(st.map,st.seed)
    for (let i=0;i<cut;i++) Tide.edit(mask,st.changes[i],game.width)
    return mask
  }
  function make(st,d) {
    const {seat,cause,team,look,dir}=d
    const shades=night.shades[team==null ? (look?.color ? look.color-1 : seat) : night.teams.kits[team].swatch]
    const random=Tide.rng(st.seed ^ d.tick ^ Math.imul(seat+1,0x9e3779b9))
    const mask=terrain(st,d.cut), width=game.width
    const wet=cause==='water', fall=cause==='fall'
    const x=clamp(d.x,8,width-8), y=(wet ? d.tide : d.y)-18
    const drops=[], bits=[], gear=[]
    const gravity=Tide.g
    function launch(vx,vy,height=0) {
      const top=y-height
      let age=0,u=x,v=top
      // Fixed substeps determine landing points once, independently of frame rate.
      do {
        age+=Tide.dt
        u=x+vx*age
        v=top+vy*age+gravity*.5*age*age
      } while (u>=0 && u<width && v<d.tide && !mask[floor(v)*width+floor(u)] && age<3)
      return {x,y:top,vx,vy,age,u:floor(u),v:floor(v),spin:(random()-.5)*20}
    }
    if (!wet) {
      const kick=({slash:138,shot:200,smash:154,blast:42,fall:0})[cause]*dir
      for (let i=0;i<46;i++) {
        const vx=kick*random()+(random()-.5)*(fall?550:345)
        const vy=(random()-.72)*(fall?160:cause==='shot'?210:360)
        const q=launch(vx,vy)
        q.size=2+floor(random()*5)
        q.red=i%3?'#ff2341':'#b50932'
        drops.push(q)
      }
      for (const [i,part] of ['head','glove','glove','boot','boot','bone'].entries()) {
        const side=i%2?1:-1
        const vx=kick*.8+side*(80+random()*90)
        const vy=-(fall?110:210)-random()*95
        bits.push({...launch(vx,vy),part})
      }
    }
    if (look?.hat!==10) gear.push({...launch(-dir*(48+random()*35),-260,17),hat:true})
    if (look?.face) gear.push(launch(dir*(70+random()*35),-200,7))

    // Store little pixel drips only on solid material. Later destructive edits
    // erase them permanently, even if a Sprout fills the same space again.
    const stains=[]
    for (const q of drops) {
      const {u,v,size}=q
      if (u<0 || u>=width || v>=d.tide || !mask[v*width+u]) continue
      const drip=4+floor(random()*13)
      for (let j=-size;j<=size;j++) {
        const col=u+j
        if (col<0 || col>=width) continue
        const deep=Math.abs(j)<2 ? drip : size*.65
        for (let k=-size;k<=deep;k++) {
          const row=v+k
          if (!mask[row*width+col] || row>=d.tide) continue
          stains.push({x:col,y:row,red:k<2?'#ff3045':k<deep-2?'#ca0329':'#8f0532'})
        }
      }
    }
    let stain
    if (stains.length) {
      const xs=stains.map(p=>p.x),ys=stains.map(p=>p.y)
      const left=min(...xs),top=min(...ys)
      const layer=night.make(max(...xs)-left+1,max(...ys)-top+1)
      for (const p of stains) {
        layer.fillStyle=p.red
        layer.fillRect(p.x-left,p.y-top,1,1)
      }
      stain={layer,left,top}
    }
    return {x,y,shades,drops,bits,gear,stain,cut:d.cut}
  }

  function accessory(g,d,q,x,y,angle,scale) {
    g.save()
    g.translate(x/2,y/2-3)
    g.rotate(angle)
    const size=max(.86,.74/scale)
    g.scale(size,size)
    if (q.hat) night.hatAt(g,d.seat,d.team,d.look)
    else night.faceAt(g,d.seat,d.team,d.look)
    g.restore()
  }
  function ground(g,st,reduced,scale=1) {
    if (game!==owner) {owner=game;records=new Map()}
    for (const d of st.deaths) {
      const key=keyFor(st,d)
      let r=records.get(key)
      if (!r || r.cut>st.changes.length) {
        r=make(st,d)
        records.set(key,r)
      }
      const {stain,gear}=r
      if (stain && r.cut<st.changes.length) {
        const {layer,left,top}=stain, {width,height}=layer.canvas
        const image=layer.getImageData(0,0,width,height)
        const pixels=new Uint32Array(image.data.buffer)
        for (let i=r.cut;i<st.changes.length;i++) {
          const change=st.changes[i]
          if (!change.fill) Tide.edit(pixels,{...change,x:change.x-left,y:change.y-top},width)
        }
        layer.putImageData(image,0,0)
      }
      if (r.cut!==st.changes.length || r.tide!==st.tide) {
        const mask=terrain(st,st.changes.length)
        for (const q of gear) {
          q.left=clamp(q.u,12,game.width-12)
          q.top=min(st.tide,q.v)
          while(q.top<st.tide && !mask[game.width*q.top+q.left])q.top++
          while(q.top>0 && mask[game.width*(q.top-1)+q.left])q.top--
        }
        r.cut=st.changes.length
        r.tide=st.tide
      }
      r.age=(st.ticks-d.tick)*Tide.dt
      if (stain && (reduced || r.age>.16)) {
        const {layer,left,top}=stain,{width,height}=layer.canvas
        const h=min(height,st.tide-top)
        if (h>0) {
          g.save()
          g.globalAlpha=reduced ? 1 : min(1,(r.age-.16)*3)
          g.drawImage(layer.canvas,0,0,width,h,left/2,top/2,width/2,h/2)
          g.restore()
        }
      }
      // Once at rest, discarded gear belongs behind the surviving cast.
      for (const q of gear) if (reduced || r.age>=q.age) {
        const bob=!reduced && q.top===st.tide ? sin(r.age*4+d.seat)*2 : 0
        accessory(g,d,q,q.left,q.top+bob,q.hat?-.18:.24,scale)
      }
    }
  }

  function location(q,t) {
    return [q.x+q.vx*t,q.y+q.vy*t+Tide.g*.5*t*t]
  }
  function oval(g,x,y,w,h,color,edge=true) {
    g.beginPath()
    g.ellipse(x,y,w,h,0,0,2*PI)
    g.fillStyle=color;g.fill()
    if(edge){g.strokeStyle=ink;g.lineWidth=1.3;g.stroke()}
  }
  function stroke(g,path,color,width) {
    g.strokeStyle=color;g.lineWidth=width
    g.stroke(new Path2D(path))
  }
  function drawBit(g,part,[color,dark,light]) {
    if (part==='head') {
      oval(g,0,0,9,8,dark)
      oval(g,-.7,-1,7.8,6.5,color,false)
      for (const x of [-3,3]) {
        oval(g,x,-1,3,3.4,cream)
        g.save();g.translate(x,-1)
        stroke(g,'M-1.2 -1.2L1.2 1.2M1.2 -1.2L-1.2 1.2',ink,1.2)
        g.restore()
      }
      oval(g,1,4,2,1,ink,false)
      oval(g,2.2,5.3,1.6,1.6,'#ff758b',false)
    } else if (part==='glove') {
      oval(g,0,1.5,4.6,3.8,dark)
      oval(g,0,0,4,3.2,color,false)
      oval(g,-1,-1,1.8,1,light,false)
    } else if (part==='boot') {
      oval(g,0,0,5,3.1,dark)
      oval(g,-.4,-.8,4.1,1.9,color,false)
      stroke(g,'M-3 2L3 2',ink,1.6)
    } else {
      const bone='M-4 0L4 0M-5 -1.5V1.5M5 -1.5V1.5'
      stroke(g,bone,ink,4.8);stroke(g,bone,cream,2.7)
    }
  }
  function accent(g,d,t,shades) {
    if (d.cause==='water') {
      // One last wide-eyed peek above the foam.
      g.translate(0,6+t*22)
      for (const x of [-4,4]) {
        oval(g,x,-10*sin(PI*t/.5),4,6,cream)
        oval(g,x+d.dir,-2-10*sin(PI*t/.5),1.7,3,ink,false)
      }
      for (let i=0;i<7;i++) oval(g,cos(i*4)*(8+30*t),-9-t*(30+15*i),2,2,'#93faff88',false)
    } else if (d.cause==='fall') {
      g.scale(1+t*2,1-t)
      oval(g,0,7,17,3,shades[0])
      stroke(g,'M-7 5L-4 7L-7 9M7 5L4 7L7 9',ink,1.5)
    } else if (d.cause==='slash' || d.cause==='shot') {
      g.scale(d.dir,1)
      if (d.cause==='slash') g.rotate(-.56)
      const line='M-32 0L40 0'
      stroke(g,line,d.cause==='slash'?'#53f4ff':'#ff8242',5)
      stroke(g,line,cream,2)
    } else {
      for(let i=0;i<6;i++){
        g.rotate(PI/3)
        g.save();g.translate(14+52*t,0)
        const rays='M-4 0L4 0M0 -4L0 4'
        stroke(g,rays,ink,4)
        stroke(g,rays,d.cause==='smash'?sun:'#fff7e7',2)
        g.restore()
      }
    }
  }
  function air(g,st,reduced,scale=1) {
    for (const d of st.deaths) {
      const r=records.get(keyFor(st,d))
      const t=r.age
      if (reduced && t>=.5 || t>=1.25 && r.gear.every(q=>q.age<=t))continue
      g.save()
      g.lineJoin=g.lineCap='round'
      if (!reduced && t<1.4) {
        for (const q of r.drops) {
          if(t>=q.age)continue
          const [x,y]=location(q,t),size=max(1,round(q.size/2))
          g.fillStyle=q.red
          g.fillRect(round(x/2),round(y/2),size,size)
        }
        for (const q of r.bits) {
          const [x,y]=location(q,min(t,q.age))
          g.save()
          g.globalAlpha=clamp((1.25-t)*2,0,1)
          g.translate(x/2,y/2-3)
          g.rotate(q.spin*min(t,q.age))
          drawBit(g,q.part,r.shades)
          g.restore()
        }
      }
      if (t<.5) {
        g.save()
        g.translate(r.x/2,r.y/2)
        g.globalAlpha=clamp((.5-t)*4,0,1)
        accent(g,d,reduced ? .15 : t,r.shades)
        g.restore()
      }
      for(const q of r.gear) if (!reduced && t<q.age) {
        const [x,y]=location(q,t)
        accessory(g,d,q,x,y,q.spin*t,scale)
      }
      g.restore()
    }
  }
  return {ground,air}
})()
