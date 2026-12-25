import test from 'node:test'
import assert from 'node:assert/strict'
import {completeTask,progress,toggleGuide} from '../fieldwork.js'
import {createEquipment} from '../equipment.js'
import {progression} from '../talents.js'

test('Bonus gear repeats on ordinary hunts, skips guardians and survives in the pickup queue',()=>{
 let save={story:{track:1},chronicle:{focus:'first'}}
 const open=()=>createEquipment(save,progression(save,()=>{}))
 let gear=open()
 const hunt=()=>gear.spoils({id:'iceshard',max:210},()=>0)
 assert.equal(progress(save,'hunts'),'0/6')
 for(let cycle=0;cycle<2;cycle++){
   for(let i=0;i<5;i++)assert.equal(hunt().bonus,false)
   const boss=gear.spoils({boss:2},()=>0)
   assert(boss.boss&&!boss.bonus)
   assert.equal(progress(save,'hunts'),'5/6')
   toggleGuide(save)
   save=structuredClone(save);gear=open()
   const bonus=hunt()
   assert(!bonus.boss&&bonus.bonus)
   assert.equal(bonus.drops.length,2)
   assert.match(bonus.drops[1],/^rime-/)
   assert(open().pending.includes(bonus.drops[1]))
   assert.equal(progress(save,'hunts'),'0/6')
 }
 assert.equal(save.fieldwork.hunts,12)
 assert.equal(save.story.track,1)
 assert.equal(save.chronicle.focus,'first')
})
test('Trade progress stays separate and resuming cannot restore a finished chapter',()=>{
 const save={story:{track:1},fieldwork:{trades:-3}}
 for(let i=1;i<=8;i++){
   if(i===3)toggleGuide(save)
   if(i===5){save.story.complete=1;save.story.track=2;toggleGuide(save)}
   assert.equal(completeTask(save,'trades'),i%4===0)
 }
 assert.equal(save.story.track,2)
 assert.equal(progress(save,'hunts'),'0/6')
})
