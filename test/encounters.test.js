import test from 'node:test'
import assert from 'node:assert/strict'
import {changePhase,recover,resetEncounter,interrupt,lead,createCrowd} from '../encounters.js'

test('A later phase interrupts a rush and opens only after the last beat or a counter',()=>{
 const e={rush:{left:3},openUntil:10}
 changePhase(e,3,4)
 assert.equal(e.rush,null)
 assert.equal(e.openUntil,0)
 assert.equal(e.beat,1)
 recover(e,{beat:1,total:3},5)
 assert.equal(e.beat,2)
 assert.equal(e.openUntil,0)
 interrupt(e,5)
 assert.equal(e.beat,0)
 assert(e.openUntil>6.5)
 resetEncounter(e)
 assert.equal(e.openUntil,0)
 recover(e,{beat:3,total:3},10)
 assert.equal(e.openUntil,11.6)
})
test('An incoming swipe is delayed if it would coincide with a longer cast',()=>{
 const crowd=createCrowd()
 let claimed=0
 const take=()=>++claimed
 const swipe=()=>({duration:.76})
 crowd.update([{attack:{},wind:.94}],1)
 assert.equal(crowd.allow({},1,swipe,take),false)
 assert.equal(claimed,0)
 crowd.update([{attack:{},wind:.15}],1.8)
 assert(crowd.allow({},1.8,swipe,take))
 assert.equal(claimed,1)
 assert(crowd.busy)
 crowd.update([{boss:1,beat:2,chasing:true}],4)
 assert.equal(crowd.allow({},4,swipe,take),false)
 assert.equal(claimed,1)
})
test('Leading a dash is capped and the warning snapshot stays fixed',()=>{
 const player={x:7,z:4}
 const aim=lead(player,{x:300,z:400},.24)
 player.x=-4
 assert(Math.abs(Math.hypot(aim.x-7,aim.z-4)-1.65)<1e-8)
 assert.deepEqual(lead(player,{x:0,z:0},.24),player)
})
