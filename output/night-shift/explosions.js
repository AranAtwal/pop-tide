// Night Shift explosions, drawn behind the cast on the pixel scenery layer.
;(() => {
  const {backdrop:g,disc,make,target}=night
  const {PI,cos,sin,round}=Math, tau=2*PI
  const unit=t=>clamp(t,0,1)
  const ease=t=>1-(1-unit(t))**3

  // Paint the hot edges and the cool, curled smoke silhouettes once.
  function puff(outline,shadow,body,light,tip){
    const tile=make(48,48)
    target(tile)
    const lobes=[[23,25,19],[12,21,10],[25,15,13],[36,26,10]]
    for(const [x,y,r] of lobes)disc(x,y,r+1,r+1,outline)
    for(const [x,y,r] of lobes)disc(x,y,r,r,shadow)
    for(const [x,y,r] of lobes)disc(x,y-r*.2,r*.93,r*.82,body)
    disc(14,20,9,8,light);disc(26,13,11,9,light);disc(35,23,7,6,light)
    disc(24,22,8,7,light);disc(23,9,6,4,tip);disc(12,18,3,3,tip)
    target(night.screen)
    return tile.canvas
  }
  const flame=puff('#a72827','#f64321','#ff8821','#ffdb43','#fffcca')
  const coal=puff('#3e1a38','#732139','#cb3630','#ff7425','#ffcb3b')
  const ash=puff('#291c38','#432343','#603852','#92556a','#ce8178')
  const halo=make(96,96)
  const glow=halo.createRadialGradient(48,48,0,48,48,48)
  glow.addColorStop(0,'#ffed9f');glow.addColorStop(.52,'#ff8c21aa');glow.addColorStop(1,'#ff4b0000')
  halo.fillStyle=glow;halo.fillRect(0,0,96,96)

  function stamp(image,x,y,r){
    g.drawImage(image,round(x-r),round(y-r),round(r*2),round(r*2))
  }
  function wave(t,r){
    if(t<0||t>=1)return
    const radius=r*(.57+1.24*ease(t))
    g.globalAlpha=(1-t*t)*.79
    g.beginPath();g.arc(0,0,radius,0,tau)
    g.lineWidth=1+r*.16*(1-t)**2;g.strokeStyle='#ffad38';g.stroke()
    g.lineWidth=1+r*.054*(1-t);g.strokeStyle='#fffcd9';g.stroke()
    if(t>.22){
      g.globalAlpha*=.6
      for(const start of [.16,2.03,4.62]){
        g.beginPath();g.arc(0,0,radius*1.07,start+t,start+t+.83*(1-t));g.stroke()
      }
    }
  }
  function rays(spikes,r,width,color){
    g.beginPath()
    for(const {x,y} of spikes){
      g.moveTo(-y*width,x*width)
      g.lineTo(x*r,y*r)
      g.lineTo(y*width,-x*width)
    }
    g.fillStyle=color;g.fill()
  }

  night.blast=(event,st,reduced)=>{
    const {item,wind,map}=st, r=event.v/2
    const heavy=item===Tide.DYNAMITE, raid=item===Tide.AIRSTRIKE, grenade=item===1
    const burn=heavy ? .45 : raid ? .23 : grenade ? .34 : .29
    const life=heavy ? 1.18 : raid ? .72 : .96
    const blast={kind:'pop',x:event.x,y:event.y,radius:event.v,age:0,life,cut,draw}
    if(reduced){
      blast.life=.38
      blast.cut=null
      blast.draw=()=>{
        g.save()
        g.globalAlpha=.78*(1-blast.age/blast.life)
        stamp(flame,blast.x/2,blast.y/2,r)
        g.restore()
      }
      return blast
    }
    // One local seed per detonation. Replays and guests get the same burst.
    const random=rng(st.seed^Math.imul(event.id,0x9e3779b1))
    const spokes=(count,makePart)=>Array.from({length:count},(_,i)=>{
      const a=(i+random()*.75)*tau/count
      return makePart(cos(a),sin(a),i)
    })
    const spikes=spokes(grenade?16:raid?7:11,(x,y,i)=>{
      const length=(i%2?.65:1)*(.8+random()*.4)
      return {x:x*length*(heavy?1.27:1),y:y*length*(raid?1.45:1)}
    })
    const clouds=spokes(raid?6:heavy?14:10,(x,y)=>{
      const distance=.52+random()*.42
      return {x:x*distance,y:y*distance,size:.26+random()*.35,
        lift:.6+random()*(heavy?1.9:1.15),heat:.7+random()*.56}
    })
    const stars=spokes(raid?10:grenade?34:22,(x,y)=>{
      const speed=(6+random()*6)*r
      return {vx:x*speed,vy:y*speed-r*1.6,end:.22+random()*.37}
    })
    const chips=[]
    // Sample inside the actual cut. Empty air and earlier craters shed no rock.
    function cut({width,height,data},cx,cy){
      for(let i=0;i<round(r*.37);i++){
        const a=random()*tau,d=2*r*Math.sqrt(random())*.97
        const x=round(cx+d*cos(a)),y=round(cy+d*sin(a))
        if(x<0||x>=width||y<0||y>=height)continue
        const j=(y*width+x)*4
        if(!data[j+3])continue
        const ice=map===Tide.AURORA
        chips.push({x:(x-cx)/2,y:(y-cy)/2,vx:(x-cx)*1.65+(random()-.5)*125,
          vy:-95-random()*165-r,spin:random()*19-9,size:1.2+random()*3.1,
          tip:ice?1.78:1.07,edge:ice?'#b5ffff':'#ffae5a',
          color:'rgb('+data[j]+','+data[j+1]+','+data[j+2]+')',
          end:.42+random()*.34})
      }
    }
    function fragments(t){
      for(const {vx,vy,end} of stars){
        if(t>=end)continue
        const u=t/end,dt=.043+t*(1-.46*u)
        const x=vx*dt,y=vy*dt+185*t*t
        g.globalAlpha=unit((1-u)*3)
        g.strokeStyle=u<.38?'#fffed4':u<.67?'#ffdb48':'#ff691e'
        g.lineWidth=u<.58?2:1
        g.beginPath();g.moveTo(x,y)
        const tail=.042*(1-u)**2
        g.lineTo(x-vx*tail,y-(vy+370*t)*tail);g.stroke()
      }
      g.lineJoin='round'
      for(const c of chips){
        if(t>=c.end)continue
        g.save()
        g.translate(c.x+c.vx*t,c.y+c.vy*t+330*t*t)
        g.rotate(c.spin*t)
        const h=c.size
        g.globalAlpha=unit((c.end-t)*7)*unit(t*20)
        g.beginPath();g.moveTo(-h,-.4*h);g.lineTo(-.2*h,-.95*h);g.lineTo(c.tip*h,-.2*h)
        g.lineTo(.54*h,.62*h);g.lineTo(-.65*h,.82*h);g.closePath()
        g.strokeStyle='#281931';g.lineWidth=1.65;g.stroke()
        g.fillStyle=c.color;g.fill()
        g.beginPath();g.moveTo(-h,-.4*h);g.lineTo(-.2*h,-.95*h);g.lineTo(c.tip*h,-.2*h)
        g.fillStyle=c.edge;g.fill()
        g.restore()
      }
    }
    function draw(){
      const t=blast.age,age=t/life,heat=t/burn
      g.save();g.translate(blast.x/2,blast.y/2)
      if(heat<1){
        g.globalAlpha=1-heat
        stamp(halo.canvas,0,0,r*2.35)
        wave(heat,r)
        if(heavy)wave((heat-.21)*1.5,r*.81)
      }
      // Open up the centre quickly, then let the cooler billows drift apart.
      const spread=.16+.77*ease(heat*1.3)+age*.39
      for(const c of clouds){
        const cool=heat/c.heat
        const x=r*c.x*spread+wind*.37*t*t
        const y=r*(c.y*spread*(1-.56*age)-age*c.lift)
        const size=r*c.size*(.41+.72*ease(heat*1.85))*(1-age**1.5)
        g.globalAlpha=unit(1.38-cool*.6)*.44+.56*(1-age)**1.3
        stamp(cool<.52?flame:cool<.91?coal:ash,x,y,size)
      }
      if(heat<.84){
        const f=heat/.84
        const size=r*(.73+.47*ease(f*3))*(1-f*f)
        const spike=r*(grenade?1.35:heavy?1.67:1.91)*(.65+.48*ease(f*4))*(1-f**1.5)
        g.globalAlpha=1-f**3
        rays(spikes,spike,size*.28,'#ff7b20')
        rays(spikes,spike*.87,size*.18,'#fff69a')
        disc(0,0,size*.78,size*.78,'#ffce29')
        disc(0,-size*.04,size*.68,size*.65,'#fff9a6')
        if(f<.78){
          rays(spikes,spike*.71,size*.125,'#fffef2')
          disc(0,0,size*.61,size*.61,'#fffef2')
        }
      }
      fragments(t)
      g.restore()
    }
    return blast
  }
})()
