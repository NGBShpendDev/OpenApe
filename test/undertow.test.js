import assert from 'node:assert/strict'
import test from 'node:test'
import {bindUndertow,choices,rank,routine,regionOf,payFor,wardWeather} from '../undertow.js'
import {testimonyLines,provisions,byId,campaign,company,orders,people,tales,sideTales,ledgers,commissions,variants} from '../undertow-tales.js'
import {day,hour} from '../calendar.js'
const prior=()=>({story:{met:15,ending:'share',complete:15,light:'home',kiln:'iron'},worldTime:600,
 chronicle:{focus:'first'},crowned:true,seals:7,bosses:15,logs:80,fish:80,herbs:80,meals:80,gold:1})
function run(save,q,option=0,peace=false){
 let s=bindUndertow(save)
 assert.ok(s.start(q),q.id+' '+s.lock(q))
 for(let i=0;i<20&&!s.u.done[q.id];i++){
   const a=s.current(q),n=s.u.active[q.id].step
   if(a.at){
     const arg=a.kind==='answer'?a.correct:a.kind==='vote'?option:a.kind==='fork'&&peace?1:0
     assert.equal(s.visit(q,n,'Absent',arg),false)
     assert.ok(s.visit(q,n,a.at,arg),a.kind)
     assert.equal(s.visit(q,n,a.at,arg),false)
   }else if(a.kind==='watch'||a.kind==='read'){
     if(a.kind==='watch')save.worldTime=(a.period==='dawn'?6:22)*hour
     s.record('book',a.id)
   }else s.record(a.kind,a.id)
   Object.assign(save,JSON.parse(JSON.stringify(save)))
   s=bindUndertow(save)
 }
 assert.equal(s.u.done[q.id].option,option)
 assert.equal(s.start(q),false)
 return s
}
test('26 side tales and six chapters resolve through serialized steps, including the hidden third ending',()=>{
 assert.equal(sideTales.length,26)
 assert.equal(Object.keys(byId).length,tales.length)
 const save=prior(),old=structuredClone(save.story)
 for(const q of tales){
   assert.ok(testimonyLines[q.id],q.id)
   assert.ok(people[q.by]&&regionOf(q.by)>=0)
   for(const a of q.steps){
     if(a.at)assert.ok(people[a.at])
     if(['read','watch'].includes(a.kind))assert.ok(ledgers[a.id])
   }
 }
 for(const q of sideTales.filter(q=>!['pardon','address','reed','oath','siren','ballast','toll','names','hush','cipher','home'].includes(q.id)))run(save,q)
 for(const [name,c] of Object.entries(company)){
   const s=bindUndertow(save)
   assert.ok(s.invite(name));assert.ok(s.gift(name))
   run(save,byId[c.mission])
 }
 for(const [order,line] of Object.entries(commissions)){
   const name=Object.keys(people).find(n=>people[n][1]===order)
   while(save.undertow.rep[order]<5){save.worldTime+=day;assert.ok(bindUndertow(save).gift(name))}
   for(const q of line.slice(1))run(save,q)
   assert.ok(bindUndertow(save).pledge(order))
 }
 assert.ok(bindUndertow(save).perk('Choir'))
 assert.ok(!bindUndertow(save).perk('Watch'))
 for(const id of Object.keys(ledgers))bindUndertow(save).record('book',id)
 run(save,byId.cipher);run(save,byId.home)
 for(const q of campaign)run(save,q,q.id==='berth'?2:0)
 assert.equal(Object.keys(save.undertow.done).length,32)
 assert.deepEqual(old,save.story)
 assert.equal(save.gold,1+tales.reduce((n,q)=>n+payFor(q),0))
 assert.equal(save.undertow.done.berth.order,'Choir')
})
test('Original guardians gate the new campaign without replacing the Crown or fieldwork',()=>{
 const save={story:{roam:true},chronicle:{focus:'first'},worldTime:600}
 const s=bindUndertow(save)
 assert.equal(s.start(byId.tooth),false)
 assert.equal(s.start(byId.hammer),true)
 assert.equal(s.start(byId.fare),true)
 assert.equal(s.record('book','cost').first,true)
 assert.equal(s.record('book','cost').first,false)
 assert.equal(s.current(byId.fare).at,'Olla')
 assert.equal(s.current(byId.hammer).id,'dent')
 assert.equal(s.u.active.fare.step,1)
 assert.equal(save.chronicle.focus,'first')
 assert.ok(save.story.roam)
})
test('Opposed standings restrict services. Gifts, loyalty and time have persistent effects',()=>{
 const save=prior(),s=bindUndertow(save)
 assert.ok(!s.service('Kel'))
 assert.ok(!s.invite('Kel'))
 assert.ok(s.gift('Kel'))
 assert.ok(!s.gift('Kel'))
 assert.ok(s.service('Kel'))
 assert.ok(!s.service('Kel'))
 save.worldTime+=day
 assert.ok(s.gift('Kel'))
 s.u.rep.Fleet=-6
 assert.equal(rank(s.u.rep.Fleet),'Opposed')
 assert.ok(!s.service('Kel'))
 assert.equal(choices(s.u,byId.berth).length,2)
 assert.deepEqual(Object.keys(orders),['Watch','Fleet','Choir'])
})
test('A wrong answer, low trust and an empty pack cannot skip steps',()=>{
 const save=prior(),s=bindUndertow(save)
 s.start(byId.fare);s.record('book','cost');s.visit(byId.fare,1,'Olla');s.record('book','salt')
 assert.equal(s.visit(byId.fare,3,'Ivo',2),false)
 assert.equal(s.visit(byId.fare,3,'Ivo',1),true)
 assert.ok(s.visit(byId.fare,4,'Ivo',0))
 s.start(byId.tooth);s.record('book','dent');s.visit(byId.tooth,1,'Tarn')
 assert.ok(!s.visit(byId.tooth,2,'Bram',1))
 s.gift('Bram');assert.ok(s.visit(byId.tooth,2,'Bram',1))
 save.logs=1;assert.ok(!s.visit(byId.tooth,4,'Rook'))
 save.logs=2;assert.ok(s.visit(byId.tooth,4,'Rook'));assert.equal(save.logs,0)
 assert.equal(s.u.promises.tooth,'peace')
})
test('Divergent decisions survive either original ending, including early exploration',()=>{
 for(const [option,order] of ['Fleet','Watch'].entries()){
   const save=prior();save.story.ending=option?'bind':'share'
   for(const id of Object.keys(ledgers))bindUndertow(save).record('book',id)
   for(const q of campaign)run(save,q,option)
   assert.equal(save.undertow.standards[0],order)
   assert.equal(save.undertow.done.berth.order,order)
   assert.equal(save.story.ending,option?'bind':'share')
 }
})
test('Daily shifts, storm response and celebrations use the saved clock',()=>{
 const save={story:{}}
 const at=(h,i=0,rain=0)=>{save.worldTime=h*hour;return routine(save,0,i,rain)}
 assert.deepEqual([1,7,9,11,13,16,20].map(h=>at(h)),['Sleeping','Eating','Shopping','Working','Travelling','Working','Socialising'])
 assert.equal(at(1,2),'Night watch');assert.equal(at(10,2),'Sleeping')
 assert.equal(at(16,0,.8),'Sheltering')
 save.story.complete=1;assert.equal(at(20),'Celebrating')
})

test('Earlier promises reroute later investigations and survive changes mid-lead',()=>{
 const save=prior()
 run(save,byId.fare,1)
 let s=bindUndertow(save)
 assert.ok(s.start(byId.tooth))
 s.record('book','dent')
 assert.equal(s.current(byId.tooth).at,'Ansa')
 assert.equal(s.branch(byId.tooth),variants.tooth)
 // Once a route has been accepted its step number always refers to the same witness.
 s.u.done.fare.order='Fleet'
 s=bindUndertow(structuredClone(save))
 assert.equal(s.current(byId.tooth).at,'Ansa')
 const old=prior()
 Object.assign(old.story,{kiln:'wood',chimes:3})
 const state=bindUndertow(old)
 for(const [id,order] of Object.entries({tooth:'Watch',seven:'Watch',nursery:'Choir',rent:'Choir',wool:'Fleet'}))state.u.done[id]={order}
 for(const [id,route] of Object.entries(variants)){
   if(id!=='tooth')assert.equal(state.branch(byId[id]),route,id)
   for(const step of route.steps){
     if(step.at)assert.ok(people[step.at])
     if(['read','watch'].includes(step.kind))assert.ok(ledgers[step.id])
   }
 }
})
test('Faction effects stay in their own district and respect weather and the clock',()=>{
 const save=prior(),{u}=bindUndertow(save)
 u.standards={0:'Watch',1:'Fleet',2:'Choir'}
 const sky={rain:.8,wetness:1,snow:1,storm:.8,cloudCover:.9,flash:.7,ash:0,mist:.7}
 const local=(x,z)=>wardWeather(u,{x,z},{...sky})
 assert.ok(local(0,12).mist<.1)
 assert.equal(local(0,12).beacon,1)
 assert.equal(local(180,0).rain,0)
 assert.ok(local(212,0).rain>0&&local(212,0).rain<.8)
 assert.deepEqual(local(225,0),sky)
 assert.deepEqual(local(-180,0),sky)
 save.worldTime=15*hour
 assert.equal(routine(save,0,0,0),'Market day')
 assert.equal(routine(save,0,0,.7),'Sheltering')
 assert.equal(routine(save,1,0,0),'Working')
})
test('Timed readings require a return visit and do not duplicate collection credit',()=>{
 const save=prior(),s=bindUndertow(save)
 s.start(byId.blank)
 assert.equal(s.record('book','cups').first,true)
 assert.equal(s.current(byId.blank).kind,'watch')
 save.worldTime=6*hour
 assert.equal(s.record('book','cups').first,false)
 assert.equal(s.current(byId.blank).at,'Ansa')
})


test('Household rewards honour the actual resolution once per day, including a full pack',()=>{
 for(const [id,gifts] of Object.entries(provisions)){
   for(const [option,[,item,n]] of gifts.entries()){
     const save=prior(),{by}=byId[id]
     let s=bindUndertow(save)
     assert.ok(!s.collect(by,id))
     s.u.done[id]={option}
     s.u.standards[regionOf(by)]='Choir'
     const old=save[item]||0
     assert.ok(!s.collect('Sage',id))
     assert.ok(s.collect(by,id))
     assert.equal(save[item],old+n)
     s=bindUndertow(save,{inventory:{add:()=>n}})
     assert.ok(!s.collect(by,id))
     save.worldTime+=day
     assert.ok(s.collect(by,id))
     assert.equal(save.gold,1+5*n)
   }
 }
})
