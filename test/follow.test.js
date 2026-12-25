import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chase,rollRate,steeringRate} from '../follow.js'

test('Burst in mid-roll keeps total travel fixed at uneven frame boundaries',()=>{
  for(const fps of [17,30,60,90,144]){
    const dt=1/fps
    let remaining=1,metres=0
    while(remaining>0){
      remaining-=dt/.46
      metres+=rollRate(remaining,dt)*dt
    }
    assert.ok(Math.abs(metres-5.52)<1e-6)
  }
  assert.ok(rollRate(.48,.01)>rollRate(.95,.01))
  assert.ok(steeringRate(5,0,-1,0)>steeringRate(5,0,1,0))
})

test('Sprint follows real travel, a roll opens the lens, walls and close threats cancel zoom',()=>{
  const rig=chase()
  function sample(inputs={},n=60){
    let f
    for(let i=0;i<n;i++)f=rig.tick(1/60,{dx:0,dz:0,y:0,active:true,vertical:0,air:false,range:18,...inputs})
    return {...f}
  }
  const dash=sample({sprint:true,dz:-8.5/60})
  assert.ok(dash.fov>58.9&&dash.z>.4&&dash.z<.47)
  assert.ok(sample({sprint:true}).fov<54.1)
  assert.ok(sample({aim:true}).fov<46.1)
  assert.ok(sample({aim:true,roll:.6},10).fov>56)
  assert.ok(sample({aim:true,range:2}).aim<.01)
  const quiet=sample({sprint:true,dz:-.14,reduced:true})
  assert.ok(Math.abs(quiet.fov-54)<.01&&Math.abs(quiet.z)<.001)
  rig.reset()
  const cut=sample({y:58},1)
  assert.equal(cut.y,0)
  assert.equal(cut.fov,54)
})
