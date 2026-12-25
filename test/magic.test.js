import test from 'node:test'
import assert from 'node:assert/strict'
import {cooldown,damageFor,manaCost,markDuration,onSpellHit,reaction,spellbook} from '../magic.js'

const build=(...knots)=>({
  has:(key,i)=>key==='magic'&&knots.includes(i),
  power:()=>1,
  speed:()=>knots.includes(3)?1.3:1
})

test('Fireburst consumes one reaction, preferring freeze over a mark until it expires',()=>{
  const foe={charged:7,frozen:5},skills=build()
  for(const [time,amount] of [[4,152],[5,114],[7,76]]){
    assert.equal(damageFor(skills,1,reaction(foe,1,time)),amount)
  }
  for(const i of [0,2,3,4,5,6])assert.equal(reaction(foe,i,4),1)
})

test('The detonation branch rewards a successful combo and caps Stormcall at three',()=>{
  assert.equal(markDuration(build()),3)
  const trained=build(0,1,2)
  assert.equal(markDuration(trained),5)
  assert.deepEqual(onSpellHit(build(),1,true,1),{combo:2,refund:0,mana:0})
  assert.deepEqual(onSpellHit(trained,1,false,1),{combo:2,refund:0,mana:0})
  assert.deepEqual(onSpellHit(trained,1,true,1),{combo:3,refund:1.5,mana:0})
  assert.equal(onSpellHit(trained,1,true,2).combo,3)
})

test('Quickdraw and Still Mind update both casting and spellbook values',()=>{
  const trained=build(0,3,4),book=spellbook(trained,4)
  assert.equal(manaCost(trained,2),22.5)
  assert.equal(cooldown(trained,2),7/1.3)
  assert.equal(onSpellHit(trained,2,false,0).mana,10)
  assert.match(book,/43 dmg · 22.5 mana · 5.38s/)
  assert.doesNotMatch(book,/Starfall adds/)
  assert.match(spellbook(build(0,3,4,5),5),/Starfall adds 42 damage/)
})
