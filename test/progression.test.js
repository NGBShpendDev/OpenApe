import test from 'node:test'
import assert from 'node:assert/strict'
import {skillNames,progression} from '../talents.js'
import {skillsXP,styleXP,earned,levelForXP,progressAt,threshold} from '../experience.js'
import {trainingPlan,accessible,routesByTree,mastered,masteryNode,linksFor} from '../paths.js'
import {createSchools,schools} from '../styles.js'
import {createEchoes,echoes,rewardsFor} from '../milestones.js'
import {positions,plate} from '../skill-map.js'
import {existsSync} from 'node:fs'
import {hasStarfall,spellNotes} from '../magic.js'
import {workRewards} from '../field-talents.js'
import {createEquipment} from '../equipment.js'

test('Both XP curves are monotone through 99, each level resets its bar and point awards end at 21',()=>{
 for(const curve of [skillsXP,styleXP]){
   assert.equal(curve.length,99)
   for(const [i,xp] of curve.entries()){
     assert.equal(levelForXP(xp,curve),i+1)
     if(i)assert.equal(levelForXP(xp-1,curve),i)
     assert.equal(earned(i+1),Math.min(20,i))
     assert.deepEqual(progressAt(xp,curve),[0,(curve[i+1]??xp)-xp])
   }
 }
 for(let lv=1;lv<=21;lv++)assert.ok(levelForXP(12.5*(lv-1)*(lv+2))>=lv)
 assert.equal(levelForXP(7600,styleXP)>=21,true)
})

test('Every signature has a legal four-point route across 15 trees, including inner paths needing both parents',()=>{
 assert.equal(Object.keys(routesByTree).length,15)
 for(const id of Object.keys(routesByTree)){
   for(let target=0;target<20;target++){
     const learned=new Set(),has=i=>learned.has(i)
     const route=trainingPlan(id,target,has)
     assert.equal(route.at(-1),target)
     if(target>=18)assert.equal(route.length,4)
     for(const node of route){
       assert.ok(!has(node)&&accessible(id,node,has),id+' · '+node)
       learned.add(node)
     }
     assert.deepEqual(trainingPlan(id,target,has),[])
     if(target===18)assert.equal(trainingPlan(id,19,has).length,3)
   }
 }
})

test('Path purchases and refunds are atomic, retain XP and cannot create points',()=>{
 let writes=0
 const save={},persist=()=>writes++,skills=progression(save,persist),book=createSchools(save,skills,persist)
 for(const id of [...skillNames,...schools.slice(1)]){
   const skill=skillNames.includes(id),rules=skill?skills:book
   const xp=skill?350:320
   const grant=n=>skill?skills.award(id,n):book.earn(id,n)
   grant(xp-1)
   const before=writes
   assert.equal(rules.trainPath(id,18),false)
   assert.equal(writes,before)
   assert.deepEqual(rules.data[id].learned,[])
   grant(1)
   assert.ok(rules.trainPath(id,18))
   assert.equal(writes,before+2)
   assert.equal(rules.trainPath(id,18),false)
   assert.equal(rules.points(id),0)
   assert.ok(rules.refund(id))
   assert.equal(rules.refund(id),false)
   assert.equal(writes,before+3)
   assert.equal(rules.data[id].ultimate,undefined)
   assert.equal(rules.data[id].xp,xp)
   assert.equal(rules.points(id),4)
   assert.ok(rules.trainPath(id,19))
   assert.deepEqual(rules.data[id].learned,[0,3,11,19])
 }
})

test('Arcane shares Magic, accelerated practice caps precisely, and over-cap legacy saves keep all XP',()=>{
 const save={skills:{cooking:{xp:999999,learned:[0,1]}}}
 const skills=progression(save,()=>{}),book=createSchools(save,skills,()=>{})
 const gear=createEquipment(save,skills),start=gear.level()
 book.earn('magic',125)
 book.earn('staff',110)
 assert.equal(gear.level(),start+4)
 assert.equal(book.points('magic'),2)
 assert.equal(skills.points('magic'),2)
 for(const id of schools){
   book.earn(id,threshold(21))
   const record=id==='magic'?save.skills.magic:book.data[id],before=record.xp
   book.earn(id,100)
   assert.ok(record.xp-before>100)
   book.earn(id,1e8)
   assert.equal(record.xp,threshold(99))
   assert.equal(book.earn(id,1),false)
   assert.equal(book.points(id),20)
 }
 assert.equal(skills.award('cooking',50),0)
 assert.equal(save.skills.cooking.xp,999999)
 assert.equal(skills.points('cooking'),18)
})

test('Echo counts are per style, combo finishers accelerate them, and mastery reduces the interval',()=>{
 const track=createEchoes()
 for(const id of schools){
   for(let i=0;i<6;i++)assert.equal(track.land(id,2,true),undefined)
   assert.equal(track.land(id,3,true),undefined)
   assert.equal(track.land(id,3,false),undefined)
 }
 for(const id of schools){
   const move=echoes[id]
   assert.equal(track.land(id,3,false).name,move.name)
   assert.equal(track.land(id,7,true).power,move.power*1.5)
   assert.equal(track.land(id,21,true).radius,move.radius+2)
   assert.equal(track.land(id,99,false),undefined)
   assert.match(track.hint(id),/1\/2/)
   assert.equal(track.land(id,99,false).power,move.power)
   assert.equal(track.hint(id),'')
   assert.deepEqual(rewardsFor(id).map(r=>r[0]),[3,5,7,10,12,21,25,50,75,99])
 }
 track.land('magic',12,false)
 track.reset()
 assert.equal(track.hint('magic'),'')
})

test('Trade milestones stack with earned perks and reserve the pearl bonus for perfect work',()=>{
 const has=i=>[13,16,19].includes(i)
 assert.equal(workRewards('fishing',has,false,3).xp,10)
 assert.deepEqual(workRewards('fishing',has,true,7).gains,{pearls:4})
 assert.deepEqual(workRewards('fishing',has,false,12),{xp:10,stamina:30,mana:0,gains:{}})
})

test('All visible connections descend and every preview uses a shipped skill plate',()=>{
 for(const id of Object.keys(routesByTree)){
   const edges=linksFor(id)
   assert.equal(edges.length,positions.length)
   for(const [i,parents] of edges.entries()){
     assert.ok(existsSync(new URL('../art/skills/'+plate(id,i)+'.webp',import.meta.url)))
     for(const j of parents)assert.ok(positions[i][1]>positions[j][1])
   }
 }
})

test('Every central path awards mastery for six points without storing, charging or equipping a 21st talent',()=>{
 const save={},skills=progression(save,()=>{}),book=createSchools(save,skills,()=>{})
 for(const id of [...skillNames,...schools.slice(1)]){
   const skill=skillNames.includes(id),tree=skill?skills:book
   if(skill)skills.award(id,threshold(7))
   else book.earn(id,styleXP[6])
   assert.deepEqual(tree.plan(id,masteryNode),[0,5,6,8,7,9])
   assert.ok(tree.trainPath(id,masteryNode))
   assert.ok(mastered(i=>tree.has(id,i)))
   assert.equal(tree.points(id),0)
   assert.equal(tree.data[id].ultimate,undefined)
   assert.equal(tree.has(id,20),false)
   assert.equal(tree.trainPath(id,masteryNode),false)
   tree.refund(id)
   assert.equal(tree.points(id),6)
   assert.equal(mastered(i=>tree.has(id,i)),false)
 }
})

test('Falling Skies grants its own star strike when trained down the outer path',()=>{
 const tree=progression({},()=>{})
 tree.award('magic',threshold(7))
 assert.equal(hasStarfall(tree),false)
 assert.ok(tree.trainPath('magic',16))
 assert.equal(tree.has('magic',5),false)
 assert.ok(hasStarfall(tree))
 assert.match(spellNotes({...tree,power:tree.strength})[4],/Starfall/)
 tree.refund('magic')
 assert.equal(hasStarfall(tree),false)
})
