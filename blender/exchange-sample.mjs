// Run with Node 24 to hand the actual runtime poses to the Blender audit.
import {registerHooks} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {styles} from '../styles.js'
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

const frames=[]
function snapshot(label){
 root.updateMatrixWorld(true)
 const bones=Object.fromEntries(rig.list.map(o=>[o.name,o.matrixWorld.toArray()]))
 frames.push({label,bones,shaft:staff.matrixWorld.toArray()})
}
snapshot('rest')
// Record the runtime grip just before, during and after a buffered link.
const dt=1/60
let t=0
const step=technique=>animate(dt,t+=dt,{technique,locked:true,style:'staff',speed:0})
for(let i=0;i<33;i++)step(null)
for(const [index,chain,ticks] of [[1,0,24],[0,0,19],[0,1,15],[2,2,37]]){
 const m=styles.staff.moves[index]
 const a={m,id:'staff',beats:[m.contact],chain}
 for(let j=0;j<ticks;j++){
   a.age=j*dt;step(a)
   if(j===Math.round(m.contact/dt)||index===2&&[2,8,35].includes(j))snapshot(m.name+' '+j)
 }
}
writeFileSync('/tmp/openape-exchange.json',JSON.stringify({frames}))
