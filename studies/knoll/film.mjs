export function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}

// Develop at a fixed optical resolution. A little registration error,
// shutter drag and fresh emulsion noise on each exposure.
export function film(canvas,view){
  const frame=document.createElement('canvas')
  const w=frame.width=640,h=frame.height=480
  const g=frame.getContext('2d',{willReadFrequently:true}),out=canvas.getContext('2d')
  const vignette=new Float32Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const d=((x-w/2)/(w/2))**2+((y-h/2)/(h/2))**2
    vignette[y*w+x]=1-.09*d-.061*d*d
  }
  return (t,drag)=>{
    const n=Math.round(t*18),rand=random(414343+n*9311)
    g.fillStyle='#130f0d'
    g.fillRect(0,0,w,h)
    g.save()
    g.translate((rand()-.5)*2,(rand()-.5)*2.2)
    g.beginPath()
    g.roundRect(5,4,w-10,h-8,[16,12,19,12])
    g.clip()
    g.filter='blur(1.05px)'
    g.drawImage(view,0,0,w,h)
    g.globalAlpha=.28
    g.drawImage(view,drag,.6,w,h)
    g.restore()
    const photo=g.getImageData(0,0,w,h),p=photo.data
    const light=1.045+.04*Math.sin(t*4)+.05*(rand()-.5)
    for(let j=0,i=0;i<p.length;i+=4,j++){
      const r=p[i],b=p[i+6]??p[i+2],green=p[i+1]
      const l=.3*r+.52*green+.18*b
      const a=vignette[j]*light
      const grain=(rand()+rand()+rand()-1.5)*(9+Math.min(l,255-l)*.077)
      p[i]=((r*.89+l*.26)-17)*a+grain+8
      p[i+1]=((green*.88+l*.22)-13)*a+grain+7
      p[i+2]=((b*.79+l*.18)-10)*a+grain+11
    }
    g.putImageData(photo,0,0)
    for(let i=0;i<21;i++){
      g.fillStyle=rand()<.6?'#130e0861':'#fff4d64d'
      g.fillRect(rand()*w,rand()*h,.45+rand()**2*1.6,.7+rand()**3*1.8)
    }
    if(n>72&&n<78)g.fillRect(534+rand(),0,.48,h)
    out.imageSmoothingQuality='high'
    out.drawImage(frame,0,0,canvas.width,canvas.height)
  }
}
