import test from 'node:test'
import assert from 'node:assert/strict'
import {day} from '../calendar.js'
import {playtest} from '../tools/settlement-seasons.mjs'
import {assign,cargo,craft,deal,exportMinimum,farm,granary,have,initSettlement,marketPeriod,passTime,quote,recipe,regions,settle,shift,workTime} from '../settlement.js'

const f={Croft:2,Bazaar:2,Allotment:2,Kitchen:1,Moonspire:1}
function make(){
 const s={worldTime:0,gold:500,herbs:16}
 initSettlement(s)
 return s
}
test('Eight seasons fund milestones without passive or resale windfalls',()=>{
 const {totals,steel,rations,cottage}=playtest()
 const {garden,pair,full,fed,wait,broker,waitBroker}=totals
 assert.ok(garden.slice(0,8).every(g=>g>=15&&g<=45))
 assert.ok(pair[8]>=120&&pair[8]<=240)
 // Four merchants run through the starting food. A balanced six can keep working.
 assert.equal(full[2],0)
 assert.ok(fed.slice(0,8).every(g=>g>=50&&g<=90))
 assert.equal(wait[8],0)
 assert.ok(broker[8]>270&&broker[8]<600)
 assert.equal(waitBroker[8],waitBroker[0])
 assert.ok(cottage[2].routes>=2&&cottage[3].gold>=120)
 assert.ok(cottage[7].gold<500&&cottage[7].shipped>0)
 assert.ok(cottage[7].farm>=5&&cottage[7].cook>=3)
 assert.ok(steel>16&&steel<=20)
 assert.ok(rations>36&&rations<=48)
})

test('Passing time ripens crops without restocking, consuming food or paying idle shifts, even after reload',()=>{
 const s=make()
 s.worldTime=shift*2-1
 settle(s,f)
 const a=s.settlement
 a.workers=['Merchant'];a.stock.provisions=4
 assert.ok(deal(s,0,'crystal',true))
 const bid=quote(s,0,'crystal')
 for(const k of ['till','grain','water'])assert.ok(farm(s,f,0,k))
 passTime(s,day*8)
 const r=JSON.parse(JSON.stringify(s))
 initSettlement(r);settle(r,f)
 assert.equal(workTime(r),shift*2-1)
 assert.deepEqual(quote(r,0,'crystal'),bid)
 assert.equal(r.settlement.treasury,0)
 assert.equal(have(r,'provisions'),4)
 assert.ok(farm(r,f,0,'harvest'))
 r.worldTime++;settle(r,f)
 assert.equal(r.settlement.treasury,2)
 assert.equal(have(r,'provisions'),3)
 assert.equal(quote(r,0,'crystal').stock,bid.stock+1)
 assert.equal(workTime(r),marketPeriod)
})

test('Regional specialities need real demand for an instant profit, and every export gets a buyer',()=>{
 const s=make()
 for(const k of Object.keys(cargo)){
   const bids=regions.map((_,i)=>Array.from({length:9},(_,t)=>quote(s,i,k,t)))
   const everyday=bids.flat().filter(q=>!q.fair)
   assert.ok(Math.max(...everyday.map(q=>q.sell))<=Math.min(...everyday.map(q=>q.buy)),k)
   for(const [i,cycle] of bids.entries()){
     assert.ok(cycle.some(q=>q.sell>=exportMinimum(i,k)),k+' · '+regions[i])
     assert.ok(cycle.every(q=>q.sell<q.buy))
   }
 }
})

test('Only paid shifts advance job output across missed shifts, reassignment and reload',()=>{
 const s=make(),a=s.settlement
 a.workers=['Scholar','Merchant','Grower'];a.stock.provisions=4
 assert.equal(granary(s,f).remaining,2)
 s.worldTime=4*shift;settle(s,f)
 assert.equal(have(s,'crystal'),0)
 assert.equal(granary(s,f).remaining,0)
 a.stock.provisions=12
 assert.ok(assign(s,f,0,'Grower'));s.worldTime+=shift;settle(s,f)
 assert.equal(granary(s,f).remaining,Infinity)
 assert.ok(assign(s,f,0,'Scholar'))
 initSettlement(s)
 s.worldTime+=shift;settle(s,f)
 assert.equal(have(s,'crystal'),0)
 s.worldTime+=shift;settle(s,f)
 assert.equal(have(s,'crystal'),1)
 assert.equal(have(s,'grain'),1)
})

test('Bonus batches carry partial progress across rank changes and stay tied to the product',()=>{
 const s=make()
 s.settlement.stock.grain=10
 s.settlement.xp.Cooking=710
 for(let i=0;i<4;i++)assert.ok(craft(s,f,'Cooking',0))
 assert.equal(have(s,'bread'),12)
 initSettlement(s)
 assert.equal(recipe(s,f,'Cooking',0).gains.bread,4)
 assert.equal(recipe(s,f,'Cooking',1).gains.provisions,2)
 assert.ok(craft(s,f,'Cooking',0))
 const before=s.settlement.craftProgress.bread
 assert.equal(craft(s,f,'Cooking',0),false)
 assert.equal(s.settlement.craftProgress.bread,before)
 assert.equal(have(s,'bread'),16)
})
