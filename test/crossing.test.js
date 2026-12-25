import test from 'node:test'
import assert from 'node:assert/strict'
import {beginCrossing,landing,post,signal,lightSignal,supply,defeat,crewSize,recover,homecoming,timingBand,timedTap} from '../crossing.js'
import {objective,finished,tracking} from '../frontier.js'

test('Legacy journeys can complete two voyages, resume each wave and change blessings',()=>{
 const save={story:{complete:7},ward:0,meals:0,pearls:3}
 assert.equal(tracking(save),0)
 assert.match(objective(save,8)[0],/Ivo/)
 for(let run=0;run<2;run++){
   assert.ok(beginCrossing(save))
   assert.equal(tracking(save),8)
   assert.ok(!beginCrossing(save))
   assert.equal(save.tide,run?'harbor':undefined)
   const route=new Set()
   for(let leg=0;leg<4;leg++){
     let f=save.ferry
     const d=landing(f)
     route.add(d.name)
     assert.equal(f.leg,leg)
     assert.equal(f.run,run)
     save[d.goods]=0
     assert.ok(!supply(save,false))
     if(!run&&!leg){
       assert.ok(supply(save,true))
       assert.equal(save.pearls,0)
     }else{
       save[d.goods]=d.cost
       assert.ok(supply(save,false))
       assert.equal(save[d.goods],0)
     }
     assert.ok(!supply(save,true))
     const code=signal(f)
     assert.equal(code.length>d.code.length,!!run)
     f.guided=true
     assert.deepEqual(objective(save,8).slice(1),post(d,code[0]))
     assert.ok(lightSignal(f,code[0]))
     assert.ok(!lightSignal(f,(code[1]+1)%3))
     assert.equal(f.key,0)
     for(const index of code)assert.ok(lightSignal(f,index))
     assert.equal(f.stage,'crew')
     assert.ok(!recover(save))
     const foe={voyage:run,leg,slot:0}
     assert.ok(!defeat(f,{...foe,leg:leg+1}))
     assert.ok(!defeat(f,{...foe,captain:true}))
     assert.ok(defeat(f,foe))
     f=save.ferry=JSON.parse(JSON.stringify(f))
     assert.equal(f.down,1)
     for(let slot=1;slot<crewSize(f);slot++)assert.ok(defeat(f,{...foe,slot}))
     assert.equal(f.stage,'captain')
     assert.ok(defeat(f,{...foe,captain:true}))
     assert.ok(recover(save))
     assert.ok(!recover(save))
   }
   assert.equal(route.size,4)
   assert.equal(save.ferry.stage,'return')
   assert.ok(homecoming(save,run?'storm':'harbor'))
   assert.ok(!homecoming(save,'storm'))
   assert.equal(save.ward,(run+1)*7)
   assert.ok(finished(save,8))
 }
 assert.equal(save.tide,'storm')
 assert.equal(save.story.complete,7)
})

test('A trade accepts one optional timing attempt, with a larger target on short tasks',()=>{
 for(const duration of [.55,.9,1.5,1.7,2.4,3.2]){
   const [a,b]=timingBand(duration)
   assert.ok(a>0&&b<1&&(b-a)*duration>=.22)
   const early={age:duration*.2,duration}
   assert.ok(!timedTap(early))
   early.age=duration*.67
   assert.ok(!timedTap(early))
   const good={age:duration*.67,duration}
   assert.ok(timedTap(good))
   assert.ok(!timedTap(good))
   assert.equal(good.perfect,true)
 }
})
