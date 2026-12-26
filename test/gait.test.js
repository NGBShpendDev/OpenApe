import test from 'node:test'
import assert from 'node:assert/strict'
import {walkRate,footfall} from '../gait.js'
const body=(id,h,yaw=0)=>({id,h,pos:{x:0,z:0},o:{rotation:{y:yaw}}})
function walk(e,vx,vz,seconds=1){
  let rate
  for(let i=0;i<60*seconds;i++){
    const {x,z}=e.pos
    e.pos.x+=vx/60;e.pos.z+=vz/60
    rate=footfall(e,x,z,1/60)
  }
  return rate
}
test('A planted foot covers the same ground as the body',()=>{
  for(const [id,h,v] of [['shadeguard',3.6,2.15],['dreadling',1.8,2.15],['eclipse',8.4,3.6]]){
    const perMetre={shadeguard:1.25,dreadling:.86,eclipse:.41}[id]
    assert.ok(Math.abs(walk(body(id,h),0,v)*perMetre*h-v)<.05,id)
  }
})
test('Backing away reverses the step, sidestepping does not',()=>{
  assert.ok(walk(body('witch',3.7),0,-2)<0)
  assert.ok(walk(body('witch',3.7),2,0)>0)
  assert.ok(walk(body('witch',3.7,Math.PI/2),2,0)>0)
})
test('Creeping, sprinting and paused steps stay in a readable range',()=>{
  assert.equal(walkRate('spider',1.5,.01),.35)
  assert.equal(walkRate('spider',1.5,40),1.9)
  assert.equal(walkRate('unknown',0,3),1.9)
  const e=body('witch',3.7);walk(e,0,2)
  assert.equal(footfall(e,0,0,0),e.gait)
})
