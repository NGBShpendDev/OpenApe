import test from 'node:test'
import assert from 'node:assert/strict'
import {createEcology} from '../ecology.js'
import {formation,breakGuard,pressure,dragonLink,forgetBattle,canAmbush,rally} from '../battlecraft.js'
import {ranks,scoreTrial} from '../boss-trials.js'
import {Vector3} from '../vendor/three.module.js'

test('Patrol senses are directional. Hearing and lost sight never track a hidden player',()=>{
 const e={x:65,z:35,id:'serpent',h:2,hp:100,pos:new Vector3(),o:{rotation:{}}}
 const eco=createEcology([e],{solids:[{x:65,z:40,r:1.25}]},()=>0)
 e.o.rotation.y=0
 const p=new Vector3(65,0,30)
 const tick=(t,speed=0)=>eco.update(t,.04,p,0,speed,0,[])
 tick(1)
 assert.equal(e.roam.chase,false)
 assert.ok(canAmbush(e,p))
 tick(2,8)
 assert.equal(e.roam.mode,'search')
 p.x+=6;tick(2.25)
 assert.equal(e.roam.search.x,65)
 p.set(65,0,37);tick(3)
 assert.equal(e.roam.chase,true)
 p.z=44;tick(3.5)
 assert.equal(e.roam.mode,'search')
 assert.equal(e.roam.search.z,37)
 tick(9)
 assert.equal(e.roam.chase,false)
 p.set(0,0,12);tick(10)
 assert.equal(e.roam.safe,true)
})
test('Storms mask footsteps and night reduces forward detection',()=>{
 const e={x:65,z:35,id:'serpent',h:2,hp:100,pos:new Vector3(),o:{rotation:{}}}
 const eco=createEcology([e],{solids:[]},()=>0)
 e.o.rotation.y=0
 const p=new Vector3(65,0,24)
 eco.update(1,.04,p,0,8,0,[],{rain:1})
 assert.notEqual(e.roam.mode,'search')
 p.z=45
 eco.update(2,.04,p,0,0,0,[],{night:1})
 assert.equal(e.roam.chase,false)
 eco.update(3,.04,p,0,0,0)
 assert.ok(e.roam.chase)
})
test('Pack rally needs sight, can be stopped and cannot loop',()=>{
 const a={hp:100,max:100,pos:new Vector3(),roam:{chase:true}},b={hp:22,max:100,pos:new Vector3(),roam:{chase:true}}
 a.roam.pack={members:[a,b]}
 const tick=clear=>rally(a,.5,1,()=>clear)
 assert.equal(tick(false),undefined)
 assert.equal(tick(true),'start')
 assert.equal(tick(false),'lost')
 assert.equal(tick(true),undefined)
 forgetBattle(a)
 tick(true)
 for(let j=0;j<4;j++)tick(true)
 assert.equal(b.hp,44)
 assert.equal(tick(true),undefined)
})
test('Varied attacks reward timing and guard break respects every committed beat',()=>{
 const boss={boss:1,hp:800}
 pressure(boss,1,{form:'fire',weight:.5})
 pressure(boss,1.08,{form:'fire',weight:.5})
 assert.equal(boss.fracture,12)
 pressure(boss,1.4,{form:'bolt',weight:.5})
 assert.equal(boss.fracture,32)
 pressure(boss,1.5,{form:'roll'},true)
 pressure(boss,2,{form:'parry'},true)
 assert.equal(boss.fracture,100)
 boss.attack={};assert.equal(breakGuard(boss,2,.04),false)
 boss.attack=null;boss.beat=2;assert.equal(breakGuard(boss,3,.04),false)
 boss.beat=0;assert.ok(breakGuard(boss,4,.04))
 assert.equal(boss.openUntil,6.35)
 pressure(boss,5,{form:'parry'},true)
 assert.equal(boss.fracture,0)
})
test('Dragon synergy requires a three hit exchange on one target, never a burn tick',()=>{
 const e={}
 dragonLink(e,1,false)
 dragonLink(e,1.6,true,true)
 assert.equal(dragonLink(e,2,false),false)
 dragonLink(e,3,true)
 assert.equal(dragonLink(e,3.2,false),true)
 assert.equal(dragonLink(e,3.3,false),false)
 dragonLink(e,12,false);dragonLink(e,17,true)
 assert.equal(dragonLink(e,18,false),false)
})
test('Seven distinct formations create actionable geometry',()=>{
 const titles=new Set()
 for(const id of [1,2,3,4,-1,-2,-4]){
  const shapes=[]
  const record=(...args)=>shapes.push(args)
  const e={pos:{x:1,z:3},boss:id>0?id:0,seal:id<0?-id:0}
  const a=formation(e,{x:1,z:12},{disc:record,lane:record,petals:record,d:9,yaw:0})
  titles.add(a.name)
  assert.ok(a.hint&&a.duration>=1.35&&shapes.length>=2)
 }
 assert.equal(titles.size,7)
})
test('Each echo rank pays once, records fastest time independently of flawless wins',()=>{
 const records={}
 for(const [i,r] of ranks.entries()){
  assert.equal(scoreTrial(records,'witch',i,35,false).prize,r.prize)
  assert.equal(scoreTrial(records,'witch',i,37,true).prize,0)
  assert.deepEqual(records.witch[i],{ms:35000,clean:true,wins:2})
 }
})
