import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {dragonMotion} from '../dragon-motion.js'
import {companionFlight} from '../dragon-companion.js'
const hook=registerHooks({resolve(id,ctx,next){
 return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {dragonFooting}=await import('../dragon-footing.js')
hook.deregister()

// Load the shipped joint hierarchy without textures or a browser.
function rig(kind,floor){
 const path=kind==='cinder'?kind:'starters/'+kind
 const data=readFileSync(new URL('../art/dragon/'+path+'.glb',import.meta.url))
 const {nodes}=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
 const b={},root=new T.Group(),model=new T.Group()
 const hip=kind==='cinder'?'Barrel':'Root'
 function joint(index){
   const n=nodes[index],o=b[n.name]=new T.Bone()
   if(n.translation)o.position.fromArray(n.translation)
   if(n.rotation)o.quaternion.fromArray(n.rotation)
   for(const i of n.children||[])o.add(joint(i))
   return o
 }
 model.add(joint(nodes.findIndex(n=>n.name===hip)))
 root.add(model)
 model.rotation.set(0,Math.PI,0,'YXZ')
 const footing=dragonFooting(kind,root,model,b,floor)
 const sample=dragonMotion(kind)
 const bind=b[hip].quaternion.clone()
 const rest=footing.legs.map(l=>l.upper.position.clone())
 let time=0
 function pose(hz,speed,air){
   const dt=1/hz
   time+=dt
   const frame=sample(dt,time,speed,air,0,0,0,0)
   model.position.y=frame.bob
   model.rotation.set(frame.pitch,Math.PI,-frame.bank,'YXZ')
   for(const name in frame.angles)b[name].rotation.fromArray(frame.angles[name])
   b[hip].quaternion.premultiply(bind)
   footing.legs.forEach(({name,upper},i)=>upper.position.fromArray(frame.offsets[name]).add(rest[i]))
   footing.update(dt,frame,air,null,false)
   root.updateMatrixWorld(true)
   return frame
 }
 return {root,legs:footing.legs,pose}
}

for(const kind of ['fire','ice','dark','cinder'])test(kind+' supports each sole at hatchling and mount scale and releases cleanly',()=>{
 const floor=(x,z)=>.18*z-.12*x
 const {root,legs,pose}=rig(kind,floor)
 for(const [hz,size,yaw] of [[24,.28,0],[60,1.5,Math.PI/2],[120,2.3,Math.PI]]){
   root.rotation.y=yaw
   root.scale.setScalar(size)
   root.position.set(22*size,0,-9*size)
   root.position.y=floor(root.position.x,root.position.z)
   for(let i=0;i<hz;i++)pose(hz,0,0)
   const frame=pose(hz,0,0)
   assert(Math.abs(frame.pitch-Math.atan(.18*Math.cos(yaw)-.12*Math.sin(yaw)))<.001)
   for(const l of legs){
     const p=l.paw.localToWorld(l.pad.clone())
     assert.equal(l.weight,1)
     assert(Math.abs(p.y-floor(p.x,p.z))<.024*size)
   }
   pose(hz,12,1)
   for(const l of legs){
     assert.equal(l.weight,0)
     assert(l.shin.position.equals(l.knee)&&l.paw.position.equals(l.heel))
   }
 }
})

test('A paw stays put in the bearing phase and clears the next step',()=>{
 const {root,legs,pose}=rig('ice',()=>0)
 const leg=legs[0]
 let last,held=0,high=0
 for(let i=0;i<240;i++){
   root.position.z+=3/60
   const f=pose(60,3,0)
   const q=leg.paw.localToWorld(leg.pad.clone())
   high=Math.max(high,q.y)
   if(i>60&&Math.abs(f.steps.ForeL.phase)<.9){
     if(last){assert(last.distanceTo(q)<.005);held++}
     last=q
   }else last=null
 }
 assert(held>27&&high>.12)
})

test('The grounded companion settles at its own elevation below the player',()=>{
 const follow=companionFlight(),q={x:0,y:0,z:0}
 for(let i=0;i<150;i++)follow(1/60,i/60,{x:0,y:1,z:0},{x:0,z:1},q,1,x=>Math.max(0,1+x*.5),[],!i,false,null,0,false,false)
 assert(q.y<.01)
})

test('A hard touchdown compresses the chest before the haunches and recovers at different frame rates',()=>{
 for(const hz of [24,60,120]){
   const sample=dragonMotion('fire'),reference=dragonMotion('fire')
   let fore=0,hind=0,peakFore=0,peakHind=0
   for(let i=0;i<=hz;i++){
     const contact={landAge:i/hz,contact:i===0}
     const hard=sample(1/hz,i/hz,0,0,0,0,0,0,{...contact,landingForce:1})
     const soft=reference(1/hz,i/hz,0,0,0,0,0,0,{...contact,landingForce:.25})
     const front=hard.angles.ForeLShin[0]-soft.angles.ForeLShin[0]
     const rear=soft.angles.HindLShin[0]-hard.angles.HindLShin[0]
     if(front>peakFore){peakFore=front;fore=i/hz}
     if(rear>peakHind){peakHind=rear;hind=i/hz}
     if(i===hz)assert(Math.abs(hard.bob-soft.bob)<.001)
   }
   assert(peakFore>.19&&peakHind>.2&&hind-fore>.05)
 }
})
