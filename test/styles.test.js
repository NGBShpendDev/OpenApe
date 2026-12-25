import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createSchools,schools,styles} from '../styles.js'
const hook=registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const {techniquePose}=await import('../technique-motion.js')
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
   book.earn(id,900)
   assert.equal(book.rank(id),6)
   for(const i of [3,4])assert.equal(book.train(id,i),true)
   assert.equal(book.train(id,5),false)
   for(const i of [1,2,5])assert.equal(book.train(id,i),true)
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
