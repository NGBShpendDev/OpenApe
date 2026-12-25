import test from 'node:test'
import assert from 'node:assert/strict'
import {dragonImpact,burnTick} from '../dragon-abilities.js'
import {reaction} from '../magic.js'

test('Fire schedules four ticks and refreshes without stacking or starving a tick',()=>{
 for(const id of ['fire','cinder']){
   const e={hp:65}
   dragonImpact(id,e,0,34)
   assert.deepEqual([.74,.75,.85,1.5,2.25,3,4].map(t=>burnTick(e,t)),[0,3,0,3,3,3,0])
   assert.equal(e.burn,null)
   dragonImpact(id,e,5,12)
   dragonImpact(id,e,5.5,20)
   assert.equal(burnTick(e,5.76),2)
   assert.equal(burnTick(e,9),6)
   assert.equal(e.burn,null)
 }
})

test('Ice feeds shatter, respects longer freezes and limits control on elites',()=>{
 for(const e of [{hp:30},{hp:100,boss:2},{hp:120,seal:1}]){
   dragonImpact('ice',e,4,23)
   assert.equal(e.frozen,e.boss||e.seal?5.2:6)
   assert.equal(reaction(e,1,5),2)
   assert.equal(reaction(e,1,e.frozen),1)
   e.frozen=9
   dragonImpact('ice',e,5,19)
   assert.equal(e.frozen,9)
 }
})
test('Dark converts actual damage into health, including lethal hits',()=>{
 assert.equal(dragonImpact('dark',{hp:20},1,34),12)
 const dead={hp:-30}
 assert.equal(dragonImpact('dark',dead,1,4),1)
 for(const id of ['ice','fire','dark']){
   assert.equal(dragonImpact(id,dead,1,0),0)
   if(id!=='dark')dragonImpact(id,dead,1,5)
 }
 assert.deepEqual(dead,{hp:-30})
})
