import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {styles} from '../styles.js'
const hooks=registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {createReactions,techniqueProfile,strikeProfile}=await import('../reactions.js')
const {techniquePose,combatPose}=await import('../technique-motion.js')
const {ultimateWakes}=await import('../ultimate-wakes.js')
hooks.deregister()

function dummy(calm=false,boss=false){
 const scene=new T.Scene(),o=new T.Group(),spine=new T.Bone(),head=new T.Bone()
 spine.name='spine_03';head.name='head'
 o.add(spine);spine.add(head);scene.add(o)
 o.position.set(0,0,3)
 const e={o,pos:o.position,h:2,hp:200,boss}
 const hits=createReactions(scene,{cancel(){}},new T.Vector3(),()=>calm,()=>{})
 function blow(form){
   hits.beforeAnimation()
   hits.strike(e,strikeProfile(form),0,0xffdf94)
   return o.getObjectByName('Recoil')
 }
 const advance=dt=>{hits.beforeAnimation();hits.tick(dt)}
 return {blow,advance,head,spine,e,hits}
}

test('Follow-up preserves airborne velocity and a downward blow forces a landing',()=>{
 for(const hz of [30,60,120]){
   const {blow,advance,e}=dummy()
   const pivot=blow('rise')
   for(let i=0;i<hz/10;i++)advance(1/hz)
   const y=pivot.position.y
   assert.ok(y>.24)
   blow('cut');advance(0)
   assert.ok(Math.abs(pivot.position.y-y)<1e-6)
   advance(1/hz)
   assert.ok(pivot.position.y>y)
   const peak=pivot.position.y
   blow('smash');advance(.04)
   assert.ok(pivot.position.y<peak)
   advance(.12)
   assert.ok(pivot.position.y<=.001)
   advance(.8)
   assert.equal(pivot.position.length(),0)
   assert.deepEqual(e.o.position.toArray(),[0,0,3])
 }
 for(const args of [[true,false],[false,true]]){
   const {blow,advance}=dummy(...args)
   const pivot=blow('rise');advance(.14)
   assert.equal(pivot.position.y,0)
 }
})

test('A landing bends the torso without sliding the feet and settles cleanly',()=>{
 for(const hz of [30,60,120]){
   const {blow,advance,spine,e}=dummy()
   const pivot=blow('rise')
   let caught=false
   for(let i=1;i<=hz;i++){
     advance(1/hz)
     if(i/hz>.54&&pivot.position.y===0&&pivot.rotation.x<-.05&&spine.rotation.x<-.01)caught=true
   }
   assert.ok(caught)
   assert.equal(pivot.rotation.x,0)
   assert.equal(Math.abs(spine.rotation.x),0)
   assert.deepEqual(e.pos.toArray(),[0,0,3])
 }
})

test('Body leads the head, reverses without a pop and restores the sampled clip',()=>{
 const {blow,advance,spine,head,hits}=dummy()
 head.rotation.y=.36
 const base=head.quaternion.clone()
 blow('bash');advance(.021)
 assert.ok(Math.abs(spine.rotation.x)>.001)
 assert.ok(head.quaternion.angleTo(base)<1e-6)
 advance(.065)
 assert.ok(head.quaternion.angleTo(base)>.01)
 const before=head.quaternion.clone()
 blow('drain');advance(0)
 assert.ok(head.quaternion.angleTo(before)<1e-6)
 advance(.115)
 assert.ok(spine.rotation.x<0)
 hits.reset()
 assert.ok(head.quaternion.angleTo(base)<1e-6)
 assert.ok(Math.abs(spine.rotation.x)<1e-6)
})

test('The last downward staff and elemental hits react differently from their earlier beats',()=>{
 for(const [id,variant,lastSlam] of [['staff',18,false],['staff',19,true],['elements',18,true],['elements',19,false]]){
   const m={...styles[id].moves[5],variant},beats=m.beats
   const profile=beat=>techniqueProfile({id,m,beats,beat,chain:0},false)
   assert.equal(profile(0).finish,false)
   assert.equal(profile(beats.length-1).finish,true)
   assert.equal(profile(beats.length-1).slam,lastSlam)
 }
})

test('A fast link retains wrist velocity at entry and samples the unmodified contact pose',()=>{
 const pose=combatPose()
 const action=(slot,age)=>{
   const m=styles.staff.moves[slot]
   return {m,age,id:'staff',chain:0,beats:m.beats||[m.contact]}
 }
 const a=action(1,.38),b=action(0,0)
 const step=(technique,dt)=>pose({technique},dt)
 const start=step(a,.01)
 a.age+=.01
 const end=step(a,.01)
 const entry=step(b,.01)
 assert.deepEqual(entry,end)
 b.age=.001
 const next=step(b,.001)
 const before=(end.pitch-start.pitch)/.01,after=(next.pitch-entry.pitch)/.001
 assert.ok(Math.abs(before)>.1)
 assert.ok(Math.abs(before-after)<.25)
 b.age=b.m.contact
 assert.deepEqual(step(b,.02),techniquePose(b))
})

test('A slow asset cannot delay combat and only the final beat uses the new mesh',async()=>{
 const bytes=readFileSync(new URL('../art/ultimate-wakes.glb',import.meta.url))
 assert.ok(bytes.length<96*1024)
 const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
 const model=new T.Group()
 for(const mesh of gltf.meshes){
   const p=mesh.primitives[0]
   assert.equal(gltf.accessors[p.attributes.COLOR_0].type,'VEC4')
   assert.equal(gltf.accessors[p.attributes.TEXCOORD_0].type,'VEC2')
   const o=new T.Mesh()
   o.name=mesh.name;model.add(o)
 }
 const asset=Promise.resolve(model)
 let calls=0
 const wakes=ultimateWakes(asset,()=>calls++,false,()=>false)
 const m=styles.staff.moves[5],a={m,dir:new T.Vector3(0,0,1),beats:m.beats,beat:m.beats.length-1}
 assert.equal(wakes(a,new T.Vector3(),0xffffff),false)
 await asset
 assert.equal(wakes(a,new T.Vector3(),0xffffff),true)
 assert.equal(wakes({...a,beat:0},new T.Vector3(),0xffffff),false)
 assert.equal(calls,1)
})
