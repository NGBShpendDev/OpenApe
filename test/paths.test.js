import test from 'node:test'
import assert from 'node:assert/strict'
import {chosen,linksFor,ultimates,accessible} from '../paths.js'
import {chooseDragon} from '../dragon-growth.js'
import {dragonImpact,burnTick} from '../dragon-abilities.js'
import {progression,threshold,cap} from '../talents.js'
import {createSchools,schools,styles,milestones} from '../styles.js'
import {workRewards} from '../field-talents.js'

test('Each fighting style and bloodline has its own routes and two distinct ultimates',()=>{
 const ids=Object.keys(ultimates)
 assert.equal(ids.length,8)
 assert.equal(new Set(ids.map(id=>JSON.stringify(linksFor(id)))).size,8)
 assert.equal(new Set(Object.values(ultimates).flat().map(move=>move[0])).size,16)
 for(const id of ids){
   for(const side of [0,1]){
     const learned=new Set([0,1+side*2,2+side*2,10+side,12+side])
     assert.equal(accessible(id,16+side,i=>learned.has(i)),false)
     learned.add(14+side)
     for(const index of [16+side,18+side]){
       assert.ok(accessible(id,index,i=>learned.has(i)))
       learned.add(index)
     }
     assert.equal(accessible(id,19-side,i=>learned.has(i)),false)
   }
 }
})

test('The first six technique ranks retain their XP, while all 20 points are spendable and selection survives reload',()=>{
 const save={}
 const skills=progression(save,()=>{})
 const book=createSchools(save,skills,()=>{})
 assert.deepEqual(milestones.slice(0,7),[0,45,110,200,320,470,660])
 for(const id of schools){
   assert.equal(book.equip(id,18),false)
   if(id==='magic')skills.award(id,threshold(cap))
   else book.earn(id,10000)
   assert.equal(book.points(id),20)
   for(let i=0;i<20;i++)assert.ok(id==='magic'?skills.learn(id,i):book.train(id,i))
   assert.equal(book.moveFor(id,5).name,ultimates[id][1][0])
   assert.equal(book.points(id),0)
   assert.equal(book.equip(id,7),false)
   assert.ok(book.equip(id,18))
 }
 const copy=structuredClone(save)
 const loaded=createSchools(copy,progression(copy,()=>{}),()=>{})
 for(const id of schools){
   assert.equal(loaded.moveFor(id,5).name,ultimates[id][0][0])
   assert.ok(loaded.equip(id,null))
   assert.equal(loaded.moveFor(id,5).name,styles[id].moves[5].name)
 }
})

test('Each dragon retains its chosen ultimate and Fire, Ice and Dark upgrades change combat',()=>{
 const save={dragon:{element:'fire',hatched:true,bond:70}}
 for(const [id,side] of [['fire',0],['ice',1],['dark',1]]){
   chooseDragon(save,id)
   const skills=progression(save,()=>{})
   assert.equal(chosen(save.skills.dragon),null)
   skills.award('dragon',threshold(cap))
   for(const n of [0,1+side*2,2+side*2,10+side,12+side,14+side,16+side,18+side])assert.ok(skills.learn('dragon',n))
   assert.equal(skills.equip('dragon',19-side),false)
 }
 for(const [id,side] of [['fire',0],['ice',1],['dark',1]]){
   chooseDragon(save,id)
   assert.equal(chosen(save.skills.dragon),18+side)
 }
 const e={hp:100}
 dragonImpact('fire',e,0,20,()=>true,18)
 assert.equal(burnTick(e,6),24)
 dragonImpact('ice',e,0,20,()=>true,19)
 assert.equal(e.frozen,6)
 assert.equal(dragonImpact('dark',e,0,20,()=>true),9)
})

test('Trade specializations reward precise work without requiring perfect timing',()=>{
 assert.deepEqual(workRewards('construction',()=>false,false),{xp:0,gains:{},mana:0,stamina:0})
 assert.deepEqual(workRewards('fishing',()=>true,true),{xp:55,gains:{fish:2,herbs:2,meals:1,pearls:3},mana:15,stamina:20})
 assert.equal(workRewards('construction',()=>true,false).gains.ward,1)
})
