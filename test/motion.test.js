import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {routes} from '../combat-links.js'
import {styles} from '../styles.js'
import {createTraversal,trainingLine} from '../parkour.js'

// Mirror the game's import map without needing a DOM or a WebGL context.
const hook=registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {Rig}=await import('../art/hero/rig.js')
const {heroMotion,castDuration,releaseTime}=await import('../hero-motion.js')
hook.deregister()

// Exercise the original bind transforms, including the arm and leg axes.
const file=readFileSync(new URL('../art/hero/ape.glb',import.meta.url))
const {nodes}=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
function joint(index){
  const n=nodes[index],bone=new T.Bone()
  bone.name=n.name
  if(n.translation)bone.position.fromArray(n.translation)
  if(n.rotation)bone.quaternion.fromArray(n.rotation)
  if(n.scale)bone.scale.fromArray(n.scale)
  for(const child of n.children||[])bone.add(joint(child))
  return bone
}
function player(){
  const root=new T.Group(),body=new T.Group(),staff=new T.Group(),model=new T.Group()
  root.add(body)
  body.add(model,staff)
  model.add(joint(nodes.findIndex(n=>n.name==='root')))
  const rig=new Rig(model),noop=()=>{}
  const animate=heroMotion(rig,root,body,staff,noop,noop,noop)
  let t=0
  return {
    at:name=>rig.bones[name].getWorldPosition(new T.Vector3()),
    shaft:y=>staff.localToWorld(new T.Vector3(-.026,y,0)),
    step:(state,dt=1/120)=>animate(dt,t+=dt,state),
    body
  }
}

test('Sprint contacts track travel and keep the support boot planted',()=>{
  for(const fps of [30,60,120]){
    const p=player(),speed=8.525
    let contacts=0
    for(let i=0;i<fps*2;i++){
      if(!p.step({speed},1/fps))continue
      contacts++
      const foot=contacts%2?'foot_r':'foot_l'
      const a=p.at(foot)
      assert.ok(Math.abs(a.y-.112)<.012)
      assert.ok(p.shaft(-.905).y>0)
      p.step({speed},1/fps)
      i++
      const b=p.at(foot)
      assert.ok(Math.abs(b.z-a.z+speed/fps)<.015)
    }
    assert.equal(contacts,7)
    for(let i=0;i<fps;i++)assert.equal(p.step({speed:0},1/fps),false)
  }
})

test('Parkour plants the hands on stone and carries the feet into both landings',()=>{
  const actor=player(),flat=()=>0,controller=createTraversal(flat),course=trainingLine(flat)
  const p=actor.body.parent.position,v=new T.Vector3(),dt=1/60
  p.z=12
  let last,feet,plants=0,landings=0
  for(let i=0;i<150;i++){
    if(!controller.coast)v.lerp(new T.Vector3(0,0,8.525),1-Math.exp(-dt*12))
    const r=controller.advance(dt,p,v,course,{x:0,z:1,sprint:true,enabled:true})
    const m=r.pose
    actor.step({speed:v.length(),parkour:m,airborne:r.airborne,vertical:r.dy,clearance:p.y-r.ground},dt)
    if(m?.kind==='vault'&&m.u>.46&&m.u<.53){
      const hand=actor.at('middle_01_l')
      assert.ok(Math.abs(hand.y-m.top)<.075&&Math.abs(hand.z-m.a.z)<.06)
      plants++
    }
    if(m?.kind==='hang'&&m.u>.8||m?.kind==='climb'&&m.u<.45){
      for(const side of ['l','r']){
        const hand=actor.at('middle_01_'+side)
        assert.ok(Math.abs(hand.y-m.top)<.065&&hand.z>m.az&&hand.z<m.az+.14)
      }
      plants++
    }
    const next=['foot_l','foot_r'].map(actor.at)
    if(!r.airborne&&(last==='vault'||last==='climb')){
      for(let j=0;j<2;j++)assert.ok(next[j].distanceTo(feet[j])<.23)
      landings++
    }
    last=m?.kind
    feet=next
  }
  assert.ok(plants>12)
  assert.equal(landings,2)
})

test('Locked side steps keep the boots apart in both directions',()=>{
  const p=player()
  for(const moveX of [1,-1]){
    for(let i=0;i<180;i++){
      p.step({speed:5.5,moveX,moveZ:0,locked:true})
      assert.ok(p.at('foot_l').x-p.at('foot_r').x>.17)
    }
  }
})

test('Jump tucks, extends, absorbs impact once and recovers',()=>{
  const p=player()
  for(let i=0;i<90;i++){
    const t=i/120
    assert.equal(p.step({airborne:true,vertical:7.3-20*t,clearance:Math.max(0,7.3*t-10*t*t)}),false)
    const height=Math.max(p.at('foot_l').y,p.at('foot_r').y)
    if(i===43)assert.ok(height>.5)
    if(i===88)assert.ok(height<.15)
  }
  for(let i=0;i<60;i++){
    assert.equal(p.step({}),i===0)
    assert.ok(p.shaft(-.905).y>0)
    if(i===10)assert.ok(p.at('pelvis').y<.84)
  }
  assert.ok(p.at('pelvis').y>.97)
})

test('Staff reaches at release and each spell has a distinct follow-through',()=>{
  const ends=[]
  for(let spell=1;spell<=5;spell++){
    const p=player()
    for(const time of [releaseTime,releaseTime+.06,.23]){
      p.step({cast:1-time/castDuration,spell})
      const tip=p.shaft(1.157)
      if(time===.23)ends.push(tip)
      else assert.ok(spell===5?tip.y>2.5:tip.z>1.65)
    }
  }
  for(const [i,a] of ends.entries())for(const b of ends.slice(i+1))assert.ok(a.distanceTo(b)>.25)
})

test('Linked spells keep their release socket and take a separate recovery arc',()=>{
  for(const spell of [2,3]){
    const normal=player(),linked=player()
    let separation=0
    for(let i=0;i<=66;i++){
      const state={locked:true,aimWeight:1,spell,cast:1-i/66}
      normal.step(state)
      linked.step({...state,spellBranch:{key:spell}})
      const distance=linked.shaft(1.157).distanceTo(normal.shaft(1.157))
      if(i/120<=releaseTime+.06)assert.ok(distance<.025,distance)
      separation=Math.max(separation,distance)
      const shaft=new T.Line3(linked.shaft(-.905),linked.shaft(1.157))
      for(const bone of ['calf_r','calf_l','head','spine_03']){
        const joint=linked.at(bone)
        assert.ok(shaft.closestPointToPoint(joint,true,new T.Vector3()).distanceTo(joint)>.16,spell+' '+bone+' '+i)
      }
    }
    assert.ok(separation>.23)
  }
})

test('The staff clears head, chest and knees in regular, linked and ultimate techniques',()=>{
  for(const [id,route] of Object.entries(routes)){
    const moves=styles[id].moves
    const actions=moves.filter(m=>m.contact).flatMap(m=>m.ultimate?
      [null,18,19].map(variant=>({m:{...m,variant}})):[{m}])
    if(id!=='magic')for(const branch of route.branches)actions.push({m:moves[branch.key-1],branch})
    for(const {m,branch} of actions){
      const p=player()
      const technique={id,m,branch,beats:m.beats||[m.contact],chain:0,travel:m.travel||0}
      for(let i=0;i<=120*m.duration;i++){
        technique.age=i/120
        for(const [j,beat] of technique.beats.entries())if(technique.age>=beat)technique.contactBeat=j
        const airborne=id==='sky'&&(m.form==='gale'||technique.age<m.contact)
        p.step({technique,locked:true,style:id,speed:0,airborne})
        const shaft=new T.Line3(p.shaft(-.905),p.shaft(1.157))
        for(const name of ['head','spine_03','calf_r','calf_l']){
          const joint=p.at(name)
          const distance=shaft.closestPointToPoint(joint,true,new T.Vector3()).distanceTo(joint)
          assert.ok(distance>.16,(branch?.name??m.name)+' '+name+' '+i+' '+distance)
        }
      }
    }
  }
})

test('Directional rolls recover upright and leave root motion to the game',()=>{
  const p=player()
  for(const dodgeYaw of [0,Math.PI/2,-Math.PI/2,Math.PI]){
    for(let i=0;i<=60;i++){
      p.step({dodge:1-i/60,dodgeYaw})
      assert.ok(Number.isFinite(p.at('head').y))
      if(i===30)assert.ok(p.at('head').y<p.at('pelvis').y)
    }
    assert.ok(p.body.position.length()<1e-5)
    assert.ok(p.body.quaternion.angleTo(new T.Quaternion())<1e-5)
  }
})

test('A queued cast blends from the previous finish without missing release',()=>{
  const p=player()
  p.step({spell:2,cast:.55})
  const previous=p.shaft(1.157)
  p.step({spell:1,cast:1})
  assert.ok(p.shaft(1.157).distanceTo(previous)<.01)
  p.step({spell:1,cast:1-releaseTime/castDuration})
  assert.ok(p.shaft(1.157).z>1.65)
})

test('Aimed casting shifts weight over planted boots and clears the head and knees on recovery',()=>{
  const p=player(),state={locked:true,aimWeight:1}
  for(let j=0;j<80;j++)p.step(state)
  const anchors=['foot_l','foot_r'].map(p.at)
  for(let spell=1;spell<=5;spell++){
    let minX=0,maxX=0
    for(let j=0;j<=66;j++){
      p.step({...state,spell,cast:1-j/66})
      const hip=p.at('pelvis')
      minX=Math.min(minX,hip.x)
      maxX=Math.max(maxX,hip.x)
      for(const [i,foot] of ['foot_l','foot_r'].entries())assert.ok(p.at(foot).distanceTo(anchors[i])<.003)
      const shaft=new T.Line3(p.shaft(-.905),p.shaft(1.157))
      for(const bone of ['calf_r','calf_l','head','spine_03']){
        const joint=p.at(bone)
        assert.ok(shaft.closestPointToPoint(joint,true,new T.Vector3()).distanceTo(joint)>.16,spell+' '+bone+' '+j)
      }
    }
    assert.ok(maxX-minX>.09)
  }
})

test('A sideways dodge absorbs momentum on the lead leg and settles back into guard',()=>{
  for(const direction of [-1,1]){
    const p=player(),step=dodge=>p.step({dodge,dodgeYaw:direction*Math.PI/2,locked:true},1/60)
    for(let j=0;j<40;j++)step(0)
    const guard=p.at('pelvis')
    for(let j=0;j<=28;j++)step(Math.max(0,1-j/(60*.46)))
    assert.ok(p.at('pelvis').x*direction>.07)
    assert.ok(guard.y-p.at('pelvis').y>.09)
    for(let j=0;j<15;j++)step(0)
    assert.ok(p.at('pelvis').distanceTo(guard)<.002)
  }
})

test('Mounted hands stay on the two grips through a bank reversal, dive and hard landing',async()=>{
  const {flightState,steer,plunge}=await import('../flight.js')
  for(const hz of [24,60,120]){
    const ape=player(),f=flightState(),p={x:0,z:0},v={x:0,z:0}
    const root=ape.body.parent,dt=1/hz
    let yaw=0,landed=false,crouched=false,turned=false
    for(let i=0;i<6*hz;i++){
      if(i===4*hz)assert.ok(plunge(f,p,{x:Math.sin(yaw),z:-Math.cos(yaw)}))
      const turn=i<2*hz?0:i<3*hz?1:i<4*hz?-1:0
      yaw=steer(f,dt,p,v,{rate:14,yaw,turn,forward:1,rise:i<hz?1:0,sprint:i>hz&&i<4*hz,stamina:100}).yaw
      p.x+=v.x*dt;p.z+=v.z*dt
      f.bank=.54*turn
      root.position.set(p.x,f.alt,p.z)
      root.rotation.set(-.32*f.climb+.55*f.dive,yaw,f.bank,'YXZ')
      ape.step({speed:f.speed,ride:true,dragonFlight:f},dt)
      if(i<hz/3)continue
      for(const s of ['l','r']){
        const center=ape.at('middle_01_'+s).lerp(ape.at('middle_03_'+s),.5).lerp(ape.at('thumb_03_'+s),.47)
        const target=root.localToWorld(new T.Vector3(s==='l'?.29:-.29,.265,.415))
        assert.ok(center.distanceTo(target)<.001,hz+' Hz, '+s+' grip')
      }
      const head=root.worldToLocal(ape.at('head'))
      if(f.impact)landed=true
      if(f.plunge&&head.z>.24)crouched=true
      if(turn===1&&head.x<-.1)turned=true
    }
    assert.ok(landed&&crouched&&turned)
    ape.step({ride:false,speed:0},dt)
  }
})

test('Mire grips plant both hands, free a casting arm on release, and preserve the shaft',()=>{
  const actor=player(),plain=player()
  const canopy={kind:'swing',theta:0,ax:0,az:0,high:2.13,fz:1}
  const wild={run:0,swim:0,idle:0,canopy}
  for(let i=0;i<90;i++){
    actor.step({wild,airborne:true})
    plain.step({airborne:true})
  }
  for(const side of ['l','r']){
    const hand=actor.at('middle_01_'+side)
    assert.ok(Math.abs(hand.y-canopy.high)<.09)
    assert.ok(Math.abs(hand.z)<.13)
  }
  wild.canopy=null
  for(let i=0;i<=12;i++){
    const state={spell:1,cast:1-i/120/castDuration,airborne:true}
    actor.step({...state,wild})
    plain.step(state)
  }
  assert.ok(actor.shaft(1.1).distanceTo(plain.shaft(1.1))<.005)
})

test('Knuckle sprint alternates hand contacts. Dive, climb, sit and work remain finite on the live rig',()=>{
  const a=player(),wild={run:1,swim:0,idle:0}
  const contacts=new Set()
  for(let i=0;i<240;i++){
    a.step({speed:10,moveZ:1,wild,floor:()=>0})
    for(const side of ['l','r']){
      const hand=a.at('middle_01_'+side)
      if(hand.y<.097)contacts.add(side)
    }
  }
  assert.equal(contacts.size,2)
  wild.run=0
  for(const props of [{swim:1,depth:2},{canopy:{kind:'tree',phase:2}},{sit:true},{idle:6.7,rain:1},{action:'archive',reach:.85}]){
    for(let i=0;i<72;i++)a.step({wild:{...wild,...props},floor:(x,z)=>.18*x+.29*z})
    for(const n of ['foot_r','foot_l','upperarm_l','lowerarm_r','middle_01_l','head'])assert.ok(a.at(n).toArray().every(Number.isFinite))
  }
  for(const workType of ['fishing','craft','woodcutting','foraging','construction']){
    for(let i=1;i<=60;i++)a.step({wild,workType,work:i/60})
    assert.ok(a.shaft(1).toArray().every(Number.isFinite))
  }
})
