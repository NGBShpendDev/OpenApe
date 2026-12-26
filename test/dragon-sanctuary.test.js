import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {historyFor,instincts,stageAt,ages,recordCast,relate,milestones} from '../dragon-lives.js'
import {elements} from '../dragon-elements.js'
import {threshold} from '../experience.js'
import {chooseDragon} from '../dragon-growth.js'
import {sanctuary} from '../dragon-sanctuary.js'
import {flightState,steer,thermalAt,evade} from '../flight.js'

test('Six forms stay independent of legacy ride eligibility and existing stable XP',()=>{
 for(const [i,level] of ages.entries()){
   assert.equal(stageAt(threshold(level)),i)
   if(i)assert.equal(stageAt(threshold(level)-1),i-1)
 }
 const save={dragon:{hatched:true,bond:100,element:'fire'},skills:{dragon:{xp:480,learned:[2]}},worldTime:51}
 const fire=historyFor(save,'fire')
 for(let i=0;i<40;i++)relate(fire,'play')
 assert.deepEqual(milestones(fire),['Talon grab','Soothing touch','Rapid assist','Ascendant Concord'])
 fire.kit.saddle=1
 chooseDragon(save,'dark')
 const dark=historyFor(save,'dark')
 assert.equal(dark.affection,0)
 assert.equal(dark.kit.saddle,0)
 assert.equal(save.dragon.bond,100)
 chooseDragon(save,'fire')
 assert.equal(save.skills.dragon.xp,480)
 assert.equal(historyFor(JSON.parse(JSON.stringify(save)),'fire').kit.saddle,1)
})
test('Only resident dragons receive food, rest, mastery, cooldowns and gear',()=>{
 const save={skills:{dragon:{xp:threshold(12)}},dragonStable:{ice:{xp:50}},fish:2,meals:1,worldTime:120}
 let hp=2,writes=0
 const h=sanctuary(save,elements.fire,{max:80,heal:n=>hp=n,feed:()=>hp+=12},()=>{},()=>{},()=>writes++,()=>{})
 h.tend('dark','rest');h.tend('ice','favorite');h.tend('ice','favorite')
 assert.equal(writes,1);assert.equal(save.fish,1);assert.equal(save.dragonStable.ice.xp,65)
 assert.equal(h.d.affection,0);assert.equal(h.get('ice').affection,8)
 h.tend('fire','rest');assert.equal(hp,80)
 h.equip('scales',2);assert.equal(h.d.kit.scales,0)
 for(let j=0;j<6;j++){h.tend('fire','groom');save.worldTime+=33}
 h.equip('scales',2);assert.equal(h.d.kit.scales,2)
 for(let i=0;i<25;i++)relate(h.d,'train')
 for(let i=0;i<8;i++)assert.equal(recordCast(h.d,5,true).rare,false)
 assert.deepEqual(recordCast(h.d,5,true),{rank:2,rare:true})
 assert.equal(recordCast(h.d,5,false).rare,false)
 assert.equal(h.get('ice').mastery,0)
})
test('Curiosity, protective stance, weather reactions and threat priority',()=>{
 const p={x:0,y:0,z:0},aim={x:0,z:1},life={hp:80,max:80},foe={pos:{x:3,y:0,z:1}}
 for(const kind of ['fire','ice','dark']){
   const mind=instincts(kind,{affection:0})
   const goal=mind.think(1,p,aim,true,{},(x,z)=>.4+.06*z,[],[],life)
   assert.equal(goal.z>0,kind==='fire')
   assert.equal(mind.think(2,p,aim,true,{},()=>0,[foe],[],life),null)
   assert.equal(mind.look,foe.pos)
   mind.think(3,p,aim,false,{rain:1,snow:1,night:1},()=>0,[],[],life)
   assert.equal(mind.mood,{ice:'Delighted',fire:'Restless',dark:'Alert'}[kind])
 }
})
test('A thermal requires momentum, rolls settle across frame rates, strafe leaves yaw free',()=>{
 for(const hz of [30,60,120]){
   const p=thermalAt(22,19),v={x:0,z:-15},f=Object.assign(flightState(),{speed:15,alt:12})
   const input={rate:13,yaw:0,stamina:100,turn:0,forward:1,rise:0,weather:{wind:.6}}
   for(let i=0;i<hz;i++)steer(f,1/hz,p,v,{...input,time:i/hz})
   assert(f.alt>17&&f.alt<19);assert.equal(f.mode,'Soaring')
   assert(evade(f,1,false));assert(!evade(f,1,false))
   let peak=0
   for(let i=0;i<hz;i++){
     const r=steer(f,1/hz,p,v,{...input,strafe:true,turn:-1})
     assert.equal(r.yaw,0);peak=Math.max(peak,f.barrel)
   }
   assert(peak>6);assert.equal(f.barrel,0);assert(v.x< -9)
   assert(evade(f,-1,true));assert(!f.dodge.roll)
 }
})
test('Blender equipment has socket-local geometry, normals and UVs without replacing bones',()=>{
 const bytes=readFileSync(new URL('../art/dragon/sanctum.glb',import.meta.url))
 const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
 assert(!gltf.skins&&!gltf.animations)
 for(const name of ['Wingthorn','Sabres','Diadem','Barding','Blanket','Tracks','Mantle','Ridge','Pendulum','Braid']){
   const node=gltf.nodes.find(o=>o.name===name)
   const {attributes}=gltf.meshes[node.mesh].primitives[0]
   for(const k of ['POSITION','NORMAL','TEXCOORD_0'])assert(gltf.accessors[attributes[k]].count>20)
 }
})
