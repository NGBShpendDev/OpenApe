import * as T from 'three'
import {load,glow} from '../scene.js'
import {forecast} from '../calendar.js'
import {height,trailValue,uploadInstances} from '../world.js'
import {wall} from '../parkour.js'
import {finish} from '../art/world/detail.js'
import {aligned,decks,falls,seals,happenings,moment} from './regions.js'
import {cascade} from './water.js'

const low=new URLSearchParams(location.search).get('low')==='1'
const {PI,sin,cos,hypot,abs,max,min}=Math
const rock=['Drift','Glass','Reef','Drift','Drift','Basalt','Basalt','Drift']
const white=0xffffff
const range=(x,z,p)=>(x-p.x)**2+(z-p.z)**2
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
export function landscape({scene,world,cells,p,state,save}){
 const root=new T.Group()
 root.name='Drift islands and caravan roads';scene.add(root)
 const paint=finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.74}),1.23,.66)
 const kit=new Map(),active=new Map(),requests=new Map()
 function fetchKit(file){
   if(requests.has(file))return
   requests.set(file,load('wilds/'+file).then(src=>{
     src.traverse(o=>{if(o.isMesh)kit.set(o.name,o.geometry)})
   }).catch(e=>{requests.delete(file);console.warn('Island pack unavailable',e)}))
 }
 function build(cell){
   const {a,x,z,dock,r,c,high,inn,trip,market,event}=cell,{i,color}=a
   const random=rng(i*1373+(r||0)+89),buckets=new Map(),ticks=[],walls=[],fine=[]
   const group=new T.Group(),dummy=new T.Object3D()
   group.name=dock?a.name:high?'Wainwrights':'Tidehouse'
   root.add(group)
   // Store transforms in world metres. Only visible instances enter the draw,
   // preserving the shared vertex buffers when moving between districts.
   function put(name,X,Z,k=1,yaw=0,Y=height(X,Z),tint=white,reach=155){
     dummy.position.set(X,Y,Z);dummy.rotation.y=yaw
     if(Array.isArray(k))dummy.scale.set(...k)
     else dummy.scale.setScalar(k)
     dummy.updateMatrix()
     if(!buckets.has(name))buckets.set(name,[])
     buckets.get(name).push({matrix:dummy.matrix.clone(),color:new T.Color(tint),X,Z,reach})
   }
   function light(X,Y,Z,col,size,alpha=.75){
     const o=glow(col,size,alpha)
     group.add(o);o.position.set(X,Y,Z);fine.push(o)
     return o
   }
   function solid(X,Z,w,d,h,rot=0,y=height(X,Z)){
     walls.push(wall(X,Z,w,d,y+h,rot))
   }
   function scatter(X,Z,R,n){
     for(let j=0;j<n;j++){
       const b=random()*6.283,d=R*Math.sqrt(random()),u=X+cos(b)*d,v=Z+sin(b)*d
       const h=height(u,v),ang=random()*6.28,s=.55+random()*.83
       if(h<-.12){
         if(h>-3.5&&j%3===0)put(i===2||j%2?'Reef':'Rush',u,v,s,ang,h-.1,color,56)
         continue
       }
       if(trailValue(u,v)>.08||!dock&&d<36)continue
       if(dock){
         const U=u-x,V=v-z
         if((abs(U)<8&&V>43)||seals.some(([l,m])=>hypot(U-l,V-m)<5)||
           range(u,v,cell.coffer)<24||hypot(U,V)<15||
           ([3,4,6].includes(i)&&abs(U+20)<14&&abs(V+43)<20)||
           (falls(i)&&abs(U-23)<8&&abs(V+22)<9))continue
       }
       const steep=max(abs(height(u+1,v)-h),abs(height(u,v+1)-h))>.67
       if(j%5===0&&!steep&&h>1&&(!dock||j%10===0||[4,7].includes(i))){
         put(a.tree,u,v,s,ang,h-.17,white,143)
         if(dock)walls.push({x:u,z:v,r:.32*s,top:h+s*3.6})
       }else if(j%3===0||steep){
         put(rock[i],u,v,s*(steep?1.2:.77),ang,h-.21,color,steep?124:63)
       }else{
         for(let k=0;k<(low?1:3);k++){
           const A=u+random()*2-1,B=v+random()*2-1
           put(j%4?'Rush':'Posy',A,B,s,ang+k,height(A,B)-.03,j%4?color:white,32)
         }
       }
     }
   }
   if(cell.shrine){
     const {j}=cell.shrine
     group.name=cell.shrine.title
     put(a.tower,x,z-1,.87)
     put('Seal'+j%3,x,z+3,.87)
     for(const side of [-1,1]){
       put(a.tree,x+side*5,z-3,1.26)
       put(rock[i],x+side*4,z+3,.84)
       put('Posy',x+side*2,z+3,1.24)
     }
     const eye=light(x,height(x,z)+5,z+2,color,4)
     ticks.push(t=>{
       const lit=aligned(j,forecast(save.worldTime,x,z))
       eye.material.opacity=(state.shrines&1<<j)?.12:lit?.82+.17*sin(t*3):.25
     })
   }else if(dock){
     const local=(name,u,v,...rest)=>put(name,x+u,z+v,...rest)
     scatter(x,z,90,low?425:780)
     local('Pennant',-3.35,57,1.24)
     const pier=a.pier
     local('Pier',0,pier,1,0,0)
     local('Skiff',3.4,pier+4,1,-.24,-.76)
     for(const side of [-1,1]){
       for(let j=0;j<5;j++)local('Drift',side*(4+j*1.5),pier+sin(j)*3,.76+random()*.7,j)
       for(let j=0;j<6;j++)local('Pave',side*1.05,45+j*2.95,1,0,height(x+side,z+45+j*2.95)-.04,white,63)
     }
     // The order is readable from the beach even without opening the log.
     for(let j=0;j<3;j++)local('Seal'+a.order[j],(j-1)*2.25,49,.58)
     for(const s of cell.bells){
       put('Seal'+s.j,s.x,s.z,1.38)
       walls.push({x:s.x,z:s.z,r:1.06,top:s.y+2.14})
       const star=light(s.x,s.y+3.53,s.z,color,4)
       ticks.push(t=>{
         const lit=a.order.indexOf(s.j)<(state.steps[i]||0)
         star.material.opacity=lit?.94:.23+.12*sin(t*1.7)
         star.material.color.setHex(lit?0xffd67b:color)
       })
     }
     const cache=cell.coffer
     put('Coffer',cache.x,cache.z,1,0,cache.y)
     const lens=light(cache.x,cache.y+1.1,cache.z,0xffcd6b,3)
     ticks.push(()=>lens.visible=!(state.opened&1<<i)&&state.steps[i]===3)
     if(i===0){
       for(const [u,v,radius] of decks){
         local('Cloud',u,v,radius/14,0,32,white,240)
         for(let j=0;j<6;j++)local('Posy',u+cos(j)*radius*.73,v+sin(j)*radius*.73,1.55,j,32)
       }
       local('Bridge',-18,0,1,PI/2,32)
       local('Bridge',0,-18.5,1,0,32)
       local(a.tower,0,-35,1.38,0,32,white,250)
       for(const side of [-1,1])local('Cedar',side*8,4,1.22,0,32)
       local('Arch',0,0)
       local('Arch',0,0,1,0,32)
       for(const side of [-1,1])solid(x+side*3.57,z,.63,.97,4.8)
       const breath=light(x,5,z,0x7dedff,6)
       ticks.push(t=>breath.position.y=height(x,z)+1.6+.64*sin(t*2))
     }else{
       local(a.tower,0,0,1.56,0,height(x,z)-.12,white,250)
       if([3,4,6].includes(i)){
         local('Grotto',-20,-43,1,0,1.1)
         local('Arch',-20,-26,1,0,1)
         for(let j=0;j<5;j++){
           const u=x-20+(j%2?4:-4),v=z-32-j*5
           put(i===4?'Cap':'Glass',u,v,.67,j,1)
           light(u,3.34,v,0x77eaff,5.5)
         }
         for(const side of [-1,1])solid(x-20+side*7.4,z-43,1.74,15,10)
       const lamp=new T.PointLight(0x46dcff,25,15)
         lamp.position.set(x-20,4,z-46);group.add(lamp)
       }
       if(falls(i)){
         const water=cascade(x+23,z-22)
         group.add(water.mesh)
         ticks.push(water.tick)
       }
       for(let j=0;j<5;j++){
         const X=x-32+16*j,Z=z+32+sin(2*j+i)*3
         if(i===6||i===2)put('Skiff',X,Z,1.15,j,height(X,Z)-1.07)
         else if(i===1||i===3)put('Arch',X,Z,1+j%2*.32,j*.3)
         else if(i===7||i===4)put(a.tree,X,Z,1.85,j)
         else put('Basalt',X,Z,1.58,j)
       }
       if(i===5){
         for(let j=0;j<18;j++){
           const b=.37*j,X=x+41*cos(b),Z=z+41*sin(b)
           const ember=light(X,height(X,Z)+1,Z,0xff4b10,7)
           ticks.push(t=>ember.material.opacity=.59+.31*sin(t*2.3+j))
         }
       }
     }
   }else{
     const yaw=-i*PI/4+PI
     const place=(name,s,k=1,rot=yaw)=>put(name,s.x,s.z,k,rot,s.y)
     place('Inn',inn)
     place('Market',market)
     solid(market.x,market.z,1.75,1.11,3,yaw)
     const [counterX,counterZ]=c.at(r,10)
     solid(counterX,counterZ,1.69,.43,1.11,yaw,inn.y)
     const [bx,bz]=c.at(r-2.6,9)
     solid(bx,bz,3,.14,3.5,yaw)
     for(const d of [-1,1]){
       const [u,v]=c.at(r+2.6,9+d*3)
       walls.push({x:u,z:v,r:.18,top:inn.y+3.6})
     }
     if(high)put('Anvil',...c.at(r+1.6,7.14),1,yaw,inn.y)
     if(trip)place('Pennant',trip,1.18)
     put('Peddler',...c.at(r-1.62,-10),1,yaw,market.y)
     put('Peddler',...c.at(r-1.25,8.4),1,yaw,inn.y)
     for(const s of [-1,1]){
       put(a.tree,...c.at(r-1,15*s),1.14,yaw)
       for(let j=0;j<7;j++)put('Pave',...c.at(r+2+j*2.87,s),1,yaw,undefined,white,65)
       const [lx,lz]=c.at(r+2.46,9+s*3)
       light(lx,inn.y+2.72,lz,0xffb347,3)
     }
     // Every old settlement displays a locally made crest at the crossing.
     const crest=high?'Seal'+((i+1)%3):'Seal'+(i%3)
     put(crest,...c.at(r+1.5,4.1),.69,yaw,undefined,a.color)
     scatter(x,z,100,low?134:280)
     ticks.push(roadshow(group,kit,paint,c,r,event,save,state,p,scene))
   }
   world.solids.push(...walls)
   const batches=[]
   for(const [name,entries] of buckets){
     const lod=kit.has(name+'Far')&&entries.length>=6
     const split=lod?(low?34:49)**2:Infinity
     for(const far of lod?[false,true]:[false]){
       const id=far?name+'Far':name
       const mesh=new T.InstancedMesh(kit.get(id),paint,entries.length)
       mesh.name=id;mesh.receiveShadow=!far
       mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
       group.add(mesh);batches.push({mesh,entries,split,far,previous:[]})
     }
   }
   let lastX=Infinity,lastZ=Infinity
   return {update(t){
     if(range(lastX,lastZ,p)>49){
       lastX=p.x;lastZ=p.z
       for(const {mesh,entries,split,far,previous} of batches){
         const oldCount=mesh.count
         let first=Infinity,last=-1
         mesh.count=0;mesh.castShadow=false
         for(const item of entries){
           const d=range(item.X,item.Z,p)
           if((d>split)!==far||d>(item.reach*(low?.72:1)+5)**2)continue
           if(d<(low?22:44)**2)mesh.castShadow=true
           const slot=mesh.count++
           if(previous[slot]===item)continue
           previous[slot]=item
           first=min(first,slot);last=slot
           mesh.setMatrixAt(slot,item.matrix)
           mesh.setColorAt(slot,item.color)
         }
         mesh.visible=mesh.count>0
         if(mesh.visible&&(last>=0||oldCount!==mesh.count)){
           if(last>=0)uploadInstances(mesh,first,last)
           mesh.computeBoundingSphere()
         }
       }
     }
     for(const o of fine)o.visible=range(o.position.x,o.position.z,p)<(low?55:109)**2
     for(const tick of ticks)tick(t)
   },dispose(){
     if(event)event.disabled=true
     const owned=new Set(walls)
     for(let j=world.solids.length-1;j>=0;j--)if(owned.has(world.solids[j]))world.solids.splice(j,1)
     group.traverse(o=>{
       if(o.isInstancedMesh)o.dispose()
       if(o.isSprite)o.material.dispose()
       if(o.userData.transient){o.material.dispose();o.geometry.dispose()}
     })
     root.remove(group)
   }}
 }
 return (dt,t)=>{
   for(const cell of cells){
     const d=range(cell.x,cell.z,p),limit=cell.shrine?131:cell.dock?255:164
     let instance=active.get(cell)
     if(d>(limit+45)**2){
       if(instance){instance.dispose();active.delete(cell)}
       continue
     }
     if(!requests.has('fields'))fetchKit('fields')
     if((cell.dock||cell.shrine)&&!requests.has('monuments'))fetchKit('monuments')
     if(!instance&&d<limit**2&&kit.has('Inn')&&(cell.c||kit.has('Cloud'))){
       instance=build(cell);active.set(cell,instance)
     }
     instance?.update(t)
   }
 }
}

function roadshow(parent,kit,paint,c,r,s,save,state,p,scene){
 const group=new T.Group()
 group.name='Passing company';parent.add(group)
 const actor=name=>{
   const o=new T.Mesh(kit.get(name),paint)
   group.add(o);o.castShadow=!low;return o
 }
 const wagon=actor('Wagon'),trader=actor('Peddler'),deer=actor('Hind'),star=actor('Glass')
 const char=actor('Thorn')
 const smoke=Array.from({length:6},()=>{
   const o=glow(0x453e3c,4)
   o.material.blending=T.NormalBlending
   group.add(o)
   return o
 })
 const lamps=Array.from({length:6},()=>glow(0xffbd54,2.9))
 group.add(...lamps)
 let arrived=-1,age=0
 return t=>{
   const {turn,kind:k}=moment(save.worldTime,s.id)
   s.disabled=state.paid[s.id]===turn
   group.visible=!s.disabled
   if(s.disabled)return
   if(arrived!==turn){arrived=turn;age=0}
   if(k!==3||range(s.x,s.z,p)<65**2)age+=Math.min(.1,Math.max(0,t-(group.userData.last??t)))
   group.userData.last=t
   const onward=k===0||k===4||k===5
   const distance=onward?10*sin(save.worldTime*.16+s.id):0
   const R=r-21+distance,U=4*sin(R*.04)+(k===4?5:1.8)
   const [x,z]=c.at(R,U)
   s.x=x;s.z=z;s.y=height(x,z);s.label=happenings[k]
   group.position.set(x,s.y,z);group.rotation.y=-c.i*PI/4+(onward&&cos(save.worldTime*.16+s.id)>0?PI:0)
   char.visible=k===6
   wagon.visible=k<3;deer.visible=k===0||k===4;star.visible=k===3;trader.visible=k!==3&&k!==4&&k!==6
   wagon.rotation.z=k===1?.29:0
   trader.position.set(k===5?0:1.67,onward?.045*abs(sin(t*5)):0,.6)
   deer.position.set(0,.055*abs(sin(t*5)),k===4?0:2.46)
   deer.rotation.x=.06*sin(t*4)
   const f=scene.userData.still?0:max(0,1-age/2.3)
   star.position.set(-48*f,69*f*f,0);star.rotation.y=t*.32
   star.scale.setScalar(.67)
   if(k===3&&f>0)s.disabled=true
   const phase=scene.userData.still?0:t
   smoke.forEach((o,j)=>{
     o.visible=k===6
     if(!o.visible)return
     const h=(j+phase*1.35)%6
     o.position.set(.65*h+sin(j),3.1+h*2.4,cos(j))
     o.material.opacity=.86*(1-h/6)
     o.scale.setScalar(4.4+h)
   })
   lamps.forEach((o,j)=>{
     o.visible=k===2||k===3||k===6||k===4&&j===0
     o.material.color.setHex(k===6?0xff6516:0xffbd54)
     o.scale.set(2.8,k===6?5+sin(phase*4+j):2.8,1)
     if(k===6)o.position.set(cos(j)*.88,1.44+.59*sin(j+phase*3.2),sin(j)*.94)
     else if(k===2)o.position.set(cos(j)*2.43,2.4+.47*sin(t+j),sin(j)*2.43)
     else if(k===3)o.position.set(-48*f-j*2*f,69*f*f+j*3*f+1,0)
     else o.position.set(0,1.91,1.22)
   })
 }
}
