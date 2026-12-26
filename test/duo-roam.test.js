import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {registerHooks} from 'node:module'
import {createRoam,roamKey} from '../server/roam.js'
import {invaders} from '../frontier.js'
import {families} from '../resonance.js'
import {coasts} from '../shoals.js'
import {districts} from '../marches.js'

const widow='3,-9'
function setup(){
  const events=[]
  const room={created:3980000,mode:'world',players:new Map()}
  let now=room.created
  const sim=createRoam(room,m=>events.push(m))
  function add(id,x=3,z=-9){
    const p={id,peer:{},seq:0,pose:{x,z,alt:0,hp:1},wins:0,nextAttack:0,moved:now}
    room.players.set(id,p)
    return p
  }
  function tick(elapsed=0){
    now+=elapsed
    for(const p of room.players.values())p.moved=now
    sim.tick(now)
  }
  const attack=(p,props={})=>sim.receive(p,{type:'roam',key:widow,round:1,spell:0,...props},now)
  function state(key=widow){return sim.snapshot().find(m=>m.key===key)}
  return {sim,room,events,tick,add,state,attack}
}

test('Patrol roster matches every mobile spawn, including both rings of islands',async()=>{
 const source=await readFile(new URL('../realm.js',import.meta.url),'utf8')
 const central=source.split('export const enemyDefs=[')[1].split('export const floor=')[0]
 const homes=[...central.matchAll(/\['\w+','[^']+',(-?\d+),(-?\d+),[\d.]+,\d+\]/g)].map(([,x,z])=>[+x,+z])
 homes.push(...invaders.filter(e=>!e[7]).map(e=>e.slice(2,4)))
 for(const {lair:[x,z]} of families)homes.push([x,z],[x+3,z+1],[x+10,z+4])
 for(const d of coasts)homes.push(d.at(606,d.side*37))
 for(const {nests:[[x,z]]} of districts)homes.push([x+8,z-4])
 const {sim,tick,add,state}=setup()
 const player=add(0)
 assert.equal(homes.length,86)
 for(const [x,z] of homes){
   Object.assign(player.pose,{x,z})
   tick()
   assert.ok(state(roamKey(x,z)),'Missing shared spawn '+roamKey(x,z))
   assert.ok(JSON.stringify(sim.snapshot()).length<2100)
 }
})

test('A scout patrols outside town, pursues both players and snapshots a dodgeable attack',()=>{
 const {add,tick,state,events}=setup()
 const a=add(0,0,12),b=add(1,2,12)
 tick()
 const start=state()
 for(let i=0;i<20;i++)tick(50)
 assert.notEqual(start.x,state().x)
 assert.equal(state().target,undefined)
 Object.assign(a.pose,{x:state().x,z:state().z})
 Object.assign(b.pose,a.pose)
 tick()
 assert.equal(state().cast.kind,'hunter')
 const tell=state().cast
 a.pose.x+=5
 tick(450)
 assert.deepEqual(state().cast,tell)
 tick(600)
 assert.deepEqual(events.find(e=>e.event==='strike').victims,[1])
 b.pose.alt=12
 tick(700)
 assert.equal(state().target,0)
})

test('Twin strike interrupts windup, awards once per contributor and rejects stale casts',()=>{
 const {add,tick,attack,state,events}=setup()
 const a=add(0),b=add(1)
 tick()
 attack(a,{damage:1e6})
 attack(a)
 assert.equal(state().hp,72)
 attack(b)
 assert.ok(events.at(-1).interrupt)
 assert.equal(state().cast,undefined)
 tick(300)
 attack(a)
 attack(b)
 attack(b)
 assert.equal(state().hp,0)
 assert.deepEqual(events.at(-1).winners,[0,1])
 assert.deepEqual([a.wins,b.wins],[1,1])
 tick(28000);tick()
 assert.equal(state().round,2)
 attack(a)
 assert.equal(state().hp,state().max)
 assert.equal(events.filter(e=>e.event==='kill').length,1)
})

test('Invalid casts, inactive modes and reassigned seats cannot collect a win',()=>{
 const {sim,room,add,tick,state,attack,events}=setup()
 const a=add(0),b=add(1)
 tick()
 for(const spell of [-1,1.2,'0',12,null])attack(a,{spell})
 a.pose.alt=37;attack(a)
 a.pose.alt=0;a.moved-=3000;attack(a)
 tick()
 room.mode='pvp'
 attack(a)
 assert.deepEqual(sim.snapshot(),[])
 room.mode='world'
 assert.equal(events.length,0)
 attack(a)
 sim.disconnect(a);a.peer=null
 const visitor=add(0)
 for(let i=0;i<4;i++){tick(300);attack(b,{spell:6})}
 assert.equal(state().hp,0)
 assert.equal(visitor.wins,0)
 assert.equal(b.wins,1)
})

test('The browser reuses an existing rig, displays the actual warning radius and hides absent patrols',async()=>{
 const hooks=registerHooks({resolve(id,ctx,next){
   return id==='three'?next(new URL('../vendor/three.module.js',import.meta.url).href,ctx):next(id,ctx)
 }})
 globalThis.document={body:{classList:{contains:()=>false}}}
 try{
   const T=await import('three')
   const {createRoam:createView}=await import('../duo-roam.js')
   const {sim,tick,add}=setup()
   add(0);tick()
   const o=new T.Group(),ring=new T.Mesh(new T.RingGeometry(.93,1,64))
   o.animate=name=>o.name=name
   const enemy={o,ring,pos:o.position,x:3,z:-9,roam:{}}
   const room={id:0,time:0,online:true,world:{type:'world',mode:'world',roam:sim.snapshot()}}
   room.send=m=>m
   const view=await createView({room,enemies:[enemy],p:new T.Vector3(),floor:()=>2})
   view.update(.05)
   assert.equal(o.name,'special')
   assert.ok(ring.visible)
   assert.equal(enemy.duoAttack(1).key,widow)
   assert.ok(Math.abs(ring.geometry.boundingSphere.radius-2.25)<.01)
   view.receive({type:'offline'})
   assert.ok(!o.visible&&!ring.visible&&enemy.dead)
 }finally{hooks.deregister();delete globalThis.document}
})
