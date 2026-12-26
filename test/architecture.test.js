import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {guild,modules,building,lookout,inside,blocks,finishState} from '../architecture.js'
import {invalid,transform} from '../castle-layout.js'
import {initHome} from '../homestead.js'

const save={house:3,homestead:{built:[],hidden:[]}}
function make(type,x,z,a=0){
 const [name,w,d,h]=modules[type]
 return {key:type,name,type,x,z,w,d,h,a,y:0,level:0}
}
test('Rotated rooms allow furniture while keeping both entrances and the lift open',()=>{
 const room=make('Parlor',-7.52,42.5,-Math.PI/2)
 assert.equal(invalid(room,[],save),'')
 const chair={...make('Hedge',0,0),type:'Chair',w:.65,d:.61,y:.05,...transform(room,0,0)}
 assert.ok(inside(room,chair))
 assert.equal(invalid(chair,[room],save),'')
 assert.match(invalid({...chair,...transform(room,0,1.55)},[room],save),/archway/)
 assert.match(invalid({...chair,...transform(room,-2,0)},[room],save),/walls/)
 assert.match(invalid(chair,[{...room,type:'Belfry'}],save),/lift/)
 assert.equal(blocks(room).length,6)
 assert.ok(invalid(room,[],{...save,homestead:{built:['Arcade'],hidden:[]}}))
 assert.equal(invalid(room,[],{...save,homestead:{built:['Arcade'],hidden:['Arcade']}}),'')
})
test('Yard placement accepts touching paths, rotated towers and usable arches',()=>{
 const pavers=make('Pavers',15,32)
 assert.equal(invalid(pavers,[{...pavers,key:'other',x:17}],save),'')
 assert.equal(invalid(make('Belfry',15.5,48,Math.PI/4),[],save),'')
 assert.ok(invalid(make('Turret',0,31),[],save))
 assert.ok(invalid(make('Turret',18,52),[],save))
 assert.equal(blocks(make('MoonGate',15,32)).length,2)
 assert.equal(invalid(make('MoonGate',0,30),[],save),'')
 assert.ok(invalid(make('MoonGate',1,30),[],save))
 assert.ok(invalid({...pavers,level:1},[],save))
 assert.ok(invalid(make('Rampart',15,32),[],save,pavers,0))
})
test('Finishes survive saves, unknown options fall back, and old saves keep their original look',()=>{
 const style={walls:4,roof:2,windows:1,tiles:2,glass:3,stone:4,trim:2,floor:2}
 assert.deepEqual(initHome({house:3,homestead:{style}}).style,style)
 assert.deepEqual(finishState({roof:-1,tiles:500,glass:'pink'}),finishState())
 assert.ok(!initHome({house:1}).style)
})
test('Every architecture option has a mesh, pigment data and catalog art',()=>{
 const read=f=>readFileSync(new URL('../art/home/'+f,import.meta.url))
 const b=read('masonry.glb'),g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const extra=read('courts.glb'),palace=JSON.parse(extra.subarray(20,20+extra.readUInt32LE(12)))
 const hamlet=read('settlers.glb'),kit=JSON.parse(hamlet.subarray(20,20+hamlet.readUInt32LE(12)))
 const ids=new Set([...kit.nodes,...g.nodes,...palace.nodes].map(n=>n.name))
 for(const name of ['Solar','Lunar','Thorn','HourHand','MinuteHand','Spray'])assert.ok(ids.has(name),name)
 const file=read('guild.glb')
 const workshop=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
 const yard=new Set(workshop.nodes.map(n=>n.name))
 for(const id of ['Scaffold','Rotor','Orbit'])assert.ok(yard.has(id))
 for(const key of Object.keys(modules)){
   const required=building(key)?['Floor_F0','Floor_F1','Floor_F2','Front','Back','Left','Right','Roof']:['']
   if(lookout(key))required.push('Deck')
   for(const part of required)assert.ok((guild[key]?yard:ids).has(key+part),key+part)
   assert.equal(read('atelier/'+key+'.webp').toString('ascii',8,12),'WEBP')
 }
 for(const name of ['Cabin','Hall','Roost','Arcade','Keep']){
   for(const i of [0,1,2]){
     assert.ok(ids.has(name+'Roof_R'+i))
     assert.ok(ids.has(name+(name==='Keep'?'Roof':'Front')+'_W'+i))
   }
 }
 for(const m of g.meshes)assert.ok(m.primitives.every(p=>['TEXCOORD_0','COLOR_0','NORMAL'].every(a=>p.attributes[a]!=null)))
})
