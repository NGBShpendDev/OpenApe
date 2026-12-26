import * as T from 'three'
import {load,glow} from './scene.js'
import {height} from './world.js'
import {coasts,bearing} from './shoals.js'
import {wall} from './parkour.js'
import {finish} from './art/world/detail.js'
import {species,villager,tailor,embody} from './highborn.js'
import {knows} from './high-road-arts.js'
import {resident} from './island-actors.js'
import {hallStone,buildHall} from './port-hall.js'
import {districts,record,registerVillagers,task} from './marches.js'

const low=new URLSearchParams(globalThis.location?.search).get('low')==='1'
const gap=(p,[x,z])=>Math.hypot(p.x-x,p.z-z)
const jobs=['Timing the stars','Stitching mittens','Tuning shells','Blowing glass','Tending nightcaps','Hammering rivets','Checking moorings','Reading tracks']
const cast=[['granny','warden'],['duke','dabney'],['pip','granny'],['warden','pip'],['dabney','duke'],['pip','warden'],['warden','duke'],['granny','dabney']]

export function marchScenes({warmActors,renderer,camera,scene,world,realm,p,save,coast,hud}){
 const paint=finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.2}),1.26,.67)
 const files=new Map()
 function kit(id){
   if(!files.has(id))files.set(id,load(id).catch(e=>{files.delete(id);throw e}))
   return files.get(id)
 }
 function mesh(source,name){
   const o=new T.Mesh(source.getObjectByName(name).geometry,paint)
   o.receiveShadow=true
   return o
 }
 function event(d,part,[x,z],label,extra){
   const a={type:'story',kind:'march',part,x,z,district:d.i,label,...extra}
   realm.sites.push(a);return a
 }
 function workshop(source,i){
   const base=mesh(source,'Workshop'),part=mesh(source,'Motion')
   base.add(part);part.position.y=2.6
   base.userData.turn=t=>{
     if(i===0||i===5)part.rotation.z=-t*(i?.82:.34)
     if(i===1||i===2)part.position.y=2.6+Math.sin(t*(i===1?2.4:1.5))*(i===1?.63:.1)
     if(i===3)part.scale.y=.98+.039*Math.sin(14*t)+.026*Math.sin(27*t)
     if(i===4)part.rotation.y=t*.83
     if(i===6||i===7)part.rotation.z=Math.sin(t*(i===6?2.1:1.24))*(i===6?.39:.066)
   }
   return base
 }
 // Submit the shared skin program on approach while models are off camera.
 let compiled=false
 function prime(skin){
   if(!skin)return
   renderer.initTexture(skin.material.map)
   if(!compiled){compiled=true;warmActors?.([skin])}
 }
 function bestiary(i,royal){
   return Promise.all([kit('highborn/'+species[i]),royal||i>=6?kit('highborn/crests'):null])
 }
 function spawn(d,position,rank,src,assets){
   const {i}=d,royal=rank==='warden',custom=src?new T.Group():null
   const e=coast.spawn(coasts[i],position,rank,custom),root=e.o
   e.district=i;e.name=d.beast;e.id='march'+i;e.form=i%2?'Moth':'Ray'
   e.h=2.56*root.scale.x
   Object.defineProperty(e,'trained',{get:()=>knows(save,e)})
   function dress(source){
     const body=mesh(source,'Spirit'),wings=[]
     root.add(body);body.castShadow=!low;body.position.y=1.56
     for(const s of [-1,1]){
       const wing=mesh(source,'Fin');wing.position.x=.43*s;wing.scale.x=s
       body.add(wing);wings.push(wing)
     }
     if(royal){
       const crest=mesh(source,'Charm')
       crest.scale.setScalar(2.14);crest.position.set(0,.32,-.75)
       const light=glow(d.hue,4,.52)
       crest.add(light);body.add(crest)
       for(const s of [-1,1]){
         const fin=wings[0].clone()
         fin.scale.set(s*1.32,1.1,1.1);fin.position.set(.4*s,.26,-.2)
         body.add(fin);wings.push(fin)
       }
     }
     let age=0,clock=i,last
     root.animate=(name,dt,speed=1)=>{
       if(last!==name){age=0;last=name}
       age+=dt;clock+=dt*speed
       const dead=name==='death'?Math.min(1,age/.93):0
       const strike=name==='special'||name==='attack'?Math.sin(Math.min(1,age*speed)*Math.PI):0
       body.position.y=1.56+.12*Math.sin(clock*3.66)+strike*.44-dead*1.35
       body.position.z=strike*-.27
       body.rotation.x=(name==='hit'?-.31:name==='walk'?.25:.05*Math.cos(clock*3.66))-.4*strike
       body.rotation.z=dead*1.86+.068*Math.sin(clock*2.3)
       wings.forEach((o,n)=>{
         const side=n%2?1:-1
         o.rotation.z=side*(.36*Math.sin(clock*(royal?5:7+i*.68)+n*.15)+strike*.6+(n>1?.59:0))
         o.rotation.y=-side*(.14+strike*.38)
       })
     }
   }
   if(assets)embody(e,d,assets,mesh,p,low)
   else if(src)dress(src)
   else{
     // Travelling rapidly can outrun a download. Keep the original creature
     // interactive until its regional body replaces it on the same root.
     const fallback=root.children[0]
     bestiary(i,false).then(data=>{
       embody(e,d,data,mesh,p,low);root.remove(fallback)
       prime(root.getObjectByName(species[i]))
     }).catch(err=>console.warn('Using coastal appearance',err))
   }
   return e
 }
 function village(d,[source,room,gear,mantles,...people]){
   const {i}=d,{at,side}=coasts[i],yaw=-i*Math.PI/4
   const root=new T.Group(),walls=[],houses=[]
   root.name=d.village
   function put(o,r,u,k=1,a=0){
     const [x,z]=at(1090+r,u)
     o.position.set(x,height(x,z),z);o.rotation.y=yaw+a;o.scale.setScalar(k)
     root.add(o);return o
   }
   function solid(o,w,h,y){
     const {x,z}=o.position,k=o.scale.x
     walls.push(wall(x,z,w*k,h*k,o.position.y+y*k,o.rotation.y))
   }
   // Radial streets leave both the old approach and the exit to the fork open.
   for(const sign of [-1,1]){
     const dir=side*sign
     const layout=[
       [[-11,12,.75],[2,16,1.2],[13,8,.89]], [[-14,11,1],[0,16,.86],[15,13,1.21]],
       [[-12,16,.92],[2,15,1.16],[13,7,.81]], [[-10,12,.94],[4,17,.89],[16,9,1.31]],
       [[-13,9,.73],[-3,15,1.28],[12,10,1.04]], [[-10,15,.93],[1,16,1.14],[12,15,.95]],
       [[-13,13,1.02],[3,16,.85],[14,7,1.13]], [[-12,9,.89],[1,16,1.15],[16,11,.86]]
     ][i]
     for(const [r,u,k] of layout){
       if(sign<0&&r<0&&(i===2||i===4||i===7))continue
       const o=put(mesh(source,'Far'),r,dir*u,sign<0?k*.85:k,Math.atan2(-dir*u,r))
       solid(o,2.97,3.09,9);houses.push(o)
     }
     for(const r of [-8.5,9.5]){
       const beacon=put(mesh(source,'Beacon'),r,dir*5.18)
       const lamp=glow(0xffb84a,2.6,.73);lamp.position.y=2.89;beacon.add(lamp)
       walls.push({x:beacon.position.x,z:beacon.position.z,r:.29,top:beacon.position.y+3.84})
     }
   }
   const bench=put(workshop(source,i),1.3,side*9.46,1.12,-side*1.02)
   walls.push({x:bench.position.x,z:bench.position.z,r:1.68,top:bench.position.y+5})
   const stall=put(mesh(room,'Bazaar'),-2,-9.5*side,1,side*Math.PI/2)
   solid(stall,2.1,1.16,3.5)
   const actors=people.map((rig,j)=>{
     const label=j?d.scout:d.npc
     const site=event(d,j?'scout':'chief',d.residents[j],'Speak to '+label)
     const fit=tailor(rig,i,j,low)
     if(fit)prime(rig.getObjectByName(villager(i,j)))
     const outfit=name=>{
       const scarf=fit&&mantles&&name.startsWith('Mantle')&&villager(i,j)==='raven'
       const o=scarf?mesh(mantles,'Scarf'+i):name.startsWith('Cap')&&(!fit||j)?mesh(source,'Hat'+j):mesh(gear,name)
       o.castShadow=!low
       return o
     }
     if(!fit)rig.traverse(o=>{
       if(!o.isMesh)return
       o.material=o.material.clone()
       if(!/Fur|Eye|Head|Skin/i.test(o.material.name))o.material.color.lerp(new T.Color(d.hue),.48)
     })
     const local={...fit,name:cast[i][j],posts:j?[[1092,-5.7],[1088,-6.1],[1085,-4],[1091,-6.7]]:[[1087,5],[1090,6],[1095,5.5],[1092,6.9]],
       work:j?['Opening the stall','Counting supplies','Checking the trail','On night watch']:['Lighting the square',jobs[i],'Trimming the lamps','Resting by the fire']}
     const actor=resident({source:rig,i,j,gear:outfit,low,event:site,local})
     const badge=mesh(source,'Charm');badge.scale.setScalar(.33);badge.add(glow(d.hue,3,.6))
     walls.push(actor.collider);root.add(actor.person.root,badge)
     return {...actor,badge}
   })
   const sites=actors.map(a=>a.event)
   registerVillagers(save,sites);world.solids.push(...walls);scene.add(root)
   const near=source.getObjectByName('House').geometry,far=source.getObjectByName('Far').geometry
   function update(t,dt){
     const dist=gap(p,d.home),s=record(save,i)
     if(dist<55)bench.userData.turn(t)
     root.visible=dist<(low?136:173)
     for(const o of houses){
       const r=o.position.distanceToSquared(p)
       o.geometry=r<(low?18:38)**2?near:far
       o.castShadow=r<(low?16:42)**2
     }
     actors.forEach(({person,badge,update},j)=>{
       const o=person.root
       o.visible=dist<(low?36:57)
       badge.visible=o.visible&&!s.helped&&Number(task(d,s)==='scout')===j
       if(!o.visible&&dt)return
       update(t,dt,save.worldTime,p,s.helped)
       badge.position.copy(o.position);badge.position.y+=person.height+.69+.067*Math.sin(2*t)
       badge.rotation.y=.72*Math.sin(t*1.5)+yaw
     })
   }
   function dispose(){
     scene.remove(root);registerVillagers(save,null)
     for(const [list,items] of [[world.solids,walls],[realm.sites,sites]]){
       for(const item of items){const k=list.indexOf(item);if(k>=0)list.splice(k,1)}
     }
     root.traverse(o=>{
       if(o.isSprite||o.isMesh&&o.material!==paint)o.material.dispose()
       o.skeleton?.dispose()
     })
   }
   return {d,update,dispose}
 }
 // Compile a single room material on approach and transfer it to the live hall.
 // The same material and program are used by every instanced wall and floor.
 let warm,warming
 function prepare(d){
   if(warming||warm)return
   warming=true
   kit('highborn/crests').catch(console.warn)
   kit('ports/guilds').then(room=>{
     if(hall||gap(p,d.gate)>155)return
     const {masonry,stone}=hallStone(d)
     warm={d,masonry,stone}
     const sample=new T.InstancedMesh(room.getObjectByName('Wall').geometry,masonry,1)
     sample.receiveShadow=true
     // The full compositor uses a linear offscreen target. Compiling against
     // the sRGB canvas would prepare a different shader variant.
     const previous=renderer.getRenderTarget()
     const linear=!low&&renderer.extensions.has('EXT_color_buffer_float')?new T.WebGLRenderTarget(1,1):null
     try{
       if(linear)renderer.setRenderTarget(linear)
       warm.ready=renderer.compileAsync(sample,camera,scene).finally(()=>sample.dispose())
       return warm.ready
     }finally{
       if(linear){renderer.setRenderTarget(previous);linear.dispose()}
     }
   }).catch(console.warn).finally(()=>warming=false)
 }
 let town,pending,retry=0,hall
 function current(){
   const r=p.x*p.x+p.z*p.z
   if(r<890**2||r>1290**2)return
   const d=districts[bearing(p.x,p.z)]
   if(gap(p,d.home)<190)return d
 }
 function update(dt,t){
   if(hall){
     if(Math.abs(p.x-hall.cx)<60){hall.update(t);return}
     hall.dispose();hall=null
   }
   if(warm&&gap(p,warm.d.gate)>165){
     warm.masonry.dispose();warm.stone.dispose();warm=null
   }
   if(!warm&&!warming&&p.x*p.x+p.z*p.z>1110**2&&p.x*p.x+p.z*p.z<1430**2){
     const gate=districts[bearing(p.x,p.z)]
     if(gap(p,gate.gate)<137)prepare(gate)
   }
   const d=current()
   if(town&&town.d!==d){town.dispose();town=null}
   if(!d)return
   if(town)return town.update(t,dt)
   if(pending===d||t<retry)return
   if(gap(p,d.home)<24&&!files.has('marches/'+d.i))hud.toast('Arriving in '+d.village)
   pending=d
   Promise.all([kit('marches/'+d.i),kit('ports/guilds'),kit('islanders/regalia'),
     kit('highborn/mantles').catch(()=>null),...cast[d.i].map((n,j)=>load('highborn/'+villager(d.i,j)).catch(()=>load('story/t_'+n)))])
     .then(assets=>{
       if(current()!==d||town)return
       town=village(d,assets);town.update(t,0)
     }).catch(err=>{retry=t+10;console.error(err);hud.toast('Retrying village assets')}).finally(()=>{if(pending===d)pending=null})
 }
 async function enter(d,s,valid){
   const [source,room,assets]=await Promise.all([kit('marches/'+d.i),kit('ports/guilds'),
     bestiary(d.i,true).catch(err=>{console.warn('Using regional fallback',err);return null})])
   if(warm?.d===d)await warm.ready
   if(!valid()||hall||gap(p,d.gate)>8)return false
   const model=name=>name.startsWith('Jewel')?mesh(source,'Charm'):mesh(room,name)
   const site=(i,...args)=>event(d,...args)
   const monster=(pos,rank)=>spawn(d,pos,rank,source,assets)
   function landmark(name,wing){
     if(wing!=null){
       const fixture=workshop(source,d.i)
       fixture.userData.detail=()=>{}
       return fixture
     }
     const o=new T.Group(),statue=mesh(source,'Charm'),post=mesh(source,'Beacon')
     statue.position.y=4.46;statue.scale.setScalar(1.4);o.add(statue,post)
     o.userData.detail=close=>statue.visible=close
     return o
   }
   const prepared=warm?.d===d?warm:null
   if(prepared)warm=null
   hall=buildHall({d,s,world,scene,realm,p,model,landmark,site,coast,save,hud,low,monster,prepared})
   return true
 }
 return {update,spawn,enter}
}
