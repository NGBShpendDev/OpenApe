import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {families,variant,affinity,rollElite,chant} from '../resonance.js'
import {recover} from '../encounters.js'
import {major} from '../battlecraft.js'

test('Every Choir actor has six moving Blender parts and all architectural modules',()=>{
 const buf=readFileSync(new URL('../art/resonance/choir.glb',import.meta.url))
 assert.equal(buf.readUInt32LE(8),buf.length)
 const doc=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)))
 for(const [i] of families.entries()){
   const tracks=doc.animations.filter(a=>a.name.startsWith('F'+i))
   assert.equal(tracks.length,6)
   for(const a of tracks)assert.equal(doc.accessors[a.samplers[0].input].max[0],6)
 }
 for(const key of ['Arcade','Spire','Snare','Orrery','Diadem','Reliquary','Teeth','Paving']){
   const g=doc.meshes.find(o=>o.name===key)
   assert.ok(g&&g.primitives[0].attributes.COLOR_0!=null)
 }
})
test('Elite rolls are seeded, bounded, rare and grant distinct abilities',()=>{
 let count=0
 for(let i=0;i<600;i++){
   const drop=rollElite(12,i,5)
   assert.deepEqual(drop,rollElite(12,i,5))
   if(!drop)continue
   count++
   assert.equal(new Set(drop.mods).size,drop.mods.length)
   assert.ok(drop.mods.every(m=>m>=0&&m<=3))
 }
 assert.ok(count>35&&count<100)
 assert.ok(rollElite(0,0,0,true))
})
test('Boss verses use valid telegraphs, respect weaknesses and end in punish windows',()=>{
 const moves=new Set()
 for(const family of families){
   const e={family,pos:{x:2,z:-6},phase:3,turn:0,sovereign:true,beat:1}
   assert.ok(major(e))
   assert.ok(affinity(e,family.weak,0,0)>1&&affinity(e,family.resist,0,0)<1)
   for(let n=1;n<=3;n++){
     let zones=0
     const a=chant(e,{x:0,z:0},{d:6,yaw:0,disc:(p,w,r=0)=>{assert.ok(w>r);zones++},lane:(a,w,l)=>{assert.ok(w>0&&l>0);zones++},petals:()=>zones++})
     assert.ok(zones&&a.duration>.7&&a.hint)
     assert.equal(a.beat,n);moves.add(a.name)
     if(n===1)e.turn++
     recover(e,a,4)
   }
   assert.equal(e.beat,0);assert.ok(e.openUntil>4)
 }
 assert.equal(moves.size,15)
})
test('Endgame revisits rotate the order, intensify combat and bound cast speed',()=>{
 const a=variant(1,1),b=variant(1,2)
 assert.notEqual(a.order,b.order);assert.notEqual(a.curse,b.curse)
 assert.ok(b.hp>a.hp&&b.power>a.power&&variant(1,50).tempo<1.4)
})
