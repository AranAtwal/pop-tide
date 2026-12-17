// Night Shift draws at 800 x 450 with two simulation pixels per art pixel.
const { W, H, clamp, rng, items, colors, maps } = Tide
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
const night = (() => {
  const black='#120e21', cream='#fff5ca', sun='#ffdc57'
  const make=(w=800,h=450)=>{
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    const g=el.getContext('2d')
    g.imageSmoothingEnabled=false
    return g
  }
  const screen=make(), bg=make(), soil=make(), front=make(), sea=make(800,380)
  const R=Math.round, {sin,cos,PI}=Math
  let g=screen, random=rng(1)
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
    rect(0,y,800,end-y,grad)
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
  // Windborne motes and a pair of little salvage balloons above the horizon.
  function weather(t,wind){
    target(screen)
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
  function waves(t,y){
    g.drawImage(sea.canvas,0,R(y))
    for(let x=0;x<800;x+=2){
      const depth=R(1.3*sin(x*.14+t*3)+.76*cos(x*.49-t*5))
      rect(x,y+depth,2,5,'#06aac7')
      rect(x,y+depth,2,2,depth<0?'#e1ffff':'#81faf3')
      if(depth<0)rect(x,y+depth+3,2,1,'#4cefe9')
    }
    for(let i=0;i<56;i++){
      const x=(i*117+t*(3+i%3))%820-20
      rect(x,y+6+(i*47)%39+sin(t*4+i),3+4*sin(i+t)+4,1,i%4?'#95fbfd55':'#a9ffffaa')
      if(Math.sin(t*3+i)>.93)cross(x,y+6+i%7,'#cfffff')
    }
  }
  function rocks(){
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
  function ground(game){
    random=rng(game.s.seed+48)
    rocks()
    const {heights,mask}=game
    for(let x=0;x<800;x++){
      const y=heights[x*2]/2
      const r=2*sin(x*.43)+sin(x*.12)*2+random()*3
      const h=R(7+r*.76)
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
        fg.fillStyle='#c25d36';fg.fillRect(x,y,2,2)
      }
    }
    target(front);g.clearRect(0,0,800,450)
    for(let x=1;x<799;x++){
      const y=R(heights[2*x]*.5)
      if(y>392)continue
      const z=random()
      if(z<.74)line(x,y,x+R(random()*2),y-1-random()*3,pick(['#86bf19','#c6ed36','#e6fe63']))
      if(z>.95){
        for(let i=0;i<4;i++)line(x,y,x-4+random()*8,y-3-random()*6,pick(['#87c231','#4c8822','#c4e934']))
        line(x,y,x+2,y-8,'#538d29')
        cross(x+2,y-9,pick(['#fffad9','#ff7387','#ffde60']),1)
        rect(x+2,y-9,1,1,'#ff882a')
      }
    }
    for(let x of [46,143,351,462,705,754]){
      const y=R(heights[2*x]*.5)
      if(y>370||game.s.players.some(p=>Math.abs(p.x*.5-x)<30))continue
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
  const terrain=make(1600,900)
  function patch({x,y,rx,ry,fill}){
    // Repaint only the touched pixels. Craters leave a singed rim.
    const lo=Math.max(0,Math.floor(x-rx)-10),top=Math.max(0,Math.floor(y-ry)-10)
    const w=Math.min(W-lo,Math.ceil(2*rx)+22),h=Math.min(H-top,Math.ceil(2*ry)+22)
    if(w<=0||h<=0)return
    const img=terrain.getImageData(lo,top,w,h)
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
  return {screen,terrain,front,ground,patch,weather,waves,make,target,rect,disc,line,cross,poly,black,sun,cream}
})()
