import test from 'node:test'
import assert from 'node:assert/strict'
import {bond,earn,discover} from '../koda-bond.js'
import {kodaActions} from '../koda-actions.js'
import {stride} from '../stride.js'
import {rollRate} from '../follow.js'
import {createTraversal} from '../parkour.js'
import {poseKoda} from '../koda-motion.js'

test('Old saves, single claims, travel state and level cap',()=>{
 const save={koda:{read:0}}
 const k=save.koda
 assert.equal(earn(k,20),0)
 k.read=3
 assert.equal(bond(k).level,1)
 assert.ok(discover(save,0))
 assert.equal(discover(save,0),false)
 assert.equal(save.meals,2)
 k.stay=true
 assert.equal(earn(k,20),0)
 assert.equal(discover(save,1),false)
 k.stay=false
 earn(k,205)
 assert.equal(bond(k).level,4)
 earn(k,5000)
 assert.equal(bond(k).level,10)
 assert.equal(earn(k,1),0)
})
function setup(){
 const pos=x=>({x,y:0,z:0,clone(){return pos(x)},distanceTo(a){return Math.abs(x-a.x)}})
 const k={read:1,xp:500},foes=[3,5].map(x=>({pos:pos(x),hp:120,h:1,chasing:false}))
 let clear=true,able=true
 const actor={position:pos(0)},noop=()=>{}
 const a=kodaActions({p:pos(0),actor,save:{koda:k},sites:[],fx:{emit:noop,seal:noop},hud:{toast:noop},hit:noop,
   enemies:foes,blocked:e=>e.sealed,sight:()=>clear,deal:(e,n)=>{e.hp-=n},allowed:()=>able,quiet:()=>true,
   health:()=>1,reduced:()=>true,sound:noop})
 return {k,a,foes,blind(){clear=false},away(){able=false},tick(n){while(n-->0)a.tick(.04)}}
}
test('No pull, interrupted casts, sleeping companions and sealed guardians',()=>{
 for(const stop of ['dead','sealed','stay','away','blind']){
   const r=setup(),e=r.foes[0]
   r.tick(7);assert.equal(r.a.gesture,null)
   e.chasing=true;r.tick(6)
   assert.equal(r.a.gesture.kind,'spark')
   if(stop==='dead'||stop==='sealed')e[stop]=true
   else if(stop==='stay')r.k.stay=true
   else r[stop]()
   r.tick(20);assert.equal(e.hp,120)
 }
})
test('Chain only to engaged foes, no double guard, no combat on peaceful',()=>{
 const {a,k,foes,tick}=setup()
 foes[0].angry=3;tick(11)
 assert.ok(foes[0].hp<120);assert.equal(foes[1].hp,120)
 foes[1].chasing=true
 a.command(foes[1]);tick(15)
 assert.ok(foes[1].hp<100&&foes[0].hp<100)
 assert.ok(a.guard());assert.ok(!a.guard())
 k.mode='peace';const hp=foes[0].hp
 tick(800);assert.equal(foes[0].hp,hp);assert.ok(!a.guard())
})
test('Each gesture has its own silhouette and returns to neutral',()=>{
 const pose=(kind,u)=>{
   const joints={}
   const lift=poseKoda((name,...q)=>joints[name]=q,1,0,0,0,0,0,kind,u)
   return [...Object.values(joints).flat(),lift].map(x=>Number(x.toFixed(4))||0)
 }
 const ids=['spark','storm','guard','heal','cheer','pat','point','search']
 const states=new Set()
 for(const id of ids){
   assert.deepEqual(pose(id,1),pose(id,0))
   states.add(JSON.stringify(pose(id,.49)))
 }
 assert.equal(states.size,ids.length)
})
test('Grade, cliff rejection, precision walking and carving into a leap',()=>{
 const f=stride(),v={x:0,z:8},d={x:1,z:0},p={x:0,z:0},m={active:true}
 const rate=floor=>f.approach(1,p,v,d,floor,m)
 assert.ok(rate(x=>x*.3)<.9);assert.ok(rate(x=>-x*.3)>1.1)
 assert.ok(Math.abs(rate(x=>x*10)-1)<.001)
 m.care=true;assert.ok(rate(()=>0)<.4)
 f.glide(8);f.carve(v,d,.04,true)
 assert.ok(v.x>0&&v.z>8&&f.spring===1)
 f.reset();assert.equal(f.edge+f.spring,0)
})
test('Windstep redirects, C speeds descent and quicksteps travel the same distance across rates',()=>{
 for(const hz of [30,60,120]){
   let sum=0
   for(let i=1;i<hz;i++)sum+=rollRate(1-i/hz/.245,1/hz,.245)/hz
   assert.ok(Math.abs(sum-2.94)<.001)
   function run(plunge){
     const tr=createTraversal(()=>0),p={x:0,y:0,z:0},v={x:4,z:0}
     for(let i=0;i<hz*2;i++){
       const mid=i===hz/5
       const r=tr.advance(1/hz,p,v,[],{x:-1,z:0,enabled:true,jump:i===0||mid,windstep:true,plunge})
       if(mid)assert.ok(r.stepped&&v.x<0)
       if(!r.airborne)return i
     }
   }
   assert.ok(run(true)<run(false))
 }
})
