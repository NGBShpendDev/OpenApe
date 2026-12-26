import {vaultCenter} from '../biomes.js'
import {registerHooks} from 'node:module'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import {vaults,layout,dungeonFoes,depthIndex,vaultGoal} from '../depths.js'
import {distanceTo} from '../parkour.js'
import {invaders} from '../frontier.js'
import {createEcology,refuge} from '../ecology.js'

// Exercise actual exported meshes and animation in Node. Texture decoding,
// DOM and the WebGL draw itself are intentionally left to the browser suite.
registerHooks({resolve(id,ctx,next){
 const ref=id==='three'?'three.module.js':id.startsWith('three/addons/')?id.slice(13):null
 return next(ref?new URL('../vendor/'+ref,import.meta.url).href:id,ctx)
}})
const T=await import('three')
globalThis.window=globalThis.self=globalThis
globalThis.location={search:'',href:'http://localhost/'}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})}),addEventListener(){}}
globalThis.addEventListener=()=>{}
globalThis.matchMedia=()=>({matches:false})
T.ImageLoader.prototype.load=function(url,done){queueMicrotask(()=>done?.({width:32,height:32}));return {}}
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
const {clone}=await import('three/addons/utils/SkeletonUtils.js')
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const cache=new Map()
async function parse(id){
 const buf=await readFile(new URL('../art/'+id+'.glb',import.meta.url))
 return loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
}
async function load(id){
 if(!cache.has(id))cache.set(id,parse(id))
 const src=await cache.get(id)
 const o=clone(src.scene);o.animations=src.animations;return o
}
const {buildVillages}=await import('../villages.js')
const {buildVillagers}=await import('../villagers.js')
const {buildVaults}=await import('../vault-scenes.js')
const {height}=await import('../world.js')
const {createWildlife}=await import('../wildlife.js')
const {vaultStory}=await import('../vault-story.js')
const {createMonster}=await import('../monsters.js')
const scene=new T.Scene(),world={solids:[]},sites=[],save={story:{},depths:[{},{},{},{}],ward:0,logs:3}
function site(type,x,z,label,extra){const s={type,x,z,label,...extra};sites.push(s);return s}
const args={save,site,world,scene,load}
test('Four villages, 12 moving local interactions and their Blender props',async()=>{
 const a=await buildVillages(args),b=await buildVillagers(args)
 const residents=sites.filter(s=>s.kind==='villager')
 assert.equal(residents.length,12)
 for(const [i,d] of vaults.entries()){
   const town=scene.getObjectByName(d.village),p=town.position
   assert.equal(height(p.x,p.z).toFixed(1),'1.6')
   const locals=residents.filter(s=>s.actor.region===i)
   const start=locals.map(s=>[s.x,s.z])
   assert.equal(locals.length,3)
   let moved=false
   for(let j=0;j<120;j++){
     a(j/15,p);b(j/15,p)
     if(locals.some((s,k)=>Math.hypot(s.x-start[k][0],s.z-start[k][1])>.5))moved=true
   }
   assert.equal(town.visible,true)
   assert(moved,d.village+' has a working patrol')
   assert(locals.every(s=>s.actor.lines.length>=2&&Math.hypot(s.x-p.x,s.z-p.z)<24))
 }
 scene.updateMatrixWorld(true)
 scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name))
})
test('Dungeons load, seals constrain entry and gate collision clears with both shrines',async()=>{
 const tick=await buildVaults(args)
 const p=new T.Vector3()
 let time=0,choices,exp=0
 const noop=()=>{}
 const use=vaultStory({save,persist:noop,close:noop,finish:noop,hud:{toast:noop,reveal:noop},
   skills:{award:(_,xp)=>exp+=xp},talk:(_a,_b,_c,cs)=>choices=cs,teleport:(x,z)=>p.set(x,height(x,z),z)})
 for(const [i,d] of vaults.entries()){
   const s=save.depths[i],{cx}=layout(i)
   const action=(kind,index)=>use(sites.find(a=>a.kind===kind&&a.vault===i&&a.index===index))
   const door=()=>world.solids.some(a=>distanceTo(a,cx,-42)<.4)
   use(sites.find(a=>a.actor?.region===i));choices[0][1]();choices[0][1]()
   assert(s.known)
   action('vaultDoor');choices[0][1]()
   assert.equal(depthIndex(p.x),i)
   assert.equal(p.y,1.6)
   tick(time+=.05,p)
   assert(scene.getObjectByName(d.name).visible)
   assert(door())
   action('shrine',0);assert(!s.lit)
   s.fallen=1;action('shrine',0);assert.equal(s.lit,1);assert(door())
   s.fallen=3;action('shrine',1)
   for(let j=0;j<40;j++)tick(time+=.08,p)
   assert.equal(s.lit,3);assert(!door())
   assert.match(vaultGoal(save,i)[0],/Defeat/)
   s.fallen=7;action('treasure');choices[0][1]()
   assert.equal(s.taken,true);assert.equal(exp,(i+1)*125)
   action('vaultExit');assert.equal(depthIndex(p.x),-1)
 }
 assert.equal(save.ward,8)
 scene.updateMatrixWorld(true)
 scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name))
})
test('Patrol routes, wildlife and vault enemies update without relying on rendering',async()=>{
 const defs=[...invaders,...dungeonFoes]
 const enemies=defs.map(([id,name,x,z,h,hp,seal,boss,vault,guard])=>({id,name,x,z,h,hp,max:hp,seal,boss,vault,guard,dungeon:vault!=null,pos:new T.Vector3(x,height(x,z),z),o:new T.Group()}))
 for(const e of enemies)e.o=await createMonster(e.id,e.h,load)
 const eco=createEcology(enemies,world,height)
 const wild=await createWildlife(scene,load,height,{emit(){}},eco.blocked)
 assert(wild.animals.length>50)
 const p=new T.Vector3(-206,1.6,0)
 for(let j=0;j<240;j++){
   eco.update(j/30,1/30,p,0,1,0,wild.animals)
   wild.tick(j/30,1/30,p,enemies,false)
   for(const e of enemies)if(e.roam){
     eco.patrol(e,j/30,1/30)
     assert(e.pos.toArray().every(Number.isFinite))
     assert(!refuge(e.pos))
   }
 }
 for(const e of enemies.filter(e=>e.dungeon)){
   assert(!e.roam)
   const model=e.o
   model.animate('idle',.05,1);model.animate('attack',.1,1)
   model.updateMatrixWorld(true)
   model.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
 }
})
test('Gameplay imports and assembled realm preserve villagers, encounters and separate save flags',async()=>{
 globalThis.document.getElementById=()=>({addEventListener(){}})
 globalThis.document.body=globalThis.document.documentElement={classList:{toggle(){},contains(){return false}}}
 const game=await import('../main.js')
 assert.equal(typeof game.start,'function')
 const {furnish}=await import('../realm.js')
 const localScene=new T.Scene(),map={solids:[],tree:()=>new T.Group()}
 const progress={house:0,tamed:[],seals:0,bosses:0,story:{},depths:{2:{fallen:3,lit:3}}}
 const source=GLTFLoader.prototype.loadAsync
 try{
   GLTFLoader.prototype.loadAsync=async path=>parse(path.slice('./art/'.length,-4))
   if(process.env.RESIDENT_POSES){
     const {sample}=await import('../blender/resident-poses.js')
     const {writeFile}=await import('node:fs/promises')
     await writeFile(process.env.RESIDENT_POSES,JSON.stringify(await sample()))
   }
   const r=await furnish(localScene,map,progress)
   assert.equal(r.enemies.filter(e=>e.dungeon).length,12)
   assert.equal(r.enemies.filter(e=>e.dungeon&&e.dead).length,2)
   assert.equal(r.sites.filter(s=>s.kind==='villager').length,12)
   let t=0
   for(const [x,z] of [[0,12],[-180,1],[180,2],[0,180],[0,-180],[vaultCenter(0),0],[vaultCenter(2),-51],[0,12]]){
     r.tick(t+=.1,new T.Vector3(x,height(x,z),z))
     localScene.updateMatrixWorld(true)
     localScene.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite),o.name))
   }
 }finally{GLTFLoader.prototype.loadAsync=source}
})

test('Animated boot contacts leave bounded fading tracks only on exposed terrain',async()=>{
 const {groundContact}=await import('../ground-contact.js')
 const root=new T.Group(),scene=new T.Scene()
 for(const [i,name] of ['foot_l','foot_r'].entries()){
   const bone=new T.Bone()
   bone.name=name;bone.position.set(.15-.3*i,.112+i*.28,0)
   root.add(bone)
 }
 const update=groundContact(scene,{root},()=>1,[],[])
 const [batch]=scene.children
 const tracks=()=>Array.from(batch.geometry.getAttribute('density').array.slice(0,batch.count)).filter(a=>a<0)
 function step(x,t,ride=false){
   root.position.set(x,1,0)
   update(root.position,t,true,ride)
   assert.ok(batch.instanceMatrix.array.every(Number.isFinite))
 }
 step(0,0)
 assert.equal(tracks().length,1)
 assert.ok(Math.abs(batch.instanceMatrix.array[16*(batch.count-1)+12]-.15)<.001)
 const before=tracks()[0]
 step(0,6,true)
 assert.ok(tracks()[0]>before)
 step(0,8,true)
 assert.equal(tracks().length,0)
 for(let i=0;i<40;i++)step(i*.25,8+i*.1)
 assert.equal(tracks().length,22)
 step(180,19)
 assert.equal(tracks().length,0)
 step(vaultCenter(0),20)
 assert.equal(tracks().length,0)
})

test('Rootbound claw reaches the floor at telegraph expiry without offsetting the boss',async()=>{
 const {prepareRootbound,bindRootbound}=await import('../rootbound-motion.js')
 const {fit}=await import('../scene.js')
 const shared=(await load('colossus')).animations.find(a=>a.name==='attack').tracks.find(t=>t.name==='Hips.position')
 const source=shared.values.slice()
 for(const fps of [24,60,120]){
   const o=fit(prepareRootbound(await load('colossus')),5.2)
   const e={o,wind:1.25,duration:1.25},dt=1/fps
   bindRootbound(e)
   o.animate('idle',dt)
   const hips=o.getObjectByName('Hips'),v=new T.Vector3()
   assert.ok(Math.abs(hips.getWorldPosition(v).x)<.1)
   e.attack={special:true}
   while(e.wind>0){
     o.animate('special',dt)
     e.wind=Math.max(0,e.wind-dt)
   }
   e.attack=null
   o.animate('special',dt)
   o.updateMatrixWorld(true)
   const skin=o.getObjectByProperty('isSkinnedMesh',true)
   const joint=skin.skeleton.bones.findIndex(b=>b.name==='RightHand')
   let lowest=Infinity
   const indices=skin.geometry.attributes.skinIndex
   for(let i=0;i<indices.count;i++){
     if(indices.getX(i)!==joint&&indices.getY(i)!==joint)continue
     skin.getVertexPosition(i,v)
     lowest=Math.min(lowest,v.applyMatrix4(skin.matrixWorld).y)
   }
   assert.ok(Math.abs(lowest)<.035)
   assert.ok(o.position.length()===0)
 }
 assert.deepEqual(shared.values,source)
})

test('High Road rigs keep both levels of detail intact through charge, release and collapse',async()=>{
 const {districts}=await import('../marches.js')
 const {species,embody}=await import('../highborn.js')
 const gear=await load('highborn/crests')
 const mesh=(kit,key)=>new T.Mesh(kit.getObjectByName(key).geometry)
 for(const d of districts){
   const name=species[d.i],master=await load('highborn/'+name)
   const e={x:d.i,rank:'warden',pos:new T.Vector3(),o:new T.Group(),turn:3,phase:3,attack:{gesture:4},duration:1,wind:1}
   const p=new T.Vector3()
   embody(e,d,[master,gear],mesh,p,false)
   const skin=e.o.getObjectByName(name)
   assert.notEqual(skin.skeleton,master.getObjectByName(name).skeleton)
   assert.ok(skin.material.map)
   for(const range of [6,28]){
     p.z=range
     for(let f=0;f<=32;f++){
       e.wind=1-f/32
       e.o.animate('special',1/32)
       if(f!==22&&f!==32)continue
       e.o.updateMatrixWorld(true)
       const {index,attributes:{position}}=skin.geometry
       assert.equal(index.count>60000,range===6)
       // A hard left/right weight split can pull adjacent root tips apart.
       const posed=new Float32Array(position.count*3),v=new T.Vector3()
       for(let j=0;j<position.count;j++)skin.getVertexPosition(j,v).toArray(posed,j*3)
       const a=new T.Vector3(),b=new T.Vector3()
       let tear=0
       for(let j=0;j<index.count;j++){
         const x=index.getX(j),y=index.getX(j%3===2?j-2:j+1)
         const before=a.fromBufferAttribute(position,x).distanceTo(b.fromBufferAttribute(position,y))
         if(before<.015)tear=Math.max(tear,a.fromArray(posed,x*3).distanceTo(b.fromArray(posed,y*3))-before)
       }
       assert.ok(tear<.09,d.village+' · '+range+' m · '+f+' · '+tear)
     }
   }
   e.attack=null
   for(let j=0;j<42;j++)e.o.animate('death',1/30)
   assert.ok(e.o.children[0].scale.x<.04)
   e.o.animate('idle',1/30)
   assert.equal(e.o.children[0].scale.x,1)
   e.o.userData.release()
 }
})
