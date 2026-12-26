// Sample the live skeleton in model space for the offline fit check.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../../vendor/three.module.js',import.meta.url).href:id,ctx)}})
const T=await import('three'),{Rig}=await import('../../art/hero/rig.js'),{heroMotion}=await import('../../hero-motion.js')
const b=readFileSync('art/hero/ape.glb'),{nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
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
const rig=new Rig(model),noop=()=>{},step=heroMotion(rig,root,body,staff,noop,noop,noop)
const frames={}
function record(label){
  root.updateMatrixWorld(true)
  frames[label]={bones:Object.fromEntries(rig.list.map(o=>[o.name,o.matrixWorld.toArray()])),shaft:staff.matrixWorld.toArray()}
}
record('rest')
for(let i=0;i<=140;i++){
  step(1/60,i/60,{speed:i>40&&i<=100?8.525:0,cast:i>112?.78:0})
  if(i===40)record('idle')
  if(i===89)record('sprint')
  if(i===140)record('cast')
}
console.log(JSON.stringify(frames))
