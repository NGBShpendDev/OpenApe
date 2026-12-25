import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {styles} from '../styles.js'
const hooks=registerHooks({resolve(id,ctx,next){
 return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {weaponTrail}=await import('../weapon-trail.js')
const {techniquePose}=await import('../technique-motion.js')
hooks.deregister()

test('The tip trail lasts the same time on 30, 60 and 144 Hz displays and clears on teleport',()=>{
 for(const hz of [30,60,144]){
   const scene=new T.Scene(),staff=new T.Group(),tip=new T.Group()
   staff.add(tip);tip.position.y=1.2
   const draw=weaponTrail(scene,{staff,tip},hz===30,()=>false)
   for(let i=0;i<=hz;i++){
     staff.position.x=i/hz
     draw(1/hz,{id:'staff'})
   }
   const mesh=scene.children[0],positions=mesh.geometry.attributes.position
   assert(mesh.visible&&positions.array.every(Number.isFinite))
   assert(Math.abs(positions.getX(0)-positions.getX(positions.count-1)-.132)<.0001)
   draw(.1,null)
   assert(mesh.visible)
   draw(.05,null)
   assert(!mesh.visible)
   draw(1/hz,{id:'sky'})
   draw(1/hz,{id:'sky'})
   assert(mesh.visible)
   draw(Infinity,null)
   assert(!mesh.visible)
 }
})

test('Attack footwork plants the leading boot by contact and releases at recovery',()=>{
 const m=styles.staff.moves[1]
 const pose=age=>techniquePose({id:'staff',chain:0,age,m,travel:6,beats:[m.contact]})
 assert(pose(m.contact*.46).stepLift>.12)
 assert.equal(pose(m.contact).stepLift,0)
 assert(pose(m.contact).trailLift>.1&&pose(m.contact).plant>.1)
 for(const key of ['plant','stepLift','trailLift','spreadFeet'])assert.equal(pose(m.duration)[key],0)
})
