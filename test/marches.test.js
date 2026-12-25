import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {districts,errandGoal,charmPower,registerVillagers,task} from '../marches.js'
import {marches} from '../outlands.js'
import {seaHeight} from '../shoals.js'
import {depthIndex,interior,layout,vaultGoal,visibleInVault} from '../depths.js'
import {tracking,objective,finished} from '../frontier.js'

test('Eight inhabited districts with dry trails, individual errands and distinct cast',()=>{
 assert.equal(districts.length,8)
 for(const key of ['quest','village','name','warden','beast','relic','skill'])assert.equal(new Set(districts.map(d=>d[key])).size,8)
 assert.equal(new Set(districts.flatMap(d=>[d.npc,d.scout])).size,16)
 for(const d of districts){
   const {points}=marches[d.i]
   assert.deepEqual([d.home,d.gate,d.light],points.map(a=>[a.x,a.z]))
   assert.ok(['pass','lamp'].includes(d.steps[d.quiz]))
   assert.ok(d.options[d.answer])
   for(const pos of [...d.residents,...d.nests,d.gate,d.light])assert.ok(seaHeight(...pos)>1)
   const s={started:true},save={marches:{[d.i]:s,pick:d.i},story:{track:11}}
   for(let n=0;n<d.steps.length;n++){
     s.step=n
     const what=task(d,s),[title,x,z]=objective(save,11)
     assert.ok(title&&seaHeight(x,z)>1)
     if(what==='hunt')assert.ok(d.nests.some(([a,b])=>x===a&&z===b))
     else assert.deepEqual([x,z],what==='lamp'?d.light:what==='pass'?d.gate:d.residents[1])
   }
   s.step++
   registerVillagers(save,[{district:d.i,x:5,z:7}])
   assert.deepEqual(errandGoal(save,d).slice(1),[5,7])
   registerVillagers(save,null)
   assert.deepEqual(errandGoal(save,d).slice(1),d.residents[0])
   s.helped=true
   assert.deepEqual(objective(save,tracking(save)).slice(1),d.gate)
 }
})

test('All twenty interiors resolve independently, with walkable aisles and one-time passive charms',()=>{
 const save={marches:{},story:{track:11}}
 const plans=new Set()
 for(const d of districts){
   const i=12+d.i,s=save.marches[d.i]={helped:true}
   assert.equal(interior(i),d)
   assert.equal(depthIndex(d.cx),i)
   const {cells}=layout(i),unseen=new Set(cells.map(p=>p.join())),queue=[[0,0]]
   plans.add(JSON.stringify(cells))
   while(queue.length){
     const [x,z]=queue.pop()
     if(unseen.delete([x,z].join()))queue.push([x-12,z],[x+12,z],[x,z-12],[x,z+12])
   }
   assert.equal(unseen.size,0)
   for(const j of [0,1]){
     const [x,z]=d.guards[j]
     assert.deepEqual(vaultGoal(save,i).slice(1),[x,z])
     assert.ok(visibleInVault({vault:i,guard:j,z,pos:{x,z}},{x:d.shrines[j][0],z}))
     assert.ok(d.runes[j*2+d.keys[j]])
     s.fallen|=1<<j
     assert.deepEqual(vaultGoal(save,i).slice(1),d.shrines[j])
     s.lit|=1<<j
   }
   assert.match(vaultGoal(save,i)[0],/Defeat/)
   s.fallen|=4
   assert.deepEqual(vaultGoal(save,i).slice(1),[d.cx,-69])
   assert.equal(charmPower(save,d.skill),0)
   s.taken=true
   assert.equal(charmPower(JSON.parse(JSON.stringify(save)),d.skill),d.bonus)
   assert.equal(finished(save,11),d.i===7)
   assert.equal(finished(save,10),false)
   assert.equal(finished(save,7),false)
 }
 assert.equal(plans.size,8)
 assert.equal(tracking(save),0)
})

test('Every streamed kit has painted meshes, a lighter house and a rendered charm',()=>{
 for(const {i} of districts){
   const b=readFileSync(new URL('../art/marches/'+i+'.glb',import.meta.url))
   const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
   assert.ok(b.length<350*1024)
   assert.ok(gltf.extensionsUsed.includes('EXT_meshopt_compression'))
   const counts={}
   for(const n of gltf.nodes){
     const m=gltf.meshes[n.mesh].primitives[0]
     assert.ok(m.attributes.COLOR_0!=null&&m.attributes.NORMAL!=null)
     counts[n.name]=gltf.accessors[m.indices].count/3
   }
   for(const id of ['House','Far','Spirit','Fin','Hat0','Hat1','Charm','Beacon','Workshop','Motion'])assert.ok(counts[id],id)
   assert.ok(counts.Far<counts.House*.4)
   assert.ok(statSync(new URL('../art/marches/'+i+'.webp',import.meta.url)).size<10000)
 }
})
