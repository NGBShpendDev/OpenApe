import test from 'node:test'
import assert from 'node:assert/strict'
import {formation,harvest,sortie} from '../aerial.js'
import {flightState,steer} from '../flight.js'
import {dragonMotion} from '../dragon-motion.js'

test('Cinder Run strikes along a heading, Winter Fan across it, and each follows terrain',()=>{
 const p={x:11,z:7},aim={x:0,z:-1},target={x:2,z:-13},floor=(x,z)=>x+z
 const fire=formation('fire',p,aim,target,floor),ice=formation('ice',p,aim,target,floor)
 assert(fire.every((r,i)=>r.x===2&&(!i||r.z<fire[i-1].z&&r.delay>fire[i-1].delay)))
 assert(ice.every((r,i)=>r.z===-13&&(!i||r.x>ice[i-1].x)))
 assert(ice[2].delay<ice[0].delay&&ice[0].delay===ice[4].delay)
 for(const r of [...fire,...ice])assert.equal(r.y,floor(r.x,r.z)+.32)
 assert.equal(sortie('cinder'),sortie('fire'))
})

test('Soul Harvest prioritizes the marked foe and ignores dead, sealed, underground and distant foes',()=>{
 const p={x:0,y:11,z:0}
 const mob=(x,props={})=>({pos:{x,y:0,z:0},...props})
 const foes=[mob(8),mob(2),mob(3),mob(19),mob(1,{dead:1}),mob(.7,{dungeon:true}),mob(.1,{sealed:true}),mob(34)]
 assert.deepEqual(harvest(foes,p,foes[3],e=>e.sealed),[foes[3],foes[1],foes[2]])
 assert.deepEqual(harvest(foes.slice(4),p,null,e=>e.sealed),[])
})

test('Takeoff gathers under the body and ordinary descents flare and brake before a single touchdown',()=>{
 for(const hz of [30,60,120]){
   let touches=0,launches=0,early,peak=0,sink=0,flare=0
   const f=flightState(),v={x:0,z:0}
   for(let i=0;i<hz*6;i++){
     steer(f,1/hz,{},v,{turn:0,yaw:0,forward:1,rate:14,stamina:100,rise:i<2*hz?1:-1})
     if(i===hz/10-1)early=f.alt
     if(f.launch)launches++
     if(f.contact){touches++;assert(!f.impact)}
     peak=Math.max(peak,-f.vertical);flare=Math.max(flare,f.flare)
     if(f.alt<.2)sink=Math.max(sink,-f.vertical)
   }
   assert.equal(launches,1);assert.equal(touches,1)
   assert(early>0&&early<.23&&peak>14&&sink<3&&flare>.75)
 }
})

for(const id of ['fire','ice','dark'])test(id+' gait moves the back and neck, with independent paw sway even in a glide',()=>{
 const pose=dragonMotion(id)
 const poses=Array.from({length:510},(_,i)=>{
   const airborne=i>=180
   return structuredClone(pose(1/60,i/60,airborne?23:4,airborne?1:0,0,0,0,0,{wind:.75}))
 })
 const span=(frames,k,axis)=>{
   const values=frames.map(f=>f.angles[k][axis])
   return Math.max(...values)-Math.min(...values)
 }
 const step=poses.slice(40,180),air=poses.slice(260)
 assert(span(step,'Withers',0)>.095&&span(step,'Neck',0)>.06&&span(step,'Nape',0)>.06)
 for(const paw of ['ForeLPaw','HindLPaw','ForeRPaw','HindRPaw']){
   assert(span(step,paw,2)>.055)
   assert(span(air,paw,1)>.2&&span(air,paw,2)>.19)
 }
 assert(air.some(f=>Math.abs(f.angles.ForeLPaw[1]-f.angles.HindLPaw[1])>.1))
})

for(const id of ['fire','ice','dark','cinder'])test(id+' transfers weight from the haunch to the opposite shoulder without bind drift',()=>{
 const sample=dragonMotion(id),hip=id==='cinder'?'Barrel':'Root'
 const frames=Array.from({length:480},(_,i)=>{
   const air=i>=150&&i<350
   return structuredClone(sample(1/60,i/60,i<150?3:air?20:0,air?1:0,air?.32:0,0,0,0,{wind:.4}))
 })
 const span=v=>Math.max(...v)-Math.min(...v)
 const steps=frames.slice(30,150),glide=frames.slice(220,350)
 for(const f of frames){
   assert(Object.values(f.offsets).flat().every(v=>Number.isFinite(v)&&Math.abs(v)<.2))
   assert(Math.abs(f.angles[hip][0])<.32)
 }
 assert(span(steps.map(f=>f.angles[hip][2]))>.14)
 assert(span(glide.map(f=>f.angles[hip][0]))>.04)
 assert(steps.some(f=>f.angles[hip][2]*f.angles.Withers[2]<-.007))
 for(const key of ['ForeL','ForeR','HindL','HindR']){
   assert(span(steps.map(f=>f.angles[key][0]))>.63)
   assert(span(steps.map(f=>f.offsets[key][1]))>.105)
   assert(span(glide.map(f=>f.offsets[key][1]))>.04)
   assert(Math.abs(frames.at(-1).offsets[key][1])<.001)
 }
})
