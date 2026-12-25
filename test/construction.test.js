import test from 'node:test'
import assert from 'node:assert/strict'
import {threshold} from '../experience.js'
import {initHome,plans} from '../homestead.js'
import {initConstruction,level,rankFor,specialized,jobFor,finishJob,enqueue,queuePlan,orders,projectXP,designXP,strike,quality} from '../construction.js'
import {blueprint,contents,carry} from '../building-layouts.js'

function estate(l=1,old={}){
 const save={house:3,logs:18,herbs:6,pearls:5,skills:{construction:{xp:threshold(l)}},...old}
 initHome(save)
 initConstruction(save)
 return save
}

test('Existing estates keep their built projects and cannot claim XP again for saved designs',()=>{
 const chair={key:'copy1',type:'Chair'}
 const s=estate(5,{homestead:{built:['Garden'],layout:[chair]}})
 assert.equal(designXP(s,[chair]),0)
 const rows=[{key:'copy2',type:'Mill',stored:true},{key:'copy3',type:'Belfry'},{key:'copy4',type:'Belfry'}]
 assert.equal(designXP(s,rows),65)
 rows[0].stored=false
 assert.equal(designXP(s,rows),30)
 assert.equal(designXP(s,rows),0)
 assert.deepEqual(s.homestead.built,['Garden'])
 assert.ok(projectXP(s,plans.find(p=>p.id==='Roost'))>projectXP(s,plans.find(p=>p.id==='Rugs')))
})
test('Reload cleans impossible queue entries, upgrades, materials and blueprints',()=>{
 const s=estate(1,{homestead:{built:['Garden']},construction:{parts:{planks:-5,fittings:4},queue:['Garden','Apiary','Apiary','Forge','Stone'],upgrades:{Garden:8,Forge:1,Library:2},slots:[null,{rows:'bad'}]}})
 const c=s.construction
 assert.deepEqual(c.queue,['Apiary','Forge'])
 assert.deepEqual(c.parts,{planks:0,fittings:4,panes:0})
 assert.equal(c.upgrades.Garden,2)
 assert.equal(c.upgrades.Library,0)
 assert.deepEqual(c.slots,[null,null,null])
})
test('Queue plans prerequisites, limits capacity, projects talent savings and leaves inventory alone',()=>{
 const s=estate(1,{logs:1})
 assert.ok(enqueue(s,'Apiary'))
 assert.equal(enqueue(s,'Apiary'),false)
 const q=queuePlan(s,true)
 assert.deepEqual(q.total,{logs:2,herbs:3})
 assert.deepEqual(q.shortage,{logs:1})
 assert.equal(q.rows[0].reason,'')
 assert.ok(q.rows[1].reason)
 assert.equal(s.logs,1)
 assert.deepEqual(s.homestead.built,[])
 for(const id of ['Kitchen','Forge','Roost'])assert.ok(enqueue(s,id))
 assert.equal(enqueue(s,'Study'),false)
 assert.ok(enqueue(s,'GardenGate'))
 assert.deepEqual(s.construction.queue,['Garden','Apiary','Kitchen','Forge','Roost','GardenGate'])
})
test('Batch crafting is paid on completion, honors specialties and rechecks inventory',()=>{
 const s=estate(5)
 s.construction.trade='Joinery'
 assert.equal(jobFor(s,'craft','planks',0),null)
 assert.ok(jobFor(s,'craft','panes').reason)
 const j=jobFor(s,'craft','planks',3)
 assert.equal(s.logs,18)
 s.logs=5
 assert.equal(finishJob(s,j),false)
 assert.equal(s.logs,5)
 s.logs=6
 assert.ok(finishJob(s,j))
 assert.equal(s.logs,0)
 assert.equal(s.construction.parts.planks,18)
})
test('Rotating commissions reject stale orders and pay rank bonuses through level 99',()=>{
 const s=estate(1)
 s.construction.parts.planks=40
 const j=jobFor(s,'order',0)
 assert.ok(finishJob(s,j))
 assert.equal(finishJob(s,j),false)
 assert.deepEqual(orders(s),[1])
 assert.equal(s.pearls,6)
 for(const [l,n] of [[21,2],[25,2],[50,2],[75,2],[99,3]]){
   s.skills.construction.xp=threshold(l)
   s.construction.orders=0
   assert.equal(rankFor(level(s))[0],l)
   assert.equal(jobFor(s,'order',0).gains.pearls,n)
   assert.equal(specialized(s,'Stewardship'),l>=75)
 }
 assert.equal(jobFor(s,'craft','planks').gains.planks,9)
 s.construction.orders=6
 assert.deepEqual(orders(s),[6,7,0])
})
test('Station improvements require ownership, levels and supplies, then stop at tier III',()=>{
 const s=estate(5)
 const c=s.construction
 c.trade='Masonry'
 c.parts={planks:8,panes:3,fittings:5}
 const next=()=>jobFor(s,'upgrade','Garden')
 assert.ok(next().reason)
 s.homestead.built.push('Garden')
 const j=next()
 assert.ok(finishJob(s,j))
 assert.equal(finishJob(s,j),false)
 assert.equal(next().reason,'Level 10')
 s.skills.construction.xp=threshold(10)
 assert.ok(finishJob(s,next()))
 assert.equal(next(),null)
 assert.deepEqual(c.parts,{planks:0,panes:0,fittings:0})
})
test('One strike per phase, capped perfect streak and passive completion',()=>{
 const work={age:21,duration:100,marks:[]}
 assert.ok(strike(work))
 assert.equal(strike(work),false)
 for(const age of [54,84]){work.age=age;assert.ok(strike(work))}
 const c=estate().construction
 assert.equal(quality(c,work.marks).xp,40)
 for(let i=0;i<6;i++)quality(c,work.marks)
 assert.equal(quality(c,work.marks).xp,60)
 assert.equal(quality(c,[]).xp,0)
 assert.equal(c.streak,0)
 assert.equal(c.best,8)
})
test('Room contents move in local space and saved plans remain independent',()=>{
 const room={key:'copy1',type:'Parlor',x:12,z:42,w:4.4,d:4.4,a:0}
 const chair={key:'copy2',type:'Chair',x:12,z:43,a:0}
 const style={walls:2}
 const rows=[room,chair,{...chair,level:1},{...chair,stored:true},{...chair,x:16},{...chair,type:'Pavers'}]
 const slot=blueprint(rows,style),group=contents(room,rows)
 assert.equal(group.length,1)
 room.x=-7.52;room.z=42.5;room.a=-Math.PI/2;style.walls=3
 carry(room,group);carry(room,group)
 assert.equal(chair.x,-8.52)
 assert.equal(chair.z,42.5)
 assert.equal(chair.a,room.a)
 assert.equal(slot.rows[1].x,12)
 assert.equal(slot.style.walls,2)
})
