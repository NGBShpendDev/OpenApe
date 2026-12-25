import test from 'node:test'
import assert from 'node:assert/strict'
import {createTraversal,trainingLine,wall,distanceTo} from '../parkour.js'

const flat=()=>0
function runner(solids=trainingLine(flat),z=12,dt=1/60){
  const p={x:0,y:0,z},v={x:0,z:0},controller=createTraversal(flat),events=[]
  function step(input={}){
    const controls={x:0,z:1,enabled:true,sprint:true,...input}
    if(!controller.coast)for(const axis of ['x','z']){
      v[axis]+=(controls[axis]*(controls.sprint?8.525:5.5)-v[axis])*(1-Math.exp(-dt*12))
    }
    const r=controller.advance(dt,p,v,solids,controls)
    if(r.pose&&r.pose.kind!==events.at(-1))events.push(r.pose.kind)
    assert.ok(Number.isFinite(p.x+p.y+p.z+v.x+v.z+r.dy))
    return r
  }
  function until(kind,input){
    for(let i=0;i<180;i++)if(step(input).pose?.kind===kind)return
    assert.fail('Did not enter '+kind)
  }
  return {step,p,v,controller,events,until}
}

test('One sprint carries through the vault, wall, catch, pull-up and run-out',()=>{
  for(const dt of [.06,1/30,1/60,1/120]){
    const {p,v,controller,step,events}=runner(undefined,12,dt)
    let onTop=false,r
    for(let t=0;t<3.6;t+=dt){
      const before=p.z
      r=step()
      assert.ok(p.z>=before-.12 && p.z<=before+dt*9)
      if(controller.supported){
        assert.equal(p.y,3.12)
        assert.ok(v.z>6)
        onTop=true
      }
    }
    assert.deepEqual(events,['vault','wall','hang','climb'])
    assert.ok(onTop&&p.z>33&&!r.airborne)
    assert.equal(p.y,0)
  }
})

test('Release to hang, then pull up with Space or drop clear',()=>{
  for(const drop of [true,false]){
    const {step,p,controller,until}=runner([trainingLine(flat)[2]],20.4)
    until('hang')
    for(let i=0;i<100;i++)step({z:0})
    assert.equal(controller.active.kind,'hang')
    assert.ok(Math.abs(p.y-1.25)<.001)
    step({z:0,jump:!drop,drop})
    for(let i=0;i<60;i++)step({z:0})
    assert.equal(controller.active,null)
    assert.equal(p.y,drop?0:3.12)
    assert.equal(controller.supported,!drop)
    controller.reset()
    assert.equal(controller.surface(p.x,p.z),0)
  }
})

test('Kick away from either wall and keep the lateral impulse',()=>{
  for(const side of [-1,1]){
    const a=wall(1.18*side,4,5,.5,5,-Math.PI/2)
    const {until,controller,step,v,p}=runner([a],0)
    until('wall')
    assert.equal(controller.active.side,side)
    const kick=step({jump:true})
    assert.ok(v.x*side<0&&kick.dy>6&&kick.airborne)
    for(let i=0;i<23;i++){
      assert.equal(step({x:side*.4,z:.916}).pose,null)
      assert.ok(distanceTo(a,p.x,p.z)>=.399)
    }
  }
})

test('Vault only when the landing and the whole path are clear',()=>{
  const boulder={x:0,z:4,r:.72,top:.93}
  for(const extra of [[],[{x:0,z:5.75,r:.45}],[{x:.5,z:4.3,r:.28}]]){
    const {step,events,p}=runner([boulder,...extra],0)
    for(let i=0;i<62;i++)step()
    assert.deepEqual(events,extra.length?[]:['vault'])
    assert.ok(extra.length?p.z<3:p.z>6)
  }
})

test('A manual jump catches a reachable lip, ordinary scenery stays solid',()=>{
  const ledge=wall(0,4,2,1,2.7)
  for(const a of [ledge,{x:0,z:4,r:1},wall(0,4,2,1,6)]){
    const {step,events,p}=runner([a],0)
    for(let i=0;i<82;i++)step({sprint:false,jump:i===16})
    if(a===ledge)assert.deepEqual(events,['hang','climb'])
    else{
      assert.deepEqual(events,[])
      assert.ok(p.z<=2.601)
    }
  }
})

test('A taller stone blocks sideways movement until the ape jumps onto it',()=>{
  const a=wall(0,0,4.08,.71,3,0,[2,2,2,2,3,3,3])
  const {step,p,controller}=runner([a],0)
  p.y=2
  const right={x:1,z:0,sprint:false}
  for(let i=0;i<20;i++)step(right)
  assert.ok(controller.supported&&p.x<.58&&p.z===0&&p.y===2)
  step({...right,jump:true})
  for(let i=0;i<34;i++)step(right)
  assert.ok(controller.supported&&p.x>1&&p.z===0&&p.y===3)
})
