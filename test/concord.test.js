import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three.core.js'
import {concords,planBeats,insideBeat,resolveBeat} from '../concord.js'
import {resonance,windup} from '../dragon-cast.js'
import {dragonMotion} from '../dragon-motion.js'
import {concordPose} from '../concord-motion.js'

const at=new Vector3(),player=new Vector3(0,0,-10)
const enemy=(x=0,y=0,z=0)=>({pos:new Vector3(x,y,z)})
const blocked=e=>e.blocked
const plan=(combo,enemies=[])=>planBeats(combo,at,player,enemies,blocked)
const run=(combo,enemies,index=0)=>{
 const hits=[],rewards=[]
 resolveBeat(combo,plan(combo,enemies)[index],enemies,blocked,10,100,
   (e,n)=>hits.push([e,n]),(k,n)=>rewards.push([k,n]))
 return {hits,rewards}
}

test('A link keeps its opener until a successful cast, timeout or reset',()=>{
 const m=resonance()
 m.link(2,'sky')
 assert.equal(m.release(3),null)
 assert.equal(m.style(6.999),'sky')
 assert.equal(m.style(7),null)
 m.add(75)
 assert.equal(m.release(7),false)
 m.add(90);m.link(12,'staff')
 assert.equal(m.charge,100)
 assert.equal(m.release(13),true)
 assert.equal(m.style(13),null)
 m.link(15,'magic');m.reset()
 assert.equal(m.style(16),null)
 assert.equal(m.charge,0)
})

test('All fifteen pairings have distinct ape and dragon gestures that return to rest',()=>{
 const all=Object.values(concords).flatMap(Object.values)
 assert.equal(new Set(all.map(c=>c.name)).size,15)
 const blank=()=>({lean:0,twist:0,bank:0,sink:0,right:0,left:0,reach:0,open:0,
   pitch:0,roll:0,knee:0,hipX:0,plant:0,spreadFeet:0})
 for(const variant of [18,19]){
   const apes=new Set(),dragons=new Set()
   for(const combo of all){
     const kind=combo.kind,contact=windup(kind,variant),cast={variant,contact,start:0,combo}
     const animate=dragonMotion(kind),idle=dragonMotion(kind),a=[],d=[]
     let last=0
     for(const b of combo.beats){
       assert(b.delay>last&&b.delay+.17<=.64)
       last=b.delay
     }
     for(let i=0;i<=54;i++){
       const t=i/30,args=[1/30,t,0,0,0,0,0,0,null,false,0]
       const hero=concordPose(blank(),t,cast)
       const {angles,scale}=animate(...args,cast),neutral=idle(...args)
       assert.deepEqual(scale,neutral.scale)
       assert(Object.values(hero).every(Number.isFinite))
       assert(Object.values(angles).flat().every(Number.isFinite))
       if(!i||t>=contact+.64){
         assert.deepEqual(hero,blank())
         assert.deepEqual(angles,neutral.angles)
       }
       a.push(Object.values(hero))
       d.push([...angles.Neck,...angles.Skull,...angles.Nape])
     }
     apes.add(JSON.stringify(a));dragons.add(JSON.stringify(d))
   }
   assert.equal(apes.size,15)
   assert.equal(dragons.size,15)
 }
})

test('Rime Pike rotates with the attack, rejects other floors and rewards frozen hits',()=>{
 const combo=concords.staff.ice
 const [lane]=planBeats(combo,at,new Vector3(-10,0,0),[],blocked)
 assert(insideBeat(lane,new Vector3(6.99,0,0)))
 assert(!insideBeat(lane,new Vector3(0,0,1.5)))
 assert(!insideBeat(lane,new Vector3(0,4,0)))
 const a=enemy(),b=enemy()
 b.frozen=11
 assert.deepEqual(run(combo,[a,b]).hits,[[a,75],[b,113]])
 const [left,right]=plan(concords.staff.fire)
 assert(insideBeat(left,new Vector3(2,0,-2)))
 assert(!insideBeat(right,new Vector3(2,0,-2)))
})

test('Night Choir locks three different valid foes, skips misses and never retargets',()=>{
 const combo=concords.magic.dark,a=enemy(1),b=enemy(2),c=enemy(3)
 const foes=[enemy(10),{...enemy(),dead:true},{...enemy(),blocked:true},enemy(4),c,b,a]
 const beats=plan(combo,foes)
 assert.deepEqual(beats.map(b=>b.target),[a,b,c])
 assert.equal(plan(combo,[enemy(9.1)]).length,0)
 assert.equal(plan(combo,[a]).length,1)
 assert.deepEqual(run(combo,foes),{hits:[[a,48]],rewards:[['mana',6]]})
 a.pos.x=8;b.dead=true;c.blocked=true
 for(const beat of beats)resolveBeat(combo,beat,foes,blocked,10,100,assert.fail,assert.fail)
})

test('Shield, soak, mark and recovery bonuses respect hits and preserve longer statuses',()=>{
 const a=enemy(),b=enemy()
 assert.deepEqual(plan(concords.warden.fire)[1].at,player)
 assert.deepEqual(run(concords.warden.ice,[]).rewards,[['guard',4]])
 assert.deepEqual(run(concords.warden.dark,[a,b]).rewards,[['dragon',10]])
 assert.deepEqual(run(concords.staff.dark,[a,b]).rewards,[['stamina',12]])
 assert.deepEqual(run(concords.staff.dark,[]).rewards,[])
 b.soaked=21
 run(concords.elements.ice,[a,b])
 assert.equal(a.soaked,16);assert.equal(b.soaked,21)
 run(concords.magic.ice,[a])
 assert.equal(a.charged,undefined)
 run(concords.magic.ice,[a],1)
 assert.equal(a.charged,15)
})
