import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {accessoryKey,appearance,cuts,styleSlots,unlocks} from '../wardrobe.js'
import {createEquipment} from '../equipment.js'
import {progression} from '../talents.js'

const setup=save=>createEquipment(save,progression(save,()=>{}))
test('Pinned cuts, matching the robe and wearing the actual item are independent',()=>{
  const gear={outfit:'snow',chest:'bloom-chest',helmet:'pyre-helmet'}
  assert.equal(accessoryKey(gear,'helmet'),'pyre')
  assert.equal(accessoryKey(gear,'helmet',{helmet:'match'}),'bloom')
  assert.equal(accessoryKey(gear,'helmet',{robe:'ash',helmet:'match'}),'ash')
  assert.equal(accessoryKey(gear,'boots',{robe:'ash'}),'ash')
  assert.equal(accessoryKey(gear,'gloves',{gloves:'silk'}),'silk')
  assert.equal(accessoryKey({outfit:'snow'},'gloves'),'snow')
  assert.deepEqual(appearance({robe:'match',helmet:'constructor',boots:5,gloves:'match',color:'#a228e2;'}),{gloves:'match'})
})
test('Fresh characters can dye and mix starters, previewing later tiers grants no equipment',()=>{
  const save={},e=setup(save)
  assert.ok(e.setLook({helmet:'reed',color:'#312EDB'}))
  assert.ok(!e.setLook({helmet:'meridian'}))
  assert.deepEqual(e.look,{helmet:'reed',color:'#312edb'})
  assert.ok(!e.canWear('reed-helmet'))
  assert.deepEqual(save.gear,{weapon:'mire',outfit:'wanderer'})
  save.equipment.look.robe='meridian'
  assert.deepEqual(setup(save).look,{helmet:'reed',color:'#312edb'})
})
test('Same gear can be worn in two different saved looks after reloading',()=>{
  const save={skills:{magic:{xp:2050,learned:[]}}},e=setup(save)
  const gear={...save.gear},stats={...e.stats},owned={...e.owned}
  const a={robe:'eclipse',helmet:'meridian',gloves:'rime',boots:'pyre',color:'#502722'}
  assert.ok(e.setLook(a))
  assert.ok(e.remember(0))
  assert.ok(e.setLook({helmet:'match'}))
  assert.ok(e.remember(1))
  const copy=JSON.parse(JSON.stringify(save)),next=setup(copy)
  assert.ok(next.wearPair(next.presets[0]))
  assert.deepEqual(next.look,a)
  assert.deepEqual(next.stats,stats)
  assert.deepEqual({...next.owned},owned)
  assert.deepEqual(copy.gear,gear)
  assert.ok(next.wearPair(next.presets[1]))
  assert.deepEqual(next.look,{helmet:'match'})
  assert.ok(next.wearPair({...gear}))
  assert.deepEqual(next.look,{helmet:'match'})
})
test('Every robe and all 39 accessories have actual inventory portraits',()=>{
  const e=setup({skills:{magic:{xp:2050,learned:[]}}})
  assert.equal(Object.keys(cuts).length,13)
  const portraits=new Set()
  for(const key of Object.keys(cuts))for(const slot of Object.keys(styleSlots)){
    assert.ok(e.canStyle(slot,key))
    const id=slot==='robe'?unlocks(key,slot)[0]:key+'-'+slot
    const b=readFileSync(new URL('../art/armory/icon-'+id+'.webp',import.meta.url))
    assert.equal(b.toString('ascii',8,12),'WEBP')
    portraits.add(b.toString('base64'))
  }
  assert.equal(portraits.size,52)
})
