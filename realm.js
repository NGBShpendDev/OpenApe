import {levels} from './art/stream/abbey-lod.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {regalia} from './art/world/regalia.js'
import {actor} from './court-cast.js'
import {thornCrown} from './art/monsters/rootbound.js'
import {vespers} from './art/world/vespers.js'
import {procession} from './art/world/procession.js'
import {createEstate} from './cypress.js'
import {buildVillages} from './villages.js'
import {dressProp,finish} from './art/world/detail.js'
import {buildVillagers} from './villagers.js'
import {trailStones} from './trail-stones.js'
import {buildVaults} from './vault-scenes.js'
import {vaults,discovery,dungeonFoes} from './depths.js'
import * as T from 'three'
import {invaders,wrecks} from './frontier.js'
import {decorate} from './landmarks.js'
import {wall,trainingLine} from './parkour.js'
import {buildCourse} from './parkour-stone.js'
import {height} from './world.js'
import {fit,load,preload,glow} from './scene.js'
import {prepareRootbound,bindRootbound} from './rootbound-motion.js'
export const beasts=[
  {id:'mosshorn',name:'Mosshorn',mode:'Land',x:-5,z:2,h:2.45,seat:1.27,food:'herbs',cost:2},
  {id:'turtle',name:'Tideback',mode:'Sea',x:17,z:6,h:1.8,seat:1.15,food:'fish',cost:2},
  {id:'lampowl',name:'Lantern Owl',mode:'Sky',x:76,z:55,h:2.45,seat:1.54,food:'meals',cost:3}
]
export const landmarks=[
 ['Lantern Mire',0,12],['Whispering Roots',-40,-18],['The Silt Chapel',43,-25],['Crown Clubhouse',0,-74],
 ['Cypress Rise',0,32],['Fellwater',-75,60],['Owlwatch',76,55],['Sunken Gate',-111,-81],['Emberfen',112,-91],
 ['Fisher’s Bend',9,7],['Wanderer’s Camp',-6,10],['The Old Weir',-36,129],['Blackroot',85,117]
]
export const enemyDefs=[
 ['colossus','The Rootbound',-40,-18,5.2,250,1],
 ['witch','Mother Silt',43,-25,3.7,225,2],
 ['razz','Razz, the Iron Reveler',0,-57,4.8,520,4],
 ['spider','Mire Widow',3,-9,1.5,75],['serpent','Fen Viper',-20,-7,2.4,105],
 ['spider','Mire Widow',25,-12,1.6,78],['serpent','Fen Viper',0,-36,2.7,114],
 ['serpent','Fellwater Hydra',-75,60,5,260],['spider','Mire Widow',-38,46,2,100],
 ['spider','Mire Widow',44,48,1.7,95],['witch','Ash Matron',112,-91,4.5,245],
 ['colossus','Tarnished Giant',-111,-81,5.5,330],['gatorking','Reef Lurker',-36,129,3.2,180],
 ['spider','Star Widow',85,117,3.8,240]
]
export const floor=(x,z)=>Math.max(-.52,height(x,z))
export function warmRealm(){
 const assets=['world/regalia','sage','monsters/rootbound','world/procession','world/vespers','home/cypress','home/atelier','home/Guardian','home/Silk','story/t_granny','b_shrooms','b_skiff','b_camp','p_lantern','p_brazier','ruins/Abbey','kings-throne',...beasts.map(b=>b.id),...enemyDefs.map(e=>e[0])]
 assets.push('glowtoad','zipwing','ashfang','ferry-heart','pyreloup','monsters/archer','monsters/imp','monsters/ghoul','monsters/golem','monsters/bloat','monsters/brute','monsters/cultist','monsters/heron')
 assets.push('home/settlers','home/guild','home/courts','home/masonry','world/streets','world/wayhouse','world/arcade','ruins/Underkeep','ruins/Votives','pilgrimage/wayside','story/bench')
 return Promise.all([...new Set(assets)].map(preload))
}
export async function furnish(scene,world,save){
 const low=new URLSearchParams(location.search).get('low')==='1'
 const props=[],sites=[],enemies=[],lights=[],mounts=[]
 await warmRealm()
 async function prop(id,x,z,h,yaw=0,r=0,y=height(x,z)-.07,prepare=null){
   const model=await load(id)
   const obj=fit(prepare?prepare(model):model,h,yaw)
   if(!low)dressProp(obj,id)
   obj.position.set(x,y,z);scene.add(obj)
   if(!enemyDefs.some(a=>a[0]===id)&&!beasts.some(a=>a.id===id))props.push(obj)
   if(r)world.solids.push({x,z,r})
   return obj
 }
 function halo(x,y,z,color=0xffa93c,size=3){
   const o=glow(color,size);scene.add(o);o.position.set(x,y,z);lights.push(o)
 }
 function fire(x,z,h){
   const y=height(x,z)+h
   halo(x,y,z,0xff982d,3.6);halo(x,y,z,0xffcc71,1.2)
 }
 function site(type,x,z,label,extra={}){
   const s={type,x,z,label,ready:0,...extra}
   sites.push(s);return s
 }
 // Blender exports metres in glTF axes. Batch linked stone by shared geometry.
 const abbey=await load('ruins/Abbey')
 const bellTick=vespers(scene,await load('world/vespers'),abbey,save,low)
 const processionTick=procession(scene,abbey,await load('world/procession'),low)
 // The flight volumes begin above the walkable passage. Registering them
 // as ordinary walls would close the arch to the player and ground mounts.
 const belfry=[{...wall(0,-79.9,5.9,.6,21.3),bottom:5.7},
   {...wall(0,-79.9,2.6,2.45,14.1),bottom:8.35},
   ...[-1,1].map(side=>({...wall(8.3*side,-81,3.55,.46,17.1,side*.28),bottom:8.2}))]
 const course=trainingLine(floor)
 world.solids.push(...course)
 const training=await buildCourse(course,load)
 if(!low)training.traverse(o=>{
   if(o.isMesh&&o.material.vertexColors)finish(o.material,1.25,1.25)
 })
 scene.add(training)
 const batches=new Map(),nearby=[]
 abbey.traverse(o=>{
    if(!o.isMesh)return
    const {x,z}=o.position,k=o.userData.module
    if(!batches.has(o.geometry))batches.set(o.geometry,{mat:o.material,items:[]})
    batches.get(o.geometry).items.push(o)
    if(['Keep Drum','Pinnacle','Fluted Pillar','Stepped Plinth'].includes(k))
      world.solids.push({x,z,h:k==='Keep Drum'?42:k==='Pinnacle'?13:6,r:k==='Keep Drum'?5:k==='Stepped Plinth'?1.65:.81})
    if(k==='Crumbled Wall'){
      // Match the seven uneven courses authored in blender/ruins.py.
      const edge=[9,9,8,6,5,3,4].map(n=>o.position.y+.67*n)
      const axis=new T.Vector3(1,0,0).applyQuaternion(o.quaternion)
      world.solids.push(wall(x,z,4.08,.71,Math.max(...edge),Math.atan2(-axis.z,axis.x),edge))
    }
    if(k.includes('Arch')){
      for(const dx of [-4.5,4.5]){
        const a=new T.Vector3(dx,0,0).applyQuaternion(o.quaternion)
        world.solids.push({x:x+a.x,z:z+a.z,r:.74,h:6.4})
      }
    }
 })
 await MeshoptDecoder.ready
 const distanceToDetail=low?33:54
 for(const [geo,{mat,items}] of batches){
    mat.side=T.FrontSide;mat.envMapIntensity=.26
    mat.map.anisotropy=8;mat.normalMap.anisotropy=4
    const kind=items[0].userData.module
    const range=kind==='Scree'?39:['Keep Drum','Crowned Spire','Pinnacle'].includes(kind)?206:134
    const make=(geometry,cast)=>{
      const b=new T.InstancedMesh(geometry,mat,items.length)
      b.castShadow=cast;b.receiveShadow=true
      b.count=0;b.visible=false;scene.add(b)
      return b
    }
    const batch=make(geo,true)
    let far
    if(range>distanceToDetail&&levels[kind]){
      const [n,src]=levels[kind]
      const index=new Uint16Array(n)
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer),n,2,Uint8Array.from(atob(src),c=>c.charCodeAt(0)))
      const lod=new T.BufferGeometry()
      for(const [key,attr] of Object.entries(geo.attributes))lod.setAttribute(key,attr)
      lod.setIndex(new T.BufferAttribute(index,1))
      far=make(lod,false)
    }
    for(const o of items)o.updateMatrix()
    nearby.push({batch,far,items,range:range*range})
 }
 for(const s of [-1,1]){
   await prop('p_brazier',s*3,-68,2,0,.48);fire(s*3,-68,1.7)
   for(const z of [-5,-15,-34,-47]){halo(s*4.3,2,z,0xff902e,3)}
 }
 await prop('kings-throne',0,-72,3.4,0,.8)
 site('throne',0,-70,'Claim the Mudwater Crown')
 for(const [x,z,h] of [[-3.4,5,1.64],[3.6,5,1.6],[-2,23,1.74],[3,27,1.67]]){
   await prop('p_lantern',x,z,h,0,.3);fire(x,z,h*.76)
 }
 await prop('b_skiff',11.7,7,1.2,-.35,0,-.23)
 site('fishing',9,7,'Fish the shallows')
 for(const [x,z] of [[-6,10],[5,32],[-69,57],[70,53]]){
   await prop('b_camp',x,z,1.45,0,.6);fire(x,z,.68)
   site('cooking',x,z,'Cook a meal')
 }
 for(const [x,z] of [[-7,6],[-8,14],[7,14],[-5,27],[6,26],[-6,35],[7,36],[-33,-15],[40,-19],[-69,62],[69,59]]){
   const tree=world.tree(x,z,z===35||z===36?5.2:z===26||z===27?5.3:9+Math.abs(x)%4,x);world.solids.push({x,z,r:.62})
   site('woodcutting',x,z,'Cut cypress',{tree})
 }
 for(const [x,z] of [[-3,9],[4,9],[-3,1],[5,19],[0,27],[36,-25],[-34,-16],[-70,60],[70,54],[12,-5]]){
   const bush=await prop('b_shrooms',x,z,.82,x)
   site('foraging',x,z,'Gather marsh herbs',{bush});halo(x,height(x,z)+.6,z,0x84ffae,1.5)
 }
 for(const [,x,z] of wrecks){
   const hull=await prop('b_skiff',x,z,1.8,.48,1.05)
   hull.rotation.z=.17
   await prop('b_camp',x+4,z+2,1.35,0,.6)
   fire(x+4,z+2,.68);site('cooking',x+4,z+2,'Cook a meal')
   const bush=await prop('b_shrooms',x-4,z-2,.8,x)
   site('foraging',x-4,z-2,'Gather marsh herbs',{bush})
   halo(x-4,height(x-4,z-2)+.6,z-2,0x74ffbe,1.5)
 }
 site('construction',0,32,'Build at Cypress Rise')
 const estate=await createEstate({scene,world,site,save,load,low})
 // Ore uses the fieldwork timing game. Pick dry points on each approach.
 const minerals=await load('home/settlers')
 const orePaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.19})
 for(const [index,[u,v]] of [[-9,22],[10,24],[31,-13],[-36,12],[-195,21],[199,12],[10,197],[-8,-198],[-236,-25],[232,-41],[-33,241],[44,-238]].entries()){
   const rare=index===3||index>=8
   let x=u,z=v
   for(let n=0;n<130;n++){
     x=u+Math.sqrt(n)*Math.cos(n*2.4);z=v+Math.sqrt(n)*Math.sin(n*2.4)
     if(height(x,z)>.32&&!world.solids.some(b=>Math.hypot(b.x-x,b.z-z)<(b.r||1)+1.6)&&!sites.some(b=>Math.hypot(b.x-x,b.z-z)<3.2))break
   }
   const bush=new T.Mesh(minerals.getObjectByName(rare?'Geode':'Vein').geometry,orePaint)
   bush.position.set(x,Math.max(height(x,z),0),z);bush.castShadow=!low;scene.add(bush)
   site('foraging',x,z,rare?'Mine star geode':'Mine bog iron',{vein:'ore'+index,rare,bush})
   if(index>=4){
     const dx=x>0?-4:4
     const tree=world.tree(x+dx,z,6,index+219)
     world.solids.push({x:x+dx,z,r:.55});site('woodcutting',x+dx,z,'Cut regional timber',{tree})
     const cluster=await prop('b_shrooms',x,z+4,.85,x,0,Math.max(0,height(x,z+4)))
     site('foraging',x,z+4,'Gather wild fibres',{bush:cluster})
   }
 }
 const build=estate.refresh
 for(const b of beasts){
   const o=await prop(b.id,b.x,b.z,b.h,b.id==='turtle'?0:-Math.PI/2,0,Math.max(-.3,height(b.x,b.z)))
   mounts.push(o);site('taming',b.x,b.z,'Befriend '+b.name,{beast:b})
 }
 const insignia=await load('world/regalia'),heraldry=regalia(insignia)
 const context={world,scene,site,load,save,heraldry}
 save.depths??={}
 for(const i of vaults.keys())save.depths[i]??={}
 const scenery=await decorate(context)
 const villageTick=await buildVillages(context)
 const villagersTick=await buildVillagers(context)
 const vaultTick=await buildVaults(context)
 const stonesTick=await trailStones(context,sites)
 const {createMonster}=await import('./monsters.js')
 const extraDefs=[...invaders,...dungeonFoes]
 const added=await Promise.all(extraDefs.map(([id,name,x,z,h])=>createMonster(id,h,load,insignia)))
 const thorns=[]
 let index=0
 for(const [id,name,x,z,h,hp,seal=0,boss=0,vault,guard] of [...enemyDefs,...extraDefs]){
   const extra=index>=enemyDefs.length
   const o=extra?added[index-enemyDefs.length]:seal===4?actor(await load(id),h,id):await prop(id,x,z,h,0,0,floor(x,z),seal===1?prepareRootbound:null)
   if(id==='colossus')thorns.push(thornCrown(o,await load('monsters/rootbound'),h,seal,low))
   index++
   if(extra||seal===4){o.position.set(x,floor(x,z),z);scene.add(o)}
   const ring=new T.Mesh(new T.RingGeometry(.93,1,64),new T.MeshBasicMaterial({color:0xff582e,side:T.DoubleSide,transparent:true,depthWrite:false}))
   ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring)
   o.visible=!(seal&save.seals)&&!(boss&&((save.bosses||0)&(1<<(boss-1))))
   const dungeon=vault!=null
   if(dungeon&&discovery(save,vault).fallen&(1<<guard))o.visible=false
   enemies.push({id,name,x,z,h,hp,max:hp,seal,boss,o,ring,dungeon,vault,guard,cd:1.3,wind:0,dead:o.visible?0:Infinity,pos:o.position})
   if(seal===1)bindRootbound(enemies.at(-1))
 }
 scene.combatants=enemies
 let lastX=Infinity,lastZ=Infinity
 return {heraldry,estate,sites,enemies,mounts,build,training,belfry,tick(t,p){
  for(const pulse of thorns)pulse(t)
  bellTick(t,p);processionTick(t,p);scenery(t,p);villageTick(t,p);villagersTick(t,p);vaultTick(t,p);stonesTick(t,p)
  if(p&&Math.hypot(p.x-lastX,p.z-lastZ)>4){
    lastX=p.x;lastZ=p.z
    for(const {batch,far,items,range} of nearby){
      batch.count=0
      if(far)far.count=0
      for(const o of items){
        const d=o.position.distanceToSquared(p)
        if(d>=range)continue
        const target=far&&d>distanceToDetail**2?far:batch
        target.setMatrixAt(target.count++,o.matrix)
      }
      for(const b of [batch,far])if(b){
        b.visible=b.count>0
        if(b.visible){b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere()}
      }
    }
  }
  if(p)for(const o of props){
    const distance=o.position.distanceToSquared(p)
    o.visible=distance<68*68
    o.setDetail?.(distance)
  }
  lights.forEach((s,i)=>s.material.opacity=.88+.12*Math.sin(t*6+i))
  for(const s of sites){
    if(s.tree)s.tree.scale.y=s.ready>t?.17:1
    if(s.bush)s.bush.visible=(!s.vein||!(save.settlement.mined[s.vein]>save.worldTime))&&s.ready<=t&&(!p||s.bush.position.distanceToSquared(p)<68*68)
  }
 }}
}
