import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pairs,createPairs,pairing,pairWindow} from '../art-pairs.js'
import {branchMove,inFootprint} from '../branch-arts.js'
import {branchPose} from '../branch-motion.js'
import {guardedDamage,meleeEdge} from '../battlecraft.js'

const actions=p=>[branchMove(p.style,p.side,10),branchMove(p.field,p.lane,10)]
for(const pair of pairs)test(pair.name+' links either way and cannot pay twice on a multihit',()=>{
 for(const reversed of [false,true]){
   const [first,second]=reversed?actions(pair).reverse():actions(pair)
   const links=createPairs(),a={m:first},b={m:second},target={},other={}
   assert.equal(pairing(first),pair);assert.equal(pairing(second),pair)
   links.begin(a,0)
   links.land(a,[target],1);a.landed=true
   assert.equal(links.preview(first,1.5),null)
   assert.equal(links.preview(second,1.5),pair)
   links.begin(b,1+pairWindow)
   assert.equal(b.route,pair)
   assert.equal(links.land(b,[other],5),undefined)
   assert.equal(links.land(b,[target,other],5.2),target)
   assert.equal(b.weave,pair)
   assert.equal(links.land(b,[target],5.4),undefined)
   assert.equal(links.preview(first,5.5),null)
   for(let j=0;j<=80;j++){
     const pose=branchPose({...b,age:second.duration*j/80,beats:second.beats},{})
     assert.ok(Object.values(pose).every(Number.isFinite))
   }
 }
})

test('Missed, expired, dead, reset and mismatched openings cannot activate a pair',()=>{
 const [m,mate]=actions(pairs[0]),links=createPairs(),e={}
 links.land({m},[],1)
 assert.equal(links.preview(mate,1),null)
 links.land({m},[e],1)
 assert.equal(links.preview(mate,1.01+pairWindow),null)
 assert.equal(links.preview(actions(pairs[1])[1],2),null)
 e.dead=1;assert.equal(links.preview(mate,2),null)
 e.dead=0;links.clear();assert.equal(links.preview(mate,2),null)
})

test('Guard absorbs only the excess of a large boss hit outside its punish window',()=>{
 const boss={boss:1,h:7.6}
 assert.equal(guardedDamage({},2,290),290)
 assert.equal(guardedDamage(boss,2,90),90)
 assert.equal(guardedDamage(boss,2,290),200)
 assert.equal(guardedDamage({...boss,brokenUntil:3},2,290),290)
 assert.equal(guardedDamage({...boss,openUntil:3},2,290),290)
 const m=branchMove('staff',0,3),at={x:0,y:0,z:0},dir={x:0,z:-1},p={...at,z:-5.6}
 assert.ok(inFootprint(m,at,dir,p,meleeEdge(boss)))
 assert.ok(!inFootprint(m,at,dir,p,meleeEdge({h:10})))
 assert.ok(!inFootprint({...m,remote:true},at,dir,p,meleeEdge(boss)))
 assert.ok(!inFootprint(m,at,dir,{...p,y:20},meleeEdge(boss)))
})

test('Each combination has a named Blender mesh with baked edge highlights',()=>{
 const buf=readFileSync(new URL('../art/paired-arts.glb',import.meta.url))
 const gltf=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)))
 for(const {id} of pairs){
   const node=gltf.nodes.find(n=>n.name==='Pair_'+id)
   const primitive=gltf.meshes[node.mesh].primitives[0]
   const {POSITION,COLOR_0}=primitive.attributes
   assert.equal(gltf.accessors[POSITION].count,gltf.accessors[COLOR_0].count)
   assert.ok(gltf.accessors[primitive.indices].count<=300*3)
 }
})
