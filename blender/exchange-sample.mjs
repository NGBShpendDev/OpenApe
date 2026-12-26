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
const trades=process.argv.includes('--trades'),links=process.argv.includes('--links')
const branches=process.argv.includes('--branches')
const paired=process.argv.includes('--pairs')
if(paired){
 const {branchMove}=await import('../branch-arts.js')
 const {pairs}=await import('../art-pairs.js')
 for(const route of pairs)for(const reverse of [false,true]){
   const id=route.style,first=branchMove(route.field,route.lane,10),second=branchMove(id,route.side,10)
   const order=reverse?[second,first]:[first,second]
   for(const m of order){
     const a={id,m,route:m===order[1]?route:null,chain:0,beats:m.beats,airborne:false}
     for(let i=0;i<=m.duration*60;i++){
       a.age=i*dt
       animate(dt,t+=dt,{technique:a,locked:true,style:id,airborne:m.form==='vault'&&a.age<m.contact,speed:0})
       if(a.route&&(i===Math.round(60*m.contact)||i===Math.round(32*m.contact)))snapshot(route.name+' '+m.name+' '+i)
     }
   }
   for(let i=0;i<22;i++)step(null)
 }
}else if(branches){
 const {arts,branchMove,isCombat}=await import('../branch-arts.js')
 const checked=new Set()
 for(const id of Object.keys(arts))for(let side=0;side<3;side++){
   const m=branchMove(id,side,10)
   if(!process.argv.includes('--all')&&checked.has(m.form))continue
   checked.add(m.form)
   const style=isCombat(id)?id:'staff'
   const a={id:style,m,chain:0,beats:m.beats,airborne:false}
   for(let i=0;i<=m.duration*60;i++){
     a.age=i*dt
     animate(dt,t+=dt,{technique:a,locked:true,style,airborne:m.form==='vault'&&a.age<m.contact,speed:0})
     if(i===Math.round(m.contact*60))snapshot(m.form+' '+m.name)
   }
   for(let i=0;i<22;i++)step(null)
 }
}else if(links){
 for(const [id,slot] of [['magic',2],['magic',3],['staff',4],['staff',5],['elements',3],['elements',5],['warden',1],['warden',5],['sky',4],['sky',5]]){
   const m=styles[id].moves[slot-1],magic=id==='magic'
   const a={id,m,chain:id==='sky'?2:1,branch:{},beats:m.beats||[m.contact]}
   for(let j=0;j<=(magic?.55:m.duration)*60;j++){
     a.age=j*dt
     animate(dt,t+=dt,{speed:0,style:id,locked:true,airborne:id==='sky',technique:magic?null:a,
       cast:magic?1-a.age/.55:0,spell:slot,spellBranch:a.branch})
     if(j===Math.round(60*(magic?.19:a.beats.at(-1))))snapshot(m.name)
   }
   for(let j=0;j<24;j++)step(null)
 }
}else if(trades){
 for(const [workType,ticks] of Object.entries({fishing:144,woodcutting:102,construction:192,foraging:54,cooking:90,taming:102})){
   for(let j=0;j<=ticks;j++){
     animate(dt,t+=dt,{speed:0,work:j/ticks,workType})
     if(j===Math.round(ticks*({woodcutting:.78,construction:.64,fishing:.79}[workType]??.59)))snapshot(workType)
   }
   for(let i=0;i<20;i++)step(null)
 }
}else for(const [index,chain,ticks] of [[1,0,24],[0,0,19],[0,1,15],[2,2,37]]){
 const m=styles.staff.moves[index]
 const a={m,id:'staff',beats:[m.contact],chain}
 for(let j=0;j<ticks;j++){
   a.age=j*dt;step(a)
   if(j===Math.round(m.contact/dt)||index===2&&[2,8,35].includes(j))snapshot(m.name+' '+j)
 }
}
writeFileSync(paired?'/tmp/openape-pairs.json':branches?'/tmp/openape-branches.json':links?'/tmp/openape-links.json':trades?'/tmp/openape-trades.json':'/tmp/openape-exchange.json',JSON.stringify({frames}))
