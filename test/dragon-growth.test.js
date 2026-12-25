import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseDragon,growth,restHeight} from '../dragon-growth.js'
import {progression,threshold,cap} from '../talents.js'
import {createEquipment} from '../equipment.js'

test('Hatch at half player height, grow continuously to nine times hatch size',()=>{
 assert.equal(growth(0).metres,1)
 assert.equal(growth(30).metres,1)
 let previous=1
 for(let xp=31;xp<=threshold(21);xp++){
   const {size,metres}=growth(xp)
   assert.ok(metres>previous&&metres-previous<.007)
   assert.equal(size,xp<threshold(5)?'Small':xp<threshold(12)?'Medium':'Large')
   previous=metres
 }
 assert.equal(growth(threshold(5)).metres,3)
 assert.equal(growth(threshold(12)).metres,6)
 assert.equal(previous,9)
 assert.equal(growth(threshold(cap)).metres,9)
 assert.equal(growth(99999).metres,9)
 assert.equal(restHeight({traverse(fn){
   for(const y of [3.4,.02,1])fn({isSkinnedMesh:true,geometry:{boundingBox:{min:{y:0},max:{y}}}})
 }}),3.4)
})
test('Switching dragons restores individual XP, travel and talents across saves, preserving bond',()=>{
 const save={dragon:{hatched:true,element:'fire',bond:100}}
 chooseDragon(save,'ice')
 const tree=progression(save,()=>{})
 assert.equal(tree.level('dragon'),1)
 tree.award('dragon',350)
 tree.learn('dragon',0)
 tree.data.dragon.trail=41
 const level=createEquipment(save,tree).level()
 chooseDragon(save,'dark')
 assert.deepEqual(save.skills.dragon,{xp:0,learned:[]})
 assert.equal(createEquipment(save,progression(save,()=>{})).level(),level)
 const next=JSON.parse(JSON.stringify(save))
 chooseDragon(next,'fire')
 assert.equal(next.skills.dragon.xp,300)
 chooseDragon(next,'ice')
 assert.deepEqual(next.skills.dragon,{xp:350,learned:[0],trail:41})
 assert.equal(next.dragon.bond,100)
 assert.equal(progression(next,()=>{}).level('dragon'),5)
 assert.equal(next.dragon.element,'ice')
})
