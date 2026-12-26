import * as T from 'three'
import {load} from './scene.js'
import {weights} from './biomes.js'
const {sin,cos,min,max,PI}=Math
const {damp,smoothstep}=T.MathUtils
const v=()=>new T.Vector3()
// Work in bind coordinates so the markings stretch with the skin. Keep
// the original pigment, normal map and heraldic glass shader underneath.
function markings(m,pigment,energy){
 const decorate=m.onBeforeCompile,previous=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>previous+'-dragon-veins'
 m.onBeforeCompile=function(shader,renderer){
   decorate.call(this,shader,renderer)
   shader.uniforms.wyrmColor=pigment
   shader.uniforms.wyrmEnergy=energy
   shader.vertexShader='varying vec3 wyrmRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     wyrmRest=position;
   `)
   shader.fragmentShader='varying vec3 wyrmRest; uniform vec3 wyrmColor,wyrmEnergy;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float spanWyrm=abs(wyrmRest.x);
     float arcWyrm=wyrmRest.z+0.43*spanWyrm+0.23*wyrmRest.y;
     float rippleWyrm=sin(19.*arcWyrm+1.7*sin(9.*spanWyrm+wyrmRest.y*5.));
     float streams=smoothstep(.78,.99,rippleWyrm)*smoothstep(.26,1.35,spanWyrm);
     float edgeWyrm=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     float shimmerWyrm=.55+.45*sin(wyrmEnergy.z+arcWyrm*4.);
     totalEmissiveRadiance+=wyrmColor*(streams*shimmerWyrm*wyrmEnergy.x+edgeWyrm*wyrmEnergy.y);
   `)
 }
}

export function livingSkin({scene,model,root,b,element,house,fx,legs,reduced,floor}){
 const low=new URLSearchParams(location.search).get('low')==='1'
 const {tint,core,id}=element,ice=id==='ice',dark=id==='dark'
 const {d}=house,skins=[],pieces={},lines=[]
 const gem=new T.MeshStandardMaterial({color:core,emissive:tint,metalness:.35,roughness:.27})
 const lacquer=new T.MeshStandardMaterial({metalness:.54,roughness:.31})
 // The Blender plate sweep lays U around each lamella and V along it.
 lacquer.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 scaleUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nscaleUV=uv;')
   s.fragmentShader='varying vec2 scaleUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 facet=abs(fract(scaleUV*vec2(2.,1.)+.5)-.5);
     float border=abs(facet.x-.38);
     float band=abs(scaleUV.y-.56-.29*facet.x);
     float inlay=1.-smoothstep(.009,.027,min(border,band));
     float rhombus=abs(facet.x*.68+abs(scaleUV.y-.43)-.09);
     inlay=max(inlay,1.-smoothstep(.009,.021,rhombus));
     diffuseColor.rgb=mix(diffuseColor.rgb*(.36+.45*scaleUV.y),vec3(.98,.59,.21),inlay);
   `)
 }
 const canvas=new T.MeshStandardMaterial({roughness:.83})
 const braid=new T.MeshStandardMaterial({roughness:.55})
 const jewel=gem.clone()
 const shade=new T.Color(),baseline=new T.Color(tint)
 const pigment={value:gem.emissive},energy={value:v()}
 model.traverse(o=>{
   if(o.isSkinnedMesh&&['Petrol scales','Drake skin'].includes(o.material.name)){
     const m=o.material
     markings(m,pigment,energy)
     skins.push({m,c:m.color.clone(),e:m.emissive.clone(),gain:m.emissiveIntensity})
   }
 })
 let batch,halo,heat=0,level=0,until=0,cycle=0,track=0,ready=false
 const prints=[],dummy=new T.Object3D(),col=new T.Color(),a=v(),y=v().set(0,1,0)
 const count=low?10:24
 load('dragon/sanctum').then(source=>{
   const geometry=k=>source.getObjectByName(k).geometry
   function add(name,parent,m,x=0,z=0,key=name){
     const o=new T.Mesh(geometry(name),m)
     o.name='Wyrm '+key;o.position.set(x,0,z)
     parent.add(o);pieces[key]=o
     return o
   }
   for(const name of ['Sabres','Diadem'])add(name,b.Skull,gem,0,id==='cinder'?.08:.16)
   add('Ridge',b.Neck,gem,0,ice?.21:.24)
   add('Mantle',b.Neck,gem,0,.13)
   add('Barding',b.Rider,lacquer)
   add('Blanket',b.Rider,canvas)
   add('Pendulum',b.Neck,jewel)
   for(const s of [-1,1]){
     const key=s>0?'L':'R'
     const spur=add('Wingthorn',b['Carpus'+key],gem,0,0,key)
     spur.rotation.z=-s*.27
     lines.push({s,o:add('Braid',b.Rider,braid,.23*s,.09,'Rein'+key)})
   }
   batch=new T.InstancedMesh(geometry('Tracks'),new T.MeshBasicMaterial({transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide}),count)
   batch.name='Drake tracks';batch.frustumCulled=false;batch.count=0;scene.add(batch)
   halo=new T.InstancedMesh(geometry(ice?'Wingthorn':dark?'Mantle':'Ridge'),gem,low?6:12)
   halo.name='Ascendant crown';halo.frustumCulled=false;halo.visible=false;root.add(halo)
   ready=true
 }).catch(err=>console.warn('Dragon regalia unavailable',err))
 function dress(t,stage){
   if(!ready)return
   const k=d.kit
   const fork=k.horns===2||!k.horns&&(stage>=4||ice&&stage>=2)
   const crown=.33+.16*stage+.46*heat
   for(const key of ['Sabres','Diadem']){
     const o=pieces[key]
     o.visible=(stage>0||heat>.05||!!k.horns)&&(key==='Diadem')===fork
     o.scale.set(crown,crown*(dark?1.18:1),crown*(ice?1.29:1))
   }
   pieces.Ridge.visible=stage>=2||heat>.05
   pieces.Ridge.scale.setScalar(.45+.17*stage+.5*heat)
   pieces.Mantle.visible=stage>=3||!!k.markings||heat>.05
   pieces.Mantle.scale.setScalar(.86+.075*stage)
   for(const o of [pieces.L,pieces.R]){
     o.visible=stage>=4||heat>.05
     o.scale.setScalar(.27*stage+.8*heat)
   }
   pieces.Barding.visible=!!k.armor;pieces.Blanket.visible=!!k.saddle
   pieces.Pendulum.visible=!!k.ornament
   pieces.Pendulum.rotation.x=.17*sin(4*t)
   lacquer.color.set(k.armor===1?0xbc7546:0x81b2ce)
   canvas.color.set(k.saddle===1?0x702453:0xffbc4a)
   braid.color.set(k.reins===1?0x502518:0xfac462)
   jewel.color.set(k.ornament===1?0xfcb23a:0x59ffe2)
   jewel.emissive.copy(jewel.color)
   for(const {s,o} of lines){
     o.visible=!!k.reins
     if(!o.visible)continue
     b.Skull.localToWorld(a.set(.27*s,.14,-.065))
     b.Rider.worldToLocal(a).sub(o.position)
     o.scale.y=a.length();o.quaternion.setFromUnitVectors(y,a.normalize())
   }
   gem.emissive.set(k.markings===2?0x35ffe1:k.markings===1?0xffab29:tint)
   gem.color.set(k.markings===2?0x64a690:k.markings===1?0xb37c35:ice?0x89b3cc:dark?0x576458:0x984b21)
   energy.value.set(.021*stage+.075*k.markings+heat*.95,(stage===5?.19:.012*stage)+heat*.65,reduced()?0:t*(dark?-2:ice?1:2.6))
   gem.emissiveIntensity=.07+.05*stage+.055*sin(t*2.4)+heat*1.85
   shade.set(k.scales===1?0xb5deff:k.scales===2?0x6c6081:0xffffff)
   for(const {m,c,e,gain} of skins){
     m.color.copy(c).multiply(shade)
     m.emissive.copy(e).lerp(baseline,heat*.58)
     m.emissiveIntensity=gain+heat*.7
   }
   halo.visible=heat>.02&&level>0&&!reduced()
   if(halo.visible){
     for(let i=0;i<halo.count;i++){
       const u=i*2*PI/halo.count+(dark?-1:1)*t*(ice?.5:2)
       const r=(1.3+.8*heat)*(dark?1+.27*sin(6*t):1)
       dummy.position.set(r*cos(u),2.1+(ice?.38*sin(3*u):dark?.83*cos(u):1.1*sin(u+t)),r*sin(u))
       dummy.rotation.set(ice?0:1.1,-u,dark?u:.35*sin(u))
       dummy.scale.setScalar(heat*(.72+.17*level));dummy.updateMatrix()
       halo.setMatrixAt(i,dummy.matrix)
     }
     halo.instanceMatrix.needsUpdate=true
   }
 }
 function terrain(t,frame,air,skip){
   const pos=root.position,s=root.scale.x,w=scene.userData
   if(skip||!ready){if(batch)batch.count=0;prints.length=0;return}
   if(frame.thump&&pos.y-floor(pos.x,pos.z)<5*s){
     w.dragonGust={x:pos.x,z:pos.z,t,r:3*s+1}
     if(floor(pos.x,pos.z)<.035&&pos.y<1.6*s)fx.emit(a.copy(pos).setY(.08),0xaeecff,2*s,low?3:7)
   }
   for(const leg of legs){
     const planted=leg.locked&&leg.weight>.7&&air<.12
     if(planted&&!leg.planted&&frame.walk>.17&&t>track){
       const {x,z}=leg.target,h=floor(x,z)
       const snow=weights(x,z)[1]>.52||w.snow>.16,water=h<.035
       track=t+(low?.17:.075)
       if(!water||ice){
         if(prints.length===count)prints.shift()
         prints.push({x,z,h:max(.02,h)+.023,s,angle:root.rotation.y,t,
          pitch:Math.atan((floor(x,z+.13)-floor(x,z-.13))/.26),
          roll:Math.atan((floor(x+.13,z)-floor(x-.13,z))/.26),
          color:ice?0xaceeff:dark?0x402f52:snow?0x805743:0x361c15})
       }
       if(water||snow||w.wetness>.4||cycle++%4===0){
         a.set(x,max(.05,h),z)
         fx.emit(a,water||snow?(ice?core:dark?tint:0xffebce):tint,s*(water?.84:.42),low?2:5)
       }
     }
     leg.planted=planted
   }
   let n=0
   while(prints.length&&t-prints[0].t>4)prints.shift()
   for(const q of prints){
     dummy.position.set(q.x,q.h,q.z)
     dummy.rotation.set(-q.pitch,0,q.roll)
     dummy.rotateY(q.angle);dummy.rotateX(PI/2)
     dummy.scale.setScalar(q.s*(1-smoothstep(t-q.t,2.6,4)))
     dummy.updateMatrix();batch.setMatrixAt(n,dummy.matrix);batch.setColorAt(n++,col.set(q.color))
   }
   batch.count=n
   if(n)batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true
 }
 return {
   awaken(t,rank,rare){level=rare?4:rank;until=t+(rare?4.2:1.1+.45*rank)},
   reset(){until=heat=0;prints.length=0;delete scene.userData.dragonGust},
   update(dt,t,frame,air,skip,ritual){
     heat=damp(heat,t<until?1:ritual?min(.58,(t-ritual.start)*.9):0,7,dt)
     dress(t,house.stage());terrain(t,frame,air,skip||reduced())
   }
 }
}
