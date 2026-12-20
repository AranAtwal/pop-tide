// Pixel scenery and effects draw at 800 x 450. Characters use the full display canvas.
const { W, H, clamp, rng, items, colors, maps } = Tide
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
const night = (() => {
  const black='#120e21', cream='#fff5ca', sun='#ffdc57'
  const make=(w=800,h=450,options)=>{
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    const g=el.getContext('2d',options)
    g.imageSmoothingEnabled=false
    return g
  }
  const screen=make(), backdrop=make(), bg=make(), soil=make(), front=make(), sea=make(800,380)
  const R=Math.round, {sin,cos,PI}=Math
  let g=screen, random=rng(1), currentSky
  function resize(g,w,h){
    if(g.canvas.width===w&&g.canvas.height===h)return
    g.canvas.width=w;g.canvas.height=h
    g.imageSmoothingEnabled=false
  }
  const target=a=>g=a, pick=a=>a[Math.floor(random()*a.length)]
  function rect(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(R(x),R(y),R(w),R(h))
  }
  function line(x,y,u,v,color,width=1){
    const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1
    for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,width,width,color)
  }
  function disc(x,y,w,h,col){
    w=Math.max(0,R(w)); h=Math.max(0,R(h))
    for(let j=-h;j<=h;j++){
      const d=R(w*Math.sqrt(1-(j/(h+.3))**2))
      rect(x-d,y+j,2*d+1,1,col)
    }
  }
  function cross(x,y,col,n=2){
    rect(x-n,y,n*2+1,1,col);rect(x,y-n,1,n*2+1,col)
  }
  function poly(points,col){
    g.fillStyle=col;g.beginPath()
    for(let j=0;j<points.length;j+=2)g.lineTo(R(points[j]),R(points[j+1]))
    g.fill()
  }
  function gradient(y,end,...colors){
    const grad=g.createLinearGradient(0,y,0,end)
    colors.forEach((a,i)=>grad.addColorStop(i/(colors.length-1),a))
    rect(0,y,g.canvas.width,end-y,grad)
  }
  function cloud(x,y,size,side) {
    const p=side?['#f79e96','#ce7399','#8c5591','#5d4786']:['#ffce9b','#ffad95','#ed8795','#c87198']
    const parts=[]
    for(let i=0;i<22;i++){
      const dx=(random()-.5)*size*2.9
      const r=(.08+random()*.26)*size*(1.25-Math.abs(dx/size)*.53)
      parts.push([dx,y-random()*r*.75,r])
    }
    g.save();g.beginPath();g.rect(0,0,800,y);g.clip()
    for(let j=0;j<4;j++)for(const [u,v,r] of parts)
      disc(x+u+j*.04*size,v+[0,1.4,.08*size,.18*size][j],r,r*.71,p[j])
    g.restore()
    for(let i=0;i<13;i++)rect(x+(random()-.65)*size*3,y+random()*size*.13,random()*size*.74,1,p[1+i%3])
  }
  function ridge(base,scale,index){
    const shades=['#bf7097','#915e91','#59477c','#3a3668'],lights=['#e18a97','#b572a0','#7a5586','#574077']
    const col=shades[index]
    let y=0
    for(let x=0;x<800;x++){
      const a=x+index*234
      let h=base+scale*(21*sin(.023*a)+8*cos(.077*a)+7*sin(.14*a)+3*sin(.31*a)+random()*3)
      h=R(h)
      rect(x,h,1,365-h,col)
      if(h>y)rect(x,h,1,random()*8,lights[index])
      if(random()>.77){
        let r=1+random()*(index+1)*1.3
        for(let j=0;j<4;j++)rect(x-j,h-r*3+j*r,2*j+1,r+1,col)
      }
      y=h
    }
  }
  function mill(x,y,z){
    const dark='#564071',dusk='#825984',light='#dc8e92'
    for(let i=0;i<z;i++)rect(x-4-i*.09,y-z+i,9+i*.18,1,i%12===0?dusk:dark)
    for(let i=0;i<9;i++)rect(x-i,y-z-9+i,2*i+1,1,dark)
    for(let i=0;i<z-6;i+=16)rect(x-2,y-z+6+i,3,5,i%32?light:dusk)
    for(let a=.49;a<6.6;a+=PI/2){
      const w=cos(a),h=sin(a)
      for(let j=0;j<z*.64;j++){
        const r=j>z*.25?5:1
        line(x+w*j,y-z+h*j,x+w*j+h*r,y-z+h*j-w*r,j%4?dark:dusk)
      }
    }
    disc(x,y-z,3,3,dusk)
  }
  function skies(){
    target(bg)
    random=rng(819)
    gradient(0,292,'#19184a','#433680','#98549c','#f48989','#ffbd78','#ffdd8a')
    for(let i=0;i<330;i++){
      const x=random()*800,y=random()*170
      if(i%20)rect(x,y,1,1,pick(['#fff8ce88','#ffd8b975','#9ba5ef']))
      else cross(x,y,'#ffdebf',i%60?1:2)
    }
    const x=312,y=116
    const glow=g.createRadialGradient(x,y,37,x,y,153)
    glow.addColorStop(0,'#ffaf7099');glow.addColorStop(1,'#ff8caf00')
    rect(0,0,800,290,glow)
    disc(x,y,54,54,'#ffc08626');disc(x,y,48,48,'#ffdc9a45')
    disc(x,y,44,44,'#ffe698');disc(x,y-1,42,42,'#fff3bd')
    for(let i=0;i<21;i++) {
      const u=random()*66-33,v=random()*49-24
      disc(x+u,y+v,random()*6,random()*3,'#ffda9f55')
    }
    for(let j=0;j<43;j++){
      let w=12+random()*136
      rect(random()*850-60,80+random()*132,w,random()*2+1,'#ffddaf35')
    }
    for(const p of [[20,120,85,1],[180,117,19],[265,145,33],[395,135,23],[552,157,77,1],[655,98,44,1],[784,143,80,1],[99,183,78],[353,175,36],[655,194,75]])cloud(...p)
    ridge(213,1.65,0);ridge(233,1.22,1)
    ridge(257,1.13,2)
    mill(392,278,55);mill(197,274,36);mill(746,249,46)
    ridge(290,.86,3)
    gradient(308,450,'#b06a96','#483b77','#273367')
    for(let i=0;i<500;i++){
      const u=random()*800
      rect(u,308+random()*96,2+random()*28,1,Math.abs(u-310)<random()*95?'#ffbb9aab':'#c482af63')
    }
    target(sea)
    gradient(0,96,'#25c9d5','#126bb0','#1b3e83','#191c53')
    rect(0,96,800,284,'#191c53')
    for(let i=0;i<3200;i++){
      const x=random()*800,y=random()**2*380
      rect(x,y,2+random()*18,1+random()*(y<40?1:2),y<18?'#7bffff44':pick(['#1a285d44','#508aea26']))
    }
    target(screen)
  }
  function northernSky(){
    random=rng(148)
    gradient(0,310,'#101033','#272458','#484383','#ac6598','#fcab96')
    for(let i=0;i<610;i++){
      const x=random()*800,y=random()*205
      if(i%50)rect(x,y,1,1,pick(['#fffde7','#ffb6e3aa','#8cc8fd88']))
      else cross(x,y,'#fffde7',1)
    }
    // Curtains of narrow, translucent light over the fjord.
    for(let band=0;band<2;band++){
      const beam=g.createLinearGradient(0,-108,0,0)
      const col=band?'#60ffd8':'#8198ff'
      beam.addColorStop(0,col+'00');beam.addColorStop(.62,col+'59')
      beam.addColorStop(.95,col+'ae');beam.addColorStop(1,col+'00')
      for(let x=0;x<800;x++){
        const y=R(86+band*12+41*sin(x/110+.4+band)+10*cos(x/26+band)+8*sin(x/17))
        g.save();g.translate(x,y)
        g.globalAlpha=(.45+random()*.4)*(.66+.34*cos(x/142+band*2))
        rect(0,-108,1,110,beam);g.restore()
      }
    }
    const glow=g.createRadialGradient(568,105,22,568,105,94)
    glow.addColorStop(0,'#efcbff66');glow.addColorStop(1,'#ffe4ff00')
    rect(460,0,210,202,glow)
    disc(568,105,32,32,'#d2c9ff99');disc(568,105,29,29,'#fff1da')
    for(let i=0;i<19;i++){
      const a=random()*6.28,r=random()*22
      disc(568+cos(a)*r,105+sin(a)*r,random()*4,random()*2,'#f5c7db8a')
    }
    for(let i=0;i<46;i++)rect(random()*800-18,113+random()*97,16+random()*91,1+random()*2,'#fbd8ff36')
    for(let j=0;j<2;j++){
      for(let x=-60;x<880;x+=54+random()*60){
        const y=R(135+j*50+random()*65),w=48+random()*82
        const dark=j?'#423f77':'#7061a2',light=j?'#66619c':'#9785bd'
        poly([x-w,315,x,y,x+w,310],dark)
        poly([x-w,315,x,y,x-13,y+43,x-6,y+54],light)
        poly([x-w*.3,y+(315-y)*.3,x,y,x+w*.19,y+(310-y)*.19,
          x+3,y+14,x-8,y+22,x-5,y+14],j?'#9992c9':'#c6aed6')
      }
    }
    for(let j=0;j<2;j++)for(let x=0;x<800;x++){
      const y=R(270+j*24+sin(x/51+j)*12+sin(x/22)*5)
      const col=j?'#232859':'#343968'
      rect(x,y,1,330-y,col)
      if(random()<.47){
        const h=random()*18+3
        for(let k=1;k<=4;k++)rect(x-k+1,y-h+k*h/5,k*2-1,h/4,col)
      }
    }
    gradient(314,450,'#795e97','#3c3b77','#192952')
    for(let i=0;i<600;i++)rect(random()*800,314+random()*118,random()*25,1,'#eca9ef39')
  }
  // Static horizons are shared between lobby thumbnails and matches. The
  // active weather uses the requested map even while previewing another one.
  const skiesByMap=new Map()
  function skyFor(map){
    if(map<Tide.AURORA)return null
    if(!skiesByMap.has(map)){
      const sky=make()
      target(sky)
      random=rng(153+map)
      if(map===Tide.AURORA)northernSky()
      else if(map===Tide.CORAL)lagoon()
      else if(map===Tide.EMBER)volcano()
      else if(map===Tide.GROVE)forest()
      skiesByMap.set(map,{map,canvas:sky.canvas})
      target(screen)
    }
    return skiesByMap.get(map)
  }
  function palm(x,y,h,col){
    for(let j=0;j<h;j++)rect(x-7*sin(j/h*PI*.86),y-j,1+h/15,1,col)
    for(let j=-3;j<=3;j++){
      const length=h*(.35+.11*Math.abs(j))
      for(let k=0;k<length;k++){
        const u=k/length
        rect(x-2+j*k*.36,y-h-k*(1.4-.28*Math.abs(j))+u*k,2,2+3*u+random()*3,col)
      }
    }
  }
  function lagoon(){
    gradient(0,292,'#204381','#328ac1','#50d1db','#a7eee1','#ffdf9b')
    disc(263,118,100,100,'#ffefa425');disc(263,118,72,72,'#fffaa229')
    disc(263,118,47,47,'#ffffd7')
    for(let i=0;i<14;i++){
      const x=random()*840,y=85+random()*97
      const bank=Array.from({length:9},()=>[x+random()*105,5+random()**2*25])
      g.save();g.beginPath();g.rect(0,0,800,y);g.clip()
      for(let j=0;j<3;j++)for(const [a,r] of bank)
        disc(a,y+j*5,r*1.43,r,['#fff7d5','#abe7e6','#83dada'][j])
      g.restore()
      rect(x-25,y+3,random()*130,1,'#fff8b99a')
    }
    for(let j=0;j<2;j++){
      const col=j?'#267a87':'#58aaa9'
      for(let x=-23;x<866;x+=65+random()*105){
        const y=151+random()*88+j*41,w=14+random()*49
        for(let i=0;i<2;i++){
          const a=x+i*31,b=y+i*24
          poly([a-w*2,304,a-w*.7,b+22,a-w*.6,b,a+w*.5,b,a+w,b+33,a+w*1.5,304],col)
          poly([a-w*.6,b,a-w*.4,b,a-w*.8,b+83,a-w*.7,b+20],'#c8ffbb52')
          for(let k=0;k<10;k++)disc(a-w*.6+random()*w,b,random()*9+3,random()*8,col)
          if(j)palm(a,b,13+random()*24,col)
        }
      }
    }
    // Lighthouse above the far reef.
    const x=656
    poly([x-15,248,x-8,146,x+8,146,x+15,248],'#ffe1b4')
    for(let j=0;j<3;j++)rect(x-9-j,156+j*23,19+j*2,12,'#e5625c')
    rect(x+4,149,5,74,'#6a416758');rect(x-13,145,27,5,'#294466')
    rect(x-8,129,17,16,'#294466');rect(x-6,131,13,12,'#ffec8e')
    for(let i=0;i<11;i++)rect(x-i,119+i,1+2*i,1,'#c04b55')
    cross(x,117,'#fff6ce',2)
    for(let i=0;i<18;i++)disc(x+random()*97-49,261,28,18+random()*32,'#245c76')
    gradient(272,450,'#85e1bb','#37979a','#205682','#213f70')
    for(let i=0;i<740;i++){
      const u=random()*800
      rect(u,272+random()*112,random()*16,1,Math.abs(u-265)<random()*75?'#fff9bca8':'#bbffdf55')
    }
  }
  function volcano(){
    gradient(0,310,'#261b42','#6a2a52','#d54143','#ff8646','#ffdc83')
    for(let j=0;j<180;j++)rect(random()*800,random()*190,12+random()*70,1+random()*3,'#ffb25d1f')
    disc(589,111,45,45,'#ff8b4896');disc(589,111,38,38,'#ffbf5b')
    for(const [x,y,w] of [[629,146,260],[145,156,234],[349,113,248]]){
      const smoke=[]
      for(let j=0;j<38;j++){
        const r=6+j*(.47+random()),u=x+j*j/8+sin(j)*j*.72,v=y-4*j
        smoke.push([u,v,r])
      }
      for(let layer=0;layer<3;layer++)for(const [u,v,r] of smoke){
        disc(u,v-5-layer*r*.29,r*1.4,r*.95,['#e96645','#a63950','#602749'][layer])
      }
      poly([x-w,293,x-67,y+52,x-21,y,x+21,y,x+74,y+61,x+w,296],'#612444')
      poly([x-21,y,x-67,y+52,x-w,293,x-50,y+57,x-61,y+54],'#b7384c')
      for(let j=-2;j<=2;j++){
        let u=x+j*9
        for(let k=0;k<64+random()*41;k++){
          u+=j*.4+random()*3-1.5
          rect(u-3,y+k,6,1,'#db4144');rect(u,y+k,2,1,'#ff993b')
        }
      }
      disc(x,y,25,3,'#ffdb53')
      for(let j=0;j<46;j++)rect(x+random()*77-38,y-1-random()*44,2,3,pick(['#ffbd3a','#fff087','#ff6959']))
    }
    for(let i=0;i<2;i++)for(let x=-10;x<800;x+=random()*21+10){
      const y=223+random()*49+20*sin(x/31)+i*49
      rect(x,y,34,411-y,i?'#251630':'#401a3c')
      rect(x,y,5,340-y,i?'#542043':'#923343')
      rect(x,y,34,2,'#ef644596')
    }
    gradient(324,450,'#f35c38','#631d3f','#2f1334')
    for(let i=0;i<460;i++)rect(random()*800,325+random()*43,random()*29,1,'#ffb43755')
  }
  function forest(){
    gradient(0,350,'#121236','#452d8a','#a065b5','#71beb7','#479ba5')
    for(let i=0;i<440;i++){
      const x=random()*800,y=random()*226
      if(i%24)rect(x,y,1,1,'#fff4cdba')
      else cross(x,y,'#fff4cdcc',1)
    }
    disc(344,104,68,68,'#d3cdff18')
    for(let j=-43;j<=43;j++){
      const r=Math.sqrt(43*43-j*j)
      const bite=22-Math.sqrt(Math.max(0,42*42-(j+13)**2))
      const end=j<29?Math.min(r,bite):r
      if(end>-r)rect(344-r,j+104,end+r,1,'#fff3bc')
    }
    for(let j=0;j<3;j++){
      const col=['#635195','#393d76','#222758'][j]
      for(let x=-10;x<840;x+=85+random()*97){
        const y=125+65*j+random()*63,w=8+random()*18
        rect(x-w/2,y,w,390-y,col)
        for(let k=-2;k<=2;k++){
          const v=y+random()*25,a=x+k*26
          line(x,y+65,a,v,col,6)
          for(let b=0;b<4;b++){
            const u=a+random()*22
            disc(u,v,23,17,'#95e2d953')
            disc(u,v+4,23,17,col)
          }
          const h=random()*50
          line(a,v+8,a,v+h,col)
          if(k===1)disc(a,v+h,2,4,'#ffd065')
        }
      }
    }
    gradient(232,450,'#70fac700','#68e5d2af','#22235a')
    for(let j=0;j<150;j++){
      const x=random()*800,y=137+random()*211
      disc(x,y,4,4,'#7affa339');rect(x,y,2,2,'#f6ffd7')
    }
  }
  // Windborne motes and a pair of little salvage balloons above the horizon.
  function weather(t,wind,out=backdrop,sky=currentSky){
    target(out)
    if(sky){
      g.drawImage(sky.canvas,0,0)
      if(sky.map===Tide.CORAL){
        for(let i=0;i<8;i++){
          const x=(i*24+t*8+59)%847-20,y=81+sin(i*2)*12,h=2*sin(t*4+i)
          line(x,y,x-4,y-2+h,'#385478');line(x,y,x+4,y-2+h,'#385478')
        }
        return
      }
      if(sky.map!==Tide.AURORA){
        const ember=sky.map===Tide.EMBER
        for(let i=0;i<55;i++){
          const x=(i*179+t*wind*.15+8*sin(t+i)+1e6)%820-10
          const y=375-(i*73+t*(ember?23+i%23:4))%303
          rect(x,y,1+sin(i+2*t),ember?3:2,ember?'#ffac50ce':'#b9ff97')
        }
        return
      }
      for(let i=0;i<86;i++){
        const x=(i*137+t*wind*.18+5*sin(t+i)+1e6)%820-10
        const y=(i*61+t*(5+i%7))%450
        rect(x,y,i%7?1:2,1,'#e8ffffad')
      }
      return
    }
    g.drawImage(bg.canvas,0,0)
    for(let i=0;i<54;i++){
      const x=(i*113+Math.sign(wind)*t*(2+Math.abs(wind)*.11)*(1+i%5)+1e6)%810-5
      const y=59+i*347%280+sin(t*1.7+i)*7
      rect(x,y,2,1,i%2?'#fff9a6aa':'#fff6c77c')
    }
    const x=489+R(10*sin(t*.18)),y=88+R(2*sin(t*.83))
    // Patched envelope, ballast and tiny propeller.
    for(let d of [-1,1])line(x+17*d,y,x+6*d,y+18,'#412c5c')
    rect(x-33,y-6,9,13,'#492b5b');rect(x-34,y-6,6,3,'#cb6a72')
    disc(x,y,28,12,'#482e5e')
    disc(x+1,y-1,26,10,'#9e4663')
    disc(x+2,y-3,24,7,'#e9776c')
    disc(x+3,y-6,18,3,'#ffa866')
    for(let u of [-14,10]){
      for(let j=-10;j<=10;j++)rect(x+u+Math.sign(u)*(2-j*j/30),y+j,3,1,j>3?'#713754':'#f4b970')
    }
    rect(x-9,y+15,19,5,'#4a305a');rect(x-7,y+20,14,2,'#392951')
    for(let i=-5;i<7;i+=4)rect(x+i,y+16,2,2,'#ffcf75')
    rect(x-12,y+17,4,2,'#54305e')
    line(x-13,y+17+sin(28*t)*5,x-13,y+17-sin(28*t)*5,'#ffd092')
    if((t%2)<.5)cross(x+28,y,'#fff4b3',1)
    for(let j=0;j<5;j++){
      const a=120+j*10+R((t*4)%825)-100,b=73+R(sin(j*1.2)*9+cos(t+j))
      const h=R(2*sin(t*6+j))
      line(a,b,a-3,b+h,'#432653');line(a,b,a+3,b+h,'#432653')
    }
  }
  function waves(t,y,width=800){
    for(let x=0;x<width;x+=800)g.drawImage(sea.canvas,x,R(y))
    rect(0,y+380,width,600,'#191c53')
    for(let x=0;x<width;x+=2){
      const depth=R(1.3*sin(x*.14+t*3)+.76*cos(x*.49-t*5))
      rect(x,y+depth,2,5,'#06aac7')
      rect(x,y+depth,2,2,depth<0?'#e1ffff':'#81faf3')
      if(depth<0)rect(x,y+depth+3,2,1,'#4cefe9')
    }
    for(let i=0;i<56*width/800;i++){
      const x=(i*117+t*(3+i%3))%(width+20)-20
      rect(x,y+6+(i*47)%39+sin(t*4+i),3+4*sin(i+t)+4,1,i%4?'#95fbfd55':'#a9ffffaa')
      if(Math.sin(t*3+i)>.93)cross(x,y+6+i%7,'#cfffff')
    }
  }
  function rocks(soil){
    target(soil)
    gradient(0,450,'#883e35','#ac5232','#703239','#431f33')
    // Faceted rock beds interlocked at staggered depths.
    for(let row=0;row<34;row++) {
      let x=-40,y=row*15
      while(x<800){
        let w=9+R(random()**1.5*40),h=7+R(random()*10)
        const palette=pick([
          ['#492234','#75343a','#a64e35','#c76b41'],
          ['#3f2134','#5d2a35','#843a33','#a54a35'],
          ['#502034','#883b33','#b95631','#dd7642'],
          ['#3d1b32','#5b2732','#793134','#9c493a']])
        const v=y+R(6*sin(x/41)+random()*6)
        for(let j=0;j<h+4;j++){
          const d=Math.max(0,5-j,j-h)
          const u=R(x+d+sin(j*.3)*1.5),l=w-2*d
          if(l<2)continue
          rect(u,v+j,l,1,palette[j>h?0:j>h*.68?1:j<2?3:2])
          rect(u,v+j,1,1,palette[1])
          rect(u+l-3,v+j,3,1,palette[0])
        }
        if(w>21){
          line(x+6,v+3,x+w*.69,v+3,palette[3])
          line(x+w*.48,v+4,x+w*.37,v+h*.6,palette[1])
          line(x+w*.37,v+h*.6,x+w*.41,v+h,palette[1])
        }
        x+=w-1
      }
    }
    for(let j=0;j<12000;j++){
      const a=random()*800,b=random()*450
      rect(a,b,1+random()**4*4,1+random()**4*2,pick(['#39193366','#ff994b44','#4c223753']))
    }
    gradient(150,450,'#ed68220a','#60193641','#261530c4','#100c22ee')
    // Old copper ore and bright turquoise inclusions.
    for(let j=0;j<44;j++){
      let x=R(random()*800),y=R(239+random()*164)
      for(let k=0;k<4;k++){
        const r=R(random()*2)+1
        disc(x,y,r+1,r+1,'#331928');disc(x,y,r,r,j%4?'#ad573a':'#207074')
        rect(x-r+1,y-r,r,1,j%4?'#e99651':'#66ffe3')
        x+=R(random()*9);y+=R(random()*10-5)
      }
    }
  }
  function glacier(soil){
    target(soil)
    const {width,height}=g.canvas
    gradient(0,height,'#5fe8f6','#3999d8','#325da5','#26285d','#13112e')
    // Tall glassy facets breaking up into smaller, darker shards at depth.
    for(let row=0;row<10;row++){
      let x=-60
      while(x<width){
        const y=250+row*57+17*sin(x/73)+random()*26
        const w=18+random()*49,h=35+random()*103
        const tip=x+w*(random()-.22)
        poly([x,y,x+w,y-11,tip,y+h],pick(['#80faff49','#856be63d','#18174670','#2b297363']))
        poly([x,y,tip,y+h,x+w*.34,y+7],pick(['#9dfbff42','#1b155153','#8a97fe42']))
        if(random()<.43)line(x,y,tip,y+h,'#81d7fc55')
        x+=w*.87
      }
    }
    gradient(390,height,'#36186600','#25226b3b','#171840c9')
    for(let j=0;j<5300;j++){
      const a=random()*width,b=320+random()*(height-320)
      rect(a,b,1+random()**5*7,1+random()**5*3,pick(['#83ffff48','#26266355','#09144242']))
      if(j%101===0)cross(a,b,'#aafaffc0',2)
    }
  }
  const surfaces={
    [Tide.CORAL]:['#fff8ba','#ffdc7b','#f99e5c','#c0614b','#77334b'],
    [Tide.EMBER]:['#fff192','#ffb323','#ed502e','#9e2540','#521c39'],
    [Tide.GROVE]:['#d5ff9c','#57ebae','#0ca399','#216071','#232451'],
  }
  function bedrock(soil,map){
    target(soil)
    const {width,height}=g.canvas
    if(map===Tide.CORAL){
      gradient(0,height,'#ffbb72','#d9614c','#a5414c','#4d2544')
      // Warm sandstone strata with little shells embedded in the rock.
      for(let x=0;x<width;x++){
        for(let j=0;j<28;j++){
          const y=280+j*23+15*sin(x/73+j*.4)+5*cos(x/24)
          rect(x,y,1,9,'#5c1a3747')
          rect(x,y+9,1,3,'#ffc46344')
        }
      }
      for(let j=0;j<230;j++){
        const x=random()*width,y=345+random()*440
        disc(x,y,7,6,'#49203b80');disc(x,y-1,6,5,'#f5a46788')
        disc(x,y-1,3,3,'#66253f88');rect(x-3,y-1,4,2,'#fac8807e')
      }
    }else if(map===Tide.EMBER){
      gradient(0,height,'#502448','#371d3a','#1d122f')
      // Segmented basalt with glowing vertical seams.
      for(let x=-4;x<width;){
        const w=10+random()*23
        for(let y=254;y<height;){
          const h=39+random()*113
          rect(x,y,w-2,h-3,pick(['#53233a','#363051','#602947','#333052']))
          rect(x+2,y+2,3,h-6,'#db596433')
          rect(x+w-7,y,5,h,'#100e2c77')
          rect(x,y,w-2,3,'#f84a4066')
          if(random()<.29){
            rect(x-2,y,3,h,'#c0343c')
            rect(x-2,y+1,1,h*.84,'#ff9d3e')
          }
          y+=h
        }
        x+=w
      }
    }else{
      gradient(0,height,'#2e685b','#20525e','#232452','#18103a')
      for(let j=0;j<150;j++){
        const a=random()*width
        for(let y=276;y<height;y+=2){
          const x=a+14*sin(y/31+j)+y*.07-30
          rect(x,y,9,2,'#15113b80')
          rect(x+2,y,3,2,'#b870a84a')
        }
      }
      for(let j=0;j<390;j++){
        const x=random()*width,y=330+random()*440
        disc(x,y,6,5,'#4affc621');cross(x,y,'#70d4c1aa',2)
      }
    }
    for(let j=0;j<9000;j++)rect(random()*width,300+random()*480,1+random()**4*6,2,pick(['#20113066','#fff08129']))
    gradient(400,height,'#130e2900','#130e2936','#130e29ac')
  }
  function ground(game){
    currentSky=skyFor(game.s.map)
    paintGround(game,terrain,soil,front)
  }
  function paintGround(game,terrain,soil,front){
    const {width:W,height:H,sea}=Tide.dimensions(game.s.map)
    const ice=game.s.map===Tide.AURORA
    const map=game.s.map,rim=surfaces[map]
    resize(terrain,W,H);resize(soil,W/2,H/2);resize(front,W/2,H/2)
    random=rng(game.s.seed+48)
    if(rim)bedrock(soil,map)
    else if(ice)glacier(soil)
    else rocks(soil)
    const {heights,mask}=game
    for(let x=0;x<W/2;x++){
      const y=heights[x*2]/2
      const r=2*sin(x*.43)+sin(x*.12)*2+random()*3
      const h=R(7+r*.76)
      if(rim){
        for(let j=4;j>=0;j--)rect(x,y,1,2+j*(h*.5),rim[j])
        continue
      }
      if(ice){
        rect(x,y,1,h+26+random()*15,'#43bef931')
        rect(x,y,1,h+11+4*sin(x*.63),'#162460')
        rect(x,y,1,h+7+3*sin(x*.63),'#1a80bd')
        rect(x,y,1,h+4,'#4edff8')
        rect(x,y,1,h,'#b6f9ff')
        rect(x,y,1,h*.55,'#fffaed')
        continue
      }
      rect(x,y,1,h+13+random()*6,'#ff8d273d')
      rect(x,y,1,h+7,'#441d2f')
      rect(x,y,1,h+5,'#3c4229')
      rect(x,y,1,h+3,'#3e7d27')
      rect(x,y,1,h,'#77b827')
      rect(x,y,1,h*.55,'#bade30')
      rect(x,y,1,2,'#eff864')
      if(random()<.37)rect(x,y+h*.7,1,1+random()*3,'#72a92b')
      if(random()<.12)rect(x,y+h+8,1,random()*6,'#ffbb603d')
    }
    // Exact alpha at full resolution so even a narrow ledge stays solid.
    const fg=terrain, img=fg.createImageData(W,H)
    for(let i=0;i<mask.length;i++){
      if(!mask[i])continue
      let shade=0
      if(!mask[i+W*2]||!mask[i+2]||!mask[i-2])shade=240
      else if(!mask[i+W*8]||!mask[i+6]||!mask[i-6])shade=157
      if(!mask[i-W] && i>=W)shade=i/W>heights[i%W]+2?54:35
      img.data[i*4]=shade;img.data[i*4+3]=255
    }
    fg.putImageData(img,0,0)
    fg.globalCompositeOperation='source-in'
    fg.drawImage(soil.canvas,0,0,W,H)
    fg.globalCompositeOperation='source-over'
    for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
      const i=y*W+x
      if(!mask[i])continue
      let edge=img.data[4*i]
      if(edge>140){
        fg.fillStyle=edge>180?'#251327':'#30163083'
        fg.fillRect(x,y,2,2)
      }else if(y>heights[x]+8&&!mask[i-4*W]) {
        fg.fillStyle=rim?rim[1]:ice?'#67deff':'#c25d36';fg.fillRect(x,y,2,map===Tide.GROVE?4:2)
      }
    }
    target(front);g.clearRect(0,0,W/2,H/2)
    for(let x=1;x<W/2-1;x++){
      const y=R(heights[2*x]*.5)
      if(y>sea/2+5)continue
      const z=random()
      if(rim){
        if(map===Tide.GROVE&&z<.62){
          line(x,y,x-2,y-1-z*10,pick(rim.slice(0,3)))
          if(z>.57)disc(x-2,y-8,3,2,'#ff9bdf')
        }else if(map===Tide.EMBER&&z<.16){
          poly([x-2,y,x,y-z*45,x+3,y],'#401d38')
          rect(x-1,y-2,2,2,'#ff8a2c')
        }else if(map===Tide.CORAL&&z<.03){
          line(x,y,x-2,y-4,'#e44e56',2)
          line(x,y-1,x+2,y-7,'#ff8d6b',2)
          rect(x+2,y-7,2,2,'#fff5ce')
        }
        continue
      }
      if(ice){
        if(z<.28)rect(x-1,y-1,3,2,'#fffaed')
        if(z>.976){
          for(let j=-1;j<=1;j++){
            const v=y-5-random()*9
            poly([x-3,y,x+6*j,v,x+3,y],'#5be6ff')
            line(x,y,x+6*j,v,'#d3ffff')
          }
        }
        continue
      }
      if(z<.74)line(x,y,x+R(random()*2),y-1-random()*3,pick(['#86bf19','#c6ed36','#e6fe63']))
      if(z>.95){
        for(let i=0;i<4;i++)line(x,y,x-4+random()*8,y-3-random()*6,pick(['#87c231','#4c8822','#c4e934']))
        line(x,y,x+2,y-8,'#538d29')
        cross(x+2,y-9,pick(['#fffad9','#ff7387','#ffde60']),1)
        rect(x+2,y-9,1,1,'#ff882a')
      }
    }
    if(rim){target(screen);return}
    for(let x of ice?[105,280,525,737,909,1145,1314,1501]:[46,143,351,462,705,754]){
      const y=R(heights[2*x]*.5)
      if(y>sea/2-16||game.s.players.some(p=>Math.abs(p.x*.5-x)<30))continue
      if(ice){
        rect(x-1,y-27,4,27,'#221934');rect(x,y-25,1,23,'#fffcdd')
        poly([x+2,y-25,x+22,y-20,x+2,y-13],'#551f48')
        poly([x+2,y-25,x+18,y-20,x+2,y-16],'#ff6240')
        rect(x+2,y-25,3,9,'#ffbd46');cross(x,y-27,'#ffdd65')
        continue
      }
      for(let j of [0,1,2]){
        const u=x+j*9,v=R(heights[2*u]*.5),h=6+random()*7
        if(Math.abs(v-y)>11)break
        if(j)line(u-9,R(heights[2*(u-9)]*.5)-5,u,v-5,'#603036',2)
        rect(u-1,v-h,4,h,'#492638');rect(u,v-h,2,h,'#ac5935')
        rect(u,v-h,2,2,'#ffa457')
      }
    }
    target(screen)
  }
  // The lobby shares the terrain renderer but never draws into the live
  // battlefield, its crater mask or replay layers. Keep only the miniature.
  function islandPreview(map,seed){
    const saved=g,roll=random
    const {width,height,sea}=Tide.dimensions(map)
    const sky=skyFor(map)
    const land=make(width,height),decor=make(width/2,height/2),mini=make()
    paintGround({s:{map,seed,players:[]},...Tide.ground(map,seed)},land,make(width/2,height/2),decor)
    mini.drawImage(land.canvas,0,0,800,450)
    mini.drawImage(decor.canvas,0,0,800,450)
    target(saved);random=roll
    return {sky,land:mini.canvas,water:sea*450/height}
  }
  function drawPreview(out,scene,t){
    const saved=g
    weather(t,18,out,scene.sky)
    out.drawImage(scene.land,0,0)
    waves(t,scene.water)
    target(saved)
  }
  // Only the destructible layer needs pixel reads for successive impacts.
  const terrain=make(1600,900,{willReadFrequently:true})
  function patch({x,y,rx,ry,fill},sampleCut){
    // Repaint only the touched pixels. Craters leave a singed rim.
    const {width:W,height:H}=terrain.canvas
    const lo=Math.max(0,Math.floor(x-rx)-10),top=Math.max(0,Math.floor(y-ry)-10)
    const w=Math.min(W-lo,Math.ceil(2*rx)+22),h=Math.min(H-top,Math.ceil(2*ry)+22)
    if(w<=0||h<=0)return
    const img=terrain.getImageData(lo,top,w,h)
    // Share the existing readback before the crater erases its material.
    if(sampleCut)sampleCut(img,x-lo,y-top)
    const pix=new Uint32Array(img.data.buffer)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const dist=((lo+i-x)/rx)**2+((top+j-y)/ry)**2
      const idx=j*w+i
      if(dist<=1){
        pix[idx]=!fill?0:dist>.88?0xff291b2c:top+j<y-4?0xff42ebba:top+j<y+3?0xff2d9f6b:0xff3f623d
      }else if(!fill&&pix[idx]){
        if(dist<(1+3/rx)**2)pix[idx]=0xff3796fe
        else if(dist<(1+8/rx)**2)pix[idx]=0xff301735
      }
    }
    terrain.putImageData(img,lo,top)
    if(!fill){
      front.save();front.globalCompositeOperation='destination-out'
      front.beginPath();front.ellipse(x/2,y/2-3,rx/2+1,ry/2+6,0,0,PI*2);front.fill();front.restore()
    }
  }
  skies()
  return {screen,backdrop,terrain,front,ground,patch,weather,waves,islandPreview,drawPreview,make,resize,target,rect,disc,line,cross,poly,black,sun,cream}
})()
