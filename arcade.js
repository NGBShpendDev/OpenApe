import * as T from 'three'
import {relief} from './art/world/detail.js'

// All brass and stone parts of a bay share their pivot on the street centre.
export function orchardGallery(town,kit,solid,fire,scene,low){
  const ribs=[-12,-4,4,12],lamps=[]
  for(const [part,centres] of [['OrchidRib',ribs],['OrchidBay',[-8,0,8]]]){
    kit.getObjectByName(part).traverse(o=>{
      if(!o.isMesh)return
      const m=o.material.clone()
      if(m.name==='Opal')Object.assign(m,{transparent:true,opacity:.37,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
      if(m.name==='LanternGlass'){m.emissive.setHex(0xffa344);lamps.push(m)}
      const mesh=new T.InstancedMesh(o.geometry,m,centres.length)
      centres.forEach((z,i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,z)))
      mesh.name=part+' '+m.name
      mesh.castShadow=!low&&m.name==='Masonry'
      mesh.receiveShadow=m.name!=='Opal'
      town.add(mesh)
    })
  }
  for(const z of ribs){
    for(const s of [-1,1]){
      solid(s*6.94,z,.46,.46,5)
      fire(s*5.83,2.93,z,0xff9e38,3.6)
    }
    fire(0,5.72,z,0xffad55,5)
  }
  const stone=new T.MeshStandardMaterial({color:0x73615e,roughness:.48,metalness:.16})
  const glow={value:1}
  stone.onBeforeCompile=s=>{
    s.uniforms.mineral={value:relief()}
    s.uniforms.lampPower=glow
    s.vertexShader='varying vec2 court;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n court=position.xz;')
    s.fragmentShader='varying vec2 court;uniform sampler2D mineral;uniform float lampPower;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 grid=court/vec2(1.26,.86);
       grid.x+=.5*mod(floor(grid.y),2.);
       vec2 cell=abs(fract(grid)-.5);
       float slab=1.-smoothstep(.475,.5,max(cell.x,cell.y));
       vec3 grain=texture2D(mineral,court*.44).rgb-.5;
       float patina=fract(dot(floor(grid),vec2(.235,.637)));
       float edge=abs(abs(court.x)-3.86);
       float trim=1.-smoothstep(.013,.033,min(edge,abs(edge-.16)));
       diffuseColor.rgb=mix(diffuseColor.rgb*(.74+.3*patina+.28*grain.r)*(.36+.64*slab),vec3(.74,.41,.13),trim);`)
      .replace('#include <roughnessmap_fragment>','roughnessFactor=clamp(.33+.13*grain.g+.32*(1.-slab)-.09*trim,.24,.68);')
      .replace('#include <emissivemap_fragment>',`
       // Intersect the reflected view with the chandelier plane. The ribs
       // repeat every eight metres, so only the nearest image contributes.
       vec3 reflected=normalize(reflect(-vViewPosition,normal));
       vec3 ray=inverseTransformDirection(reflected,viewMatrix);
       vec2 imageAt=court+5.7*ray.xz/max(.08,ray.y)+grain.gb*.38;
       vec2 lamp=vec2(imageAt.x,mod(imageAt.y,8.)-4.);
       float falloff=(1.-smoothstep(12.,15.,abs(imageAt.y)))*smoothstep(.04,.36,ray.y);
       float shine=exp(-1.6*abs(length(lamp)-1.69))*falloff;
       vec2 pool=vec2(court.x,mod(court.y,8.)-4.);
       float soft=.16*exp(-.13*dot(pool,pool))+.23*exp(-.15*dot(vec2(5.8-abs(pool.x),pool.y),vec2(5.8-abs(pool.x),pool.y)));
       totalEmissiveRadiance+=vec3(1.,.48,.14)*lampPower*(soft+.46*shine+.08*trim)*slab;
      `)
  }
  const path=new T.Mesh(new T.PlaneGeometry(9.8,28).rotateX(-Math.PI/2),stone)
  path.position.y=.026;path.receiveShadow=true;town.add(path)
  return t=>{
    glow.value=.83+(scene.userData.night||0)*.61+.035*Math.sin(6.2*t)
    for(const m of lamps)m.emissiveIntensity=glow.value*2.95
  }
}
