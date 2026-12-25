import test from 'node:test'
import assert from 'node:assert/strict'
import {createTraversal,wall} from '../parkour.js'
import {steer,stride} from '../stride.js'
import {available} from '../mudwater.js'

function walker(solids=[],hz=60){
 const controller=createTraversal(()=>0),p={x:0,y:0,z:0},v={x:0,z:0}
 const step=(input={})=>controller.advance(1/hz,p,v,solids,{x:0,z:0,enabled:true,...input})
 function run(n){let r;while(n-->0)r=step();return r}
 return {controller,p,v,step,run}
}
test('Tap height and early landing presses scale across frame rates',()=>{
 for(const hz of [30,60,120]){
   const tap=walker([],hz),full=walker([],hz)
   tap.step({jump:true,cut:true});full.step({jump:true})
   tap.run(hz/5);full.run(hz/5)
   assert.ok(tap.p.y<.34&&full.p.y>1)
   full.run(Math.floor(.42*hz))
   assert.equal(full.step({jump:true,windstep:true}).stepped,false)
   assert.ok(full.run(Math.ceil(.14*hz)).dy>4)
   assert.equal(full.run(hz).airborne,false)
 }
})
test('One grace jump after walking off masonry, expires without input',()=>{
 for(const delay of [2,10]){
   const r=walker([wall(0,0,1,1,2)])
   r.p.y=2;r.step()
   assert.ok(r.controller.supported)
   r.v.x=8;r.p.x=1.39
   r.run(delay)
   assert.equal(r.step({jump:true}).dy>0,delay===2)
 }
})
test('Windstep only once between landings, never on the takeoff frame',()=>{
 const r=walker()
 r.step({jump:true})
 const again=()=>r.step({jump:true,windstep:true}).stepped
 assert.equal(again(),false)
 r.run(17);assert.equal(again(),true)
 r.run(17);assert.equal(again(),false)
 r.run(60);r.step({jump:true});r.run(17);assert.equal(again(),true)
})
test('Sideways grips stop at a wall end and preserve a clear climb',()=>{
 const r=walker([wall(0,2,1.4,1,2.6)])
 r.v.z=3
 r.step({jump:true,z:1})
 for(let i=0;i<25&&!r.controller.active;i++)r.step({z:1})
 assert.equal(r.controller.active.kind,'hang')
 for(let i=0;i<75;i++)r.step({x:1})
 assert.ok(r.p.x>1&&r.p.x<1.04)
 r.step({jump:true})
 assert.equal(r.run(35).ground,2.6)
})
test('Cornering carries pace, reversals brake, airborne release coasts',()=>{
 const v={x:0,z:6},a={...v}
 steer(v,1,0,6,false,.05)
 assert.ok(v.x>3&&Math.abs(Math.hypot(v.x,v.z)-6)<.01)
 steer(v,-1,0,6,false,.06);assert.ok(v.x<0)
 steer(a,0,0,6,true,.2);assert.ok(a.z>4)
 steer(a,0,0,6,false,.2);assert.ok(a.z<.2)
})
test('Exhaustion stops sprint chatter and slides decay, interrupt and reset',()=>{
 const gait=stride(),v={x:0,z:8}
 assert.equal(gait.sprint(true,1),false)
 assert.equal(gait.sprint(true,8),false)
 assert.equal(gait.sprint(true,20),true)
 assert.equal(gait.glide(5),false)
 assert.equal(gait.glide(8),true)
 for(let i=0;i<30;i++)gait.update(v,1/60,false)
 assert.ok(v.z>3&&v.z<4)
 assert.equal(gait.update(v,1/60,true),false)
 gait.reset();assert.equal(gait.weight,0)
})
test('Mudwater credits existing guardians, crown, embers and completed saves',()=>{
 assert.deepEqual([{}, {seals:1},{seals:3},{crowned:true},{crowned:true,bosses:7},{story:{ending:'bind'}}].map(available),[1,1,2,3,4,4])
})
