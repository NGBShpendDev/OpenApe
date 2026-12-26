import {driftAt} from './wilds/regions.js'
import {marches} from './outlands.js'
import {radius} from './biomes.js'
import * as T from 'three'
import {finish} from './art/world/detail.js'
import {seaHeight,seaTrail,coasts,bearing} from './shoals.js'

// Stream an annulus of two-metre cells. The original island still has its
// finer grid. Distant patches release their GPU buffers as the player moves.
export function banks(parent,soil,kit,low,fronds,reeds,player,farIndices){
 const tiles=new Map(),span=96,reach=low?225:276
 const rock=finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.83}),1.4,.83)
 // Coastal trees and crystals are instanced decoration. Cut a soft sightline
 // from the camera to the player's shoulders without per-instance CPU tests.
 const decorate=rock.onBeforeCompile
 rock.customProgramCacheKey=()=>'coastal-cutaway'
 rock.onBeforeCompile=shader=>{
   decorate(shader)
   shader.uniforms.shorePlayer=player
   shader.fragmentShader='uniform vec3 shorePlayer;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     if(vViewPosition.z<18.0){
       vec3 shoulder=(viewMatrix*vec4(shorePlayer+vec3(0.,1.4,0.),1.)).xyz;
       float t=clamp(dot(-vViewPosition,shoulder)/max(dot(shoulder,shoulder),.001),0.,1.);
       float gap=length(vViewPosition+shoulder*t);
       float alpha=smoothstep(1.25,2.2,min(gap,length(vViewPosition)*.75));
       if(alpha<1. && alpha<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583)))))discard;
     }`)
 }
 // Coast, frost, coral, dune, moss, forge, shale and forest respectively.
 const soils=[[125,102,171],[167,217,251],[82,187,169],[228,154,72],
   [88,154,82],[120,59,46],[84,96,132],[130,165,70]]
 const strength=[145,241,0,0,190,239,196,63]
 const colors=[0xa3a2fb,0x88ccff,0x85eaff,0xffb864,0x72f6af,0xf68e43,0xc088ed,0xb4ef67]
 // Local reed clusters reuse the original marsh wind shader. Snap to
 // fixed patches so movement never causes the plants to reshuffle.
 const extent=low?5:7,tufts=new T.InstancedMesh(fronds,reeds,(2*extent+1)**2*18)
 tufts.visible=false;tufts.receiveShadow=true;parent.add(tufts)
 const sprig=new T.Object3D(),tint=new T.Color(),straw=new T.Color(0xffda9b)
 let lastX,lastZ
 function undergrowth(p){
   if(p.x*p.x+p.z*p.z<304**2){tufts.visible=false;lastX=null;return}
   const u=Math.floor(p.x/5),v=Math.floor(p.z/5)
   if(u===lastX&&v===lastZ)return
   lastX=u;lastZ=v;tufts.count=0
   for(let i=u-extent;i<=u+extent;i++)for(let j=v-extent;j<=v+extent;j++){
     let seed=Math.imul(i,387187)^Math.imul(j,916771)
     const roll=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
     for(let patch=0;patch<3;patch++){
       const a=5*(i+roll()),b=5*(j+roll())
       if(seaHeight(a,b)<-.06||seaTrail(a,b)>.5)continue
       const island=driftAt(a,b)
       if(island&&Math.abs(a-island.x)<4&&b-island.z>42)continue
       const shore=coasts[bearing(a,b)]
       if(Math.hypot(a-shore.camp[0],b-shore.camp[1])<21||Math.hypot(a-shore.portal[0],b-shore.portal[1])<8)continue
       tint.set(colors[driftAt(a,b)?.i??bearing(a,b)]).lerp(straw,.43)
       for(let n=0;n<6;n++){
         const x=a+roll()*2-1,z=b+roll()*2-1
         sprig.position.set(x,seaHeight(x,z)-.03,z)
         sprig.rotation.y=roll()*6.28
         const h=.27+roll()**2*.64
         sprig.scale.set(h*1.5,h,h*1.5);sprig.updateMatrix()
         tufts.setMatrixAt(tufts.count,sprig.matrix)
         tufts.setColorAt(tufts.count++,tint)
       }
     }
   }
   tufts.visible=tufts.count>0
   if(tufts.visible){
     tufts.instanceMatrix.needsUpdate=tufts.instanceColor.needsUpdate=true
     tufts.computeBoundingSphere()
   }
 }
 function tile(cx,cz){
   const g=new T.PlaneGeometry(span,span,48,48).rotateX(-Math.PI/2).translate(cx,0,cz)
   const earth=new Uint8Array(g.attributes.position.count*3)
   const a=g.attributes.position,road=new Float32Array(a.count),mix=new Uint8Array(a.count*4)
   for(let j=0;j<a.count;j++){
     const x=a.getX(j),z=a.getZ(j),i=driftAt(x,z)?.i??bearing(x,z)
     a.setY(j,seaHeight(x,z))
     road[j]=seaTrail(x,z)
     mix[j*4+coasts[i].element-1]=strength[i]
     earth.set(soils[i],3*j)
   }
   g.computeVertexNormals()
   g.setAttribute('road',new T.BufferAttribute(road,1))
   g.setAttribute('region',new T.BufferAttribute(mix,4,true))
   g.setAttribute('earthTint',new T.BufferAttribute(earth,3,true))
   // Preserve all perimeter vertices. Reuse attributes and switch only the
   // index list outside the walkable foreground.
   const distant=new T.BufferGeometry()
   for(const [key,attr] of Object.entries(g.attributes))distant.setAttribute(key,attr)
   distant.setIndex(farIndices)
   const o=new T.Mesh(g,soil)
   o.userData={near:g,distant}
   g.computeBoundingSphere();distant.boundingSphere=g.boundingSphere
   o.receiveShadow=true
   let seed=cx*97+cz*373+781
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
   const dummy=new T.Object3D()
   for(const type of ['Grove','Spar']){
     const count=type==='Grove'?28:39
     const batch=new T.InstancedMesh(kit.getObjectByName(type).geometry,rock,count)
     batch.receiveShadow=true;batch.count=0
     for(let j=0;j<count;j++){
       const x=cx+(random()-.5)*span,z=cz+(random()-.5)*span,y=seaHeight(x,z)
       if(y<.28||driftAt(x,z)||seaTrail(x,z)>.02)continue
       const i=bearing(x,z),d=coasts[i]
       if(marches[i].points.some(a=>(x-a.x)**2+(z-a.z)**2<(a.j?10:27)**2))continue
       if(Math.hypot(x-d.camp[0],z-d.camp[1])<25||[d.portal,d.survey,d.post,d.trial,d.den,d.spire].some(([a,b])=>Math.hypot(x-a,z-b)<12))continue
       const size=.55+random()**2*(type==='Grove'?1.7:4)
       dummy.position.set(x,y-.16,z)
       dummy.rotation.set(0,random()*6.28,(random()-.5)*.27)
       dummy.scale.setScalar(size);dummy.updateMatrix()
       batch.setMatrixAt(batch.count,dummy.matrix)
       batch.setColorAt(batch.count++,new T.Color(colors[i]).multiplyScalar(.62+random()*.56))
     }
     if(batch.count)o.add(batch)
   }
   parent.add(o)
   return o
 }
 function detail(o,d){
   o.visible=d<reach**2
   o.geometry=d<(low?124:159)**2?o.userData.near:o.userData.distant
   for(const batch of o.children){
     batch.visible=d<(low?145:192)**2
     batch.castShadow=d<107**2
   }
 }
 let x0=Infinity,z0=Infinity
 return p=>{
   undergrowth(p)
   if((x0-p.x)**2+(z0-p.z)**2<16**2)return
   x0=p.x;z0=p.z
   for(const [key,o] of tiles){
     const {x,z}=o.geometry.boundingSphere.center
     const d=(x-x0)**2+(z-z0)**2
     detail(o,d)
     if(d>(reach+48)**2){
       parent.remove(o);o.userData.near.dispose();o.userData.distant.dispose()
       for(const m of o.children)m.dispose()
       tiles.delete(key)
     }
   }
   if(Math.hypot(x0,z0)<278-reach)return
   // Bound tile selection by view distance, independent of world size.
   const ix=Math.floor(x0/span),iz=Math.floor(z0/span),count=Math.ceil(reach/span)
   for(let i=ix-count;i<=ix+count;i++)for(let j=iz-count;j<=iz+count;j++){
     const x=(i+.5)*span,z=(j+.5)*span,r=x*x+z*z,key=64*i+j
     if(r<278**2||r>(radius+span)**2||(x0-x)**2+(z0-z)**2>=reach**2||tiles.has(key))continue
     const o=tile(x,z)
     detail(o,(x0-x)**2+(z0-z)**2)
     tiles.set(key,o)
   }
 }
}
