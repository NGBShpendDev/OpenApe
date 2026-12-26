import test from 'node:test'
import assert from 'node:assert/strict'
import {progression,skillNames,threshold,talentCount} from '../talents.js'
import {manaCost} from '../magic.js'

test('Six Magic talents keep their casting benefits within the level 7 spell damage budget',()=>{
 const tree=progression({},()=>{})
 assert.equal(tree.strength('magic'),1)
 tree.award('magic',threshold(7))
 for(let i=0;i<6;i++)assert.ok(tree.learn('magic',i))
 assert.ok(Math.abs(tree.strength('magic')-1.44)<1e-6)
 assert.equal(tree.speed('magic'),1.3)
 assert.equal(manaCost(tree,1),18.75)
})

test('Old saves get Dragon credit once, preserving the other skills',()=>{
 const old={dragon:{hatched:true,bond:64.5},skills:{fishing:{xp:135,learned:[0,3]}}}
 const tree=progression(old,()=>{})
 assert.equal(tree.data.dragon.xp,193)
 assert.deepEqual(tree.data.fishing,{xp:135,learned:[0,3]})
 tree.award('dragon',20)
 old.dragon.bond=100
 assert.equal(progression(structuredClone(old),()=>{}).data.dragon.xp,213)
})
test('Every skill has two linked paths after mastery and twenty spendable points',()=>{
 let writes=0
 const tree=progression({},()=>writes++)
 assert.equal(skillNames.length*talentCount,180)
 for(const key of skillNames){
   assert.equal(tree.learn(key,0),false)
   tree.award(key,threshold(21))
   assert.equal(tree.points(key),20)
   for(const n of [-1,1,4,5,9,10])assert.equal(tree.learn(key,n),false)
   for(const n of [0,3,4,5,7,9,6,8,1,2]){
     assert.equal(tree.learn(key,n),true)
     assert.equal(tree.learn(key,n),false)
   }
   for(let i=10;i<20;i++)assert.equal(tree.learn(key,i),true)
   assert.equal(tree.points(key),0)
   assert.equal(tree.speed(key),['dragon','vitality','magic'].includes(key)?1.5:1.65)
   assert.ok(Math.abs(tree.strength(key)-(key==='magic'?1.87:['taming','vitality'].includes(key)?2.3:2.15))<.001)
   assert.deepEqual(tree.progress(key),[0,threshold(22)-threshold(21)])
 }
 assert.equal(writes,189)
 assert.equal(manaCost(tree,1),16.875)
})
test('Talents spend their own XP and affect future awards only',()=>{
 const tree=progression({},()=>{})
 tree.award('dragon',threshold(7))
 for(const n of [0,3,4,5,7,9])tree.learn('dragon',n)
 const before=tree.data.dragon.xp
 tree.award('dragon',40)
 assert.equal(tree.data.dragon.xp-before,70)
 assert.equal(tree.data.taming.xp,0)
 assert.equal(tree.award('dragon',-4),0)
})
