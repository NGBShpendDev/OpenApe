import * as T from 'three'
import {relief} from './detail.js'

// Linear vertex masks let chased edges, enamel and fireglass share a draw.
// Each instance uses the original Blender buffers, including animated sockets.
const houses=[
 [0xffad54,0xac3020,0xff490b],[0xdff6ff,0x23528a,0x48dcff],
 [0xffce6a,0x0e695b,0x39ffb6],[0xe7b97a,0x462575,0xbc59ff]
]
const standards=['Crucible','RimeStar','BellOrchid','NightSun']
export function regalia(kit){
 const surfaces=new Map()
 function surface(theme){
  if(surfaces.has(theme))return surfaces.get(theme)
  const [g,e,c]=houses[theme%4]
  const uniforms={alloy:{value:new T.Color(g)},enamel:{value:new T.Color(e)},fireglass:{value:new T.Color(c)},radiance:{value:1.6}}
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.57,roughness:.36})
  m.name='Champlevé'
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.uniforms.grainMap={value:relief()}
   shader.vertexShader='varying vec2 paintUV;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n paintUV=uv;')
   shader.fragmentShader='varying vec2 paintUV;uniform sampler2D grainMap;uniform vec3 alloy,enamel,fireglass;uniform float radiance;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
      vec3 mask=vColor.rgb;
      vec3 wear=texture2D(grainMap,paintUV*1.8).rgb-.5;
      float patina=clamp(.65*wear.g+.35*wear.r,-.4,.4);
      diffuseColor.rgb=(alloy*mask.r+enamel*mask.g)*(1.+patina*.72)+fireglass*mask.b;
    `)
    .replace('#include <metalnessmap_fragment>',`
      float metalnessFactor=.16+.49*mask.r;
      roughnessFactor+=.17*(1.-mask.r)-.14*mask.b-.33*patina;
    `)
    .replace('#include <emissivemap_fragment>',`
      float cutLight=.61+.5*pow(abs(dot(normal,normalize(vViewPosition))),3.);
      totalEmissiveRadiance=fireglass*mask.b*radiance*(cutLight+.4*wear.b)+mask.b*mask.b*vec3(.56,.41,.24);
    `)
  }
  const result={material:m,uniforms}
  surfaces.set(theme,result)
  return result
 }
 function mount(parent,name,theme,x=0,y=0,z=0,scale=1){
  const {material,uniforms}=surface(theme)
  const o=new T.Mesh(kit.getObjectByName(name).geometry,material)
  o.name=name
  o.position.set(x,y,z);o.scale.setScalar(scale)
  o.receiveShadow=true
  parent.add(o)
  return {o,uniforms}
 }
 function pair(parent,i,x,z,k,arena=false){
  const name=standards[i],data=surface(arena?i+4:i)
  const pair=new T.InstancedMesh(kit.getObjectByName(name).geometry,data.material,2)
  pair.name=name
  pair.receiveShadow=pair.castShadow=true
  const m=new T.Matrix4()
  for(const side of [-1,1])pair.setMatrixAt(side===1?1:0,m.makeRotationY(-side*.22).scale(new T.Vector3(k,k,k)).setPosition(side*x,0,z))
  parent.add(pair)
  return data.uniforms.radiance
 }
 return {mount,pair}
}

export const fitting={
 // Measurements from the individual bind meshes, relative to Skull in
 // Blender bone space (+Y toward the snout, +Z up). Leave both lids clear.
  fire:[0,.402,.305,.91,2.27],ice:[1,.294,.19,.64,2.18],
  dark:[3,.265,.196,.62,2.38],cinder:[0,.596,.43,1.14,2.08]
}
export function caparison(art,kind,skull,model){
 const [i,y,z,k,tilt]=fitting[kind]
 const crest=kind==='dark'?'Thorn':kind==='ice'?'Icicle':'Diadem'
 const {o,uniforms}=art.mount(skull,crest,i+8,0,y,z,k)
 if(kind==='dark'){
  uniforms.enamel.value.setHex(0x126953)
  uniforms.fireglass.value.setHex(0x27ffa2)
  uniforms.alloy.value.setHex(0xdbba87)
 }
 o.rotation.set(tilt,Math.PI,0)
 o.scale.z*=.75
 // Vary sheen with existing scale pigment, keeping eyes and membranes
 // on their own materials. Carry breath pressure into the inlaid glass.
 const pulse={value:0}
 model.traverse(part=>{
  if(!part.isSkinnedMesh||!['Drake skin','Petrol scales'].includes(part.material.name))return
  const m=part.material=part.material.clone()
  m.envMapIntensity=.62
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{breathPower:pulse,flameTint:uniforms.fireglass})
   s.fragmentShader='uniform float breathPower;uniform vec3 flameTint;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float glaze=smoothstep(.017,.32,dot(diffuseColor.rgb,vec3(.28,.58,.14)));
    float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    roughnessFactor=clamp(roughnessFactor+.044-.19*glaze-.095*grazing,.24,.84);
    totalEmissiveRadiance+=flameTint*grazing*(.044+.065*glaze+.32*breathPower);
   `)
  }
 })
 return (pressure,resting)=>{
  pulse.value=pressure
  uniforms.radiance.value=resting?.22:1.23+pressure*3.8
 }
}
