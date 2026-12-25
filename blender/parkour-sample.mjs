// Run with Node 24 to hand the actual runtime poses to the Blender audit.
import {registerHooks} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {createTraversal,trainingLine} from '../parkour.js'
registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)}})
const T=await import('three'),{Rig}=await import('../art/hero/rig.js'),{heroMotion}=await import('../hero-motion.js')
const b=readFileSync(new URL('../art/hero/ape.glb',import.meta.url)),{nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
function joint(i){
 const n=nodes[i],o=new T.Bone()
 o.name=n.name
 if(n.translation)o.position.fromArray(n.translation)
 if(n.rotation)o.quaternion.fromArray(n.rotation)
 for(const c of n.children||[])o.add(joint(c))
 return o
}
const root=new T.Group(),body=new T.Group(),staff=new T.Group(),model=new T.Group()
root.add(body);body.add(model,staff)
model.add(joint(nodes.findIndex(n=>n.name==='root')))
const rig=new Rig(model),nop=()=>{},animate=heroMotion(rig,root,body,staff,nop,nop,nop)
const flat=()=>0,course=trainingLine(flat),traversal=createTraversal(flat)
const p=root.position,v=new T.Vector3()
const frames=[]
function snapshot(label){
 root.updateMatrixWorld(true)
 const bones=Object.fromEntries(rig.list.map(o=>[o.name,o.matrixWorld.toArray()]))
 frames.push({label,bones,shaft:staff.matrixWorld.toArray()})
}
snapshot('rest')
p.z=12
for(let i=1;i<=234;i++){
 const dt=1/60
 if(!traversal.coast)v.lerp(new T.Vector3(0,0,i<192?8.525:0),1-Math.exp(-dt*12))
 const r=traversal.advance(dt,p,v,course,{x:0,z:1,sprint:true,enabled:true})
 const m=r.pose
 animate(dt,i*dt,{speed:v.length(),parkour:m,airborne:r.airborne,vertical:r.dy,clearance:p.y-r.ground,cast:i>200?Math.max(0,1-(i-200)/33):0,spell:1})
 snapshot(m?.kind??(r.airborne?'jump':i>200?'cast':'run'))
 if(m&&i%2===0){
   const pts=['middle_01_l','middle_01_r','foot_l','foot_r','calf_l'].map(n=>new T.Vector3().fromArray(frames.at(-1).bones[n],12))
   console.log(i,m.kind,m.u.toFixed(2),...pts.map(q=>[q.x,q.y-m.top,q.z-m.az].map(x=>x.toFixed(2)).join(',')))
 }
}
writeFileSync('/tmp/openape-parkour.json',JSON.stringify({frames,course}))
