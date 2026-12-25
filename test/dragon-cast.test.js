import test from 'node:test'
import assert from 'node:assert/strict'
import {resonance,windup,breathFrame} from '../dragon-cast.js'
import {dragonMotion} from '../dragon-motion.js'

test('Concord requires full charge, consumes once, expires on the game clock and resets on recall',()=>{
 const r=resonance()
 r.add(50);r.link(7)
 assert.equal(r.release(8),null)
 assert.equal(r.charge,75)
 r.add(50)
 assert.equal(r.charge,100)
 assert.equal(r.release(11.99),true)
 assert.equal(r.remaining(12),0)
 assert.equal(r.release(12),null)
 r.add(100);r.link(20)
 assert.equal(r.release(25),false)
 r.link(35);r.reset()
 assert.equal(r.charge,0);assert.equal(r.remaining(35),0)
})

test('All six casts reach the breath hit frame exactly once, without residual offsets or scale changes',()=>{
 const signatures=new Set()
 for(const kind of ['dark','ice','fire']){
   for(const variant of [18,19]){
     const contact=windup(kind,variant),cast={variant,contact,start:0}
     assert.equal(breathFrame(contact,contact),.54)
     const pose=dragonMotion(kind),base=dragonMotion(kind)
     let prev=-1
     for(let i=0;i<=100;i++){
       const t=i/60,h=breathFrame(t,contact)
       assert(h>prev);prev=h
       const args=[1/60,t,0,0,0,0,0,0,null,false,0]
       const curr=pose(...args,cast),rest=base(...args)
       assert.deepEqual(curr.scale,rest.scale)
       assert(Object.values(curr.angles).flat().every(Number.isFinite))
       if(i===30)signatures.add(JSON.stringify(curr.angles.Neck))
       if(!i||t>=contact+.64)assert.deepEqual(curr.angles,rest.angles)
     }
   }
 }
 assert.equal(signatures.size,6)
})
