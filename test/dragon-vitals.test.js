import test from 'node:test'
import assert from 'node:assert/strict'
import {vitality} from '../dragon-vitals.js'
import {dragonMotion} from '../dragon-motion.js'

test('Dragon health scales independently, guards consecutive hits and heals after a delay',()=>{
 let level=1
 const life=vitality(()=>level)
 assert.equal(life.hp,60)
 assert.equal(life.hurt(15),15)
 assert.equal(life.hurt(15),0)
 life.tick(4.9)
 assert.equal(life.hp,45)
 life.tick(.25)
 assert.ok(life.hp>45&&life.hp<46)
 level++
 life.levelUp()
 assert.equal(life.hp,64)
 life.feed()
 assert.equal(life.hp,64)
})

test('Exhaustion temporarily pauses attacks, with a meal or a timeout to recover',()=>{
 const life=vitality(()=>21)
 assert.equal(life.hurt(500),140)
 assert.equal(life.hp,0)
 life.tick(6.99)
 assert.ok(life.resting)
 assert.equal(life.wait,1)
 life.tick(.02)
 assert.ok(!life.resting&&life.hp>0)
 life.tick(2.1)
 life.hurt(999)
 life.feed()
 assert.equal(life.hp,63)
 assert.equal(life.wait,0)
})

test('Glances, breathing and wing adjustments blend into attacks and a resting pose',()=>{
 for(const id of ['fire','ice','dark']){
   const sample=dragonMotion(id),range=[]
   let last
   for(let i=0;i<780;i++){
     const frame=sample(1/60,i/60,0,0,0,0,i>=510&&i<553?1:0,.25,null,i>=600)
     const {Skull,WingL,Neck,Mandible}=frame.angles
     const angles=[Skull[2],WingL[2],Neck[0],Mandible[0]]
     if(last)assert.ok(angles.every((v,j)=>Math.abs(v-last[j])<.22))
     if(i<480)range.push(angles)
     last=angles
   }
   for(let j=0;j<3;j++){
     const channel=range.map(a=>a[j])
     assert.ok(Math.max(...channel)-Math.min(...channel)>.04)
   }
 }
})
