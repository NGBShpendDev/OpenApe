import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ports,portBonus,portGoal,hallGoal} from '../ports.js'
import {coasts,coastAt,seaHeight} from '../shoals.js'
import {depthIndex,layout,interior,vaultGoal} from '../depths.js'
import {finished,tracking,objective} from '../frontier.js'

test('Each island has a distinct village, cast, accessible quest sites and hall',()=>{
 assert.equal(ports.length,8)
 for(const key of ['village','name','quest','relic','warden','skill'])assert.equal(new Set(ports.map(d=>d[key])).size,8)
 assert.equal(new Set(ports.flatMap(d=>[d.npc,d.scout,d.vendor])).size,24)
 for(const d of ports){
   const n=4+d.i
   assert.equal(depthIndex(d.cx),n)
   assert.equal(interior(n),d)
   assert.equal(layout(n).shrines.length,2)
   for(const loc of [d.gate,d.chief,...d.spots]){
     assert.equal(coastAt(...loc),coasts[d.i])
     assert.ok(seaHeight(...loc)>1.5)
   }
   const cells=new Set(d.cells.map(([x,z])=>x+','+z)),queue=[[0,0]]
   while(queue.length){
     const [x,z]=queue.pop()
     if(cells.delete(x+','+z))queue.push([x+12,z],[x-12,z],[x,z+12],[x,z-12])
   }
   assert.equal(cells.size,0)
 }
})
test('Guild tracking, seals and perks stay independent of the main story and old vaults',()=>{
 const save={story:{track:10},ports:{}}
 assert.deepEqual(portGoal({}).slice(1),ports[0].chief)
 for(const d of ports){
   const i=d.i,s=save.ports[i]={started:true,helped:true}
   save.ports.pick=i
   assert.equal(tracking(save),10)
   assert.deepEqual(objective(save,10).slice(1),d.gate)
   assert.equal(portBonus(save,d.skill),0)
   for(const j of [d.first,1-d.first]){
     assert.match(vaultGoal(save,i+4)[0],/guard/)
     s.fallen=(s.fallen||0)|1<<j
     assert.deepEqual(hallGoal(save,i).slice(1),d.shrines[j])
     s.lit=(s.lit||0)|1<<j
   }
   assert.match(hallGoal(save,i)[0],/^Defeat/)
   s.fallen|=4
   assert.equal(hallGoal(save,i)[0],'Claim '+d.relic)
   s.taken=true
   assert.equal(portBonus(save,d.skill),d.bonus)
   assert.equal(finished(save,10),i===7)
 }
 assert.ok(!finished(save,9)&&!finished(save,7))
 assert.equal(tracking(save),0)
})
test('Island meshes keep their textured close and distant variants in a compact shared kit',()=>{
 let total=0
 for(const name of ['conservatory','idol','shipyard','guilds']){
   const b=readFileSync(new URL('../art/ports/'+name+'.glb',import.meta.url))
   total+=b.length
   const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
   assert.ok(g.extensionsUsed.includes('EXT_meshopt_compression'))
   const mesh=key=>g.meshes[g.nodes.find(n=>n.name.startsWith(key)).mesh].primitives[0]
   const count=key=>g.accessors[mesh(key).indices].count/3
   if(name==='guilds'){
     assert.ok(count('GuildFar')<count('Guild')*.16)
     for(const d of ports){
       assert.ok(count('Crown'+d.i)>1000&&count('Jewel'+d.i)>1000)
       const icon=readFileSync(new URL('../art/ports/relic'+d.i+'.webp',import.meta.url))
       assert.equal(icon.toString('ascii',8,12),'WEBP')
       total+=icon.length
     }
   }else{
     assert.ok(count(name)>=20000&&count('Distant')<count(name)*.16)
     for(const key of [name,'Distant']){
       const prim=mesh(key)
       assert.ok(prim.attributes.TEXCOORD_0!=null&&prim.attributes.NORMAL!=null)
       assert.ok(g.materials[prim.material].pbrMetallicRoughness.baseColorTexture)
     }
   }
 }
 assert.ok(total<3.5*1024*1024)
})
