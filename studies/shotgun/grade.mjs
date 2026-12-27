import * as T from 'three'

// Work in display colour after Three's lighting. Clone the shared character
// paints so neither the field nor the other sketches inherit this treatment.
export function grade(scene,renderer){
  const materials=new Map()
  const resolution=renderer.getDrawingBufferSize(new T.Vector2())
  const frame={value:0}
  const filter=`
    #include <colorspace_fragment>
    vec2 uv=gl_FragCoord.xy/filmSize;
    vec3 rgb=gl_FragColor.rgb;
    float light=dot(rgb,vec3(0.26,0.62,0.12));
    vec3 printColor=mix(vec3(light),rgb,0.54);
    printColor=(printColor-0.4)*1.18+0.4;
    printColor*=vec3(0.843,1.045,0.855);
    printColor+=vec3(-0.019,0.031,0.008);
    printColor+=smoothstep(0.72,1.0,light)*vec3(0.128,0.018,0.121);
    vec2 radius=uv-0.5;
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy+filmFrame*0.43,vec2(0.06711,0.005837))));
    gl_FragColor.rgb=printColor*(1.0-0.82*dot(radius,radius))+(grain-0.5)*0.031;
  `
  scene.traverse(node=>{
    if(!node.isMesh)return
    const source=node.material
    if(!materials.has(source)){
      const copy=source.clone()
      copy.onBeforeCompile=shader=>{
        shader.uniforms.filmSize={value:resolution}
        shader.uniforms.filmFrame=frame
        shader.fragmentShader='uniform vec2 filmSize; uniform float filmFrame;\n'+
          shader.fragmentShader.replace('#include <colorspace_fragment>',filter)
      }
      materials.set(source,copy)
    }
    node.material=materials.get(source)
  })
  return t=>{frame.value=Math.round(30*t)}
}
