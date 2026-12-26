import test from 'node:test'
import assert from 'node:assert/strict'
import {wingmate} from '../duo-flight.js'
const peer={x:0,y:21,z:0,ride:3,online:true,alt:19,yaw:Math.PI,speed:18}
const velocity=()=>({x:0,z:-15})
test('coincident takeoffs separate smoothly without stealing forward speed',()=>{
 for(const id of [0,1]){
   const v=velocity()
   wingmate(.05,id,peer,peer,v,0,{alt:18})
   assert.equal(Math.sign(v.x),id?1:-1)
   assert.ok(Math.abs(v.x)<.6)
   assert.equal(v.z,-15)
 }
})
test('a following rider gains a wake only behind a flying ally on the same heading',()=>{
 const follow=(patch,sky={})=>wingmate(.05,0,{...peer,...patch},{x:0,y:21,z:12},velocity(),0,{alt:18,...sky})
 assert.ok(follow({}))
 for(const patch of [{ride:-1},{online:false},{y:40},{x:10},{yaw:0},{z:20},{speed:0}])assert.equal(follow(patch),false)
 for(const sky of [{dodge:true},{plunge:true},{alt:1}])assert.equal(follow({},sky),false)
})
