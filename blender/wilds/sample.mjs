// Run with Node 24 to hand the actual runtime poses to the Blender audit.
import {registerHooks} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'

registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../../vendor/three.module.js',import.meta.url).href:id,ctx)}})
const T=await import('three'),{Rig}=await import('../../art/hero/rig.js'),{heroMotion}=await import('../../hero-motion.js')
const b=readFileSync(new URL('../../art/hero/ape.glb',import.meta.url)),{nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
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
const flat=()=>0

const frames=[]
function snapshot(label){
 root.updateMatrixWorld(true)
 const bones=Object.fromEntries(rig.list.map(o=>[o.name,o.matrixWorld.toArray()]))
 frames.push({label,bones,shaft:staff.matrixWorld.toArray()})
}
snapshot('rest')
for(const [label,speed,props] of [
 ['knuckles',10,{run:1}],['swim',3.3,{swim:1,depth:1}],['sit',0,{sit:true}],
 ['tree',0,{canopy:{kind:'tree',phase:1.6}}],['swing',0,{canopy:{kind:'swing',ax:0,az:0,high:2.16,theta:0,fz:1}}],
 ['stretch',0,{idle:7}],['cast',0,{}],['surface',2,{swim:1}],['door',0,{action:'archive',reach:1}]
]){
  const wild={sit:false,swim:0,run:0,idle:0,...props}
  for(let i=1;i<=60;i++){
    animate(1/60,frames.length+i/60,{speed,wild,airborne:!!props.canopy,cast:label==='cast'&&i>54?1-(i-54)/33:0,spell:1,floor:flat,moveZ:1})
  }
  snapshot(label)
  console.log(label,...['pelvis','head','hand_l','middle_01_l','hand_r','foot_l','foot_r'].map(n=>[n,...frames.at(-1).bones[n].slice(12,15).map(u=>u.toFixed(2))].join(' ')))
}
writeFileSync('/private/tmp/wilds-after.json',JSON.stringify({frames}))
