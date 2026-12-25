import test from 'node:test'
import assert from 'node:assert/strict'
import {routes,createLinks,windowSeconds} from '../combat-links.js'
import {schools} from '../styles.js'
import {readFileSync} from 'node:fs'

test('Both finishers in each discipline need two confirmed steps and pay once',()=>{
 for(const id of schools){
   const {open,branches}=routes[id]
   assert.equal(branches.length,2)
   for(const branch of branches){
     const links=createLinks()
     const ticket=links.start(id,open[0],0)
     assert.equal(links.state(0).stage,0)
     links.confirm(ticket,.2)
     assert.deepEqual(links.state(.2).keys,[open[1]])
     links.confirm(links.start(id,open[1],.4),.6)
     assert.deepEqual(links.state(.6).keys,branches.map(b=>b.key))
     const choice=links.start(id,branch.key,.7)
     assert.equal(links.confirm(choice,1),branch)
     assert.equal(links.confirm(choice,1.2),undefined)
     assert.equal(links.state(1.2).stage,0)
   }
 }
})
test('Expiry, landing and taking damage invalidate openings and stale projectiles',()=>{
 const l=createLinks()
 l.confirm(l.start('staff',2,0),0)
 l.update(windowSeconds,true)
 assert.equal(l.state(windowSeconds).stage,0)
 l.confirm(l.start('sky',2,3),3)
 l.update(3.3,false)
 assert.equal(l.state(3.3).stage,0)
 const shot=l.start('magic',1,4)
 l.clear()
 l.confirm(shot,4.3)
 assert.equal(l.state(4.3).stage,0)
})
test('In-flight Arcane follow-ups require hits in order, including rapid inputs',()=>{
 const l=createLinks()
 const [bolt,ice,fire]=[1,4,2].map((k,i)=>l.start('magic',k,i*.24))
 l.confirm(bolt,.51)
 l.confirm(ice,.75)
 assert.equal(l.spellImpact(fire,.94).name,'Starfire')
 l.clear()
 assert.equal(l.spellImpact(fire,1),undefined)
 assert.equal(l.confirm(fire,1),undefined)
})
test('Five shared Blender effect meshes fit in 16 KiB without texture dependencies',()=>{
 const b=readFileSync(new URL('../art/finishers.glb',import.meta.url))
 assert.ok(b.length<=16384)
 const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 assert.deepEqual(gltf.meshes.map(m=>m.name).sort(),[...schools].sort())
 assert.ok(!gltf.images)
})
