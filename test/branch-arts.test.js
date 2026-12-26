import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {arts,gates,effects,branchMove,createArts,inFootprint,isCombat,echoPower} from '../branch-arts.js'
import {branchPose} from '../branch-motion.js'
import {trainingPlan} from '../paths.js'
import {earned} from '../experience.js'

test('Every lane has an affordable art, a still, and three distinct ranks',()=>{
 const names=new Set(),forms=new Set()
 for(const [id,moves] of Object.entries(arts)){
   assert.equal(moves.length,3)
   for(const side of [0,1,2]){
     assert.deepEqual(trainingPlan(id,gates[side],()=>false),[0,gates[side]])
     assert.equal(earned(3),2)
     const [a,b,c]=[3,5,10].map(lv=>branchMove(id,side,lv))
     names.add(a.name);forms.add(a.form)
     assert.ok(existsSync(new URL('../art/branch-arts/'+id+'-'+side+'.webp',import.meta.url)))
     assert.deepEqual(a.effects,[a.effect])
     assert.deepEqual(b.effects,[a.effect,a.evolution])
     assert.ok(b.effects.every(k=>effects[k]))
     assert.equal(!!b.path,isCombat(id))
     assert.equal(c.beats.length,a.beats.length+1)
     assert.ok(a.cd>b.cd&&b.cd>c.cd&&b.radius<c.radius)
     for(const m of [a,b,c]){
       assert.ok(m.color&&m.contact===m.beats[0]&&m.beats.at(-1)<m.duration)
       for(let i=0;i<=60;i++){
         const pose=branchPose({m,age:i*m.duration/60,beats:m.beats},{})
         assert.ok(Object.values(pose).every(Number.isFinite),m.name)
       }
     }
   }
 }
 assert.equal(names.size,45);assert.equal(forms.size,14)
})

test('The Blender kit supplies a lightweight tinted emblem for every field art source',()=>{
 const buffer=readFileSync(new URL('../art/branch-insignia.glb',import.meta.url))
 const gltf=JSON.parse(buffer.subarray(20,20+buffer.readUInt32LE(12)).toString())
 for(const id of Object.keys(arts).filter(id=>!isCombat(id))){
   const node=gltf.nodes.find(n=>n.name===id)
   assert.ok(node,id)
   const {attributes}=gltf.meshes[node.mesh].primitives[0]
   assert.ok(gltf.accessors[attributes.POSITION].count<100)
   assert.equal(gltf.accessors[attributes.COLOR_0].count,gltf.accessors[attributes.POSITION].count)
 }
})

test('Arts follow the live style, bloodline and XP, survive reloading and respect refunds',()=>{
 const record=()=>({learned:[0,...gates]})
 let save={style:'magic',dragon:{element:'fire'},skills:{magic:record(),dragon:record(),fishing:record()}}
 let level=5
 const skills={level:()=>level},book={level:skills.level,data:{staff:record()}}
 const load=()=>createArts(save,skills,book,()=>{})
 let a=load()
 assert.equal(a.equipped(false).name,'Sunpiercer')
 assert.equal(a.equip('magic',1),true)
 assert.equal(a.equip('staff',2),true)
 assert.equal(a.equip('ice',2),false)
 assert.equal(a.equip('fishing',1),true)
 save=structuredClone(save);a=load()
 assert.equal(a.equipped(true).name,'Cast Net')
 assert.equal(a.equipped(false).name,'Orbiting Stars')
 save.style='staff'
 assert.equal(a.equipped(false).name,'Mountain Bell')
 assert.equal(a.equipped(false).rank,2)
 level=10
 assert.equal(a.equipped(false).rank,3)
 book.data.staff.learned=[]
 assert.equal(a.equipped(false),null)
 assert.ok(a.equip('fire',1))
 assert.equal(a.equipped(true).name,'Ember Spear')
 save.dragon.element='ice'
 assert.equal(a.equipped(true).source,'ice')
 save.skills.dragon.learned=[]
 assert.equal(a.equipped(true).name,'Cast Net')
 save.skills.fishing.learned=[]
 assert.equal(a.equipped(true),null)
})

test('Lines pierce but cannot hit behind the caster, cones widen, radial pulses have a finite height',()=>{
 const at={x:10,y:0,z:0},dir={x:0,z:-1}
 const hits=(id,side,x,z,level=3,y=0)=>inFootprint(branchMove(id,side,level),at,dir,{x,y,z})
 assert.ok(hits('magic',0,11,-19))
 assert.ok(!hits('magic',0,10,2))
 assert.ok(!hits('magic',0,10,-21))
 assert.ok(!hits('warden',0,15,-2))
 assert.ok(hits('warden',0,15,-2,10))
 assert.ok(hits('staff',0,10,4))
 assert.ok(!hits('staff',0,10,4,10,30))
})

test('Wet, frozen and wounded echoes check the right target condition',()=>{
 const power=(id,side,foe)=>echoPower({power:16,path:branchMove(id,side,5).path},foe,10)
 assert.equal(power('elements',1,{soaked:11}),32)
 assert.equal(power('elements',1,{soaked:10}),16)
 assert.equal(power('elements',2,{frozen:11}),28)
 assert.equal(power('sky',0,{hp:49,max:100}),32)
 assert.equal(power('sky',0,{hp:50,max:100}),16)
})
