import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hour,day} from '../calendar.js'
import {ports,portGoal,registerIslanders} from '../ports.js'
import {shift,station,localLine,routine} from '../island-life.js'
import {fittings} from '../island-fittings.js'

function asset(name){
 return readFileSync(new URL('../art/islanders/'+name,import.meta.url))
}
function glb(name,limit){
 const buf=asset(name+'.glb')
 assert.ok(buf.length<limit,name+' stream budget')
 const doc=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)))
 assert.ok(doc.extensionsRequired.includes('EXT_meshopt_compression'))
 return doc
}

test('All coastal roles follow the saved day, including overnight and reloading',()=>{
 const lines=new Set()
 for(const {i} of ports){
   for(let j=0;j<4;j++){
     const times=[7,13,19,23].map(h=>h*hour)
     assert.deepEqual(times.map(t=>shift(t,i,j)),[0,1,2,3])
     for(const t of times){
       assert.ok(routine(t,i,j))
       assert.equal(routine(t,i,j),routine(day+t,i,j))
       if(j!==3)assert.deepEqual(station(t,i,j),station(day+t,i,j))
       lines.add(localLine(t,i,j))
     }
   }
 }
 assert.equal(lines.size,64)
})

test('Quest tracking follows residents without persisting scene state',()=>{
 const save={ports:{pick:0}},actor={x:10,z:22}
 registerIslanders(save,[actor])
 assert.deepEqual(portGoal(save).slice(1),[10,22])
 actor.x=25
 assert.deepEqual(portGoal(save).slice(1),[25,22])
 const copy=JSON.parse(JSON.stringify(save))
 assert.deepEqual(copy,{ports:{pick:0}})
 assert.deepEqual(portGoal(copy).slice(1),ports[0].chief)
 save.ports.trail='hall'
 assert.deepEqual(portGoal(save).slice(1),ports[0].gate)
})

test('Each island has fitted headwear, tools, three portraits and a boss crest',()=>{
 const kit=glb('regalia',800000),names=new Set(kit.nodes.map(n=>n.name))
 for(const {i} of ports){
   for(const prefix of ['Cap','Tool','Regalia'])assert.ok(names.has(prefix+i))
   assert.equal(new Set(fittings.cast[i]).size,3)
   for(const [j,rig] of fittings.cast[i].entries()){
     assert.ok(fittings.fits[rig]&&names.has('Mantle'+j))
     if(j)assert.ok(names.has('Tool'+(7+j)))
     const img=asset('face'+(i*3+j)+'.webp')
     assert.equal(img.toString('ascii',8,12),'WEBP')
     assert.ok(img.length<24000)
   }
 }
})

test('Near and reduced warden meshes use the same rig and stay in budget',()=>{
 for(const name of ['ray','moth','crab','stag']){
   const doc=glb(name,1300000)
   const [near,far]=[name,'Simple'+name].map(id=>doc.nodes.find(n=>n.name===id))
   assert.equal(near.skin,far.skin)
   assert.ok(doc.skins[near.skin].joints.length>=6)
   const counts=[near,far].map(n=>{
     const [p]=doc.meshes[n.mesh].primitives
     for(const k of ['JOINTS_0','WEIGHTS_0','NORMAL','TEXCOORD_0'])assert.ok(k in p.attributes)
     return doc.accessors[p.indices].count/3
   })
   assert.ok(counts[0]>28000&&counts[0]<33000&&counts[1]<10000)
 }
})
