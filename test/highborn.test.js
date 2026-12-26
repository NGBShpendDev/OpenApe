import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {districts} from '../marches.js'
import {recover,interrupt} from '../encounters.js'
import {highRoadCast,knows,teachings} from '../high-road-arts.js'

function cast(e){
 const shapes=[]
 const point={x:25,z:-17}
 const save=(...args)=>shapes.push(args)
 const a=highRoadCast(e,point,{disc:save,lane:save,petals:save,yaw:.38,d:8})
 assert.ok(shapes.length>0)
 for(const args of shapes)for(const v of args){
   if(typeof v==='object')assert.ok(Number.isFinite(v.x+v.z))
   else assert.ok(Number.isFinite(v))
 }
 assert.ok(a.name&&a.duration>=1)
 return a
}
test('The eight species alternate field moves and guardians chain two then three strikes',()=>{
 const names=new Set()
 for(const {i} of districts){
   const e={district:i,phase:1,turn:0}
   for(const turn of [0,1]){
     const a=cast({...e,turn})
     assert.equal(a.beat,0)
     assert.equal(a.gesture,turn)
     names.add(a.name)
   }
   for(const phase of [1,2,3]){
     const boss={...e,captain:true,turn:2,phase}
     const count=phase===3?3:2
     for(let n=1;n<=count;n++){
       const a=cast(boss)
       assert.equal(a.total,count)
       assert.equal(a.beat,n)
       names.add(a.name)
       if(a.beat===1)boss.turn++
       recover(boss,a,n)
     }
     assert.equal(boss.beat,0)
     assert.ok(boss.openUntil>count)
     boss.beat=2
     interrupt(boss,10)
     assert.equal(cast(boss).beat,0)
   }
 }
 assert.equal(names.size,40)
})
test('Existing errand flags grant only local training, including old saves',()=>{
 const save={marches:{}}
 for(const {i} of districts){
   const e={district:i}
   assert.equal(knows(save,e),false)
   save.marches[i]={helped:true}
   assert.equal(knows(JSON.parse(JSON.stringify(save)),e),true)
   assert.equal(knows(save,{hall:i}),false)
   assert.equal(knows({},e),false)
   assert.equal(teachings[i].length,3)
   const seconds=cast({...e,trained:true}).duration-cast(e).duration
   assert.ok(Math.abs(seconds-(i===0?.35:0))<1e-5)
   assert.equal(cast({...e,turn:1}).siphon,i===4)
 }
})
test('Compressed skins share a texture and skeleton across LODs and stay within the streaming budget',()=>{
 let bytes=0
 function glb(name){
   const b=readFileSync(new URL('../art/highborn/'+name+'.glb',import.meta.url))
   bytes+=b.length
   const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
   assert.ok(doc.extensionsRequired.includes('EXT_meshopt_compression'))
   return doc
 }
 for(const n of ['owl','fox','kraken','scarab','grove','bat','otter','raven']){
   const g=glb(n)
   assert.equal(g.images.length,1)
   assert.equal(g.skins.length,1)
   const bones=g.skins[0].joints.map(j=>g.nodes[j].name)
   const required=n==='otter'||n==='raven'?['head','pelvis','hand_r','foot_l','spine_05']:['Core','Head','ArmL','TipR','ClawL']
   for(const key of required)assert.ok(bones.includes(key))
   function count(key){
     const node=g.nodes.find(o=>o.name===key)
     assert.equal(node.skin,0)
     const [m]=g.meshes[node.mesh].primitives
     for(const attr of ['TEXCOORD_0','NORMAL','JOINTS_0','WEIGHTS_0'])assert.ok(m.attributes[attr]!=null)
     return g.accessors[m.indices].count/3
   }
   const full=count(n),far=count('Simple'+n)
   assert.ok(full>=22000&&full<33000)
   assert.ok(far>5000&&far<full*.34)
 }
 for(const [file,name] of [['crests','Crest'],['mantles','Scarf']]){
   const g=glb(file)
   for(const {i} of districts)assert.ok(g.nodes.find(o=>o.name===name+i))
 }
 assert.ok(bytes<6*1024**2)
})
