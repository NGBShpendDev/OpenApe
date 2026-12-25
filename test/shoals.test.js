import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coasts,chartGoal,seaHeight,coastAt,litCount} from '../shoals.js'
import {radius,firstVault} from '../biomes.js'
import {finished,tracking,objective} from '../frontier.js'

test('The outer roads join every camp and beacon above water, inside the surface boundary',()=>{
 assert.ok(radius>=1480&&radius<firstVault-60)
 for(const d of coasts){
   for(const pt of [d.camp,d.trial,d.spire,d.den]){
     assert.ok(Math.hypot(...pt)<radius)
     assert.equal(coastAt(...pt),d)
     assert.ok(seaHeight(...pt)>1)
   }
   for(let r=364;r<=700;r++)assert.ok(seaHeight(...d.at(r))>0)
 }
 for(let i=0;i<3600;i++){
   const a=i*Math.PI/1800
   assert.ok(seaHeight(585*Math.cos(a),585*Math.sin(a))>0)
 }
 assert.equal(coastAt(firstVault,-40),null)
})
test('Free exploration can earn a mirror first and the journal can then route islands in any order',()=>{
 const save={story:{track:9,roam:true}}
 assert.deepEqual(objective(save,9).slice(1),coasts[0].camp)
 const c=save.coast={keys:128,route:7}
 for(const i of [7,3,1,5,0,2,6,4]){
   c.route=i
   const d=coasts[i]
   assert.deepEqual(chartGoal(save).slice(1),d.camp)
   c.camps|=1<<i
   if(i!==7)assert.deepEqual(chartGoal(save).slice(1),d.trial)
   c.keys|=1<<i
   assert.deepEqual(chartGoal(save).slice(1),d.spire)
   c.lit|=1<<i
 }
 assert.equal(litCount(c),8)
 assert.deepEqual(chartGoal(save).slice(1),coasts[0].den)
 c.guardian=true
 assert.equal(tracking(save),9)
 assert.deepEqual(chartGoal(save).slice(1),[4.5,15.8])
 for(const choice of ['open','veil']){
   c.ending=choice
   assert.ok(finished(save,9))
   assert.equal(tracking(save),0)
 }
})
test('Coast kit contains four jointed silhouettes and reusable scenery in under 180 KiB',()=>{
 const bytes=readFileSync(new URL('../art/coast.glb',import.meta.url))
 assert.ok(bytes.length<180*1024)
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 const names=new Set(doc.meshes.map(m=>m.name))
 for(const d of coasts)for(const name of [d.form,d.form+'Limb','Grove','Caps','Spar','Dial','Lens','Beacon'])assert.ok(names.has(name))
 for(const m of doc.meshes)assert.ok(m.primitives[0].attributes.COLOR_0!=null)
})
