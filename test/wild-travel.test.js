import test from 'node:test'
import assert from 'node:assert/strict'
import {river,canopy,training} from '../wild-travel.js'
import {createTraversal,wall} from '../parkour.js'

test('Swim depth follows shoals, holds when released and runs out of breath safely',()=>{
 for(const fps of [20,60,120]){
  const w=river(),dt=1/fps
  const tick=(s,bed,down,up=false)=>{for(let i=0;i<s*fps;i++)w.update(dt,bed,true,down,up,0)}
  tick(2,-5,true)
  assert.equal(w.depth,5-1.32)
  tick(1,-3,false)
  assert.ok(w.floor(-3,-.52)>=-3)
  const depth=w.depth
  tick(1,-5,false);assert.equal(w.depth,depth)
  tick(22,-5,true);assert.ok(w.forced);assert.equal(w.depth,0)
  tick(2,-5,false);assert.ok(!w.forced)
  tick(1,-1,false);assert.ok(w.active)
  tick(1,-.7,false);assert.ok(!w.active);assert.equal(w.floor(-.7,-.52),-.52)
 }
})

test('Canopy grips alternate with ordinary flight and release with momentum in both directions',()=>{
 for(const z of [-1,1])for(const fps of [20,60,120]){
   const c=canopy(),p={x:2.45,y:1.12,z:-z*.95},v={x:0,z:z*6}
   const limb={x:0,y:0,z:0,side:1,live:true}
   const input={air:true,enabled:true,hold:true,energy:10,x:0,z}
   const tick=()=>c.advance(1/fps,p,v,[limb],input,()=>true)
   assert.equal(tick().pose.kind,'swing')
   while(c.active&&c.active.theta<.32)tick()
   input.hold=false
   const b=tick()
   assert.ok(b.up>3&&v.z*z>5&&c.coasting)
   assert.equal(b.award,2);assert.equal(c.active,null)
   input.hold=true
   assert.equal(tick(),null)
 }
})

test('Climbing needs a live, reachable trunk and stamina. Jump springs outward and drop never awards mastery',()=>{
 for(const end of ['jump','drop','energy','cut','blocked']){
   const c=canopy(),p={x:0,y:1,z:-1.14},v={x:0,z:5}
   const limb={x:0,y:0,z:0,side:1,live:false}
   const input={air:true,enabled:true,hold:true,energy:10,x:0,z:1}
   let clear=true
   const tick=()=>c.advance(.04,p,v,[limb],input,()=>clear)
   assert.equal(tick(),null)
   limb.live=true
   for(let i=0;i<27;i++)assert.equal(tick().pose.kind,'tree')
   assert.ok(p.y<=4.24&&p.y>3.5)
   if(end==='cut')limb.live=false
   else if(end==='blocked')clear=false
   else input[end]=end==='energy'?0:true
   const b=tick()
   assert.ok(end==='jump'?b.up>6&&b.award===1:b.up<0&&b.award==null)
   assert.ok(v.z<0)
 }
})

test('Low stones support steps, long jumps report impact and respect the mastery rank',()=>{
 const a=wall(0,1,1,.45,.27)
 const motion=createTraversal(()=>0),p={x:0,y:0,z:0},v={x:0,z:3}
 const step=(input={})=>motion.advance(.04,p,v,[a],{enabled:true,z:1,x:0,...input})
 for(let i=0;i<6;i++)step()
 assert.equal(p.y,.27);assert.ok(motion.supported)
 v.z=0
 const jump=rank=>{
   const r=step({jump:true,leap:true,rank});assert.ok(r.leapt)
   for(let i=0;i<40;i++)if(step().impact)return r.dy
   assert.fail('did not land')
 }
 assert.ok(jump(0)<jump(1))
})

test('Mire challenge rewards persist, respect the timer, and cannot be paid twice',()=>{
 const save={},t=training(save)
 for(const kind of ['vault','wall','climb'])assert.ok(!t.line(.1,kind))
 assert.ok(!t.line(9,'top'))
 for(const kind of ['vault','wall','climb'])t.line(.1,kind)
 assert.ok(t.line(.1,'top'))
 assert.ok(t.event(0));assert.ok(!t.event(0))
 t.book.shells[2]=true
 const next=training(JSON.parse(JSON.stringify(save)))
 assert.equal(next.rank,1);assert.deepEqual(next.book,t.book)
})
