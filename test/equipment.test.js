import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gearCatalog,createEquipment,signature,tiers} from '../equipment.js'
import {progression} from '../talents.js'

function setup(save={}){
 const skills=progression(save,()=>{})
 return {save,skills,bag:createEquipment(save,skills)}
}
test('A new hero has the two common pieces and must own and qualify for both slots',()=>{
 const {save,skills,bag}=setup()
 assert.deepEqual(save.gear,{weapon:'mire',outfit:'wanderer'})
 assert.equal(bag.level(),1)
 assert.equal(bag.equip('weapon','frost'),false)
 assert.equal(bag.equip('weapon','wanderer'),false)
 assert.equal(bag.roll({boss:2}),'frost')
 assert.equal(bag.collect('frost').rank,0)
 assert.equal(bag.equip('weapon','frost'),false)
 skills.award('magic',1000)
 assert.equal(bag.equip('weapon','frost'),true)
 assert.equal(bag.equip('outfit','ash'),false)
 assert.deepEqual(bag.stats,{damage:19,guard:4,health:0,stamina:0,mana:4})
 const planned=bag.totals({weapon:'frost',outfit:'ash'})
 assert.equal(planned.guard,18)
 assert.equal(planned.health,30)
 assert.equal(bag.stats.guard,4)
})
test('Loot survives save reload and duplicates stop at +3',()=>{
 const {save,bag}=setup()
 assert.equal(bag.roll({max:75},()=>.99),'lotus')
 const next=setup(JSON.parse(JSON.stringify(save))).bag
 assert.equal(next.collect('lotus').rank,0)
 assert.equal(next.collect('lotus'),null)
 assert(next.equip('weapon','lotus'))
 for(let i=0;i<4;i++)assert.equal(next.roll({max:75},()=>.99),null)
 assert.equal(next.roll({max:75},()=>.99),'lotus')
 const samples=[.2,.9,.2,.9,.2,.9]
 for(let i=1;i<=3;i++){
   if(i>1)next.roll({max:75},()=>samples.shift())
   assert.equal(next.collect('lotus').rank,i)
   assert.equal(next.stats.damage,7+i*2)
 }
 next.roll({max:75},()=>samples.shift())
 assert(next.collect('lotus').overflow)
 assert.equal(next.stats.damage,13)
})
test('Legacy equipment and one-time victories survive migration without bypassing new gates',()=>{
 const {save,bag}=setup({gear:{weapon:'orrery',outfit:'silk'},seals:4,bosses:3,depths:{1:{fallen:4}}})
 assert.equal(save.gear.weapon,'orrery')
 assert.equal(bag.required('orrery'),1)
 assert.equal(bag.required('silk'),1)
 for(const key of ['ash','ember','frost','snow']){
   assert.equal(bag.owned[key],0)
   assert.equal(bag.canWear(key),false)
 }
 const second=setup(JSON.parse(JSON.stringify(save)))
 assert.equal(second.bag.canWear('silk'),true)
 assert.equal(second.bag.canWear('frost'),false)
})
test('Every boss has a signature reward and the crystal includes a tintable heart',()=>{
 const enemies=[...[1,2,4].map(seal=>({seal})),...[1,2,3,4].map(boss=>({boss})),...[0,1,2,3].map(vault=>({vault,guard:2,dungeon:true}))]
 for(const e of enemies)assert(gearCatalog[signature(e)].tier>=2)
 assert.equal(signature({boss:4}),'orrery')
 assert.equal(new Set(Object.values(gearCatalog).map(e=>e.tier)).size,tiers.length)
 const file=readFileSync(new URL('../art/armory/loot.glb',import.meta.url))
 const {nodes,meshes}=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)))
 assert(nodes.some(node=>node.name==='Heart'))
 assert.equal(meshes.length,2)
})
