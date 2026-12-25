import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {radius,vaultCenter} from '../biomes.js'
import {coasts,seaHeight} from '../shoals.js'
import {depthIndex,layout} from '../depths.js'
import {migrateMap,marchAt,marches,stones,survey,passages,discoveries,readRoute} from '../outlands.js'

test('All eight beacon roads, the entire high road and the 24 landmark connections stay dry',()=>{
 for(const m of marches){
   const d=coasts[m.i]
   for(let v=696;v<1090;v++)assert.ok(seaHeight(...d.at(v))>.5,m.name+' at '+v)
   for(const [j,a] of m.points.entries()){
     assert.equal(marchAt(a.x,a.z),m)
     assert.equal(depthIndex(a.x),-1)
     const b=m.points[(j+1)%3]
     for(let k=0;k<=340;k++){
       const t=k/340
       assert.ok(seaHeight(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)>1,a.name)
     }
   }
 }
 for(let i=0;i<7200;i++){
   const a=i*Math.PI/3600,r=1090+24*Math.sin(8*a)
   assert.ok(seaHeight(r*Math.sin(a),-r*Math.cos(a))>1)
 }
 for(let i=0;i<12;i++){
   assert.equal(depthIndex(vaultCenter(i)),i)
   assert.equal(layout(i).cx,vaultCenter(i))
   assert.ok(vaultCenter(i)>radius+300)
 }
})
test('Surveying out of order unlocks passages and pays one reward per site and region',()=>{
 const save={ward:0,story:{roam:true,track:4}}
 assert.equal(passages(save).length,1)
 for(const a of [...stones].reverse()){
   assert.ok(survey(save,a))
   assert.equal(survey(save,a),undefined)
 }
 assert.equal(discoveries(save),24)
 assert.equal(save.gold,600)
 assert.equal(save.ward,16)
 assert.equal(passages(save).length,9)
 assert.deepEqual(save.story,{roam:true,track:4})
 const all=passages({...save,story:{met:15},coast:{camps:255}})
 assert.equal(all.length,21)
 for(const a of all.slice(5))assert.ok(seaHeight(...a.landing)>1)
})
test('A legacy slot needs no waypoint migration, and only five surface coordinates are restored',()=>{
 assert.deepEqual(readRoute({}),[])
 assert.deepEqual(readRoute({waypoints:[null,[],['1',2],[NaN,0],[radius+1,0],[vaultCenter(0),0],[6,2]]}),[[6,2]])
 assert.equal(readRoute({waypoints:stones.map(a=>[a.x,a.z])}).length,5)
 assert.ok(statSync(new URL('../art/outlands.glb',import.meta.url)).size<110*1024)
 assert.ok(statSync(new URL('../art/high-road.webp',import.meta.url)).size<500*1024)
})

test('Old drops and recovery markers move with interiors exactly once',()=>{
 const slot={inventory:{loot:[{x:996,z:-33},{x:400,z:99}]},chronicle:{loss:{x:1968,z:-60}}}
 migrateMap(slot)
 assert.equal(slot.chronicle.loss.x,vaultCenter(4)+8)
 assert.equal(slot.inventory.loot[0].x,vaultCenter(0)-4)
 assert.equal(slot.inventory.loot[1].x,400)
 slot.inventory.loot.push({x:1002,z:7})
 migrateMap(slot)
 assert.equal(slot.inventory.loot[2].x,1002)
 assert.equal(slot.chronicle.loss.x,vaultCenter(4)+8)
})
