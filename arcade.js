import * as T from 'three'
import {relief} from './art/world/detail.js'

// All brass and stone parts of a bay share their pivot on the street centre.
export function orchidGallery(town,kit,solid,fire,scene,low){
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
  const stone=new T.MeshStandardMaterial({color:0x55403c,roughness:.48,metalness:.05,envMapIntensity:.29})
  const glow={value:1},wet={value:0}
  stone.onBeforeCompile=s=>{
    s.uniforms.mineral={value:relief()}
    s.uniforms.lampPower=glow
    s.uniforms.rainFilm=wet
    s.vertexShader='varying vec2 court;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n court=position.xz;')
    s.fragmentShader='varying vec2 court;uniform sampler2D mineral;uniform float lampPower,rainFilm;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 grid=court/vec2(1.26,.86);
       grid.x+=.5*mod(floor(grid.y),2.);
       vec2 cell=abs(fract(grid)-.5);
       float slab=1.-smoothstep(.475,.5,max(cell.x,cell.y));
       vec3 grain=texture2D(mineral,court*.44).rgb-.5;
       vec3 pits=texture2D(mineral,court*1.5+grain.gb*.07).rgb-.5;
       float skin=texture2D(mineral,court*.114).r;
       float film=smoothstep(.33,.68,skin+.22*rainFilm+.12*grain.g);
       float patina=fract(dot(floor(grid),vec2(.235,.637)));
       float endCap=abs(abs(court.y)-13.55);
       float edge=min(abs(abs(court.x)-3.86),endCap);
       float trim=1.-smoothstep(.013,.033,min(edge,abs(edge-.16)));
       vec2 inset=vec2(abs(court.x)-3.47,mod(court.y+.86,1.72)-.86);
       float filigree=abs(dot(abs(inset),vec2(1.,.58))-.235);
       trim=max(trim,1.-smoothstep(.012,.036,filigree));
       float border=smoothstep(3.98,4.09,abs(court.x));
       diffuseColor.rgb=mix(diffuseColor.rgb*(.56+.46*patina+.67*grain.r+.48*pits.g+.16*skin)*(.36+.64*slab)*(1.-border*.62),vec3(.65,.31,.075),trim);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(.54+.26*grain.g+.24*(1.-slab)-.18*trim-.17*film,.23,.87);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       float relief=.42*grain.g+.24*pits.r+.15*slab;
       vec3 gx=normalize(dFdx(-vViewPosition)),gy=normalize(dFdy(-vViewPosition));
       normal=normalize(normal-(.9-.4*film)*(gx*dFdx(relief)+gy*dFdy(relief)));`)
      .replace('#include <emissivemap_fragment>',`
       // Intersect the reflected view with the chandelier plane. The ribs
       // repeat every eight metres, so only the nearest image contributes.
       vec3 reflected=normalize(reflect(-vViewPosition,normal));
       vec3 ray=inverseTransformDirection(reflected,viewMatrix);
       vec2 imageAt=court+5.7*ray.xz/max(.08,ray.y)+grain.gb*.38;
       vec2 lamp=vec2(imageAt.x,mod(imageAt.y,8.)-4.);
       float falloff=(1.-smoothstep(12.,15.,abs(imageAt.y)))*smoothstep(.04,.36,ray.y);
       float shine=exp(-2.2*abs(length(lamp)-2.05))*falloff;
       vec2 eave=court+2.93*ray.xz/max(.07,ray.y);
       float edgeLamp=exp(-1.8*abs(abs(eave.x)-5.83)-.6*abs(mod(eave.y,8.)-4.));
       float streak=exp(-4.*abs(abs(court.x+.18*grain.x)-2.))*smoothstep(.1,.82,abs(ray.z));
       float glint=(.84*shine+.19*streak+1.04*edgeLamp)*(.42+.8*film)*max(.1,1.+2.7*pits.g);
       vec2 pool=vec2(court.x,mod(court.y,8.)-4.);
       float soft=.16*exp(-.13*dot(pool,pool))+.23*exp(-.15*dot(vec2(5.8-abs(pool.x),pool.y),vec2(5.8-abs(pool.x),pool.y)));
       totalEmissiveRadiance+=vec3(1.,.48,.14)*lampPower*(soft*.52+glint+.16*trim)*slab;
      `)
      // Filter direct skylight under the opal roof.
      .replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,(outgoingLight-totalEmissiveRadiance)*.55+totalEmissiveRadiance,1.-smoothstep(10.,14.,abs(court.y)));
       #include <opaque_fragment>`)
  }
  const path=new T.Mesh(new T.PlaneGeometry(9.8,28).rotateX(-Math.PI/2),stone)
  path.position.y=.026;path.receiveShadow=true;town.add(path)
  return t=>{
    wet.value=scene.userData.wetness||0
    glow.value=.83+(scene.userData.night||0)*.61+.035*Math.sin(6.2*t)
    for(const m of lamps)m.emissiveIntensity=glow.value*2.95
  }
}
