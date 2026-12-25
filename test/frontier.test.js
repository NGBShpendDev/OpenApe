import test from 'node:test'
import assert from 'node:assert/strict'
import {objective,tracking,finished,invaders,territories,checkpoints,wrecks,bells,melody} from '../frontier.js'
import {weights,radius} from '../biomes.js'

test('Legacy saves track the crown, new chapters and returning hunts',()=>{
 assert.equal(tracking({seals:3}),0)
 assert.equal(tracking({crowned:true,hunt:1}),1)
 const old={crowned:true,hunt:7,story:{complete:15}}
 assert.equal(tracking(old),5)
 assert.equal(objective(old,5)[0],'Tarnished Giant')
 assert.equal(finished(old,6),false)
})

test('The final chapter directs players through missing seals, embers and blessings',()=>{
 const save={seals:0,story:{track:4,met:8}}
 assert.deepEqual(objective(save,4),objective(save,0))
 save.crowned=true
 save.bosses=5
 assert.equal(objective(save,4)[0],'Speak with Siv')
 save.bosses=7
 assert.equal(objective(save,4)[0],'Defeat Mordane')
 save.bosses=15
 save.story.complete=3
 assert.equal(objective(save,4)[0],'Speak with Pip')
 save.story.complete=7
 assert.equal(objective(save,4)[0],'Decide the fate of the sun')
})
test('The chimes give ordered hints and retarget the boss on completion',()=>{
 const save={story:{met:2}}
 for(let i=0;i<3;i++){
   save.story.chimes=i
   assert.deepEqual(objective(save,2).slice(1),bells[melody[i]].slice(1))
 }
 save.story.chimes=3
 assert.equal(objective(save,2)[0],'Defeat Veyra')
})
test('Every camp and boss is reachable within the world boundary and in the correct biome',()=>{
 for(const [i,r] of territories.entries()){
   for(const [x,z] of [wrecks[i].slice(1,3),checkpoints[i+1].slice(1),invaders[i].slice(2,4)]){
     assert.ok(Math.hypot(x,z)<radius)
     assert.ok(weights(x,z)[i]>.7,r.name)
   }
 }
 for(const [,,x,z] of invaders)assert.ok(Math.hypot(x,z)<radius)
})
test('The atlas always directs the fleet quest to an unread log, then to Ivo',()=>{
 for(let pages=0;pages<=15;pages++){
   const save={story:{track:6,pages}}
   const next=objective(save,tracking(save))
   const i=wrecks.findIndex(w=>w[1]===next[1]&&w[2]===next[2])
   if(pages===15)assert.match(next[0],/Ivo/)
   else assert.ok(i>=0&&!(pages&(1<<i)))
 }
})
