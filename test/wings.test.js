import test from 'node:test'
import assert from 'node:assert/strict'
import {dragonMotion} from '../dragon-motion.js'
import {concords} from '../concord.js'
import {acts,targets,shores,confrontations,flights} from './wings-plan.js'

test('The trailer demonstrates every style and bond once, with all shores, duels and flight shots',()=>{
 const names=Object.entries(acts).flatMap(([kind,shots])=>{
   for(const style of Object.keys(concords))assert.ok(shots[style+'-'+kind]&&concords[style][kind])
   return Object.keys(shots)
 })
 assert.equal(new Set(names).size,names.length)
 assert.deepEqual(new Set(names),new Set(['eyes',...flights,...Object.keys({...targets,...shores,...confrontations})]))
 assert.equal(Object.keys(targets).length,15)
 assert.equal(Object.keys(shores).length,8)
 assert.equal(Object.values(acts).flatMap(Object.values).reduce((n,t)=>n+t,0),108)
})
for(const kind of Object.keys(acts))test(kind+' sustained flight alternates strokes and glides, including the torso, feet and tail',()=>{
 for(const hz of [30,60,120]){
   const sample=dragonMotion(kind)
   const data={}
   let beats=0
   const record=(key,n)=>(data[key]??=[]).push(n)
   for(let i=0;i<11*hz;i++){
     const f=sample(1/hz,i/hz,23,1,0,0,0,0,{})
     if(i<hz)continue
     beats+=Number(f.thump)
     for(const k of ['power','pitch','bob'])record(k,f[k])
     for(const k of ['Withers','Skull','HindRShin','Tail4','Tail6','ForeLPaw','Neck'])record(k,f.angles[k][0])
     for(const k of ['WingL','CarpusL','FanL']){
       assert.equal(f.scale[k],undefined)
       record(k,f.angles[k][1])
     }
   }
   assert(beats>=3&&beats<9)
   for(const [k,series] of Object.entries(data)){
     const range=Math.max(...series)-Math.min(...series)
     const required={power:.51,pitch:.095,bob:.28,WingL:.55,CarpusL:.28,FanL:.28}[k]??.075
     assert(range>required,k+' at '+hz+'Hz moved '+range)
   }
 }
})
