import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {driftAt,pierFloor,isles,relief,relics,seals,shelf,decks,aligned,shrines,strike,moment} from '../wilds/regions.js'
import {forecast,hour,day} from '../calendar.js'
import {seaHeight,coasts,seaTrail} from '../shoals.js'
import {stones} from '../outlands.js'
import {vaults} from '../depths.js'
import {wrecks} from '../frontier.js'

test('Eight new coasts close below sea level and avoid original routes, gates and wrecks',()=>{
 const fixed=[...coasts.flatMap(a=>[a.camp,a.spire,a.portal,a.trial,a.den,a.survey,a.post]),
   ...stones.map(s=>[s.x,s.z]),...vaults.map(a=>a.gate),...wrecks.map(([,x,z])=>[x,z])]
 for(const [x,z] of fixed){
   assert.equal(driftAt(x,z),undefined)
   assert.ok(shrines.every(s=>Math.hypot(s.x-x,s.z-z)>19))
 }
 for(const a of isles){
   assert.equal(driftAt(a.x,a.z),a)
   assert.ok(Math.abs(seaHeight(a.x,a.z+a.pier)-.52)<.001)
   assert.equal(pierFloor(a.x,a.z+a.pier+6),.615)
   assert.equal(pierFloor(a.x+3,a.z+a.pier+6),-Infinity)
   for(let t=0;t<360;t++){
     assert.equal(relief(a,101*Math.cos(t),101*Math.sin(t),false),-4)
   }
   for(const [u,v] of [[0,54],[0,57],...seals,relics[a.i]]){
     assert.ok(seaHeight(a.x+u,a.z+v)>.15,a.name)
     assert.ok(Number.isFinite(seaTrail(a.x+u,a.z+v)))
   }
   for(const r of [444,1067])for(const u of [-10,-3.8,0,9])assert.ok(seaHeight(...coasts[a.i].at(r,u))>1)
 }
})
test('Cloud bridges support crossing on both axes and leave the forest floor independent',()=>{
 const {x,z}=isles[0]
 for(const [u,v] of decks)for(let j=0;j<=160;j++){
   assert.equal(shelf(x+u*j/160,z+v*j/160,32),32)
   assert.equal(shelf(x+u*j/160,z+v*j/160,8),-Infinity)
 }
 assert.equal(shelf(x+4,z-18,32),-Infinity)
})
test('Weather changes by island, respects cave cover and permits all four shrine offerings',()=>{
 const sample=i=>forecast(21*hour,isles[i].x,isles[i].z)
 assert.equal(sample(1).label,'Blizzard')
 assert.equal(sample(3).label,'Sandstorm')
 assert.equal(sample(5).label,'Ashfall')
 assert.equal(sample(2).label,'Thunderstorm')
 for(const {x,z,i} of isles.filter(a=>[3,4,6].includes(a.i))){
   const f=forecast(840,x-20,z-43,1)
   assert.equal(f.label,'Sheltered')
   assert.equal(f.rain+f.snow+f.wind+f.sand+f.flash,0)
   assert.notEqual(forecast(840,x-20,z-43,30).label,'Sheltered',i)
 }
 for(const s of shrines){
   let active=false
   for(let t=0;t<day;t+=5)if(aligned(s.j,forecast(t,s.x,s.z)))active=true
   assert.ok(active,s.title)
 }
})
test('Cairns can restart after a misstrike and retain their chord through a save',()=>{
 for(const a of isles){
   const state={steps:[]}
   assert.equal(strike(state,a,a.order[1]),0)
   for(const [n,k] of a.order.entries())assert.equal(strike(state,a,k),n+1)
   assert.equal(strike(JSON.parse(JSON.stringify(state)),a,0),3)
 }
 for(let id=0;id<16;id++)assert.equal(new Set(Array.from({length:7},(_,i)=>moment(i*160,id).kind)).size,7)
})
test('Paint, pivots, landmarks and canopy LODs survive the packed Blender export',()=>{
 const files=['fields','monuments'].map(name=>{
   const data=readFileSync(new URL('../art/wilds/'+name+'.glb',import.meta.url))
   const g=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
   for(const n of g.nodes)assert.ok(!n.translation&&!n.matrix&&!n.rotation&&!n.scale)
   for(const m of g.meshes)assert.ok('COLOR_0' in m.primitives[0].attributes)
   return g.nodes.map(n=>n.name)
 })
 for(const a of isles){
   assert.ok(files[0].includes(a.tree+'Far'))
   assert.ok(files[1].includes(a.tower))
 }
})
