import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {styles} from '../styles.js'
const hooks=registerHooks({resolve(id,ctx,next){
 // Timing tests run outside the browser. Skip audio event registration.
 if(id==='./foley.js')return next('data:text/javascript,export function techniqueSound(){}',ctx)
 return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {weaponTrail}=await import('../weapon-trail.js')
const {techniquePose}=await import('../technique-motion.js')
const {steeringWeight}=await import('../fighting.js')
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

test('Every ultimate changes silhouette on its last hit and recovers to neutral',()=>{
 for(const [id,style] of Object.entries(styles)){
   const base=style.moves[5],beats=base.beats||[base.contact]
   const poses=new Set()
   for(const variant of [null,18,19]){
     const m={...base,variant}
     const pose=age=>techniquePose({id,m,age,beats,chain:0})
     const {left,right,open,roll,pitch,lean}=pose(beats.at(-1))
     poses.add([left,right,open,roll,pitch,lean].map(x=>x.toFixed(2)).join())
     for(let t=0;t<m.duration;t+=1/60)assert(Object.values(pose(t)).every(Number.isFinite),id)
     for(const [key,v] of Object.entries(pose(m.duration))){
       const distance=key==='turn'||key==='flip'?Math.abs(Math.atan2(Math.sin(v),Math.cos(v))):Math.abs(v)
       assert(distance<1e-6,id+' '+variant+' '+key+' '+v)
     }
   }
   assert.equal(poses.size,3,id)
 }
})

test('Movement blends back after the last hit without redirecting travel or shortening a miss',()=>{
 for(const style of Object.values(styles))for(const m of style.moves){
   if(!m.duration)continue
   const beats=m.beats||[m.contact],end=beats.at(-1)
   const steer=(age,landed=true)=>steeringWeight({age,m,beats,chain:0,landed})
   assert.equal(steer(end),0)
   assert.equal(steer(m.duration),1)
   if(m.ultimate)assert.equal(steer(end+.18),0)
   else if(m.power)assert(steer(end+.14)>steer(end+.14,false),m.name)
   for(const hz of [30,60,144]){
     let prev=0
     for(let t=0;t<m.duration;t+=1/hz){
       const weight=steer(t)
       assert(weight>=prev&&weight<=1&&(!weight||t>end),m.name)
       prev=weight
     }
   }
 }
})
