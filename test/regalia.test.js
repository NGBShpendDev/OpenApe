import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {packed} from '../art/stream/index.js'
import {levels} from '../art/stream/abbey-lod.js'
import {MeshoptDecoder} from '../vendor/libs/meshopt_decoder.module.js'

function asset(id){
 const bytes=readFileSync(new URL('../art/'+id+'.glb',import.meta.url))
 assert.equal(bytes.readUInt32LE(8),bytes.length)
 return [JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12))),bytes.length]
}
const game=id=>asset('stream/'+id.replaceAll('/','-'))
test('Packed GLBs retain names, bones, clips and vertex counts of their editable counterparts',()=>{
 let saved=0
 const layout=g=>[
  g.nodes.map(n=>n.name),
  g.skins?.map(s=>s.joints.map(i=>g.nodes[i].name)),
  g.animations?.map(a=>a.name),
  g.meshes.map(m=>m.primitives.map(p=>g.accessors[p.attributes.POSITION].count))
 ]
 for(const id of packed){
  const [before,original]=asset(id),[after,bytes]=game(id)
  assert.ok(bytes<original,id)
  assert.deepEqual(layout(after),layout(before),id)
  saved+=original-bytes
 }
 assert.ok(saved>10*1024*1024)
})
test('Regalia uses a single vertex-masked primitive per piece, with grounded standard pivots',()=>{
 const [kit,size]=game('world/regalia')
 assert.ok(size<512*1024)
 for(const name of ['Crucible','RimeStar','BellOrchid','NightSun','Diadem','Thorn','Icicle','Aegis','QuillGuard','Orrery']){
  const m=kit.meshes[kit.nodes.find(n=>n.name===name).mesh]
  assert.equal(m.primitives.length,1)
  const {attributes:a}=m.primitives[0]
  for(const k of ['NORMAL','COLOR_0','TEXCOORD_0'])assert.equal(kit.accessors[a[k]].count,kit.accessors[a.POSITION].count)
  if(['Crucible','RimeStar','BellOrchid','NightSun'].includes(name)){
   const {min,max}=kit.accessors[a.POSITION]
   assert.ok(min[1]<0&&max[1]>3.6&&max[1]<4.5)
   assert.ok(Math.abs(max[0]+min[0])<.025)
  }
 }
})
test('Distant stonework reuses indexed vertices and reduces geometry for every module',async()=>{
 await MeshoptDecoder.ready
 const [abbey]=game('ruins/Abbey')
 for(const [name,[count,src]] of Object.entries(levels)){
  const mesh=abbey.nodes.find(n=>n.extras.module===name).mesh
  const p=abbey.meshes[mesh].primitives[0]
  assert.ok(count%3===0&&count<abbey.accessors[p.indices].count*.85)
  const index=new Uint16Array(count)
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer),count,2,Buffer.from(src,'base64'))
  assert.ok(index.every(i=>i<abbey.accessors[p.attributes.POSITION].count))
  assert.ok(index.some(i=>i!==0))
 }
})
