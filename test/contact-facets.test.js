import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {styles} from '../styles.js'

const hooks=registerHooks({resolve(id,ctx,next){
 return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {strikeFlow}=await import('../strike-flow.js')
const {combatPose,techniquePose}=await import('../technique-motion.js')
hooks.deregister()

const bytes=readFileSync(new URL('../art/strike-flow.glb',import.meta.url))
const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
const shapes=['Cinder','Prism','Spray','Channel','Lance','Plume']
test('The contact export keeps one tinted primitive per shape and stays under 84 KiB',()=>{
 assert.ok(bytes.length<84*1024)
 for(const name of [...shapes,'Edge','Orbit','Brace','Jet','Fracture','Splinter']){
   const mesh=gltf.meshes.find(m=>m.name===name)
   assert.equal(mesh?.primitives.length,1,name)
   const {attributes,indices}=mesh.primitives[0]
   assert.equal(gltf.accessors[attributes.COLOR_0].type,'VEC4')
   assert.equal(gltf.accessors[attributes.TEXCOORD_0].type,'VEC2')
   assert.ok(gltf.accessors[indices].count<=1800)
 }
})

test('A hit starts a single contact batch even with an older cached export',()=>{
 for(const legacy of [false,true])for(const calm of [false,true]){
   const model=new T.Group(),p=new T.Vector3(),at=new T.Vector3(0,1,3)
   for(const {name} of gltf.meshes){
     if(legacy&&shapes.includes(name))continue
     const mesh=new T.Mesh()
     mesh.name=name
     model.add(mesh)
   }
   const calls=[]
   function batch(geometry,color,n,d,run){
     calls.push(geometry.userData.flow)
     assert.ok(n>0&&n<=(calm?1:4))
     for(let i=0;i<n;i++)for(const fraction of [0,.1,.5,.95]){
       const q=new T.Object3D()
       run(q,fraction,i,i*Math.PI*2/n)
       q.updateMatrix()
       assert.ok(q.matrix.elements.every(Number.isFinite))
     }
   }
   const flow=strikeFlow(model,p,batch,true,()=>calm,()=>false)
   for(let i=0;i<5;i++)flow.spell(i,at,0xffffff)
   assert.deepEqual(calls,legacy?['Orbit','Jet','Orbit','Fracture','Fracture']:
     ['Orbit','Cinder','Orbit','Prism','Channel'])
   const e={pos:at,h:2}
   for(const id of ['staff','warden','sky','elements']){
     for(const m of styles[id].moves.slice(0,5)){
       const prev=calls.length
       const a={m,e,beat:0,chain:0,dir:new T.Vector3(0,0,1)}
       flow.technique(a,[],0xffffff)
       assert.equal(calls.length,prev+Number(!m.power))
       if(m.power)flow.technique(a,[e],0xffffff)
       assert.equal(calls.length,prev+1,m.name)
       flow.technique({...a,branch:{}},[e],0xffffff)
       assert.equal(calls.length,prev+1,'avoid duplicate finishers')
     }
   }
   assert.deepEqual(at.toArray(),[0,1,3])
 }
})

test('Heavy follow-through hands off smoothly before the next fast hit',()=>{
 for(const [id,slot] of [['staff',3],['sky',3],['warden',4],['elements',4]]){
   const m=styles[id].moves[slot],next=styles[id].moves[0]
   for(const hz of [30,60,120]){
     const pose=combatPose()
     const step=technique=>pose({technique},1/hz)
     const a={id,m,beats:[m.contact],chain:0,contactBeat:0,age:m.contact+.1}
     step(a)
     a.age+=1/hz
     const end=step(a)
     const b={id,m:next,beats:[next.contact],chain:0,age:0}
     assert.deepEqual(step(b),end)
     for(b.age=1/hz;b.age<next.contact;b.age+=1/hz)assert.ok(Object.values(step(b)).every(Number.isFinite))
     b.age=next.contact
     assert.deepEqual(step(b),techniquePose(b))
   }
 }
})
