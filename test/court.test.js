import {registerHooks} from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {memories} from '../court-story.js'
import {objective} from '../frontier.js'

test('Sage remembers either seal order, the coronation, the core and each ending',()=>{
 for(const seals of [1,2]){
  const save={seals,story:{}}
  assert.equal(memories(save).length,2)
  save.seals=3
  assert.equal(memories(save).length,3)
  assert.match(objective(save,0)[0],/Sage.*Razz/)
  save.seals=7
  assert.equal(memories(save).length,4)
  save.crowned=true
  assert.equal(memories(save).length,5)
  save.bosses=7
  assert.equal(memories(save).length,6)
  save.bosses=15
  assert.equal(memories(save).length,7)
  for(const ending of ['share','bind']){
   save.story.ending=ending
   const scenes=memories(JSON.parse(JSON.stringify(save)))
   assert.equal(scenes.length,8)
   assert.match(scenes.at(-1).title,ending==='share'?/windows/:/petition/)
  }
 }
})

registerHooks({resolve(id,ctx,next){
 const ref=id==='three'?'three.module.js':id.startsWith('three/addons/')?id.slice(13):null
 return next(ref?new URL('../vendor/'+ref,import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
globalThis.self=globalThis
T.ImageLoader.prototype.load=function(url,done){queueMicrotask(()=>done?.({width:32,height:32}));return {}}
for(const id of ['razz','sage'])test(id+' · complete skins, moving joints and grounded poses',async()=>{
 const b=await readFile(new URL('../art/'+id+'.glb',import.meta.url))
 const {scene,animations}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const bot=id==='razz'
 const clips=bot?['idle','attack','special','hit','walk','death','taunt','plead']:['idle','greet','bow','bless','reach']
 assert.ok(b.length<(bot?5:3)*1024*1024)
 let shoes
 scene.traverse(o=>{
  if(!o.isMesh)return
  assert.ok(o.isSkinnedMesh)
  assert.equal(o.skeleton.bones.length,bot?87:80)
  if(/Shoewear|flipflops/.test(o.name))shoes=o
  const w=o.geometry.attributes.skinWeight
  for(let i=0;i<w.count;i++)assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.001)
 })
 const mixer=new T.AnimationMixer(scene)
 for(const name of clips){
  const clip=animations.find(a=>a.name===name)
  assert.ok(clip?.duration>0)
  mixer.clipAction(clip).setLoop(T.LoopOnce).play().clampWhenFinished=true
  const wrist=scene.getObjectByName(bot?'hand_r':'RightHand')
  const start=new T.Vector3(),at=new T.Vector3(),ground=[]
  let travel=0
  for(let i=0;i<=12;i++){
   mixer.setTime(clip.duration*i/12)
   scene.updateMatrixWorld(true)
   wrist.getWorldPosition(at)
   if(!i)start.copy(at)
   travel=Math.max(travel,start.distanceTo(at))
   shoes.computeBoundingBox()
   ground.push(shoes.boundingBox.min.y)
  }
  assert.ok(ground.every(y=>Math.abs(y-(bot?-.001:.014))<.025),name+' foot contact')
  assert.ok(travel>.02)
  mixer.stopAllAction()
 }
})
