import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,thresholds,repeatLine,roomSets,roomKit} from '../court-plans.js'
import {building,modules,doorways,blocks,finishState,palettes,emblems} from '../architecture.js'
import {invalid,transform,changes,palaceFurniture} from '../castle-layout.js'
import {blueprint,contents} from '../building-layouts.js'
import {recolor} from '../court-studio.js'

const save={house:3,homestead:{built:[],hidden:[]}}
const read=name=>{
 const b=readFileSync(new URL('../art/'+name+'.glb',import.meta.url))
 return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
}
const models=[read('stream/home-courts'),read('stream/home-atelier')]
function make(type,key=type){
 let bounds=modules[type]?.slice(1,4)
 if(!bounds){
   const source=models.find(g=>g.nodes.some(m=>m.name===type))
   const mesh=source.meshes[source.nodes.find(m=>m.name===type).mesh]
   const attr=source.accessors[mesh.primitives[0].attributes.POSITION]
   const [w,h,d]=attr.max.map((n,i)=>n-attr.min[i]);bounds=[w,d,h]
 }
 const [w,d,h]=bounds
 return {type,key,name:type,w,d,h,level:0,x:0,z:0,a:0,y:0,stored:false}
}

test('All cloister exits accept a walkable room and get a matching threshold',()=>{
 const hub={...make('Crossing'),x:-7.92,z:42.5,a:-Math.PI/2}
 assert.equal(blocks(hub).length,8)
 assert.equal(doorways(hub).length,4)
 for(const angle of [0,.46,Math.PI/2,Math.PI]){
   const room={...hub,a:angle}
   for(let i=0;i<4;i++){
     const wing=attach(room,i,make('StarHouse'))
     const pair=thresholds([room,wing],0).find(s=>Math.abs(s.d-.4)<.001)
     assert.ok(pair)
     assert.ok(Math.hypot(doorways(room)[i].x-pair.x,doorways(room)[i].z-pair.z)<.201)
   }
 }
 const tower=attach(hub,2,make('Horloge'))
 const star=attach(hub,0,make('StarHouse'))
 for(const row of [hub,star,tower])assert.equal(invalid(row,[hub,star,tower],save),'')
 assert.equal(thresholds([hub,star,tower],3).length,3)
 assert.equal(thresholds([hub,{...star,stored:true},{...tower,z:50}],3).length,1)
 assert.equal(attach(star,3,make('Horloge')),null)
})
test('Every furniture set fits a rotated banquet hall using the shipped model bounds',()=>{
 const room={...make('GrandHall'),x:9.36,z:42.5,a:Math.PI/2}
 assert.equal(invalid(room,[],save),'')
 for(const name of Object.keys(roomSets)){
   const set=roomKit(room,name,make),rows=[room,...set]
   assert.ok(set.length>=3)
   assert.equal(contents(room,rows).length,set.length)
   for(const o of rows)assert.equal(invalid(o,rows,save),'',name+' · '+o.type)
 }
 assert.equal(roomKit(make('Crossing'),'Royal suite',make).length,0)
})
test('A row follows local axes and validates the far end before placement',()=>{
 const start={...make('Peonies'),a:Math.PI/2,x:16,z:40}
 const list=repeatLine(start,1,0,5)
 for(const [i,item] of list.entries()){
   assert.deepEqual({x:item.x,z:item.z},transform(start,start.w*(i+1),0))
   assert.equal(!!invalid(item,[...list,start],save),i===4)
 }
 assert.equal(repeatLine(start,1,0,99).length,0)
 assert.equal(repeatLine(make('GrandHall'),1,0,3).length,0)
 for(const type of ['Portcullis','GroveGate']){
   assert.equal(blocks(make(type)).length,2)
   assert.equal(invalid({...make(type),z:30},[],save),'')
 }
})
test('Local finishes, crests and saved room layouts are independent',()=>{
 const estate=finishState({...palettes['Ivory coast'],crest:2})
 const room={...make('Horloge'),finish:recolor(estate,{dataset:{theme:'Ember court'}})}
 const snapshot=blueprint([room],estate)
 room.finish.tiles=3
 assert.equal(snapshot.rows[0].finish.tiles,2)
 assert.equal(estate.tiles,1)
 assert.equal(finishState(snapshot.style).crest,2)
 assert.ok(!finishState({crest:9}).crest)
 assert.equal(changes([room])[0].finish.tiles,3)
})
test('Court additions use the same packed colors as their parent meshes and have icons',()=>{
 const court=models[0],base=read('stream/home-masonry')
 const colors=g=>g.accessors[g.meshes[0].primitives[0].attributes.COLOR_0].componentType
 assert.equal(colors(court),colors(base))
 for(const key of [...Object.keys(palaceFurniture),...emblems.slice(1)]){
   assert.ok(court.nodes.some(o=>o.name===key))
   assert.equal(readFileSync(new URL('../art/home/atelier/'+key+'.webp',import.meta.url)).subarray(8,12).toString(),'WEBP')
 }
 for(const id of Object.keys(modules).filter(building))assert.ok(make(id).d>=4)
})
