import * as T from 'three'

// The distant scenery stays locked to the lens while the 3D hills and street pass.
export function backdrop(scene){
  const canvas=document.createElement('canvas')
  canvas.width=1920
  canvas.height=1080
  const g=canvas.getContext('2d')
  function wash(gradient,...colours){
    colours.forEach((c,i)=>gradient.addColorStop(i/(colours.length-1),c))
    return gradient
  }
  function rect(x,y,w,h,c){
    g.fillStyle=c
    g.fillRect(x,y,w,h)
  }
  rect(0,0,1920,1080,wash(g.createLinearGradient(0,0,0,720),
    '#1161dd','#089bfa','#45deff','#aeffff','#ffe7bb'))
  const sx=1496,sy=181
  rect(0,0,1920,720,wash(g.createRadialGradient(sx,sy,70,sx,sy,495),
    '#fffc93','#fffbb456','#fff8cc12','#fff9dd00'))
  g.beginPath()
  g.arc(sx,sy,92,0,Math.PI*2)
  g.fillStyle=wash(g.createLinearGradient(0,89,0,273),'#ffffe5','#fff48e','#ffca4c')
  g.fill()

  // Bright scalloped tops, cool undersides and a long windblown tail.
  const cloud=new Path2D('M-246 0Q-227 -18 -174 -17Q-168 -56 -120 -52C-119 -123 -29 -141 10 -82Q68 -89 77 -41Q117 -52 138 -21Q200 -22 246 0Z')
  function puff(x,y,k){
    g.save()
    g.translate(x,y)
    g.scale(k,Math.abs(k))
    g.fillStyle=wash(g.createLinearGradient(0,-114,0,0),'#fffde2','#fff6ea','#ffd8e6','#bceaff')
    g.fill(cloud)
    g.clip(cloud)
    g.translate(-10,20)
    g.fillStyle='#ffa6ca36'
    g.fill(cloud)
    g.restore()
  }
  puff(163,217,1.14)
  puff(468,261,-.39)
  puff(1736,309,-1.24)
  puff(1359,321,.47)
  puff(52,435,-1.5)
  puff(542,479,.93)
  puff(1225,481,-.81)
  puff(1879,445,1.22)

  // Distant blue roofline behind the sunlit hotel fronts.
  for(let i=0;i<30;i++){
    const x=i*67,y=531+Math.sin(6*i)*24+Math.cos(19*i)*31
    rect(x,y,73,245,'#82cee6')
    rect(x+10,y-13,28,17,'#82cee6')
    rect(x+42,y,25,245,'#76badc')
  }
  const paint=[['#ffc5b0','#c17bac'],['#91ecec','#5d91c5'],['#ffe1a5','#e99195']]
  function hotel(x,y,w,index){
    const [face,side]=paint[index%3]
    const front=w*.71
    rect(x,y,w,370,side)
    rect(x+w*.24,y-15,w*.45,16,face)
    rect(x,y,front,370,face)
    for(let j=0;j<8;j++){
      const top=y+11+29*j
      rect(x+7,top,front-14,14,'#517caa')
      rect(x+front+5,top,w-front-10,14,'#4967a1')
      rect(x+8,top+1,front-16,6,'#75c6de')
      rect(x-4,top-12,w+8,6,'#fff7d7')
    }
    // Stepped crown and vertical fins on alternate towers.
    if(index%2){
      rect(x+front*.66,y-32,14,327,side)
      rect(x+front*.66,y-32,8,327,'#fff4ce')
      rect(x+front*.66-7,y-24,5,319,'#fff4ce')
    }
  }
  for(const hotelSpec of [[184,432,142,1],[353,497,151,0],[526,528,105,2],
    [1261,537,115,1],[1400,485,160,2],[1613,418,145,3],[1765,457,186,1],
    [-32,390,159,2],[95,509,175,3],[1514,542,194,4]]){
    hotel(...hotelSpec)
  }
  rect(0,352,1920,452,wash(g.createLinearGradient(0,352,0,804),'#b1eeff14','#a1e7ff70','#8dddf9'))
  rect(0,802,1920,280,'#8dddf9')

  const frond=new Path2D('M0 0Q55 -70 174 -5L135 -12L139 -3L104 -17L109 -6L77 -18L81 -9Q42 -19 0 0')
  function palm(x,y,k){
    g.save()
    g.translate(x,y)
    g.scale(k,Math.abs(k))
    g.fillStyle='#245485'
    g.fill(new Path2D('M-130 545Q-135 174 0 -12Q-103 196 -85 545Z'))
    for(const angle of [-3.18,-2.39,-1.04,-.46,.13,.91,2.53]){
      g.save()
      g.rotate(angle)
      g.fill(frond)
      g.restore()
    }
    g.restore()
  }
  palm(108,316,.97)
  palm(263,448,.55)
  palm(1790,347,-1.13)
  const sky=new T.CanvasTexture(canvas)
  sky.colorSpace=T.SRGBColorSpace
  scene.background=sky
  return sky
}
