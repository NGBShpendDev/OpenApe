import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {wall,cameraBlocked} from '../parkour.js'
import {giantClearance} from '../follow.js'

test('A giant behind the ape clears the camera without zooming in on distant targets',()=>{
 const start={x:0,y:1.76,z:0},end={x:.3,y:2.1,z:5.6}
 const clearance=(x,y,z)=>giantClearance(start,end,{x,y,z},4.8)
 assert.ok(clearance(0,0,4)<.5)
 assert.equal(clearance(0,0,-4),1)
 assert.equal(clearance(0,0,8),1)
 assert.equal(clearance(2,0,3),1)
 assert.equal(clearance(0,3,4),1)
 assert.equal(giantClearance(start,start,start,8.4),1)
 let prev=0
 for(let i=0;i<30;i++){
  const k=clearance(.22+i*.1,0,4)
  assert.ok(k>=prev&&k<=1)
  prev=k
 }
})

test('Airborne cameras respect the suspended dial and foot travel can pass below it',()=>{
 const beam={...wall(0,-80,5.9,.6,21.3),bottom:5.7}
 const blocked=y=>cameraBlocked(beam,{x:0,y,z:-80},()=>2.5)
 assert.equal(blocked(4.5),false)
 assert.equal(blocked(13),true)
 assert.equal(blocked(23),false)
})

test('The bell exports its moving parts on a common pin with bounded geometry and textures',()=>{
 const read=p=>readFileSync(new URL('../art/world/'+p,import.meta.url))
 const data=read('vespers.glb')
 assert.equal(data.readUInt32LE(8),data.length)
 assert.ok(data.length<850*1024)
 const doc=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
 const parts=['FerryBell','BellLights','BellYoke','TideDial','SaffronBower']
 for(const part of parts){
  const node=doc.nodes.find(o=>o.name===part)
  assert.deepEqual(node.translation??[0,0,0],[0,0,0])
  const [prim]=doc.meshes[node.mesh].primitives
  for(const a of ['POSITION','NORMAL','COLOR_0','TEXCOORD_0'])assert.ok(Number.isInteger(prim.attributes[a]))
  assert.ok(doc.accessors[prim.indices].count/3<(part==='SaffronBower'?4000:5600))
 }
 for(const suffix of ['','-low']){
  const maps=['setts','courses'].map(key=>read(key+suffix+'.webp'))
  assert.ok(maps.every(b=>b.toString('ascii',8,12)==='WEBP'))
  assert.ok(maps[0].length+maps[1].length<(suffix?310:1250)*1024)
 }
})
