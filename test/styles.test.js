import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {routes} from '../combat-links.js'
import {createSchools,schools,styles} from '../styles.js'
const hook=registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {strikeProfile,staggerTime,createReactions}=await import('../reactions.js')
const {techniquePose,combatPose}=await import('../technique-motion.js')
hook.deregister()

test('Legacy Magic progression survives and styles keep separate XP and prerequisites',()=>{
 const save={skills:{magic:{xp:100,learned:[0]}}}
 let copy
 const open=()=>createSchools(save,{level:()=>2},()=>{copy=structuredClone(save)})
 const book=open()
 assert.equal(save.style,'magic')
 assert.equal(book.has('magic',0),true)
 assert.equal(book.train('magic',1),false)
 for(const id of schools.slice(1)){
   assert.equal(book.points(id),0)
   assert.equal(book.train(id,0),false)
   assert.equal(book.earn(id,44),false)
   assert.equal(book.earn(id,1),true)
   assert.equal(book.train(id,1),false)
   assert.equal(book.train(id,0),true)
   assert.equal(book.train(id,0),false)
   book.earn(id,615)
   assert.equal(book.rank(id),6)
   // The shared foundation now opens the center branch immediately.
   assert.equal(book.train(id,5),true)
   assert.equal(book.train(id,16),false)
   for(const i of [3,4,1,2])assert.equal(book.train(id,i),true)
   assert.equal(book.points(id),0)
   assert.equal(book.earn(id,1),false)
 }
 assert.deepEqual(copy.skills.magic,{xp:100,learned:[0]})
 assert.equal(book.moveFor('staff',0).reach,4.5)
 assert.equal(book.moveFor('elements',0).radius,5)
 assert.equal(book.moveFor('warden',3).cost,8)
 assert.equal(book.moveFor('sky',2).travel,11)
 const restored=createSchools(copy,{level:()=>2},()=>{})
 for(const id of schools.slice(1))assert.ok(restored.has(id,5))
})

test('Every technique has a finite windup, timed contacts, and a complete recovery',()=>{
 const names=new Set(),ultimates=new Set()
 for(const id of schools){
   assert.equal(styles[id].moves.length,6)
   for(const [i,m] of styles[id].moves.entries()){
     names.add(m.name)
     if(i===5){assert.ok(m.ultimate);ultimates.add(m.form)}
     if(id==='magic'&&i<5)continue
     const beats=m.beats||[m.contact]
     assert.equal(beats[0],m.contact)
     for(const [j,t] of beats.entries()){
       assert.ok(t>(beats[j-1]||0)&&t<m.duration)
     }
     for(let frame=0;frame<=60;frame++){
       const pose=techniquePose({age:m.duration*frame/60,chain:2,beats,id,m})
       for(const [name,v] of Object.entries(pose)){
         assert.ok(Number.isFinite(v),m.name+' '+name)
         if(frame===0||frame===60){
           const diff=['turn','flip'].includes(name)?1-Math.cos(v):v
           assert.ok(Math.abs(diff)<.001,m.name+' '+name+' was '+v)
         }
       }
     }
   }
 }
 assert.equal(names.size,30)
 assert.equal(ultimates.size,5)
})

test('Pressure decays, staggers once and leaves a retaliation window',()=>{
 const e={hp:1000,h:2},tap=strikeProfile('cut'),heavy=strikeProfile('smash')
 for(let i=0;i<4;i++)assert.equal(staggerTime(e,tap,i*.31),0)
 assert.ok(staggerTime(e,tap,1.24)>0)
 assert.equal(staggerTime(e,heavy,2.1),0)
 assert.ok(staggerTime(e,heavy,3.4)>0)
 for(const blocked of [{seal:1},{boss:2},{stunned:10},{frozen:10},{hp:0}]){
   assert.equal(staggerTime({hp:150,h:2,...blocked},heavy,5),0)
 }
 const spaced={hp:500,h:2}
 for(let i=0;i<10;i++)assert.equal(staggerTime(spaced,tap,i),0)
})

test('A crowd shares one impact, with reversible bone recoil and no root movement',()=>{
 const scene=new T.Scene(),origin=new T.Vector3(),sounds=[]
 const hits=createReactions(scene,{cancel(){}},origin,()=>false,(...args)=>sounds.push(args))
 const o=new T.Group(),head=new T.Bone()
 head.name='Head';o.add(head);o.position.set(3,0,-4)
 const e={o,pos:o.position,h:2,hp:100}
 hits.strike(e,strikeProfile('cut',false,-1),1,0xffaa00)
 const elite=new T.Group()
 elite.position.set(-4,0,3)
 hits.strike({o:elite,pos:elite.position,h:6,hp:500,boss:1},strikeProfile('spin',true,1),1,0xffaa00)
 hits.tick(.05)
 assert.deepEqual(sounds,[[.078,1,false]])
 assert.ok(head.quaternion.angleTo(new T.Quaternion())>.005)
 assert.deepEqual(o.position.toArray(),[3,0,-4])
 hits.beforeAnimation()
 assert.equal(head.quaternion.angleTo(new T.Quaternion()),0)
 hits.tick(.6)
 assert.equal(o.getObjectByName('Recoil').position.length(),0)
 assert.equal(scene.children.filter(o=>o.visible).length,0)
})

test('Buffered Staff links preserve the outgoing stroke and finish in the new pose',()=>{
 const sample=combatPose()
 const action=(i,age)=>({id:'staff',chain:0,m:styles.staff.moves[i],beats:[styles.staff.moves[i].contact],age})
 const outgoing=sample({technique:action(1,.39)},1/60)
 const incoming=action(0,0)
 const transition=sample({technique:incoming},1/60)
 assert.ok(Math.abs(outgoing.pitch-transition.pitch)<.16)
 for(let i=1;i<=9;i++){
   incoming.age=i/60
   const pose=sample({technique:incoming},1/60)
   if(i===9)assert.deepEqual(pose,techniquePose(incoming))
 }
})

test('Buffered finishers pick up the previous pose at any frame rate and arrive on the hit',()=>{
 for(const [id,route] of Object.entries(routes)){
   if(id==='magic')continue
   for(const branch of route.branches){
     const m=styles[id].moves[branch.key-1],beats=m.beats||[m.contact]
     const a={id,m,chain:0,branch,beats,age:m.contact}
     const base=techniquePose({...a,branch:null})
     const linked=techniquePose(a)
     assert.ok(Object.keys(base).some(k=>Math.abs(linked[k]-base[k])>.2),branch.name)
     for(const hz of [20,30,60,144]){
       const sample=combatPose(),prior=styles[id].moves[route.open[1]-1]
       const out=sample({technique:{id,m:prior,age:prior.contact+.09,chain:0,beats:[prior.contact]}},1/hz)
       a.age=0
       const entry=sample({technique:a},1/hz)
       for(const k in out){
         const delta=out[k]-entry[k]
         assert.ok(Math.abs(k==='turn'?Math.atan2(Math.sin(delta),Math.cos(delta)):delta)<1e-6,branch.name+' '+k)
       }
       for(a.age=1/hz;a.age<m.contact;a.age+=1/hz)sample({technique:a},1/hz)
       a.age=m.contact
       assert.deepEqual(sample({technique:a},1/hz),linked)
     }
   }
 }
})

test('A reversed strike picks up the current root and joint recoil without a neutral frame',()=>{
 const scene=new T.Scene(),o=new T.Group(),head=new T.Bone()
 head.name='Head';o.add(head);o.position.set(2,0,1)
 const e={o,pos:o.position,h:2,hp:200,boss:1}
 const hits=createReactions(scene,{},new T.Vector3(),()=>false,()=>{})
 hits.strike(e,strikeProfile('cross',false,1),0,0xffffff)
 hits.tick(.074)
 const pivot=o.getObjectByName('Recoil')
 const start=pivot.position.clone(),turn=pivot.quaternion.clone(),bend=head.quaternion.clone()
 assert(start.length()>.01)
 hits.beforeAnimation()
 hits.strike(e,strikeProfile('cross',false,-1),.074,0xffffff)
 hits.tick(0)
 assert(start.distanceTo(pivot.position)<1e-6)
 assert(turn.angleTo(pivot.quaternion)<1e-6)
 assert(bend.angleTo(head.quaternion)<1e-6)
 hits.beforeAnimation()
 hits.tick(.093)
 assert(pivot.rotation.y<0)
 hits.reset()
 assert.equal(head.quaternion.angleTo(new T.Quaternion()),0)
 assert.deepEqual(o.position.toArray(),[2,0,1])
})

test('Only a confirmed beat checks the weapon and every style settles before its next beat',()=>{
 for(const id of schools){
   for(const m of styles[id].moves){
     if(!m.contact||!m.power)continue
     const beats=m.beats||[m.contact]
     for(const [i,time] of beats.entries()){
       const sample=(age,contactBeat)=>techniquePose({id,m,age,beats,chain:0,contactBeat})
       assert.deepEqual(sample(time,i),sample(time))
       assert.notDeepEqual(sample(time+.05,i),sample(time+.05))
       const next=beats[i+1]??m.duration
       assert.deepEqual(sample(next,i),sample(next))
     }
   }
 }
})
