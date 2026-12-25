import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initHome,plans,quote,complete,toggle,sections,homeCost,shells} from '../homestead.js'

const plan=id=>plans.find(item=>item.id===id)
function profile(house=3){
 const save={house,worldTime:80,logs:10,fish:2,herbs:2}
 initHome(save)
 return save
}
test('old save tiers map to walk-in buildings with the same construction economy',()=>{
 for(const [level,roof] of [null,'CabinRoof','HallRoof','KeepRoof'].entries()){
   const save=profile(level)
   const visible=sections(level,save.homestead)
   assert.deepEqual([...visible].filter(s=>s.endsWith('Roof')),roof?[roof]:[])
   assert.ok(visible.has('Board'))
   assert.equal(visible.has('Hearth'),!!level)
   assert.equal(homeCost(level,false),[3,5,8,2][level])
   assert.equal(homeCost(level,true),[2,4,7,1][level])
 }
})
test('previewing or aborting a project does not spend resources or change a save',()=>{
 const save=profile(2),prior=structuredClone(save)
 assert.ok(sections(2,save.homestead,'Roost').has('RoostGear'))
 assert.deepEqual(save,prior)
 save.fish--
 assert.equal(complete(save,plan('Roost'),true),false)
 assert.equal(save.logs,10)
 save.fish++
 assert.ok(complete(save,plan('Roost'),true))
 assert.deepEqual([save.logs,save.fish],[6,0])
 assert.equal(complete(save,plan('Roost'),true),false)
 toggle(save,'Roost')
 const restored=JSON.parse(JSON.stringify(save))
 initHome(restored)
 assert.ok(!sections(2,restored.homestead).has('RoostGear'))
 toggle(restored,'Roost')
 assert.ok(sections(3,restored.homestead).has('RoostGear'))
 assert.equal(restored.logs,6)
})
test('project requirements follow story and building progress',()=>{
 const save=profile(1)
 assert.ok(quote(save,plan('Arcade')).reason)
 assert.ok(!complete(save,plan('Apiary')))
 assert.ok(complete(save,plan('Garden')))
 assert.ok(quote(save,plan('Apiary')).reason==='Gather supplies')
 save.herbs++
 assert.ok(complete(save,plan('Apiary')))
 save.house=3
 for(const id of ['Banner','Treasury','Sanctum','Crown'])assert.ok(!complete(save,plan(id)))
 save.seals=1
 assert.ok(complete(save,plan('Banner')))
 save.seals=3
 assert.ok(complete(save,plan('Sanctum')))
 save.seals=7;save.logs=3
 assert.ok(complete(save,plan('Treasury')))
 assert.ok(!complete(save,plan('Crown')))
 save.crowned=true
 assert.ok(complete(save,plan('Crown')))
})
test('cooldowns persist across saves and expire in world time',()=>{
 const save=profile()
 save.homestead={built:['Rugs','Rugs','other'],hidden:['Hearth'],best:4,ready:{fetch:92,Library:12}}
 initHome(save)
 assert.deepEqual(save.homestead,{built:['Rugs'],hidden:[],best:4,ready:{fetch:92}})
 save.worldTime=93
 assert.deepEqual(initHome(save).ready,{})
})
test('every project has a portrait and an assembled mesh with construction timing and pigments',()=>{
 const read=file=>readFileSync(new URL('../art/home/'+file,import.meta.url))
 const buf=read('cypress.glb')
 const scene=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)))
 const ids=plans.map(o=>o.id)
 assert.equal(new Set(ids).size,ids.length)
 const all=new Set([0,1,2,3].flatMap(level=>[...sections(level,{built:level===3?ids:[],hidden:[]})]))
 assert.deepEqual(all,new Set(scene.nodes.map(o=>o.name)))
 for(const mesh of scene.meshes){
   for(const key of ['POSITION','COLOR_0','TEXCOORD_0'])assert.ok(key in mesh.primitives[0].attributes)
 }
 for(const id of [...ids,...shells,'Hearth'])assert.equal(read(id+'.webp').toString('ascii',8,12),'WEBP')
})
