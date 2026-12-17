// A cast of springtails. Draw the limbs, shell, eyes and launcher independently.
;(() => {
  const {screen,rect,line,disc,cross,black:K,cream:F,sun:Y}=night
  const {SHOTGUN,DYNAMITE,AIRSTRIKE}=Tide
  const sprite=night.make(96,96)
  let g=screen
  const shades=[
    ['#ff6651','#af2342','#ffac66'],['#ffd22c','#ce6424','#fff38b'],
    ['#4bff9e','#1b8878','#c0ff9b'],['#ff86c4','#ad316e','#ffe5cb'],
    ['#c29bff','#7040ac','#eed3ff'],['#59ddff','#2468bc','#c0ffff']
  ]
  const R=Math.round
  // Rasterise once at sprite resolution so rotation keeps the hard pixel edges.
  function picture(i,lit=false){
    const image=night.make(24,24)
    night.target(image)
    image.translate(12,12)
    if(i===0){
      // Red fins, a steel casing, a yellow band and a pointed nose.
      rect(-10,-3,14,7,K)
      for(let d of [-1,1]){
        for(let j=0;j<4;j++){
          rect(-9+j,d>0?1:-6+j,1,6-j,K)
          if(j<2)rect(-8+j,d>0?2:-4+j,1,3-j,'#ff573c')
        }
        line(1,3*d,5,3*d,K)
      }
      rect(-7,-2,11,5,'#9294af');rect(-7,-2,11,3,'#fffbe6')
      rect(0,-2,3,5,K);rect(1,-2,2,5,Y)
      rect(-10,-2,2,5,'#50506c')
      for(let j=0;j<7;j++){
        const h=3-Math.floor(j/2)
        rect(4+j,-h,1,2*h+1,K)
        if(h>0)rect(4+j,1-h,1,2*h-1,'#fc482f')
      }
      rect(4,-2,2,1,'#ffa46b')
    }else if(i===1){
      // Thick cast segments and a steel spoon with a separate pull ring.
      disc(-5,-6,3,3,K);disc(-5,-6,2,2,'#d5e9f3');disc(-5,-6,1,1,K)
      rect(-3,-9,8,6,K);rect(-2,-8,6,3,'#8d93ae');rect(-2,-8,6,1,F)
      line(4,-9,8,-4,K,2);rect(8,-4,2,6,K)
      line(4,-8,8,-3,'#e0ebed');rect(8,-3,1,4,'#a6b3be')
      disc(0,1,7,7,K);disc(0,1,6,6,'#29382a')
      for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
        const corner=row&&col
        const u=col*(corner?3:4)-1,v=row*4
        rect(u,v,corner?2:3,3,row+col<0?'#b6d663':row+col===0?'#7da145':'#51753a')
      }
      rect(-1,-4,3,1,'#f1fc95');rect(-5,0,2,1,'#e5f68d')
      if(lit){rect(-2,-8,5,3,'#ff342d');cross(0,-8,F,2)}
    }else if(i===2){
      disc(0,0,6,8,K);disc(0,0,5,7,'#b876fa');disc(0,0,3,5,'#49358b')
      line(1,-5,-2,0,'#adffff',2);line(2,0,-1,4,'#adffff',2)
      rect(-2,0,6,2,'#adffff')
    }else if(i===SHOTGUN){
      // Walnut stock, double rail, brass breech and a ribbed pump.
      rect(-11,-2,11,6,K);rect(-11,1,5,5,K);rect(-10,0,7,3,'#ba532b')
      rect(-10,1,4,4,'#91402a');rect(-10,0,7,1,'#fdad54')
      rect(-4,-4,16,6,K);rect(-3,-3,14,2,'#a4b3c7');rect(1,-3,9,1,F)
      rect(-3,-2,5,4,'#445069');rect(-3,-2,3,2,Y)
      rect(2,0,7,4,K);rect(3,0,5,3,'#d3632f')
      for(let j=3;j<8;j+=2)rect(j,0,1,2,'#ffb155')
      rect(9,-5,2,2,'#ff443a');rect(10,-3,2,3,K)
    }else if(i===DYNAMITE){
      for(let j=-1;j<=1;j++){
        const left=5*j-2
        rect(left-1,-5,7,14,K)
        rect(left,-4,4,12,'#a92738');rect(left,-4,3,10,'#f0442c')
        rect(left,-4,1,9,'#ff9660');rect(left,-5,4,1,'#ffc792')
      }
      rect(-8,-1,16,5,K);rect(-7,0,14,2,'#554762')
      rect(-3,-2,6,7,K);rect(-2,-1,4,5,Y);rect(-1,0,2,3,'#ff632a')
      line(0,-5,1,-9,K,2);rect(1,-9,5,2,K);rect(2,-9,4,1,'#caa277')
      cross(6,-9,'#ff7e28',2);cross(6,-9,F,1)
    }else if(i===AIRSTRIKE){
      // Little swept wings and two yellow engine nacelles on a blue hull.
      for(let d of [-1,1]){
        for(let j=1;j<11;j++){
          const left=-R(j*.6)
          rect(left-2,d*j,9-R(j*.45),1,K)
          if(j<10)rect(left-1,d*j,7-R(j*.45),1,d>0?'#3769ab':'#7cd8eb')
        }
        rect(-10,d*5-1,4,3,K);line(-10,d*4,-7,d*2,K,3)
        rect(-10,d*5,3,1,'#e44736')
        rect(-4,d*5-1,8,3,K);rect(-3,d*5,6,1,Y)
      }
      rect(-10,-3,20,7,K);rect(-9,-2,18,5,'#2966ab')
      rect(-9,-2,17,2,'#77def0');rect(-8,0,17,1,F)
      rect(4,-2,4,3,K);rect(4,-2,3,1,'#aaffff')
      rect(9,-2,2,5,'#ff8d32');rect(11,-4,1,9,'#dae7e8')
    }else{
      disc(0,4,7,3,K);disc(0,4,6,2,'#ad5832')
      rect(-1,-2,3,6,'#c9ed45')
      for(let d of [-1,1]){
        disc(4*d,-4,4,4,K);disc(4*d,-4,3,3,'#71c332')
        rect(d*4-1,-6,3,2,'#d6ff61')
      }
    }
    night.target(screen)
    return image.canvas
  }
  const icons=items.map((_,i)=>picture(i)),flash=picture(1,true)
  function weapon(i,x,y,scale=1,angle=0,jet=0){
    g.save();g.translate(R(x),R(y));g.rotate(angle);g.scale(scale,scale)
    if(i===0&&jet){
      disc(-11,0,jet,3,'#ff542e')
      disc(-11,0,jet-2,2,'#ffb42b')
      rect(-8-jet,-1,jet,3,'#fffbd9')
    }
    g.drawImage(i===1&&jet?flash:icons[i],-12,-12)
    g.restore()
  }
  function bomber(x,y,t){
    g.save();g.translate(R(x),R(y))
    for(let d of [-1,1]){
      rect(-44,d*5,38,1,'#f2dfb090');rect(-53,d*5+2,39,1,'#fff5d644')
      line(-19,0,-27,d*10,K,4);line(-19,0,-27,d*10,'#d74631',2)
      line(-9,2,-22,d*14,K,5);line(-9,2,-22,d*14,'#3983b9',3)
    }
    rect(-23,-5,43,12,K);rect(-22,-4,41,10,'#29538a');rect(-21,-4,40,6,'#6ecced')
    rect(-20,-3,30,2,'#d9ffff');rect(-21,2,40,2,F)
    rect(5,-10,12,6,K);rect(6,-9,9,5,'#26466f');rect(9,-9,4,4,'#aefcff')
    rect(19,-4,4,10,K);rect(19,-3,3,8,'#ff8541')
    rect(24,-R(10*Math.abs(Math.sin(t*60))),1,1+R(20*Math.abs(Math.sin(t*60))),'#fff9debf')
    rect(22,0,4,2,Y);rect(-17,-4,4,5,'#e04832')
    line(-3,0,-14,9,K,5);line(-3,0,-14,9,'#355699',3);line(-3,0,-14,9,'#71c4df')
    g.restore()
  }
  function bomb(x,y){
    disc(x,y,5,8,K);disc(x,y,4,7,'#394264')
    rect(x-2,y-6,2,12,'#a3b1ca');rect(x-4,y+2,9,2,'#ffa030')
    rect(x-5,y-10,11,4,K);rect(x-4,y-9,9,2,'#ff5133')
    rect(x-1,y-14,2,7,'#ffdf94')
  }
  function actor(p,i,t,state){
    const {active,walking,running,alarm,hurt,pose,recoil,landed,look,phase,charge,item}=state
    const [color,shadow,lit]=shades[i]
    const step=Math.floor(p.distance*6/28)%6
    const bounce=pose?0:walking?(running?[0,2,3,0,2,3]:[0,1,2,0,1,2])[step]:Math.round(.52*Math.sin(t*4+i))
    const dir=active||hurt||pose?p.dir:Math.sign(look[0])||p.dir
    const y=R(p.y/2)-10,x=R(p.x/2)
    const aim=active&&phase==='aim'&&!walking&&p.ground&&!p.prep
    const crouch=p.prep?1-p.prep.left/p.prep.ticks:0
    const clutch=R(2*charge)
    const panic=alarm||hurt||(!p.ground&&p.vy>320)
    const rolling=pose&&!p.ground&&Math.abs(pose.spin)>3,skidding=pose&&p.ground&&p.knocked
    const kick=rolling?R(2.5*Math.sin(2*pose.angle)):0
    const lag=rolling?R(pose.spin*dir*.46):0
    const impact=pose?Math.max(landed,pose.squash):0
    if(p.ground)disc(x,y+10,9,1,'#20152eba')
    g=sprite
    night.target(g)
    g.clearRect(0,0,96,96)
    g.save();g.translate(48,48)
    // Keep the barrel on the launch ray, with the face and feet in front.
    const armed=!running&&(item<2||item>=SHOTGUN)&&(aim||recoil>.1)
    if(armed){
      g.save()
      if(item===SHOTGUN){
        g.rotate(-p.angle*Math.PI/180-recoil*.12)
        g.translate(16-R(recoil*6),1)
        weapon(SHOTGUN,0,0,1.24)
        disc(4,4,3,3,K);disc(4,4,2,2,color)
        if(recoil>.52){disc(17,-2,5,3,'#ff802e');cross(18,-2,F,7)}
      }else if(item===DYNAMITE){
        if(aim)rect(11,-1,3,5,lit)
        disc(12,5,3,3,K);disc(12,5,2,2,color)
      }else if(item===AIRSTRIKE){
        rect(11,-6,7,11,K);rect(12,-5,5,9,'#546983');rect(13,-4,3,3,'#66ffba')
        rect(15,-14,2,10,K);rect(15,-14,2,2,'#ff6c41')
        disc(12,4,3,3,K);disc(12,4,2,2,color)
      }else if(item===1){
        // Wind up behind the shoulder, then follow through with an empty hand.
        const a=aim ? .12+charge*2.42 : p.angle*Math.PI/180+.32-(1-recoil)*1.12
        const u=R(17*Math.cos(a)),v=R(-17*Math.sin(a))
        line(0,2,u-1,v+3,K,4);line(0,2,u,v+3,color,2)
        if(aim)weapon(1,u,v,.86,-charge*.5)
        disc(u,v+5,3,3,K);disc(u,v+5,2,2,color);rect(u,v+4,2,1,lit)
      }else{
        g.rotate(-p.angle*Math.PI/180)
        g.translate(8-R(recoil*5),0)
        rect(-18,-4,38,9,K);rect(-17,-3,36,7,'#3f4949')
        rect(-17,-3,36,4,'#828f6b');rect(-17,-3,36,1,'#ddeda4')
        rect(-19,-5,5,11,K);rect(-18,-4,3,9,'#747787');rect(-18,-4,3,2,'#ece8ca')
        rect(6,-3,5,7,'#b23e2c');rect(6,-2,5,3,'#ff7c39');rect(6,-3,5,1,Y)
        rect(14,-5,7,11,K);rect(15,-4,4,9,'#666a7b');rect(15,-4,4,2,'#ecebda')
        rect(19,-3,2,7,'#231a33')
        rect(11,-8,2,5,K);rect(10,-8,4,2,K);rect(11,-7,2,1,'#ff7756')
        if(recoil>.6){disc(23,0,5,3,'#ff9a23');cross(24,0,'#fff2a2',6)}
        disc(6,4,3,3,K);disc(6,4,2,2,color);rect(6,3,2,1,lit)
      }
      g.restore()
    }
    for(let d of [-1,1]){
      let u=d*4,v=8
      if(rolling){
        u=d*(6+kick);v-=d*kick
        line(d*4,4,u,v,K,3);line(d*4,4,u,v,shadow)
      }else if(walking){
        u+=d*R((running?6:4)*Math.cos(step*Math.PI/3))
        v-=R(3*Math.max(0,d*Math.sin(step*Math.PI/3)))
      }else if(!p.ground)v=p.jumpKind==='up'?9:8+d*2
      disc(u,v,4,2,K);rect(u-2,v-1,5,2,'#844544');rect(u,v-1,3,1,'#efa552')
    }
    const squash=pose?0:Math.max(landed,crouch)
    g.translate(R(recoil*(item===1?2:-3))-clutch+(running?3:walking?1:0),-bounce+R(squash*3)+clutch)
    if(squash>.2)g.scale(1+squash*.24,1-squash*.34)
    // Paired antennae react to launch and landing. Every silhouette has its own crest.
    for(let d of [-1,1]){
      const u=d*(i===4?9:6)-3+R(Math.sin(t*5+i)*1.2)-clutch*2-(running?5:lag)
      const v=(panic?-16:-13)+((i+d+2)%3)+R(Math.max(impact,landed)*4+Math.abs(lag)*.5)
      line(-2+d*3,-5,u,v,K,2)
      disc(u,v,2,2,K);disc(u,v,1,1,color)
    }
    disc(-3,0,8,8,K);disc(-3,0,7,7,shadow);disc(-3,-2,6,5,color)
    line(-9,0,-6,-4,lit);line(-8,4,-4,0,K)
    disc(2,0,8,8,K);disc(2,0,7,7,shadow)
    disc(2,-1,7,6,color);rect(-2,-6,7,2,lit)
    if(i===1){
      disc(-1,-10,7,4,K);disc(-1,-10,6,3,'#427ee7')
      rect(-6,-12,10,1,'#87bfff');rect(-8,-10,15,3,K);rect(-7,-10,13,2,'#80e8ff')
      disc(-3,-15,2,2,K);disc(-3,-15,1,1,F)
    }
    if(i===3){
      for(let d of [-1,1]){
        disc(-4+d*3,-10,3,3,K);disc(-4+d*3,-10,2,2,'#ff466c')
      }
      rect(-5,-11,3,3,Y)
    }
    if(i===2){line(-6,-7,-11,-12,K,2);line(-6,-7,-7,-12,lit,2)}
    if(i===5){rect(-6,-8,14,2,'#e5feff');rect(-10,-8,5,3,'#398ad6')}
    if(i===0){
      rect(-7,-9,14,3,K);rect(-8,-9,14,2,'#ff4039')
      line(-6,-8,-13-clutch,-11+R(Math.sin(t*7)),'#fe4336',2)
    }
    if(i===4){
      for(let a of [-6,-2,2]){
        line(a,-7,a-3,-12,K,3);line(a,-7,a-2,-10,'#c394ff',2)
      }
    }
    const eyes=panic?5:4
    const blink=impact>.52||(!panic&&((t+.47*i)%3.23<.105||landed>.5))
    for(let a of [0,7])disc(a,-3,eyes,eyes+1,K)
    for(let a of [0,7]){
      const h=eyes-(blink?3:0)
      disc(a,-3,eyes-1,h,'#fffdef')
      if(!blink){
        const dx=clamp(R(look[0]*dir*2),-2,2)
        rect(a+dx-1,-4+R(look[1]*1.5),panic?2:3,panic?2:4,K)
        if(aim)line(a-3,a===0?-8:-6,a+3,a===0?-6:-8,K,2)
      }
    }
    if(panic||charge>.7){
      disc(4,4,3,3,K);rect(3,5,3,1,'#f24562')
    }else{
      rect(2,4,5,1,K);rect(7,3,1,1,K);rect(3,4,3,1,F)
    }
    if(running){
      const swing=R(Math.cos(step*Math.PI/3)*4)
      for(let side of [-1,1]){
        const u=side*(9+swing),v=side*swing+1
        line(side*5,2,u,v,K,2)
        disc(u,v,3,3,K);disc(u,v,2,2,color);rect(u,v-1,2,1,lit)
      }
    }else if(rolling||skidding){
      // Flail on the way round, then reach down to brace against the ground.
      for(let side of [-1,1]){
        const u=side*(skidding?9:12-kick),v=skidding?5:-2+side*kick*2
        line(side*7,1,u,v,K,3);line(side*7,1,u,v,color)
        disc(u,v,3,3,K);disc(u,v,2,2,color);rect(u,v-1,2,1,lit)
      }
    }else if(!armed){
      const j=panic?R(3*Math.sin(t*27)):0
      disc(-7,panic?-6+j:4,3,3,K);disc(-7,panic?-6+j:4,2,2,color)
      disc(9,panic?-5-j:4,2,2,K);disc(9,panic?-5-j:4,1,1,lit)
    }
    g.restore()
    g=screen
    night.target(g)
    g.save();g.translate(x,y)
    if(pose){
      // Compress along the ground even when the character lands upside down.
      g.translate(0,R(impact*2))
      g.scale(1+impact*.16,1-impact*.23)
      g.rotate(pose.angle)
    }else if(p.flip)g.rotate(-p.flip*2*Math.PI*clamp((p.vy+Tide.jumps.flip[1])/750,0,1))
    else if(!p.ground&&p.jumpKind==='forward')g.rotate(.23*p.dir)
    else if(!p.ground&&p.jumpKind==='hop')g.rotate(-.27*p.dir)
    else if(hurt&&!p.ground)g.rotate(p.vx<0?-.57:.57)
    else if(p.knocked&&p.ground)g.rotate(-.32*Math.sign(p.vx))
    g.scale(dir,1)
    g.drawImage(sprite.canvas,-48,-48)
    g.restore()
    if(alarm&&!hurt){
      const u=x+13*dir
      rect(u-1,y-20,5,11,K);rect(u,y-19,3,5,Y);rect(u,y-12,3,2,Y)
    }
  }
  function crateAt(x,y,t){
    for(let d of [-1,1])for(let i=0;i<3;i++)
      line(x+d*7,y-1+i*2,x+d*(18-2*i),y-5+i*3+sinWing(t),F,2)
    rect(x-10,y-10,21,21,K);rect(x-9,y-9,19,18,'#c76331')
    for(let j=0;j<4;j++)rect(x-8+j*5,y-8,3,16,'#ffad46')
    rect(x-8,y-2,17,5,'#da3f42');rect(x-2,y-8,5,16,'#da3f42')
    rect(x-4,y-1,9,3,F);rect(x-1,y-4,3,9,F)
  }
  function sinWing(t){return R(3*Math.sin(t*8))}
  Object.assign(night,{actor,weapon,icons,crateAt,shades,bomber,bomb})
})()

