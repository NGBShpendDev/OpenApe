import test from 'node:test'
import assert from 'node:assert/strict'
import {createEquipment,maxForge} from '../equipment.js'
import {progression} from '../talents.js'
import {pathTo} from '../autoplay-travel.js'
import {wall,distanceTo} from '../parkour.js'

test('Walking paths route around corners and tree trunks, ending within reach',()=>{
 const solids=[wall(0,-1,3,.4,5,.4),{x:0,z:4,r:1},{x:-4,z:1,r:.75}]
 const end={x:0,z:-6},start={x:0,z:8}
 const path=pathTo(start,end,solids)
 let previous=start
 assert.ok(path.length>=3)
 for(const next of path){
   for(let i=0;i<=20;i++){
     const x=previous.x+(next.x-previous.x)*i/20,z=previous.z+(next.z-previous.z)*i/20
     assert.ok(solids.every(a=>distanceTo(a,x,z)>.4))
   }
   previous=next
 }
 assert.ok(Math.hypot(previous.x-end.x,previous.z-end.z)<.5)
})

const setup=save=>createEquipment(save,progression(save,()=>{}))
test('Crafting refuses missing materials, stale actions and unearned drops',()=>{
 const save={logs:4,herbs:2,fish:0},bag=setup(save)
 assert.equal(bag.forge('tideglass',0),false)
 assert.equal(bag.forge('orrery',0),false)
 assert.equal(save.logs,4)
 save.fish++
 assert.equal(bag.forge('tideglass',0),true)
 assert.equal(save.logs,1)
 assert.equal(bag.canWear('tideglass'),false)
 Object.assign(save,{logs:24,herbs:12,ward:2})
 assert.equal(bag.forge('tideglass',0),false)
 assert.equal(save.logs,24)
 for(let n=1;n<=maxForge;n++)assert.ok(bag.forge('tideglass',n))
 assert.equal(bag.forge('tideglass',4),false)
 assert.equal(bag.itemStats('tideglass').damage,17)
 assert.equal(save.ward,1)
})

test('Stored pairs apply atomically, keep reinforcement and activate only their own bonus',()=>{
 const save={logs:32,herbs:24,fish:5,meals:2,ward:1,skills:{magic:{xp:1200,learned:[]}}}
 const bag=setup(save)
 for(const k of ['stormbell','tideglass','dusk'])assert.ok(bag.forge(k,0))
 assert.ok(bag.remember(0))
 assert.ok(bag.wearPair({weapon:'stormbell',outfit:'dusk'}))
 assert.equal(bag.stats.damage,27)
 assert.equal(bag.stats.guard,16)
 assert.ok(bag.remember(1))
 assert.ok(bag.forge('stormbell',1))
 assert.equal(bag.stats.damage,29)
 const again=setup(JSON.parse(JSON.stringify(save)))
 assert.ok(again.wearPair(again.presets[0]))
 assert.equal(again.stats.damage,0)
 assert.ok(!again.wearPair({weapon:'stormbell',outfit:'snow'}))
 assert.equal(again.stats.damage,0)
 assert.ok(again.wearPair(again.presets[1]))
 assert.equal(again.stats.damage,29)
 assert.ok(again.equip('weapon','tideglass'))
 assert.equal(again.stats.mana,4)
 assert.equal(again.stats.damage,11)
 assert.equal(again.stats.guard,7)
})
