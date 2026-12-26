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
const {buildMove}=await import('../../duel-moves.js')
const {ledger}=await import('../../duel-kit.js')
for(const name of ['staff','sky','magic','warden','elements']){
 const route={staff:'wheel',sky:'LH',magic:'apex',warden:'counter',elements:'crown'}[name]
 const m=buildMove(name,route,ledger({style:name}))
 const technique={m,id:name,beats:m.beats,chain:0,age:0,side:1,beat:0}
 const root=new T.Group(),body=new T.Group(),staff=new T.Group(),model=new T.Group()
 root.add(body);body.add(model,staff)
 model.add(joint(nodes.findIndex(n=>n.name==='root')))
 const rig=new Rig(model),noop=()=>{}
 root.updateMatrixWorld(true)
 const inverse=rig.list.map(b=>b.matrixWorld.clone().invert())
 const animate=heroMotion(rig,root,body,staff,noop,noop,noop),footwork=stride()
 for(let i=1;i<=Math.ceil(m.contact*60);i++){
   technique.age=i/60
   animate(1/60,i/60,{footwork,speed:0,moveZ:1,floor:()=>0,style:name,technique})
 }
 root.updateMatrixWorld(true)
 result[name]=Object.fromEntries(rig.list.map((b,i)=>[b.name,b.matrixWorld.clone().multiply(inverse[i]).transpose().toArray()]))
}
console.log(JSON.stringify(result))
