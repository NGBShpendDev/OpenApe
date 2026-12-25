import {test} from 'node:test'
import assert from 'node:assert/strict'
import {flightState,steer,ceiling,plunge} from '../flight.js'
import {dragonMotion} from '../dragon-motion.js'

function pilot(hz=60){
 const f=flightState(),p={x:0,z:0},v={x:0,z:0}
 const input={rate:14,yaw:0,stamina:100,forward:0,turn:0,rise:0,sprint:false}
 function fly(seconds,keys={}){
   for(let i=0;i<Math.round(seconds*hz);i++){
     Object.assign(input,steer(f,1/hz,p,v,{...input,...keys}))
     p.x+=v.x/hz;p.z+=v.z/hz
   }
 }
 return {f,p,v,fly,input}
}

test('Climb, bank and release carry consistent momentum across frame rates',()=>{
 const runs=[30,60,120].map(hz=>{
   const {f,fly,input}=pilot(hz)
   fly(2,{forward:1,rise:1})
   fly(1,{forward:1,turn:1})
   const before=f.speed
   fly(.5)
   assert.ok(f.speed<before&&f.speed>before*.6)
   const coast=f.speed
   fly(.5,{forward:-1})
   assert.ok(f.speed<coast*.1)
   return [f.alt,input.yaw,coast]
 })
 for(const run of runs)run.forEach((v,i)=>assert.ok(Math.abs(v-runs[2][i])<.2))
})

test('Surge drains stamina, recovers before retriggering and respects the ceiling',()=>{
 const {f,fly,input}=pilot()
 fly(5.5,{sprint:true,rise:1})
 assert.equal(f.alt,ceiling)
 assert.equal(f.exhausted,true)
 assert.ok(input.stamina<26)
 fly(2)
 assert.ok(!f.exhausted&&input.stamina>26)
 fly(1,{forward:1,rise:-1})
 assert.ok(f.speed>34&&f.dive>.9)
 fly(10,{rise:-1})
 assert.equal(f.alt,0)
 assert.equal(f.mode,'Grounded')
})

test('Dive strike requires height, hits once, and cannot accelerate through an obstruction',()=>{
 const {f,p,v,fly}=pilot(),aim={x:0,z:-1}
 assert.equal(plunge(f,p,aim),false)
 f.alt=24
 assert.ok(plunge(f,p,aim,{x:0,z:-38}))
 let hits=0
 for(let i=0;i<120;i++){
   fly(1/60)
   if(f.impact)hits++
   assert.ok(Math.hypot(v.x,v.z)<=52.001)
   assert.ok(f.alt>=0)
   p.z=0 // Against a wall
 }
 assert.equal(hits,1)
 assert.equal(f.plunge,null)
 f.alt=6
 assert.equal(plunge(f,p,aim),false)
 fly(6)
 assert.ok(plunge(f,p,aim))
 fly(1)
 assert.ok(Math.abs(p.z+7)<1)
})

for(const kind of ['fire','ice','dark','cinder']){
 test(kind+' banks smoothly, spreads into a glide and folds for the dive',()=>{
   const sample=dragonMotion(kind)
   let t=0,taps=0,prev=0
   function run(speed,climb,dive,roll){
     let pose
     for(let frame=0;frame<120;frame++){
       pose=sample(1/60,t+=1/60,speed,1,roll,0,0,0,{climb,dive})
       assert.ok(Math.abs(pose.bank-prev)<.07)
       prev=pose.bank
       if(pose.thump)taps++
       for(const triplet of Object.values(pose.angles))assert.ok(triplet.every(Number.isFinite))
     }
     return pose
   }
   const up=run(9,1,0,.5)
   assert.ok(up.pitch>.3&&up.bank>.49&&taps>0)
   const glide=run(24,0,0,0)
   // Project the upper wing's outward axis onto the lateral axis. The
   // starters fold by rotation, the marsh drake also shortens its spars.
   function span(pose,side){
     const key='Wing'+side
     const [,lift,sweep]=pose.angles[key]
     if(kind!=='cinder')assert.equal(pose.scale[key],undefined)
     return (pose.scale[key]?.[0]??1)*Math.cos(lift)*Math.cos(sweep)
   }
   const widths=['L','R'].map(s=>span(glide,s))
   const down=run(40,0,1,0)
   assert.ok(down.pitch<-.5)
   for(const [i,s] of ['L','R'].entries())assert.ok(span(down,s)<widths[i]-.05)
   assert.ok(down.angles.WingL[2]<0&&down.angles.WingR[2]>0)
 })
}
