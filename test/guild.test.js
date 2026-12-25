import {schools} from '../mages.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createEquipment,gearCatalog} from '../equipment.js'
import {progression} from '../talents.js'
import {orders,parts,trigger,setsFor} from '../tide.js'

function setup(data={}){
 const save={gold:2200,skills:{magic:{xp:2000,learned:[]}},...data}
 const bag=createEquipment(save,progression(save,()=>{}))
 return {save,bag}
}
for(const [bundle,sets] of [['tide',orders],['mages',schools]])test(bundle+' armor, weapon and jewelry models and portraits ship together',()=>{
 const glb=readFileSync(new URL('../art/armory/'+bundle+'.glb',import.meta.url))
 const data=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 assert.ok(glb.length<600*1024)
 for(const s of sets){
   for(const k of [...parts,'weapon','hand','shoulder','tasset']){
     const id=s.key+'-'+k
     const mesh=data.nodes.find(m=>m.name===id)
     assert.ok(data.meshes[mesh.mesh].primitives[0].attributes.COLOR_0!=null)
     if(!gearCatalog[id])continue
     const icon=readFileSync(new URL('../art/armory/icon-'+id+'.webp',import.meta.url))
     assert.equal(icon.toString('ascii',8,12),'WEBP')
   }
 }
 assert.equal(Object.values(gearCatalog).filter(it=>it.set).length,(orders.length+schools.length)*7)
})
test('Independent slots, two unique rings, set thresholds and full preset restore',()=>{
 const {save,bag}=setup()
 for(const k of [...parts,'weapon']){
   const id='pyre-'+k
   assert(bag.trade('buy',id))
   assert(bag.equip(k,id))
 }
 assert.equal(bag.stats.damage,42)
 assert.equal(bag.active[0].power,'Flare')
 assert(!bag.equip('ring2','pyre-ring'))
 assert(bag.trade('buy','reed-ring'))
 assert(bag.equip('ring2','reed-ring'))
 assert(!bag.equip('boots','reed-ring'))
 assert(bag.remember(0))
 for(const k of ['helmet','ring','chest','weapon']){
   assert(bag.equip(k,k==='weapon'?'mire':null))
 }
 assert.equal(bag.active.length,0)
 assert.equal(setsFor(save.gear)[0].count,3)
 assert.equal(bag.stats.damage,13)
 assert.equal(bag.sellBlock('pyre-helmet'),'Saved loadout')
 const again=setup(JSON.parse(JSON.stringify(save)))
 assert(again.bag.wearPair(again.bag.presets[0]))
 assert.equal(again.save.gear.ring2,'reed-ring')
 assert.equal(again.bag.stats.damage,42)
 assert(again.bag.equip('weapon','mire'))
 assert.equal(again.save.gear.chest,'pyre-chest')
 assert.equal(again.bag.stats.damage,22)
})
test('Gold, local prices, locked purchases, protected items, buyback and sale rank',()=>{
 const {save,bag}=setup({skills:{},gold:74,logs:4,herbs:2})
 assert(!bag.trade('buy','pyre-helmet'))
 assert(!bag.trade('buy','eclipse-weapon'))
 assert(!bag.trade('sell','mire'))
 assert(bag.trade('buy','pyre-helmet',1))
 assert.equal(save.gold,0)
 assert(!bag.equip('helmet','pyre-helmet'))
 assert(!bag.trade('buy','pyre-helmet',1))
 assert(bag.trade('supplies','logs'))
 assert(!bag.trade('supplies','gold'))
 assert(bag.forge('pyre-helmet',1))
 assert(bag.trade('sell','pyre-helmet'))
 assert(!bag.trade('sell','pyre-helmet'))
 const next=setup(JSON.parse(JSON.stringify(save)))
 assert(next.bag.trade('recover','pyre-helmet'))
 assert.equal(next.bag.owned['pyre-helmet'],1)
 assert.equal(next.save.gold,3)
 assert(!next.bag.trade('recover','pyre-helmet'))
})
test('Enemies drop local pieces, bosses award two and pending drops do not repeat',()=>{
 const {bag}=setup({gold:0})
 assert.deepEqual(bag.spoils({id:'spider',max:78}).drops,['lotus'])
 assert.deepEqual(bag.spoils({id:'iceshard',max:210},()=>0).drops,['rime-helmet'])
 assert.deepEqual(bag.spoils({boss:2},()=>0).drops,['frost','rime-chest'])
 assert.deepEqual(bag.spoils({dungeon:true,vault:3,guard:2},()=>0).drops,['ash','eclipse-helmet'])
 assert.equal(bag.gold,140)
})
test('Four-piece powers have distinct effects and cannot overheal',()=>{
 const [reed,pyre,rime,bloom,eclipse]=orders.map(s=>trigger(s,30,98,100))
 assert.equal(reed.heal,2)
 assert.equal(pyre.bonus,24)
 assert.equal(rime.shield,3)
 assert.equal(bloom.restore,16)
 assert.equal(eclipse.bonus,15)
 assert.equal(eclipse.heal,2)
 assert.equal(trigger(orders[0],0,0,120),undefined)
})
test('Selling the introductory drop does not reset the first kill reward',()=>{
 const {save,bag}=setup()
 assert.equal(bag.roll({max:80}),'lotus')
 bag.collect('lotus')
 assert(bag.trade('sell','lotus'))
 const again=setup(JSON.parse(JSON.stringify(save)))
 assert.equal(again.bag.roll({max:80},()=>.99),null)
})

test('Magic gates, seven-piece mage loadouts and bound gear survive a save cycle',()=>{
 for(const set of schools){
   const {save,bag}=setup({skills:{vitality:{xp:2000,learned:[]}}})
   const weapon=set.key+'-weapon'
   assert.equal(bag.canWear(weapon),false)
   assert(bag.trade('buy',weapon))
   assert.deepEqual(bag.check(weapon).reasons,[{code:'skill',id:'magic',need:set.magic}])
   assert.equal(bag.equip('weapon',weapon),false)
   const skills=progression(save,()=>{})
   skills.award('magic',2000)
   assert(bag.equip('weapon',weapon))
   assert.equal(bag.inventory.state.worn.main_hand.is_bound,set.tier>=3)
   for(const k of parts){
     const id=set.key+'-'+k
     assert(bag.trade('buy',id))
     assert(bag.equip(k,id))
   }
   const next=setup(JSON.parse(JSON.stringify(save)))
   assert.deepEqual(next.save.gear,save.gear)
   assert.equal(next.bag.active[0].count,7)
   assert.equal(next.bag.active[0].power,set.power)
   assert.deepEqual(next.bag.stats,bag.stats)
 }
})
test('Mage drops follow their hunting grounds and never displace the first guaranteed drop',()=>{
 const {bag}=setup()
 assert.equal(bag.roll({id:'spider'}),'lotus')
 for(const [foe,key] of [['spider','vesper'],['thorncaller','briar'],['shadeguard','meridian'],['ashknight','pyre']]){
   for(const slot of ['helmet','chest']){
     const rolls=[.1,.62,0]
     assert.equal(bag.roll({id:foe},()=>rolls.shift()),key+'-'+slot)
   }
 }
})
test('Mage powers cap healing, grant mana separately from stamina and require a hit',()=>{
 const [watch,remedy,star]=schools.map(s=>trigger(s,24,91,100))
 assert.equal(watch.mana,20)
 assert.equal(watch.restore,0)
 assert.equal(remedy.heal,9)
 assert.equal(remedy.mana,10)
 assert.equal(star.bonus,32)
 assert.equal(trigger(schools[2],0,24,100),undefined)
})
