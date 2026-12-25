// Evaluate runtime poses against the actual glTF rest transforms.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
const hooks=registerHooks({resolve(id,ctx,next){
 return next(id==='three'?new URL('../../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {Rig}=await import('../../art/hero/rig.js')
const {heroMotion}=await import('../../hero-motion.js')
const {stride}=await import('../../stride.js')
hooks.deregister()
const data=readFileSync('art/hero/ape.glb')
const {nodes}=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
function joint(index){
 const n=nodes[index],bone=new T.Bone()
 bone.name=n.name
 for(const [src,dst] of [['translation','position'],['rotation','quaternion'],['scale','scale']]){
   if(n[src])bone[dst].fromArray(n[src])
 }
 for(const i of n.children||[])bone.add(joint(i))
 return bone
}
const result={}
for(const name of ['quickstep','wade','windstep']){
 const root=new T.Group(),body=new T.Group(),staff=new T.Group(),model=new T.Group()
 root.add(body);body.add(model,staff)
 model.add(joint(nodes.findIndex(n=>n.name==='root')))
 const rig=new Rig(model),noop=()=>{}
 root.updateMatrixWorld(true)
 const inverse=rig.list.map(b=>b.matrixWorld.clone().invert())
 const animate=heroMotion(rig,root,body,staff,noop,noop,noop),footwork=stride()
 for(let i=1;i<=30;i++){
   const state={footwork,speed:0,moveZ:1,floor:()=>0}
   if(name==='quickstep'){
     footwork.quick=true
     Object.assign(state,{dodge:1-i/60,dodgeYaw:Math.PI/2})
   }else if(name==='wade'){
     footwork.wade=1;state.speed=2.8
   }else{
     footwork.bound=1-i/60
     Object.assign(state,{airborne:true,speed:8,vertical:5,clearance:1.5})
   }
   animate(1/60,i/60,state)
 }
 root.updateMatrixWorld(true)
 result[name]=Object.fromEntries(rig.list.map((b,i)=>[b.name,b.matrixWorld.clone().multiply(inverse[i]).transpose().toArray()]))
}
console.log(JSON.stringify(result))
