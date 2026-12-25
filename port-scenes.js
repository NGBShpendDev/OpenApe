import {surfaceLimit} from './biomes.js'
import * as T from 'three'
import {height} from './world.js'
import {coasts,coastAt} from './shoals.js'
import {ports,portState,registerIslanders} from './ports.js'
import {load,glow} from './scene.js'
import {wall} from './parkour.js'
import {finish} from './art/world/detail.js'
import {resident} from './island-actors.js'
import {fittings} from './island-fittings.js'
import {hallStone,buildHall} from './port-hall.js'

const low=new URLSearchParams(globalThis.location?.search).get('low')==='1'
const distance=(p,[x,z])=>Math.hypot(p.x-x,p.z-z)
const tinted=color=>finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.17,color}),1.18,.65)

// Landmarks are fetched on approach. A single promise per GLB shares decoded
// meshes and textures between the village, the cliff gate and the interior.
export function settlements({renderer,camera,scene,realm,world,p,save,hud,coast}){
 const registry=new Map(),neutral=tinted(0xffffff)
 let kit,hall,active,building,wanted,retryAt=0
 const models=new Map()
 let clothing
 function outfits(){
   return clothing??=load('islanders/regalia').catch(err=>{clothing=null;throw err})
 }
 let pendingBoss,compiled=false
 function warden(i){
   const name=coasts[i].form.toLowerCase()
   // scene.load caches source data. Each visit gets its own skeleton.
   if(pendingBoss?.name===name)return pendingBoss.ready
   const ready=load('islanders/'+name).then(root=>{
     const body=root.getObjectByName(name)
     renderer.initTexture(body.material.map)
     if(!compiled&&renderer.extensions.has('KHR_parallel_shader_compile')){
       compiled=true
       // Reuse this material on the source GLB to keep its shader program
       // warm between halls. Runtime tints use independent material clones.
       body.material.emissiveMap=body.material.map
       renderer.compileAsync(body,camera,scene).catch(console.warn)
     }
     return root
   }).catch(e=>{if(pendingBoss?.ready===ready)pendingBoss=null;throw e})
   pendingBoss={name,ready}
   return ready
 }
 function gear(name){
   const mesh=new T.Mesh(wardrobe.getObjectByName(name).geometry,neutral)
   mesh.receiveShadow=true;mesh.castShadow=!low
   return mesh
 }
 let wardrobe
 // Compile the two new interior materials during the walk to the first gate.
 // Keep one compiled variant alive between visits without keeping a hall open.
 let warmed=false
 function warmHall(){
   if(warmed||!kit||!models.has('idol')||!renderer?.extensions.has('KHR_parallel_shader_compile'))return
   warmed=true
   const sample=new T.Group(),{masonry,stone}=hallStone(ports[0])
   const wall=new T.InstancedMesh(kit.getObjectByName('Wall').geometry,masonry,1)
   sample.add(wall,landmark('idol'))
   renderer.compileAsync(sample,camera,scene).finally(()=>{wall.dispose();stone.dispose()})
 }
 function get(name){
   if(!registry.has(name))registry.set(name,load('ports/'+name).then(root=>{
     if(name!=='guilds'){
       const near=root.getObjectByName(name),far=root.children.find(o=>o!==near)
       near.material=finish(near.material.clone(),1.4,.36)
       if(near.material.map)near.material.map.anisotropy=low?2:4
       if(name==='idol'){
         near.material.emissiveMap=near.material.map
         near.material.emissive.setHex(0xaa9678)
       }
       models.set(name,{near,far})
     }
     return root
   }).catch(e=>{registry.delete(name);throw e}))
   return registry.get(name)
 }
 function site(port,part,[x,z],label,extra={}){
   const o={type:'story',kind:'port',port,part,x,z,label,ready:0,...extra}
   realm.sites.push(o);return o
 }
 const towns=ports.map(d=>{
   const shore=coasts[d.i],{at,side,i}=shore
   const actor=[
     site(i,'chief',d.chief,'Talk to '+d.npc+' · '+d.role),
     site(i,'trader',at(460,-side*5.6),'Trade with '+d.vendor),
     site(i,'scout',at(457,side*5),'Speak with '+d.scout)
   ]
   const [mode,a,b]=d.job
   const finds=['give','hunt'].includes(mode)?[]:d.spots.slice(0,mode==='find'?2:1).map((pos,j)=>
     site(i,'survey',pos,mode==='align'?'Inspect the prism':mode==='signal'?'Inspect the sounding post':'Inspect '+(j?b:a),{j}))
   site(i,'door',at(632,side*84),'Descend into '+d.name,{range:4.5})
   return {actor,finds}
 })
 registerIslanders(save,towns.map(t=>t.actor[0]))
 function place(parent,o,[x,z],angle=0,k=1,offset=0){
   o.position.set(x,height(x,z)+offset,z)
   o.rotation.y=angle;o.scale.setScalar(k);parent.add(o)
   return o
 }
 function model(name,m=neutral){
   const o=new T.Mesh(kit.getObjectByName(name).geometry,m)
   o.receiveShadow=true
   return o
 }
 function landmark(name){
   const {near,far}=models.get(name),o=near.clone()
   o.receiveShadow=true
   o.userData.detail=close=>{o.geometry=close?near.geometry:far.geometry}
   return o
 }
 async function build(d){
   const {i,gate}=d,{at,side}=coasts[i],town=towns[i],yaw=-i*Math.PI/4
   const kits=['conservatory','shipyard','shipyard','conservatory','conservatory','shipyard','shipyard','conservatory']
   const asset=kits[i],persons=fittings.cast[i]
   const [base,,costumes,...people]=await Promise.all([get('guilds'),get(asset),outfits(),...persons.map(n=>load('story/t_'+n))])
   kit=base;wardrobe=costumes
   const root=new T.Group(),township=new T.Group(),cliff=new T.Group(),obstacles=[],detail=[],motion=[],markers=[]
   root.name=d.village
   root.add(township,cliff)
   const tint=tinted(fittings.colors[i])
   const solid=(point,sx,sz,h,angle)=>obstacles.push(wall(...point,sx,sz,height(...point)+h,angle))
   function buildingAt(name,u,v,size,angle){
     const pos=at(464-v,u),rot=yaw+angle
     if(name==='Guild'){
       const base=place(township,model('Guild',tint),pos,rot,size,-.14)
       base.userData.detail=close=>{base.geometry=kit.getObjectByName(close?'Guild':'GuildFar').geometry}
       const crown=place(township,model('Crown'+i,tint),pos,rot,size,4.8*size-.14)
       detail.push(base,crown)
       solid(pos,3.06*size,2.9*size,8.25*size,rot)
       if(i===5||i===2){
         const wheel=place(township,model('Wheel'),pos,rot,size*.68,2.25*size)
         wheel.translateZ(size*3.22);wheel.translateX(-size*1.74);motion.push(wheel)
         solid([wheel.position.x,wheel.position.z],size*1.18,size*.32,3.6*size,rot)
       }
     }else{
       const o=place(township,landmark(name),pos,rot,size,-.22)
       detail.push(o)
       solid(pos,(asset==='shipyard'?2.1:3.62)*size,3.44*size,6.8*size,rot)
     }
   }
   // The camp and north-south path are always clear. Broad courtyards in
   // the south, staggered terraces in the west, twin guilds in the north.
   const turn=Math.PI/2
   buildingAt('Guild',side*12,-7+(i%3)*2,1.17,-side*1.26)
   buildingAt(asset,-side*13,-7+(i%4)*.95,1.22,side*1.13)
   buildingAt(i===1||i===4||i===6?asset:'Guild',side*13,7+(i%2)*2,.92,-side*1.95)
   buildingAt(i===0||i===3||i===7?'Guild':asset,-side*15,6+(i%3),.95,side*1.99)
   buildingAt('Guild',side*(i%2?8:4.5),-17,.86,-side*.32)
   if(i%2===0)buildingAt(asset,-side*7,-16,.89,.43*side)
   const booth=at(460,-side*8.3)
   const stall=place(township,model('Bazaar',tint),booth,yaw+side*turn,1)
   solid(booth,2.1,1.12,3.45,yaw+side*turn);detail.push(stall)
   for(const s of [-1,1])for(const r of [452,474]){
     const pos=at(r,5*s)
     const lamp=place(township,model('Lamp'),pos,0,.85)
     const light=glow(0xffbc58,2.5,.8);light.position.y=3.42;lamp.add(light)
     obstacles.push({x:pos[0],z:pos[1],r:.25,h:3.3})
   }
   const token=place(township,model('Jewel'+i),at(464),yaw,.84,6.95)
   const flame=glow(d.hue,2.9,.62);token.add(flame)
   const cast=people.map((source,j)=>{
     source.traverse(o=>{
       if(!o.isMesh)return
       o.material=o.material.clone()
       if(!/Fur|Eye|Head|Skin/i.test(o.material.name))o.material.color.lerp(new T.Color(fittings.colors[i]),.57)
     })
     const actor=resident({source,i,j,event:town.actor[j],gear,low})
     township.add(actor.person.root)
     const badge=model('Jewel'+i);badge.scale.setScalar(j?.28:.39);township.add(badge)
     const beacon=glow(j===1?0xffb341:d.hue,3,.46);badge.add(beacon)
     obstacles.push(actor.collider)
     return {...actor,badge}
   })
   const arch=place(cliff,model('Portico',tint),gate,yaw,1.14,-.07)
   arch.castShadow=true
   const door=place(cliff,model('Grate'),gate,yaw,1,.02)
   door.scale.set(.68,.94,.65);door.translateZ(-.46)
   solid(gate,5,.48,10.5,yaw)
   const crest=place(cliff,model('Jewel'+i),gate,yaw,1.8,4.34)
   crest.translateZ(.68);crest.add(glow(d.hue,4,.75))
   for(const s of [-1,1]){
     const wing=place(cliff,model('Wall',tint),gate,yaw-s*.42,.75,-1)
     wing.translateX(s*8)
     solid([wing.position.x,wing.position.z],4.5,.58,6.6,wing.rotation.y)
     const pinnacle=place(cliff,model('Crown'+i,tint),[wing.position.x,wing.position.z],wing.rotation.y,.62)
     pinnacle.position.y=wing.position.y+7.24
   }
   for(const [j,event] of town.finds.entries()){
     const pos=[event.x,event.z],o=place(root,model('Plinth'),pos,0,.78)
     const item=model('Jewel'+i);item.position.y=2.61;item.add(glow(d.hue,3,.73));o.add(item)
     markers.push({o,item,event,j})
   }
   function update(t,dt){
     const s=portState(save,i),dist=distance(p,coasts[i].camp)
     cliff.visible=distance(p,gate)<151
     crest.rotation.z=.16*t
     township.visible=dist<171
     for(const {o,item,event,j} of markers){
       o.visible=distance(p,[event.x,event.z])<100
       item.rotation.y=t
       item.visible=!(j?s.two:s.one)
     }
     if(!township.visible)return
     token.rotation.y=t*.63
     token.position.y=height(...coasts[i].camp)+6.95+.18*Math.sin(t*2)
     flame.material.opacity=s.helped?.91:.42
     for(const o of detail){
       const gap=p.distanceToSquared(o.position)
       o.userData.detail?.(gap<(low?20:47)**2)
       o.castShadow=gap<(low?16:32)**2
     }
     for(const o of motion)o.rotation.z=t*.55
     for(const actor of cast){
       const {person,badge}=actor,o=person.root
       o.visible=badge.visible=dist<(low?37:56)
       if(!o.visible)continue
       actor.update(t,dt,save.worldTime,p,s.helped)
       badge.position.copy(o.position);badge.position.y+=person.height+.87+.08*Math.sin(t*2)
       badge.rotation.y=t*.87
     }
   }
   return {root,update,obstacles,dispose(){
     tint.dispose()
     for(const {person} of cast)person.root.traverse(o=>{if(o.isMesh){if(o.material!==neutral)o.material.dispose();o.skeleton?.dispose()}})
     root.traverse(o=>{if(o.isSprite)o.material.dispose()})
   }}
 }
 function clear(){
   if(!active)return
   scene.remove(active.root)
   const set=new Set(active.obstacles)
   for(let j=world.solids.length-1;j>=0;j--)if(set.has(world.solids[j]))world.solids.splice(j,1)
   active.dispose();active=null
 }
 function update(dt,t){
   wanted=null
   const shore=coastAt(p.x,p.z)
   if(hall){
     if(p.x>surfaceLimit&&Math.abs(p.x-hall.cx)<60){hall.update(t);return}
     hall.dispose();hall=null
   }
   // Preload from the causeway, before any houses are visible.
   const r=Math.hypot(p.x,p.z)
   if(p.x<=surfaceLimit&&r>278&&!kit&&t>=retryAt&&!registry.has('guilds'))get('guilds').then(o=>kit=o).catch(e=>{retryAt=t+10;console.error(e)})
   if(!shore&&r>321&&p.x<=surfaceLimit){
     const d=coasts[(Math.round(Math.atan2(p.x,-p.z)*4/Math.PI)+8)%8]
     if(distance(p,d.camp)<158)return request(d,dt,t)
   }
   if(!shore){clear();return}
   request(shore,dt,t)
 }
 function request(shore,dt,t){
   const d=ports[shore.i]
   wanted=d.i
   if(active?.i!==d.i){
     clear()
     if(building==null&&t>=retryAt){
       building=d.i
       build(d).then(group=>{
         if(wanted!==d.i||hall){group.dispose();return}
         active={...group,i:d.i}
         world.solids.push(...group.obstacles)
         scene.add(group.root);group.update(t,0)
       }).catch(e=>{retryAt=t+10;console.error(e);hud.toast('Village assets unavailable')}).finally(()=>building=null)
     }
   }else active.update(t,dt)
   if(distance(p,d.gate)<120&&t>=retryAt){
     if(!(portState(save,d.i).fallen&4)&&!registry.has('warden'+d.i)){
       registry.set('warden'+d.i,true)
       warden(d.i).catch(()=>{registry.delete('warden'+d.i);retryAt=t+10})
     }
     if(!registry.has('idol'))get('idol').then(warmHall).catch(e=>{retryAt=t+10;console.error(e)})
     else if(!warmed)warmHall()
   }
 }
 async function enter(d,s,valid){
   // Wait for the room and its living warden on a cold visit, and respect a cancelled dialogue.
   const [base,,costumes,source]=await Promise.all([get('guilds'),get('idol'),outfits(),s.fallen&4?null:warden(d.i)])
   if(!valid()||hall||distance(p,d.gate)>8)return false
   kit=base;wardrobe=costumes
   if(source)pendingBoss=null
   clear()
   hall=buildHall({d,s,world,scene,realm,p,model,landmark,site,coast,source,gear,save,hud,low})
   return true
 }
 return {enter,update}
}
