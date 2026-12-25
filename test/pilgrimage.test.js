import test from 'node:test'
import assert from 'node:assert/strict'
import {trails,countMarks,witness,inscribe,nextPosts,aligned,turn,initial,readPuzzle} from '../pilgrimage.js'
import {layout,vaults} from '../depths.js'

test('All four side chambers adjoin only one shrine and cannot bypass a warden gate',()=>{
 for(const i of vaults.keys()){
   const {cells,cx,wing}=layout(i)
   const neighbors=cells.filter(([x,z])=>Math.abs(cx+x-wing.x)+Math.abs(z-wing.z)===12)
   assert.deepEqual(neighbors,[[wing.x-cx,wing.door-6]])
   assert.ok(wing.door>-42&&wing.z<=0)
   const save={depths:{[i]:{lit:3,fallen:7,taken:true}}}
   const record=witness(save,i)
   assert.deepEqual(record,{marks:0})
   assert.equal(witness(save,i),record)
   assert.equal(save.depths[i].fallen,7)
 }
})
test('Ember relay is sequential. Ice accepts every order. Seeds require two separate trips.',()=>{
 for(const i of trails.keys()){
   const s={marks:0}
   if(i===0||i===2)assert.ok(!inscribe(i,s,2))
   const sequence=[[0,1,2],[1,0,2],[0,2,0,1],[2,0,1]][i]
   for(const j of sequence){
     assert.ok(inscribe(i,s,j))
     assert.ok(!inscribe(i,s,j))
     if(i===2&&j===2)assert.ok(!inscribe(i,s,1))
   }
   assert.equal(countMarks(s.marks),3)
   assert.deepEqual(nextPosts(i,s),[])
 }
})
test('Bearings match the compass including wrapped angles',()=>{
 for(const j of [0,1,2]){
   const yaw=(j-1)*Math.PI/2
   assert.ok(aligned(j,yaw+2*Math.PI+.1))
   assert.ok(!aligned(j,yaw+.55))
 }
})
test('Each chamber accepts its own logic, provides a readable clue and supports a restart',()=>{
 for(const [i,seq] of [[0,1,2],[2,0,1],[0,2],[1,1,0]].entries()){
   let n=initial(i)
   for(const [k,j] of seq.entries()){
     assert.ok(readPuzzle(i,n))
     const r=turn(i,n,j)
     assert.equal(r.solved,k===seq.length-1)
     n=r.value
   }
 }
 assert.deepEqual(turn(1,'12',0),{wrong:true,solved:false,value:''})
})
