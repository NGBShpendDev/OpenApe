import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {collection,originals,invalid,overlap,onDeck,confine,towers,changes,presets,maxCopies} from '../castle-layout.js'
import {initHome} from '../homestead.js'
const save={house:3,homestead:{built:['Roost','Sanctum'],hidden:[]}}
const piece=(x,z,props={})=>({x,z,w:.8,d:.9,h:1,y:.05,level:0,key:'Seat',type:'Chair',a:0,...props})
test('Tower decks join the upper floor, and the rear pair follows the spire upgrade',()=>{
 for(const [i,[x,z]] of towers.entries()){
   const s=Math.sign(x)
   for(let j=0;j<=24;j++){
     const f=j/24
     assert.ok(onDeck(f*x,42.5+f*(z-42.5),true))
   }
   assert.equal(onDeck(x+s,z,false),i<2)
   const p={x:x+3*s,z}
   confine(p,true)
   assert.ok(Math.abs(Math.hypot(p.x-x,p.z-z)-1.66)<.00001)
   assert.equal(invalid(piece(x,z,{level:1}),[],save), '')
 }
})
test('Furniture clearance accounts for rotation, floors, rugs and occupied tiles',()=>{
 const o=piece(-3,40,{w:2,d:.4,level:1}),next=piece(-3,41.2,{level:1,key:'copy1'})
 assert.equal(overlap(o,next),false)
 o.a=Math.PI/2
 assert.equal(overlap(o,next),true)
 assert.match(invalid(o,[{...next,name:'Chair'}],save),/Chair/)
 assert.equal(invalid(o,[{...next,level:2}],save),'')
 assert.equal(invalid(o,[{...next,type:'Runner'}],save),'')
 assert.match(invalid(o,[],save,next,1),/character/)
 assert.match(invalid(piece(0,41.68),[],save),/lift/)
 assert.match(invalid(piece(0,38),[],save),/doorway/)
 assert.equal(invalid(piece(-8,33),[],save),'')
 assert.equal(invalid(piece(-18,33),[],save),'')
 assert.ok(invalid(piece(-19,33),[],save))
 assert.ok(invalid(piece(0,42,{level:2}),[],{...save,house:1}))
})
test('Layouts persist without runtime mesh references',()=>{
 const layout=changes([piece(3,43,{level:1,a:1.11,stored:true,geometry:'runtime'})])
 const data=initHome({house:3,homestead:{layout}})
 assert.equal(data.layout[0].a,1.11)
 assert.equal(data.layout[0].stored,true)
 assert.equal(data.layout[0].level,1)
 assert.ok(!('geometry' in data.layout[0]))
})
test('Fully furnishing the cottage leaves room in the save for later unlocks',()=>{
 const keys=[...Array.from({length:maxCopies},(_,i)=>'copy'+i),...Object.keys(originals),...presets.map((_,i)=>'keep'+i)]
 const layout=keys.map(key=>({key}))
 assert.deepEqual(initHome({house:3,homestead:{layout}}).layout,layout)
})
test('The interior kit contains the furniture, upper architecture and catalog images',()=>{
 const read=file=>readFileSync(new URL('../art/home/'+file,import.meta.url))
 const gltf=name=>{const b=read(name+'.glb');return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))}
 const ids=new Set([...gltf('settlers').nodes,...gltf('atelier').nodes,...gltf('courts').nodes].map(o=>o.name))
 for(const type of [...Object.keys(collection),...Object.keys(originals)]){
   if(['Guardian','Silk'].includes(type)){
     const model=gltf(type)
     assert.ok(model.images.length>0&&model.meshes.every(m=>m.primitives[0].attributes.TEXCOORD_0!=null))
   }else assert.ok(ids.has(type),type)
   assert.equal(read('atelier/'+type+'.webp').toString('ascii',8,12),'WEBP')
 }
 for(const id of ['Lift','Parquet','Terrace','Bastion0','Bastion1','Bastion2','Bastion3'])assert.ok(ids.has(id))
})
