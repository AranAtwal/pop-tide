// Pixel art for the inventory, projectiles and map objects.
;(() => {
  const {screen,rect,line,disc,cross,black:K,cream:F,sun:Y}=night
  const {SHOTGUN,DYNAMITE,AIRSTRIKE}=Tide
  const g=screen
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
    }else if(i===Tide.BAT){
      // A diagonal silhouette keeps the knob and barrel legible on a crate.
      for(const outline of [true,false]){
        for(let j=-9;j<=7;j++){
          const r=(j===-9?2:j<0?1:j<3?2:3)+(outline?1:0)
          disc(j,-j-1,r,r,outline?K:j===-9?'#ffae52':j<-3?'#4271ba':'#c26632')
        }
      }
      line(-2,-1,6,-9,'#ffba59',3)
      disc(6,-8,2,2,'#ffba59')
      line(1,-4,6,-9,F)
      line(2,-7,5,-4,'#ec3738',2)
      line(-8,6,-7,7,F);line(-6,4,-5,5,F)
    }else if(i===Tide.GOLF){
      // Teal wrap, long steel shaft and a grooved iron with a high toe.
      line(-9,-10,1,7,K,4);line(-10,-11,-7,-6,K,6)
      line(-8,-9,2,8,'#7593bb',2);line(-8,-9,2,8,F)
      line(-9,-10,-6,-5,'#18d7b1',4);line(-9,-10,-6,-5,'#b6ffdb')
      line(-8,-6,-5,-8,K)
      rect(0,4,11,7,K);rect(4,1,7,9,K);rect(7,0,4,10,K)
      rect(1,5,9,5,'#5b84bb');rect(5,2,5,7,'#9eeaff')
      line(1,6,8,1,F,2);rect(2,8,7,1,'#b4fcff')
      rect(6,5,3,1,'#5b84bb');rect(5,7,4,1,'#5b84bb')
      cross(6,-5,'#96ffef',3);cross(6,-5,F,1)
    }else if(i===Tide.KATANA){
      // A swept silver edge, round brass guard and a scarlet wrap.
      for(let x=-4;x<=10;x++){
        const y=R(4-(x+4)*.71-(x+4)**2*.018)
        const h=Math.min(4,12-x)
        rect(x,y-2,2,h+2,K)
        rect(x,y-1,1,h-1,'#84afff')
        rect(x,y+h-2,1,1,'#ffffff')
      }
      line(-11,7,-6,3,K,5);line(-10,8,-5,4,'#e6214b',3)
      line(-9,8,-8,9,F);line(-7,6,-6,7,F)
      line(-8,0,-2,6,K,3);line(-4,3,-2,2,'#84afff',2)
      line(-7,1,-1,7,Y)
      line(-7,2,-2,7,'#fc8038')
      cross(3,-7,'#a9f7ff',2);cross(3,-7,'#ffffff',1)
    }else if(i===Tide.SNIPER){
      // Long fluted barrel and oversized blue optic above a violet chassis.
      rect(-10,-2,22,4,K);rect(2,-1,9,1,'#caebff')
      rect(8,-2,4,5,K);rect(9,-1,2,3,'#6c6a96');rect(9,-1,2,1,F)
      rect(-11,-2,5,8,K);rect(-10,-1,3,6,'#9a6aff')
      rect(-9,-2,13,6,K);rect(-8,-1,11,4,'#6231ac')
      rect(-10,-1,13,2,'#d1a0ff');rect(-3,0,5,1,'#84ffff')
      rect(-6,3,4,4,K);rect(-5,3,2,3,'#9767fb')
      rect(-6,-6,9,5,K);rect(-5,-5,6,2,'#9988c8');rect(-4,-5,4,1,F)
      rect(-2,-7,3,2,K);rect(-1,-7,1,1,Y)
      disc(3,-5,3,4,K);disc(3,-5,2,3,'#248bc4')
      rect(3,-7,2,4,'#40fff5');rect(3,-7,1,2,F)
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
  // Build the cases once. The face uses the same silhouette as the tray.
  function supplyCase(item,rare=false,medical=true,ghost=false){
    const pack=night.make(32,28),mixed=item==null
    const [lid,edge,side,face]=mixed?['#ff6660','#ffe3ac','#ab3241','#ffecd1']:
      ghost?['#b786ff','#f1deff','#6338ac','#fff4d7']:
      rare?['#ffac19','#fff99d','#c15623','#ffe783']:['#19dcc8','#baffeb','#177994','#9cfbe6']
    night.target(pack)
    rect(10,1,12,5,K);rect(12,2,8,2,edge)
    rect(3,6,26,20,K);rect(5,24,6,3,K);rect(21,24,6,3,K)
    rect(4,10,24,14,side);rect(5,10,22,12,lid)
    rect(1,5,30,7,K);rect(3,4,26,7,K)
    rect(3,6,26,4,lid);rect(4,5,24,2,edge)
    for(const x of [5,24]){
      rect(x,6,3,17,side);rect(x,7,2,14,lid)
      rect(x,11,3,3,K);rect(x+1,11,1,2,F)
      rect(x,22,3,1,edge)
    }
    rect(7,7,18,16,K);rect(9,6,14,18,K)
    rect(8,8,16,14,face);rect(10,7,12,16,face)
    if(mixed&&medical){
      rect(10,13,12,4,'#e0403a');rect(14,9,4,12,'#e0403a')
    }else if(mixed){
      // A parcel rather than a health cross for an ammo-only delivery.
      rect(10,10,12,10,'#9d462c');rect(11,11,10,8,'#ef9b44')
      rect(10,13,12,2,'#fff2ba');rect(15,10,2,10,'#fff2ba')
    }else{
      const size=item===AIRSTRIKE?16:18
      pack.drawImage(icons[item],16-size/2,15-size/2,size,size)
    }
    night.target(screen)
    return pack.canvas
  }
  const cases=icons.map((_,i)=>supplyCase(i)),gold=icons.map((_,i)=>supplyCase(i,true))
  const gifts=icons.map((_,i)=>supplyCase(i,false,false,true))
  const resupply=supplyCase(null),ammoDrop=supplyCase(null,false,false)
  // Cache the canopy alongside the cases. Pivot the suspension lines at
  // the handle so sway never moves the simulated point of contact.
  const chute=night.make(46,22)
  chute.translate(23,20)
  chute.lineJoin='round'
  function panel(d,fill,weight){
    const path=new Path2D(d)
    chute.fillStyle=fill;chute.fill(path)
    if(weight){chute.strokeStyle=K;chute.lineWidth=weight;chute.stroke(path)}
  }
  panel('M-22 0C-20 -25 20 -25 22 0Q19 -4 13 0Q9 -4 5 0Q0 -4 -5 0Q-9 -4 -13 0Q-19 -4 -22 0Z','#9458ef',2)
  for(const side of [-1,1]){
    chute.save();chute.scale(side,1)
    panel('M2 -18Q13 -16 13 0Q9 -4 5 0Q6 -13 2 -18Z',F,1.3)
    panel('M12 -13Q18 -10 19 -5L15 -6Q15 -10 12 -13Z','#edb7ff')
    chute.restore()
  }
  panel('M-4 -11Q-1 -16 1 -17Q3 -16 4 -11Z','#d6a1ff')
  panel('M0 -13L1 -10L4 -9L1 -8L0 -5L-1 -8L-4 -9L-1 -10Z','#fffeeb')
  night.parcelAt=function(g,x,y,item,t,reduced){
    g.save();g.translate(Math.round(x),Math.round(y))
    g.save();g.translate(0,-18);g.rotate(reduced?0:.095*Math.sin(t*4))
    g.beginPath()
    for(const side of [-1,1])for(const tip of [5,13,22]){
      g.moveTo(side*7,0);g.lineTo(side*tip,-17)
    }
    g.lineWidth=2;g.strokeStyle=K;g.stroke()
    g.lineWidth=.8;g.strokeStyle=F;g.stroke()
    g.drawImage(chute.canvas,-23,-37)
    g.restore()
    g.drawImage(gifts[item],-13,-21,26,23)
    g.restore()
  }
  function crateAt(c,x,y,size,t){
    const layer=night.backdrop
    layer.save()
    layer.translate(x,y);layer.scale(size,size)
    disc(0,0,14,2,'#21143180')
    if(c.item==null){
      for(const d of [-1,1])for(let i=0;i<3;i++)
        line(d*12,-14+i*2,d*(22-2*i),-18+i*3+R(3*Math.sin(t*8)),F,2)
    }
    const pack=c.item==null?(game.rules.health?resupply:ammoDrop):(c.ghost?gifts:c.contested?gold:cases)[c.item]
    layer.drawImage(pack,-16,-26)
    if(c.contested){
      const flash=Math.sin(4*t+c.x)
      cross(13,-23,F,2+R(flash))
      cross(-16,-15,Y,2-R(flash))
    }
    layer.restore()
  }
  Object.assign(night,{weapon,icons,crateAt,shades,bomber,bomb})
})()

// Inked cast. Paths use the same two-world-pixel units as the terrain, but
// render directly into the camera transform, without a low-resolution sprite.
;(() => {
  const {PI,sin,cos}=Math
  let c
  const {SHOTGUN,DYNAMITE,AIRSTRIKE}=Tide
  const K='#19132e',F='#fffae5',hot='#ff333b',gold='#ffbd39',shine='#fffef9'
  const palettes=[
    ['#ff5337','#d9233c','#ff9853','#9e1941'],['#ffd029','#ea7921','#fff292','#a52e32'],
    ['#36ed91','#09a989','#c4ff83','#165576'],['#ff6499','#d62372','#ffc190','#872562'],
    ['#bc78ff','#8046dc','#f1b7ff','#452495'],['#49dfff','#297bd4','#bdffff','#2547ad']
  ]
  // Index zero keeps that seat's original look. Team uniforms always win
  // over individual colours, without changing the stored preference.
  night.styles={
    color:['Original','Coral','Lemon','Mint','Rose','Lilac','Sky'],
    hat:['Original','Headband','Beanie','Sprout','Bow','Mohawk','Sweatband','Crown','Top hat','Tricorne','Bare'],
    face:['None','Shades','Specs','Moustache','Mask'],
    suit:['Classic','Tuxedo','Hero','Diver','Astronaut']
  }
  const hatFor=(seat,look)=>look?.hat ? look.hat-1 : seat
  // Only static outlines go in this cache. Moving joints use transforms.
  const paths=new Map()
  function paint(p,col,stroke,weight){
    if(col){c.fillStyle=col;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke(p)}
  }
  function shape(d,col,stroke=K,weight=1.12){
    let path=paths.get(d)
    if(!path){path=new Path2D(d);paths.set(d,path)}
    paint(path,col,stroke,weight)
  }
  const line=(d,w=.83,col=K)=>shape(d,null,col,w)
  const flat=(d,color)=>shape(d,color,null)
  function dot(x,y,rx,ry,color,stroke=null,w=1,r=0){
    c.beginPath()
    c.ellipse(x,y,rx,ry,r,0,PI*2)
    c.fillStyle=color;c.fill()
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function joint(x,y,u,v,r,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
    c.strokeStyle=color;c.lineWidth=r;c.stroke()
  }
  function launcher(){
    shape('M-10 -4H24V4H-10Z','#505846')
    flat('M-9 -3.4H24V.5H-9Z','#8c9b5a')
    flat('M-10 -3.45H24V-2.35H-10Z','#e2ef92')
    shape('M-10.9 -5L-6.8 -4V4L-10.9 5Z','#7e88a0')
    flat('M-10 0H-7.4V3.7L-10 4.34Z','#373451')
    shape('M12.5 -4.1H18.3V4.1H12.5Z',hot)
    flat('M13 -3.5H17.8V-1.8H13Z','#ffb453')
    line('M15.5 -3.45V3.4',1.47,gold)
    shape('M19 -4V-6Q19 -7 20 -7H22V-4Z','#647283',K,.83)
    dot(20.7,-6.4,1.02,1.02,hot,K,.65)
    shape('M22.6 -5.6H28V5.6H22.6Q21.5 4 21.5 0T22.6 -5.6Z','#41435d')
    flat('M23 -4.98H27V-.4H22.04Q22.1 -3.3 23 -4.98','#8897b5')
    line('M23.5 -3.95H27.1',.82,F)
    dot(27.9,0,2.16,5.56,'#a4acc4',K,1)
    dot(28.11,0,1.29,4.09,K)
    dot(24.1,1.65,.54,.55,gold)
    shape('M11 4H15V8.8H10Z','#34304a')
  }
  function shotgun(){
    shape('M-3 -2H14V2H10L8 6H5V2H1L-3 4Z','#994133')
    flat('M-2 -1H9V.4H1L-2 1.8Z','#fb974a')
    shape('M8 -3H29V1H8Z','#484363')
    flat('M8.6 -2.5H28.5V-1.2H8.6Z','#b8cee4')
    line('M14 -2H26',.66,shine)
    shape('M6 -3H13V2H6Z',gold)
    shape('M14 .2H25V4H14Z','#ce5239')
    line('M16 1V3M18 1V3M20 1V3M22 1V3',.9,gold)
    shape('M26 -3.8H29V2H26Z','#53516a')
    dot(26,-4.3,1,1,hot,K,.7)
    dot(29,0,1.1,2.8,K)
  }
  function rifle(charge,recoil){
    shape('M2 -2H24V3H16L14 7H11L12 3H2Z','#7541c2')
    flat('M5 -1.5H24V.4H5Z','#d5a3ff')
    line('M16 2.7Q18 8 21 3M18 2.6L18.6 4',.85)
    shape('M22 -1.5H37V1.5H22Z','#696b90')
    line('M23 -0.7H36',.86,shine)
    shape('M34 -2.4H39V2.4H34Z','#454360')
    flat('M34.5 -1.8H38.5V-.3H34.5Z','#bbbfe5')
    line('M36 -2V2',.85,gold)
    dot(39,0,1.1,2.4,K)
    // The bolt snaps back with the stock. Three lights follow the charge.
    const bolt=16-4*recoil
    joint(bolt,-1,bolt+2,2,1.5,K)
    dot(bolt+2,2,1.2,1.2,gold,K,.68)
    for(let j=0;j<3;j++)dot(25+3*j,0,.92,.92,charge>(j+1)*.3?'#76fffc':'#312449')
    shape('M13 -2V-6H15V-2ZM21 -2V-6H23V-2Z','#626486',K,.85)
    shape('M11 -8H24V-4H11Z','#5a527e')
    line('M12 -6.8H23',1.05,'#d9ceff')
    shape('M16 -10H20V-8H16Z',gold,K,.85)
    shape('M10 -9H13V-3H10ZM22 -8L27 -10V-2L22 -4Z','#483964')
    dot(27,-6,1.9,4,'#32e6f5',K)
    dot(27.5,-7.4,.68,1.55,shine)
  }
  function grenade(){
    dot(-4,-5.4,2.1,2.1,'#abb5c6',K,.96)
    dot(-4,-5.4,.9,.9,K)
    shape('M-2 -4V-7H3L7 -3V1H5V-2L2 -4Z','#a7b3ca')
    line('M-1 -6.08H2.6L5 -3.7',.85,F)
    dot(0,1,5.5,5.9,'#447338',K,1.16)
    dot(-1,-.25,4,4,'#94bd45')
    line('M-4.88 -.99H5M-4.95 2.63H4.94M-1.5 -4.55Q-2.7 .8 -1.5 6.47M1.5 -4.55Q2.7 .8 1.5 6.47',.88,'#203632')
    line('M-3.46 -1.94L-2.62 -2.74M-.96 .1H.27',1,'#edff86')
  }
  function forearm(x,y,color){
    joint(5,1,x,y,4.2,K)
    joint(5,1,x,y,2.4,color)
  }
  function grip(x,y,[v,m,l],armBehind=false){
    if(!armBehind)forearm(x,y,m)
    c.save();c.translate(x-13,y+5)
    shape('M9.8 -5.1Q9.3 -7.8 11.25 -7.2Q12 -8.56 13.29 -7.79Q14.47 -8.86 15.7 -7.25Q17.74 -5.33 15.33 -3.12Q13.04 -.9 10.75 -2.6Z',v,K,.91)
    line('M11.3 -7.23L12.12 -6.1M13.3 -7.8L14.1 -6.72',.51)
    line('M10.75 -5.42Q11.43 -6.01 12 -4.85',.87,l)
    c.restore()
  }
  function golfClub(power,before,after,colors,reduced,aim){
    // Sweep through depth on the downswing. The shaft foreshortens as
    // it passes the feet, then lifts through contact into a high finish.
    const side=-cos(PI*(1-before)**.7)
    const pitch=(.38+.63*power)*Math.max(-side,0)-.10*(1-side*side)
      +Math.max(side,0)*(aim+(1.52-aim)*after)
    const dx=side*cos(pitch),dy=-sin(pitch)
    const x=12*dx,angle=Math.atan2(dy,dx)
    const length=25*Math.hypot(dx,dy)
    // Skim the grass at the feet, but allow contact downhill.
    const toe=(length+7)*sin(angle)+Math.max(-8*cos(angle),3*cos(angle))
    const y=Math.min(1+12*dy,10-toe+Math.max(0,-45*sin(aim))*Math.max(0,side))
    forearm(x,y,colors[1])
    forearm(x+5*cos(angle),y+5*sin(angle),colors[1])
    if(!reduced&&before<.28&&after<1){
      c.save()
      // Keep the trail above the ground on level swings.
      c.beginPath();c.rect(-56,-60,112,70+Math.max(0,40*dy));c.clip()
      c.translate(x,y);c.rotate(angle)
      c.globalAlpha*=(1-before/.28)*(1-after**4)
      flat('M24 0Q24 19 1 28Q29 24 29 0Z','#43fff4ab')
      line('M27 3Q26 19 9 25M22 6Q21 15 11 20',1.2,shine)
      c.restore()
    }
    c.save();c.translate(x,y);c.rotate(angle)
    joint(6,0,length,0,3.3,K)
    joint(6,0,length,0,1.55,'#bafdff')
    shape('M-4 -1.9H9V1.9H-4Z','#18d7b1')
    line('M-3 -1L-2 1M7 -1L8 1',1,shine)
    hand(5,0,colors)
    grip(0,0,colors,true)
    c.translate(length,0)
    shape('M-3 1L-2 -2L1 -7Q2 -9 5 -8L7 -7L6 1Q5 3 3 3H0Z','#a4ebff')
    flat('M-2 1L5 0L6 -7L5 1L4 2H0Z','#5178b8')
    line('M-1 -1L2 -7H4',1.45,shine)
    line('M2 -2H4M3 -4H4.5',.9,'#5178b8')
    c.restore()
  }
  function katana(stroke,aim,colors,reduced){
    // Start fully extended on the hit frame. Shorten the blade in
    // perspective as it sweeps towards the viewer, then recover the guard.
    const ready=stroke==null
    const sweep=ready?0:1-(1-Math.min(1,stroke/.76))**2
    const pitch=ready?.49:aim*(1-sweep)+.26*sweep
    const x=ready?11:13*cos(pitch)-4*sweep
    const y=ready?4:1-13*sin(pitch)+5*sweep
    forearm(x,y,colors[1])
    forearm(x+5*cos(pitch),y-5*sin(pitch),colors[1])
    if(!ready&&!reduced&&stroke<.8){
      c.save();c.translate(0,1);c.rotate(-aim+.06*sweep);c.scale(1-.18*sweep,1-.34*sweep)
      c.globalAlpha*=1-(stroke/.8)**2
      flat('M7 -10C35 -18 66 -3 45 4Q31 9 10 5Q60 -1 7 -10Z','#ff457dbb')
      flat('M10 4C45 3 63 -4 19 -9C59 -7 67 5 10 4Z',shine)
      line('M20 -12Q37 -12 45 -8M31 8L43 6',1.1,'#ffd5ed')
      c.restore()
    }
    c.save();c.translate(x,y);c.rotate(-pitch)
    shape('M-5 -1.7H11V1.7H-5Z','#c40e38')
    line('M-4 -1L-2 1M-2 -1L0 1M7 -1L9 1',.86,F)
    dot(-5,0,.9,2,gold,K,.8)
    hand(5,0,colors)
    grip(0,0,colors,true)
    c.translate(11,0)
    dot(0,0,1.8,5,gold,K)
    line('M-.5 -3V-1',1,shine)
    c.scale(1-.48*sweep,1)
    shape('M1 -2Q15 -2 25 -5Q22 1 1 2Z','#7e8de6')
    flat('M1 .2Q16 .2 24 -4Q21 1 1 1.5Z',shine)
    line('M8 -1L6 .8M10 -1L9 .2',.8,shine)
    c.restore()
  }
  function swingWeapon(p,item,power,swing,contact,colors,reduced,contactAngle){
    const before=1-Math.min(1,swing/contact)**2
    const after=1-(1-clamp((swing-contact)/.48,0,1))**3
    if(item===Tide.GOLF)return golfClub(power,before,after,colors,reduced,contactAngle??0)
    const aim=contactAngle??p.angle*PI/180
    // At contact the grip and sweet spot share the ray from (p.x,p.y-18).
    const ready=1.23+.34*p.angle*PI/180+.48*power
    const angle=aim+(ready-aim)*before-(.25+.46*Math.max(0,aim))*after
    const x=14*before+12*cos(angle)*(1-before)
    const y=(3-6*power)*before+(1-12*sin(angle))*(1-before)
    forearm(x,y,colors[1])
    forearm(x+5*cos(angle),y-5*sin(angle),colors[1])
    c.save();c.translate(x,y);c.rotate(-angle)
    if(!reduced&&swing>0&&swing<.73){
      c.save()
      c.globalAlpha*=sin(PI*swing/.73)**2
      flat('M24 0Q24 -15 8 -24Q27 -17 27 0Z','#ffd262b0')
      line('M26 -2Q26 -13 17 -19M21 -6Q19 -12 14 -15',1.3,shine)
      c.restore()
    }
    // Turned maple, a red barrel stripe and a wrapped handle.
    shape('M-4 -1.5H6C12 -1.5 12 -3.7 20 -3.7H24Q26 -3.7 26 0T24 3.7H20C12 3.7 12 1.5 6 1.5H-4Z','#ffba59')
    flat('M7 0Q15 .7 25 .3Q25 3 24 3H20C12 3 12 1 7 1Z','#c26632')
    line('M12 -1Q17 -2.6 23 -2.3',1.1,F)
    line('M22 -3V3',2.3,hot)
    line('M22 -2.3V-1.8',1.2,F)
    shape('M-4 -1.7H10V1.7H-4Z','#4271ba',K,.85)
    line('M6 -1.3L7.5 1.3M8.5 -1.3L10 1.3',1,F)
    dot(-4.5,0,1.4,2.7,gold,K)
    hand(5,0,colors)
    grip(0,0,colors,true)
    c.restore()
  }
  function equipment(p,item,aim,charge,recoil,colors){
    const a=p.angle*PI/180
    c.save()
    if(item===1){
      // The throwing arm follows the power cycle, then swings through empty.
      const windup=aim ? .12+charge*2.42:a+.32-(1-recoil)*1.12
      const x=17*cos(windup),y=-17*sin(windup)
      if(aim){
        c.save();c.translate(x,y);c.rotate(-charge*.5)
        grenade();c.restore()
      }
      grip(x,y+5,colors)
    }else if(item===DYNAMITE){
      // Keep the placed bundle and the blast ring visible at the player's feet.
      grip(12,4,colors)
    }else if(item===AIRSTRIKE){
      line('M15 -4V-13',1.32)
      dot(15,-13,1.04,1.04,hot,K,.53)
      shape('M10 -6H17V4H10Z','#505978')
      flat('M11 -5H16V-2H11Z','#7affbe')
      line('M12 0H15M12 1.5H15',.66)
      grip(12,4,colors)
    }else{
      // Pivot about the true launch origin, independent of crouch and breathing.
      const pump=item===SHOTGUN,scoped=item===Tide.SNIPER
      const angle=a+recoil*(scoped ? .18 : pump ? .12 : 0),slide=recoil*(scoped?9:pump?6:5)
      const x=(scoped?23:pump?18:13.5)-slide,y=scoped?5:4
      const gx=x*cos(angle)+y*sin(angle),gy=y*cos(angle)-x*sin(angle)
      if(scoped)forearm(gx,gy,colors[1])
      c.save();c.rotate(-angle);c.translate(-slide,0)
      if(scoped)rifle(charge,recoil)
      else if(pump)shotgun()
      else launcher()
      if(recoil>.54){
        c.translate(scoped?39:29,0)
        shape('M0 -1L6 -5L5 -2L12 0L5 2L6 5L0 1Z','#fff9bb','#ff892e',1)
      }
      c.restore()
      grip(gx,gy,colors,scoped)
    }
    c.restore()
  }
  function head(hat,colors,sway,lift,flutter,uniform){
    const [v,m,l,d]=colors
    // Bend the antennae from their roots, independently of the headgear.
    if(hat<6||hat===9)for(const side of [-1,1]){
      const x=side<0?-9.66:4.15,y=side<0?-13.65:-14.14
      c.save();c.translate(-2+side*2,-5);c.rotate(sway+side*lift*.055)
      c.translate(2-side*2,5)
      line(side<0?'M-4 -5Q-5 -12 -9 -13.5':'M.4 -5Q.1 -12 3.7 -14.2',1.45)
      dot(x,y,1.8,1.8,v,K,1.03);dot(x-.55,y-.59,.66,.51,F)
      c.restore()
    }
    shape('M-3.1 -7.25C-13.05 -11 -15.36 7.37 -5 7.17Q-.25 8.23 1 -3Z',d)
    flat('M-10.72 1.54Q-11.18 -5.34 -5.4 -6.95L-2.3 -2.82L-8.5 2.7Z',v)
    line('M-10.09 -1.4Q-9.72 -3.3 -8.8 -4.15',.85,l)
    line('M-10 2.91L-7 -.52',.85)
    const face='M-7.12 1.03C-7.47 -4.94 -4.45 -8.67 1.53 -8.49C7.43 -8.9 10.6 -5.52 10.21 -.51C10.2 5.53 6.18 8.22 1.78 8.21Q-6.3 8.13 -7.12 1.03Z'
    shape(face,m)
    flat('M-6.68 -.16C-6.57 -5.09 -3.28 -8.26 2.36 -7.86Q10 -7.73 9.68 -.14Q9.8 6.05 3.01 6.21Q-3.42 6.23 -6.68 -.16Z',v)
    flat('M-6.4 -2Q-4 -9 3.1 -7.7L6.56 -4Z',l)
    headgear(hat,colors,flutter,uniform)
  }
  function headgear(i,[v,m,l,d],flutter,uniform){
    if(i===0){
      c.save();c.translate(-9,-7);c.rotate(flutter);c.translate(9,7)
      shape('M-8 -6.66Q-12.82 -6.16 -14.81 -7.48Q-16.7 -9.15 -18.3 -8.33Q-16.12 -11.7 -12.59 -10.16L-8 -9Z',uniform?m:hot,K,.94)
      shape('M-9 -6.68Q-11.86 -8.5 -14 -5.23L-16.42 -4.44Q-13.37 -3.03 -9.17 -5.12Z',uniform?d:'#d9243f',K,.85)
      c.restore()
      shape('M-10 -7.79C-8.1 -10.52 1 -10.45 6.52 -8.45L8.96 -5.2Q.28 -8.03 -9.91 -4.42Z',uniform?m:hot,K,.93)
      line('M-7.67 -8Q-3.35 -9.56 3.9 -8.41',.85,uniform?l:'#ff8963')
      dot(-9.33,-6.2,1.99,1.9,uniform?m:hot,K,.83);dot(-9.93,-6.83,.59,.6,gold)
    }else if(i===4){
      shape('M-7 -5C-16 -15 -5.1 -15.6 -4 -10C-6.71 -17.4 .28 -17.07 1.61 -11C2.45 -16.34 8.61 -13.82 6.1 -7.22L2.66 -6.28Z',m)
      flat('M-7 -6.38Q-13.63 -14.51 -6.49 -11.48Q-5.12 -10.26 -4.08 -6.85Z',v)
      flat('M-2.52 -7.23Q-6.16 -15.92 -.79 -13.09Q1 -10.95 1.67 -7Z',v)
      flat('M2.67 -7.6Q1.69 -14.26 5.64 -11.87Q6.72 -9.31 4.96 -7Z',v)
      line('M-2.8 -12.36Q-2.74 -13.19 -1.86 -12.7M-8.6 -10.38L-8.25 -10.7M3.51 -10.87L4.14 -11.28',.94,l)
    }else if(i===1){
      dot(-1,-9.52,7.55,4.72,uniform?m:'#297bdb',K)
      dot(-1,-14.4,2.33,2.33,F,K)
      dot(-.78,-7.6,8.13,1.86,uniform?l:'#72deff',K)
    }else if(i===2){
      for(const d of [-1,1])dot(-4+d*2.66,-10.69,2.62,4.56,l,K,1,.65*d)
    }else if(i===3){
      for(const d of [-1,1])dot(-3+d*3.44,-9.82,3.73,3.17,uniform?m:hot,K)
      dot(-3,-9,1.91,1.91,gold,K)
    }else if(i===5){
      line('M-9 -5.3Q-3 -9 7 -6',4,K);line('M-9 -5.3Q-3 -9 7 -6',2.45,F)
      dot(-1,-7.19,1.83,1.74,hot)
    }else if(i===6){
      shape('M-9 -6L-12 -15L-5 -12L-2 -18L2 -12L8 -16L6 -7Q-2 -8 -9 -6Z',gold)
      flat('M-10 -13L-6 -10L-2 -16L2 -11L6 -14L5 -10L-8 -9Z','#fff295')
      shape('M-9 -8Q-4 -10 6 -9L6 -6Q-3 -7 -9 -5Z','#e88126',K,.87)
      line('M-8 -7Q-3 -9 5 -8',1.13,gold)
      shape('M-5 -9L-2 -12L1 -9L-2 -6Z',v,K,.85)
      line('M-3 -9L-2 -10',.9,shine)
      for(const [x,y] of [[-12,-15],[-2,-18],[8,-16]])dot(x,y,1.24,1.24,'#ffec84',K,.74)
    }else if(i===7){
      shape('M-9 -7L-11 -17Q-4 -20 4 -18L5 -8Z','#282342')
      flat('M-9 -16L-7 -10H-4L-6 -17Z','#544b7e')
      line('M-8 -16L-7 -13',.78,'#b5c0f7')
      shape('M-9 -10Q-3 -13 5 -11V-8L-9 -7Z',v,K,.84)
      shape('M-13 -7Q-1 -11 9 -8L8 -6Q-2 -7 -12 -5Z','#40365e')
      line('M-11 -6.9Q-7 -8 -3 -8.1',.66,'#b5c0f7')
      dot(-6,-9,1.32,1.32,gold,K,.63)
    }else if(i===8){
      c.save();c.translate(-10,-9);c.rotate(flutter*.6)
      shape('M1 2Q-1 -2 -7 -8Q-1 -10 2 -5L1 -4L3 -4L4 2Z',uniform?l:hot,K,.88)
      line('M0 0L-4 -6',.76,F)
      c.restore()
      shape('M-10 -6L-14 -13L-7 -11Q-2 -20 4 -12L10 -14L7 -7Q-1 -9 -10 -6Z','#302545')
      line('M-12 -11L-7 -9Q-2 -18 4 -10L8 -12',1,gold)
      dot(-1.7,-11.8,2.65,2.55,F,K,.8)
      flat('M-3.5 -11L-3 -8.3L.2 -8.7V-11Z',F)
      for(const x of [-2.8,-.64])dot(x,-11.5,.73,.9,K)
    }
  }
  function expression(aim,panic,blink,charge,dx,dy,lit,wince,startle){
    for(const j of [1,0]){
      const x=j?6.84:-.64
      if(wince){
        line(j?'M9.5 -6L5 -3.1L9.61 -.98':'M-3.8 -6L1.6 -3.1L-3.7 -.9',1.62)
        continue
      }else if(blink){
        line(j?'M3.9 -3.68Q6 -1.4 9.6 -3.82':'M-4 -3.82Q-.22 -1.14 2.54 -3.79',1.42)
        continue
      }
      if(startle){
        // The eyes spring apart a beat after the rest of the face.
        c.save()
        c.translate(x+(j?1.9:-1.5)*startle,-2.9-1.6*startle)
        c.scale(1+.24*startle,1+.23*startle)
        c.translate(-x,2.9)
      }
      const wide=panic ? .55:0
      dot(x,-2.9,(j?4.13:4.86)+wide,5.12+wide,'#e9d8e6',K,1.08,.05)
      dot(x+.02,-3.35,(j?3.56:4.28)+wide,4.15+wide,F)
      const px=x+dx*(1-startle)+(j?-.8:.8)*startle,py=-2.8+dy*(1-startle)
      dot(px,py,panic?1.12-.28*startle:1.74,panic?1.5-.52*startle:2.49,K,null,1,.11)
      dot(px-.61,py-.91,panic ? .4:.68,panic ? .43:.75,shine)
      if(!aim||panic)line(j?'M4 -8.1Q6 -10.79 9.86 -8.71':'M-4.5 -8.42Q-2.02 -10.1 .03 -8.77',.87)
      if(startle)c.restore()
    }
    if(aim&&!panic&&!blink&&!wince){
      flat('M-6.63 -8.29Q-5.47 -9.88 -3.79 -9.23L3.74 -5.88Q7 -8.13 11.22 -8.99Q10.54 -7.59 8.85 -6.52L3.85 -3.59L-3.4 -7.18Z',K)
    }
    if(wince){
      shape('M-1.25 5.09Q-.96 2.1 2.14 2.77L5.83 2.59Q8 2.73 7 5.5Q3.73 4.59 -.55 5.92Z',F,K,.94)
      line('M.36 4.23L6.1 3.92M2.72 3L2.89 5',.51)
    }else if(panic){
      dot(3.41,4.62,2.45+startle,2.12+.76*startle,K)
      dot(3.49,5.51+.6*startle,1.49+.5*startle,.68,'#ff726a')
    }else if(charge>.7){
      shape('M-.64 5.8Q-.56 3.09 2.7 3.61Q6.21 2.35 6.93 5.41L5.5 6Q2.23 5.41 -.64 5.8Z',F,K,.83)
      line('M.19 4.76L6.3 4.31M3.1 3.85V5.48',.43)
    }else if(aim){
      shape('M-.37 3.85Q3.49 4.16 6.77 3.33C5.38 7.15 1.62 7.58 -.37 3.85Z',K,K,.65)
      flat('M.73 4.14Q3.81 4.49 5.94 3.88L5.04 4.61Q2.21 5.76 .73 4.14Z',F)
      flat('M2.1 5.98Q3.4 4.85 4.9 5.47Q3.48 6.73 2.1 5.98Z','#ff726a')
    }else line('M.09 4.04Q3.61 6.11 6.58 3.62M-.68 4.95L.82 3.62',.82)
    line('M-4.72 3.72L-4.31 2.78M-3.16 4.01L-2.73 3.04',.68,lit)
  }
  function facewear(face,[,,l]){
    if(face===1){
      line('M-9 -5L12 -6',1.6)
      shape('M-6 -5L2 -5Q3 2 -2 1Q-6 1 -6 -5ZM4 -5.3L12 -5.7Q12 1 8 .7Q4 1 4 -5.3Z','#262341')
      flat('M-5 -4.6H1L-4 -1ZM5 -4.8L11 -5L6 -1Z','#76dfff')
      line('M-4 -3.5L-3 -3.5M6 -3.7L7 -3.7',.72,shine)
      line('M2 -3L4 -3',1.6)
    }else if(face===2){
      line('M-9 -5L-5 -3M2 -3Q3.6 -5 5 -3',1.4)
      for(const x of [-1.2,7.2]){
        dot(x,-2.65,4.11,4.42,'#93f6ff50',K,1.36)
        c.save();c.translate(x,-2.65)
        line('M-2.4 -2L-.6 -3.1',.9,shine)
        line('M1.6 3L2.6 2',.61,gold)
        c.restore()
      }
    }else if(face===3){
      shape('M3 3Q-1 -.2 -3 3Q-5 6 -7 2C-7 8 -1 7 3 4.3C8 8.5 13 6 13 2Q11 5 9 3Q6 0 3 3Z','#482434',K,.95)
      line('M-3 4Q-1 2 0 3M6 3L8 4',.73,'#996052')
      dot(3,.92,2.39,1.86,'#ff9d68',K,.8)
      dot(2.2,.34,.75,.4,F)
    }else if(face===4){
      // Even-odd eye holes keep the animating pupils visible underneath.
      const band='M-10 -5L-8 -8L-2 -6L3 -4L12 -8L11 -1L8 1L3 .1L-2 2L-6 -1L-10 -2Z'+
        'M-4.8 -5Q-1 -4.8 2 -2Q-3.5 2.6 -4.8 -5ZM4.6 -2L10 -5Q10 1.9 4.6 -2Z'
      if(!paths.has(band))paths.set(band,new Path2D(band))
      c.fillStyle='#2e2958';c.fill(paths.get(band),'evenodd')
      line('M-9 -5L-8 -8L3 -4L12 -8L11 -1L8 1L3 .1L-2 2L-6 -1L-10 -2Z',1)
      line('M-8 -6L-3 -4.9M8 -5L11 -6.5',.86,l)
    }
  }
  // Outfits follow the body's squash and spin. Put capes, tanks and
  // backpacks behind the head and attach collars to its lower edge.
  function outfitBack(suit,[v,m,l,d],flutter){
    if(suit===1){
      shape('M-6 1L-14 8L-10 7L-9 10L-4 7L3 9L8 5L6 1Z','#31304c')
      line('M-11 7L-6 5',.78,'#747695')
    }else if(suit===2){
      c.save();c.translate(-6,1);c.rotate(flutter);c.translate(6,-1)
      shape('M-5 1C-10 -3 -14 5 -19 .5Q-17 5 -18 8Q-16 6 -12 8Q-9 10 -4 6Z',d)
      flat('M-6 1C-10 -1 -14 5 -18 2Q-15 6 -11 5L-5 4Z',v)
      line('M-16 3Q-14 4 -11 3',.71,l)
      c.restore()
    }else if(suit===3){
      shape('M-15 -1Q-16 -6 -12 -6H-9V6H-13Q-15 6 -15 -1Z',gold)
      line('M-14 -2L-13 3',.9,'#fff496')
      line('M-15 1L-8 .2',1.45)
      line('M-13 -6V-8L-9 -8',2.7)
      line('M-13 -6V-8L-9 -8',1.1,'#a4e5ed')
    }else if(suit===4){
      shape('M-16 4V-5L-12 -8L-8 -7L-7 6H-14Z','#8279af')
      flat('M-15 -4L-13 -6V4L-15 3Z',F)
      line('M-15 2H-10',1.25,v)
      dot(0,-1,12.45,10.25,'#88cee5',K,1.2)
      dot(0,-1,11.68,9.52,'#c1f3ff',F,1.23)
    }
  }
  function outfitFront(suit,[v,m,l,d]){
    if(suit===1){
      shape('M-8 2L-3 5L1 8L7 5L6 8Q0 11 -6 7Z','#30314a',K,.88)
      flat('M-6 4L1 7L6 5L1 9Z',F)
      shape('M0 7L-3 5L-3 9L0 8L3 9L3 5Z',hot,K,.78)
      dot(.1,7,.88,.88,gold,K,.52)
    }else if(suit===2){
      shape('M-9 2Q-1 8 8 5Q4 10 -3 8L-9 6Z',m,K,.86)
      line('M-7 4L-3 6',.89,l)
      shape('M-4 5L-1 4L2 6L-1 10Z',gold,K,.79)
      line('M-2 6L-1 7',.8,F)
    }else if(suit===3){
      const tube='M-13 -2C-14 8 -6 10 1 6'
      line(tube,3,K);line(tube,1.41,'#69bada')
      dot(2,5.5,2.88,2.61,'#346683',K,.86)
      dot(2,5.5,1.56,1.44,gold,K,.65)
      line('M1 5.5L3 5.5',.66,K)
      line('M-9 6L-8 5M-6 7L-5.8 6M-3 7V6',.67,F)
    }else if(suit===4){
      shape('M-9 4Q-1 10 9 4L7 8Q1 11 -7 8Z',F,K,.94)
      dot(-10,-1,3.18,4.68,F,K,1)
      dot(-10.22,-1,1.88,2.98,m,K,.82)
      line('M-10 -2.5L-10.5 -1.3',.66,l)
      line('M-4 7L-2 7.8',1.38,v)
      line('M3 8L4 7.7',1.38,'#41b7ef')
    }
  }
  function hand(x,y,[v,m,l]){
    c.save();c.translate(x+7,y-4)
    shape('M-10.18 5.45Q-11.72 2.14 -8.1 1.11Q-6.67 .06 -5.36 1.36Q-3.05 2.42 -4.33 4.36Q-5.12 8.18 -9.04 6.41Z',m,K,.97)
    flat('M-9.85 4.06Q-9.77 1.55 -6.89 1.41Q-4.63 1.13 -4.57 3.52Q-6.19 5.9 -9.85 4.06Z',v)
    line('M-8.89 2.85L-7.66 2.05',.81,l)
    c.restore()
  }
  // Each planted boot travels back seven art units over one 14px footstep.
  // Recover the other foot in an arc. Pausing or hitting a wall stops the cycle.
  const shoes=[
    ['#a54133','#ff8934',gold],['#27233d','#675f7b',F],['#d63533','#ff7443',gold],
    ['#215688','#60cddd',gold],['#a5a7bd',shine,'#787394']
  ]
  function boots(p,walking,stride,rolling,kick,shadow){
    const [base,light,sole]=shoes[p.look?.suit||0]
    for(const side of [-1,1]){
      let x=side*5.1-.2,y=0,tilt=0
      if(rolling){
        x=side*(6+kick);y=-side*kick;tilt=side*.48
      }else if(walking){
        const phase=(stride+(side<0?1:0))%2
        const lift=phase>1?sin((phase-1)*PI):0
        x=side*3.1+7*(Math.abs(1-phase)-.5)
        y=-3.7*lift;tilt=lift*.53*sin(phase*PI*2)
      }else if(!p.ground){
        const up=p.jumpKind==='up'
        x+=side*(up ? .7:2.7)
        y=up?-1.5:side*.85-.5
        tilt=side*-.43
      }
      // Keep the ankles connected when the body spins or the legs extend.
      if(!p.ground||walking){
        joint(4*side,3,x,y+7,3.8,K)
        joint(4*side,3,x,y+7,2,shadow)
      }
      c.save();c.translate(x,y+8);c.rotate(tilt);c.translate(0,-8)
      shape('M-3.12 5H1L2 6.55C5.33 6.48 5.26 9.52 4.01 9.81Q-.15 10.65 -3.5 9.94Q-4.23 8.57 -3.12 5Z',base)
      flat('M.86 7.21Q3.89 6.38 4.01 8.58L.09 8.79Z',light)
      line('M-3.25 9.3Q1.9 9.59 4.01 9.16',.75,sole)
      c.restore()
    }
  }
  // The boots stay planted. Compress into the ground, spring slightly past
  // standing height, then settle. Nothing here gates the next input.
  function landingPose({weight,age}){
    const f=age/(.15+.24*weight)
    if(f>=1)return 0
    if(f<.14)return weight*(.65+.35*sin(f/.14*PI/2))
    if(f<.57)return weight*(1+cos((f-.14)/.43*PI))*.5
    return -.23*weight*sin((f-.57)/.43*PI)**2
  }
  // Pin the puffs to the point of contact so running feet can leave them behind.
  function landingDust({x,y,weight,age,snow,fall}){
    const f=age/(.18+.28*weight)
    if(f>=1)return
    const rim=snow?'#4884bd':'#90503a',light=snow?'#f5ffff':'#ffedb3'
    const travel=1-(1-f)**2
    for(const side of [-1,1]){
      c.save();c.translate(x,y);c.scale(side,1)
      if(fall&&f<.33){
        c.save();c.translate(8,0);c.scale(1+f,1-2.8*f)
        shape('M0 0L4 -9L6 -3L15 -6L11 -2L19 -1L9 1Z','#fff4a2','#ff742f',.86)
        c.restore()
      }
      c.globalAlpha=1-f*f
      const size=(.26+.74*weight)*(.48+.76*sin(PI*Math.sqrt(f)))*(1-.5*f)
      c.translate(7+(7+13*weight)*travel,-1-(3+5*weight)*f)
      c.scale(size,size)
      shape('M-7 1Q-6 -2 -3 -2Q-3 -5 0 -5Q3 -5 3 -2C8 -3 8 2 4 2H-5Z',
        snow?'#9adffc':'#efac58',rim,.7)
      flat('M-4 0Q-3 -2 -2 -1Q-2 -5 1 -4Q3 -3 2 -2Q5 -2 5 0Z',light)
      dot(4+5*f,-4-6*f,1.25,1.2,light,rim,.53)
      if(weight>.6)dot(-4+2*f,-7-8*f,1,1,light,rim,.59)
      c.restore()
    }
  }
  // Keep the mark on the surface as the actor bounces away.
  night.impactMark=function({x,y,nx,ny,age,weight,surface,heavy}){
    const f=age/(.095+.14*weight)
    if(f>=1||weight<.18)return
    c.save()
    c.translate(x,y);c.rotate(Math.atan2(nx,-ny))
    const size=.45+.65*weight
    for(const side of [-1,1]){
      c.save()
      c.scale(side,1);c.translate(7+10*f,0)
      c.scale(size*(1-f*f),size*(1-f))
      if(surface==='body')c.rotate(-.17)
      c.globalAlpha=1-f*f
      shape('M-4 0L7 -11L6 -5L19 -9L12 -2L22 0L7 2Z',gold,'#ae3832',.9)
      flat('M-3 0L5 -7L4 -3L15 -7L9 -1L16 0Z',shine)
      c.restore()
      if(heavy){
        c.save();c.translate(side*(18+9*f),-6-12*f)
        c.rotate(side*(.21+2*f))
        const r=(1-f*f)*sin(PI*Math.sqrt(f))
        c.scale(r,r)
        shape('M0 -5L1.5 -1.6L5 -1L2 1.2L3.1 5L0 2.8L-3.4 4.7L-2 1L-5 -1.7L-1.6 -1.7Z',
          '#ffed72','#8c372e',.8)
        c.restore()
      }
    }
    c.restore()
  }
  night.scuff=function({x,y,side,speed,snow,age}){
    const f=age/.24,size=(.4+.7*speed)*(1-f*f)
    const rim=snow?'#4884bd':'#90503a',light=snow?'#f5ffff':'#ffedb3'
    c.save()
    c.translate(x,y);c.scale(side,1);c.translate(4+9*speed*f,-1-4*f)
    c.scale(size,size);c.globalAlpha=1-f*f
    shape('M-6 1L2 -1Q1 -4 5 -3Q8 -9 11 -4Q16 -4 13 0L5 1Z',snow?'#9adffc':'#efac58',rim,.75)
    flat('M-5 0L4 -1Q3 -3 6 -2Q8 -7 10 -3Q13 -4 12 -2L7 -1Z',light)
    dot(12+7*f,-6-f*7,1.5,.91,light,rim,.6,.52)
    if(speed>.5)line('M-1 -3L6 -7M3 2L15 1',.97,light)
    c.restore()
  }
  // Apply squash in contact space, before the actor's tumble rotation.
  function compress({nx,ny,surface},amount){
    const angle=Math.atan2(ny,nx)
    // The wall probe is at the horizontal centre. Keep the compressed
    // silhouette on the visible side of the wall, and feet on the floor.
    const anchor=surface==='wall'?6:surface==='body'?-5:-9
    c.rotate(angle)
    c.translate(anchor*Math.max(0,amount),0)
    c.scale(1-amount,1+.59*amount)
    c.rotate(-angle)
  }
  const teamPalette=team=>palettes[night.teams.kits[team].swatch]
  const paletteFor=(i,team,look)=>team==null?palettes[look?.color?look.color-1:i]:teamPalette(team)
  // Detached accessories use the same paths and palette as the live cast.
  night.hatAt=(g,i,team,look)=>{
    const previous=c
    c=g;c.save();c.lineCap=c.lineJoin='round'
    c.translate(0,9)
    headgear(hatFor(i,look),paletteFor(i,team,look),0,team!=null)
    c.restore();c=previous
  }
  night.faceAt=(g,i,team,look)=>{
    const previous=c
    c=g;c.save();c.lineCap=c.lineJoin='round'
    c.translate(-3,look?.face===3?-3:3)
    facewear(look?.face,paletteFor(i,team,look))
    c.restore();c=previous
  }
  // The eliminated player keeps their face, headgear and team colour.
  // Draw in screen units so the spirit stays legible on the widest maps.
  night.ghostAt=function(g,x,y,seat,p,dir,t,reduced){
    const colors=paletteFor(seat,p.team,p.look),previous=c
    const bob=reduced?0:sin(t*4),wave=reduced?0:sin(t*6+.4)
    c=g;c.save();c.translate(x,y);c.scale(dir*.5,.5);c.translate(0,1.5*bob)
    c.lineCap=c.lineJoin='round'
    c.save();c.translate(0,7);c.rotate(-.1*wave)
    shape('M-10 -5Q-7 7 -19 4Q-14 12 -7 10C-3 8 -5 12 1 12Q2 7 7 10Q12 7 10 -4Z','#8cf9edce',K,1.8)
    flat('M-9 0Q-9 7 -15 6C-8 11 -5 4 0 9Q4 5 7 7L10 -1Z','#edfffa')
    c.restore()
    c.translate(0,-1.5)
    shape('M-13 -1C-12 -17 13 -17 13 -1Q14 11 0 11Q-14 11 -13 -1Z','#d8fff6e8',K,1.9)
    flat('M-11 -4Q-9 -11 1 -10L-5 -4Z',shine)
    shape('M-11 5C-4 9 5 9 10 6L10 10Q1 14 -11 10Z',colors[0],K,1.45)
    line('M-5 9.5L1 10',1.2,colors[2])
    for(const side of [-1,1]){
      c.save();c.translate(12*side,5+wave*side);c.scale(side,1)
      shape('M-2 1C1 -4 7 -4 5 0Q3 6 -2 4Z','#adfff0',K,1.6)
      line('M1 0L3 -1',1.1,shine)
      c.restore()
    }
    c.save();c.translate(0,-.5);c.scale(1.1,1.1)
    headgear(hatFor(seat,p.look),colors,.15*wave,p.team!=null)
    c.restore()
    c.translate(-2,1);c.scale(1.1,1)
    expression(false,false,!reduced&&(t+seat*.47)%3.23<.09,0,1,.8,'#ed759b',false,0)
    facewear(p.look?.face,colors)
    c.restore();c=previous
  }
  // Draw behind the whole cast so a jump over another player never paints
  // a badge on their face. Keep a minimum size in the full-map view.
  night.teamMarks=(players,scale)=>{
    const size=night.teams.markSize(scale)
    for(const p of players){
      if(!p.hp||p.team==null)continue
      night.teams.mark(ctx,p.team,p.x/2,p.y/2+8*size,size,teamPalette(p.team)[0])
    }
  }
  // Reuse the character's actual headgear and shading in both lobby lists.
  const portraits=new Map()
  night.portrait=(i,team,look)=>{
    const hat=hatFor(i,look),suit=look?.suit||0
    const key=[i,team,hat,look?.color||0,look?.face||0,suit].join(',')
    if(portraits.has(key))return portraits.get(key)
    const palette=paletteFor(i,team,look),previous=c
    c=night.make(144,120)
    c.lineCap=c.lineJoin='round'
    const scale=suit?3.75:4
    c.translate(hat===0||hat===8||suit===2?84:75,suit?78:81);c.scale(scale,scale)
    outfitBack(suit,palette,0)
    head(hat,palette,.05*sin(i),0,.05,team!=null)
    expression(false,false,false,0,.6,-.1,palette[2],false,0)
    outfitFront(suit,palette)
    facewear(look?.face,palette)
    const src=c.canvas.toDataURL()
    c=previous
    if(portraits.size>=128)portraits.delete(portraits.keys().next().value)
    portraits.set(key,src)
    return src
  }
  c=ctx
  // Anchor on the face, using art units and seconds like the battlefield.
  night.modelAt=(g,x,y,scale,i,team,look,t=0,aim)=>{
    const previous=c
    c=g;c.save();c.lineCap=c.lineJoin='round'
    c.translate(x,y);c.scale(scale,scale)
    night.actor({x:0,y:20,dir:1,ground:true,team,look,distance:0,angle:aim?.angle},i,t+.25,
      {look:[.4,-.08],charge:0,recoil:0,active:!!aim,phase:'aim',item:aim?.item})
    c.restore();c=previous
  }
  night.actor=function(p,i,t,state){
    const {active,walking,running,alarm,hurt,pose,land,reduced,look,phase,item}=state
    const batting=active&&Tide.isSwing(item),stroke=batting?state.swing:null
    const timing=batting?Tide.weapons[item]:null
    const strike=timing?timing.contact/timing.duration:1
    const recoil=batting?0:state.recoil
    const power=stroke==null?state.charge:p.last
    const charge=strike?power*Math.max(0,1-(stroke??0)/strike):0
    const contact=pose?.contact,crush=pose?.squash||0
    const colors=paletteFor(i,p.team,p.look)
    const dir=active||hurt||pose?p.dir:Math.sign(look[0])||p.dir
    const aim=active&&phase==='aim'&&!walking&&p.ground&&!p.prep
    const armed=!running&&(item<2||item>=SHOTGUN)&&(aim||recoil>.1||stroke!=null)
    const touching=land&&p.ground&&!p.prep
    const wince=contact ? contact.age<.045+.06*contact.weight : touching&&land.fall&&land.age<.17
    const startle=contact?.heavy&&!wince&&contact.age<.354 ?
      sin(PI*clamp((contact.age-.104)/.25,0,1))**2 : 0
    const landed=touching&&!contact&&!reduced?landingPose(land):0
    const panic=alarm||hurt||!!contact||(!p.ground&&p.vy>320)||(touching&&land.fall&&land.age<.32&&!reduced)
    const rolling=pose&&!p.ground&&Math.abs(pose.spin)>3
    const skidding=pose&&p.ground&&p.knocked
    const kick=rolling?2.5*sin(2*pose.angle):0
    const stride=p.distance/14
    const swing=walking?cos(stride*PI):0
    const bounce=pose?0:walking?(running?2.3:1.5)*Math.abs(sin(stride*PI)):.36*sin(t*4+i)
    const crouch=p.prep?1-p.prep.left/p.prep.ticks:0
    const squash=pose?0:landed+crouch

    if(land&&!reduced)landingDust(land)
    c.save()
    c.translate(p.x/2,p.y/2-10)
    if(p.ground)dot(0,10,9.6,1.42,'#20152eba')
    c.save()
    if(crush)compress(contact,crush)
    if(pose){
      // Compress along the ground even when landing upside down.
      c.translate(0,landed*2)
      c.scale(1+landed*.16,1-landed*.23)
      c.rotate(pose.angle)
    }else if(p.flip)c.rotate(-p.flip*2*PI*clamp((p.vy+Tide.jumps.flip[1])/750,0,1))
    else if(!p.ground&&p.jumpKind==='forward')c.rotate(.23*p.dir)
    else if(!p.ground&&p.jumpKind==='hop')c.rotate(-.27*p.dir)
    else if(hurt&&!p.ground)c.rotate(p.vx<0?-.57:.57)
    else if(p.knocked&&p.ground)c.rotate(-.32*Math.sign(p.vx))
    c.scale(dir,1)

    if(armed&&item===Tide.KATANA)katana(stroke,state.contactAngle??0,colors,reduced)
    else if(armed&&batting)swingWeapon(p,item,power,stroke??0,strike,colors,reduced,stroke==null?null:state.contactAngle)
    else if(armed)equipment(p,item,aim,charge,recoil,colors)
    boots(p,walking,stride,rolling,kick,colors[1])
    const lean=running?2.4:walking?1:stroke!=null&&!reduced?1.7*sin(PI*stroke):0
    c.translate(recoil*(item===1?2:-3)-1.75*charge+lean,-bounce+2.8*squash+1.3*charge)
    c.scale(1+squash*.21,1-squash*.32)
    c.rotate(lean*.054)

    const brace=Math.max(0,landed)
    let reach=9+2.7*brace,height=4+1.5*brace,wave=0
    if(rolling){reach=12-kick;height=-2;wave=kick*2}
    else if(skidding){reach=10;height=5}
    else if(walking){reach=9+swing*(running?4:3);height=running?1:2;wave=swing*2}
    else if(panic&&!wince){reach=11;height=-5;wave=2.2*sin(t*26)}
    else if(!p.ground){reach=11;height=-1;wave=2}
    if(startle){reach+=(14-reach)*startle;height-=(7+height)*startle}
    if(!armed){
      joint(6,2,reach,height+wave,3.2,K)
      joint(6,2,reach,height+wave,1.4,colors[1])
      hand(reach,height+wave,colors)
    }

    const sway=.082*sin(t*5+i)-charge*.27-lean*.13-(rolling?pose.spin*dir*.032:0)
    const flutter=.12*sin(t*7)+lean*.09+charge*.16+.5*landed+crush
    outfitBack(p.look?.suit,colors,flutter)
    head(hatFor(i,p.look),colors,sway,landed*6+crush*12,flutter,p.team!=null)
    const blink=(pose&&landed>.52)||(!panic&&((t+.47*i)%3.23<.105||landed>.5))
    expression(aim,panic,blink,charge,clamp(look[0]*dir,-1,1)*1.65,clamp(look[1],-1,1)*1.24,colors[2],wince,startle)
    outfitFront(p.look?.suit,colors)
    facewear(p.look?.face,colors)

    if(!armed||!batting){
      const x=armed?-7-2*brace:2-reach,y=height-wave
      joint(-6,2,x,y,3.4,K)
      joint(-6,2,x,y,1.6,colors[1])
      hand(x,y,colors)
    }
    c.restore()
    if(alarm&&!hurt){
      c.translate(15*dir,-16)
      shape('M-2 -5H2L1 1H-1Z',gold)
      dot(0,4,1.5,1.5,gold,K,1)
    }
    c.restore()
  }
})()

