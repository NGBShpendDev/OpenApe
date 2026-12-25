import test from 'node:test'
import assert from 'node:assert/strict'
import {companionFlight} from '../dragon-companion.js'
import {dragonMotion} from '../dragon-motion.js'

function path(hz=60){
 const follow=companionFlight(),p={x:0,y:0,z:0},q={...p},aim={x:0,z:-1}
 let n=0
 function step(speed,angle=0,solids=[],indoor=false,rest=false){
   aim.x=Math.sin(angle);aim.z=-Math.cos(angle)
   p.x+=speed*aim.x/hz;p.z+=speed*aim.z/hz
   return follow(1/hz,n/hz,p,aim,q,.35,()=>0,solids,n++===0,indoor,null,0,rest,false)
 }
 step(0)
 return {p,q,step}
}
test('Flight matches the moving shoulder at 24–120 Hz, banks and lands once',()=>{
 const paths=[24,30,60,120].map(hz=>{
   const {step,p,q}=path(hz),samples=[]
   let land=0,launch=0,bank=0,glide=0
   for(let i=0;i<hz*8;i++){
     const t=i/hz
     const f=step(t<5?5.5:0,Math.min(1.5,Math.max(0,t-2)))
     launch+=Number(f.launch);land+=f.touch
     bank=Math.max(bank,Math.abs(f.bank));glide=Math.max(glide,f.glide)
     if(i%hz===hz-1)samples.push(q.x-p.x,q.y,q.z-p.z)
     if(t>1&&t<5.4)assert.ok(q.y>.55)
     assert.ok(q.y>=0)
   }
   assert.equal(launch,1);assert.equal(land,1)
   assert.ok(q.y<.02&&bank>.1&&glide>.87)
   return samples
 })
 for(const run of paths)run.forEach((value,i)=>assert.ok(Math.abs(value-paths.at(-1)[i])<.16))
})
test('Pauses keep momentum, obstacles do not force a second crossing, recall clears inertia',()=>{
 const {p,q,step}=path()
 let f
 for(let i=0;i<150;i++)f=step(6)
 const z=q.z
 for(let i=0;i<20;i++)f=step(0)
 assert.ok(q.z<z&&q.y>.65)
 for(let i=0;i<270;i++){
   f=step(0,0,i<8?[{x:p.x+1.8,z:p.z-.63,r:.72}]:[])
   assert.equal(f.side,-1)
 }
 assert.ok(q.x<p.x&&q.y<.05)
 p.x+=70;f=step(0)
 assert.ok(f.reset&&f.speed<.001&&Math.abs(q.x-p.x)<2.5)
 for(let i=0;i<120;i++)f=step(6,0,[],true)
 assert.equal(f.air,0)
 for(let i=0;i<120;i++)f=step(6,0,[],false,true)
 assert.equal(f.air,0)
})
test('Wing recovery alternates with extended glides and reaches the entire rig',()=>{
 for(const kind of ['ice','dark','fire','cinder']){
   const {step}=path(),sample=dragonMotion(kind)
   let beats=0,glides=0
   const ranges={}
   for(let i=0;i<420;i++){
     const f=step(5.5)
     const pose=sample(1/60,i/60,f.speed/.35,f.air,f.bank,0,0,1,f)
     if(pose.thump)beats++
     if(pose.glide>.8&&pose.power<.23)glides++
     for(const key of ['Skull','WingL','CarpusR','FanL','Tail6','ForeLPaw','HindRShin']){
       const a=pose.angles[key]
       assert.ok(a.every(Number.isFinite))
       if(i>60)(ranges[key]??=[]).push(a[key==='WingL'||key==='CarpusR'||key==='FanL'?1:0])
     }
   }
   assert.ok(beats>2&&glides>25,kind)
   for(const [name,v] of Object.entries(ranges))assert.ok(Math.max(...v)-Math.min(...v)>.04,kind+' '+name)
 }
})
