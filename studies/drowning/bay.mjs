// Night Shift's sunset, seen from just above the waterline.
import * as T from 'three'

export function bay(scene) {
  const sky = document.createElement('canvas')
  sky.width=2560
  sky.height=960
  const g=sky.getContext('2d')
  let seed=58
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  function fill(grad,stops) {
    for (const [f,color] of stops) grad.addColorStop(f,color)
    g.fillStyle=grad
    g.fillRect(0,0,sky.width,sky.height)
  }
  fill(g.createLinearGradient(0,0,0,960),[[0,'#100e48'],[.4,'#42148d'],[.66,'#ab2dab'],[.85,'#fd5286'],[1,'#ffbb54']])
  fill(g.createRadialGradient(1670,728,80,1670,728,580),[[0,'#ffb342'],[.46,'#ff5a4960'],[1,'#ff468800']])
  for(let i=0;i<270;i++){
    const x=random()*2560,y=random()*730,r=1+random()**8*6
    g.fillStyle='#ffdef4'
    g.beginPath()
    for(let k=0;k<8;k++) g.lineTo(x+Math.cos(k*Math.PI/4)*(k%2?.24:.72)*r,y+Math.sin(k*Math.PI/4)*(k%2?.24:1)*r)
    g.fill()
  }
  g.save()
  g.beginPath()
  g.arc(1670,731,183,0,7)
  g.clip()
  fill(g.createLinearGradient(0,550,0,915),[[0,'#ffffbc'],[.45,'#ffdb4f'],[1,'#ff6953']])
  g.restore()
  for(let i=0;i<7;i++){
    g.fillStyle='#ef4b76'
    g.fillRect(1485,731+25*i,370,2+2*i)
  }
  for(let j=0;j<2;j++){
    for(let x=0;x<2560;x+=26){
      const y=921+j*36-random()**2*92-18*Math.sin(x/110)
      g.fillStyle=j?'#41166a':'#9a2979'
      g.fillRect(x,y,38,970-y)
      for(let k=7;k<970-y;k+=11){
        g.fillStyle=random()<.6?'#ff8799':'#9854b5'
        if(random()<.58)g.fillRect(x+5,y+k,15,3)
      }
    }
  }
  for(const [x,s] of [[565,1.45],[765,.76],[925,.47],[1910,-.61],[2010,-1.13],[2220,-1.6]]){
    g.save()
    g.translate(x,966)
    g.scale(s,Math.abs(s))
    g.fillStyle='#23104f'
    g.beginPath()
    g.ellipse(0,0,160,39,0,0,7)
    g.fill()
    g.fill(new Path2D('M-14 0Q-24 -141 47 -232Q-7 -126 14 0Z'))
    g.translate(45,-227)
    for(let a=0;a<8;a++){
      g.rotate(.79)
      g.fill(new Path2D('M0 0Q50 -76 134 -12L97 -23L102 -14L74 -20L77 -14Q36 -21 0 0'))
    }
    g.restore()
  }
  const map=new T.CanvasTexture(sky)
  map.colorSpace=T.SRGBColorSpace
  const wall=new T.Mesh(new T.PlaneGeometry(56,21),new T.MeshBasicMaterial({map}))
  wall.position.set(0,10.48,-32)
  scene.add(wall)

  const uniforms={time:{value:0},left:{value:new T.Vector2()},right:{value:new T.Vector2()}}
  const water=new T.Mesh(new T.PlaneGeometry(110,100,154,142),new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      uniform float time;
      varying vec3 pos;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        pos.y+=.033*sin(pos.x*4.+time*3.+pos.z)*cos(pos.z*3.+time*2.);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      varying vec3 pos;
      uniform vec2 left,right;
      uniform float time;
      float waves(float d,float t){
        return smoothstep(.81,.99,cos(d*18.-t*6.))*exp(-1.65*d);
      }
      void main(){
        vec2 q=pos.xz;
        float t=time;
        float r=sin(6.*q.x+cos(6.*q.y+t*2.)+t*1.6)+sin(20.*q.y-t*3.+sin(4.*q.x+t));
        float f=sin(19.*q.x+30.*q.y+r*3.)*.15+r;
        float dist=length(cameraPosition-pos);
        float a=smoothstep(4.,15.,dist+.7*r);
        vec3 col=mix(vec3(.012,.39,.65),vec3(.03,.09,.48),a);
        col=mix(col,vec3(.56,.045,.48),smoothstep(13.,40.,dist+r*2.));
        float path=abs((q.x-cameraPosition.x)/(cameraPosition.z-q.y)-.22);
        col=mix(col,vec3(1.,.22,.25),.52*exp(-path*12.)*a);
        col+=vec3(.65,.88,.72)*smoothstep(1.67,2.08,f)*(.9-.74*a);
        col+=vec3(1.,.64,.17)*smoothstep(.35,1.22,f)*exp(-path*16.)*a;
        q+=.025*vec2(f,r);
        float d=length(q), l=length(q-left),h=length(q-right);
        float under=1.-smoothstep(2.65,3.15,t);
        float splash=exp(-pow(abs(d-(t-2.94)*2.6)*4.,2.))*smoothstep(2.94,3.15,t)*(1.-smoothstep(3.4,4.35,t));
        col*=1.-.68*max(under*exp(-1.4*d*d),exp(-3.6*min(l*l,h*h)));
        col+=vec3(.36,.87,.97)*(under*waves(d-.51,t)*smoothstep(.58,.81,d)+waves(l,t)+waves(h,t)+splash);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  water.rotation.x=-Math.PI/2
  scene.add(water)
  return (t,ducks)=>{
    uniforms.time.value=t
    for(const [i,duck] of ducks.entries()) uniforms[i?'right':'left'].value.set(duck.position.x,duck.position.z)
  }
}
