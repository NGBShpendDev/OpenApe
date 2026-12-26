// Reproducible economic playtest. Each column represents one 16-minute season.
// The profile fixtures own their stations and get no loot or mid-run grants.
import {day} from '../calendar.js'
import {initSettlement,season,seasons,farm,craft,have,mastery,settle,deal,cargo,quote,collect,regions,
  passTime,exportOrder,invite,socialize,assign,charter} from '../settlement.js'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const f={Allotment:8,Manor:2,Bazaar:6,Kitchen:1,Smithhall:1,Loom:1,Desk:1,Tea:1}
function start(){
 const save={worldTime:0,played:0,gold:0,logs:0,meals:0,herbs:0,fish:0,ward:0,pearls:0}
 initSettlement(save)
 return save
}
function advance(s,dt,waiting=false){
 if(waiting)passTime(s,s.worldTime+dt)
 else {s.played+=dt;s.worldTime+=dt}
 settle(s,f)
}
const openRoutes=s=>s.settlement.routes.fill(true)
function year(run){
 const s=start(),results=[]
 const update=run(s)
 for(let i=0;i<8;i++){
   const before=s.gold
   update(i)
   assert.equal(s.worldTime,day*(i+1))
   results.push(s.gold-before)
 }
 return results
}
// Gardeners sell their two harvests in the village, saving two grain for baking.
// One planting at the start of each season with the same fixed seed budget.
function gardener(s){
 s.herbs=16
 return ()=>{
   const crop=['flax','berry','grain','lotusBud'][season(s)]
   for(let bed=0;bed<2;bed++){
     assert.ok(farm(s,f,bed,'till'))
     if(!farm(s,f,bed,crop))assert.ok(farm(s,f,bed,'grain'))
     assert.ok(farm(s,f,bed,'water'))
   }
   advance(s,240)
   for(let bed=0;bed<2;bed++)assert.ok(farm(s,f,bed,'harvest'))
   if(have(s,'grain')>=2)assert.ok(craft(s,f,'Cooking',0))
   for(const k of ['flax','grain','berry','lotusBud','fine','bread'])while(deal(s,0,k,false)){}
   advance(s,day-240)
 }
}
function passive(workers,wait=false){
 return s=>{
   openRoutes(s)
   s.settlement.workers=workers
   s.settlement.stock.provisions=workers.length*4
   return ()=>{advance(s,day,wait);collect(s)}
 }
}
// No own goods. Choose the best cash spread until every affordable spread closes.
function broker(wait){
 return s=>{
   openRoutes(s)
   s.gold=120
   return ()=>{
     for(let j=0;j<4;j++){
       for(let n=0;n<500;n++){
         let best
         for(const good of Object.keys(cargo)){
           const prices=regions.map((_,i)=>({...quote(s,i,good),i}))
           const low=prices.filter(p=>p.stock&&p.buy<=s.gold).sort((a,b)=>a.buy-b.buy)[0]
           const high=prices.filter(p=>p.stock<15).sort((a,b)=>b.sell-a.sell)[0]
           if(low&&high&&high.sell-low.buy>(best?.profit||0))best={good,buy:low.i,sell:high.i,profit:high.sell-low.buy}
         }
         if(!best)break
         assert.ok(deal(s,best.buy,best.good,true))
         assert.ok(deal(s,best.sell,best.good,false))
       }
       advance(s,240,wait)
     }
   }
 }
}
function forge(){
 const s=start()
 s.settlement.stock={ore:24,crystal:8}
 s.settlement.xp.Blacksmithing=750
 for(let i=0;i<8;i++)assert.ok(craft(s,f,'Blacksmithing',0))
 while(craft(s,f,'Blacksmithing',3)){}
 return s.settlement.stock.steel
}
function kitchen(){
 const s=start()
 s.settlement.stock.grain=12
 s.settlement.xp.Cooking=750
 for(let i=0;i<6;i++)assert.ok(craft(s,f,'Cooking',0))
 while(craft(s,f,'Cooking',1)){}
 return s.settlement.stock.provisions
}
// An outfitted cottage with starter food, two beds, two residents and one route.
// Each season uses one harvest for the kitchen and one for sale.
export function cottage(){
 const s=start()
 Object.assign(s,{gold:30,meals:7,logs:4,herbs:16})
 assert.ok(invite(s,f));assert.ok(socialize(s,f));assert.ok(invite(s,f))
 assert.ok(assign(s,f,0,'Grower'));assert.ok(assign(s,f,1,'Merchant'))
 assert.ok(craft(s,f,'Woodworking',0))
 const ledger=[]
 for(let i=0;i<8;i++){
   const crop=['flax','berry','grain','lotusBud'][season(s)]
   for(let b=0;b<2;b++){
     farm(s,f,b,'till')
     if(!farm(s,f,b,b?crop:'grain'))assert.ok(farm(s,f,b,'grain'))
     assert.ok(farm(s,f,b,'water'))
   }
   advance(s,240)
   for(let b=0;b<2;b++)assert.ok(farm(s,f,b,'harvest'))
   if(have(s,'grain')>=2)assert.ok(craft(s,f,'Cooking',0))
   if(have(s,'provisions')<6)craft(s,f,'Cooking',1)
   if(!s.settlement.routes[1])charter(s,f,1)
   const market=s.settlement.routes[1]?1:0
   if(!s.settlement.exportOrder)exportOrder(s,f,market,'bread')
   for(const k of [crop,'fine'])while(deal(s,market,k,false)){}
   advance(s,day-240);collect(s)
   ledger.push({season:seasons[i%4],gold:s.gold,farm:mastery(s,'Farming'),cook:mastery(s,'Cooking'),rations:have(s,'provisions'),routes:s.settlement.routes.filter(Boolean).length,shipped:s.settlement.shipments})
 }
 return ledger
}
export function playtest(){
 const pair=['Grower','Merchant']
 const full=['Grower','Grower',...Array(4).fill('Merchant')]
 const fed=Array(3).fill(pair).flat()
 const totals={}
 for(const [k,job] of Object.entries({garden:gardener,pair:passive(pair),full:passive(full),fed:passive(fed),wait:passive(full,true),broker:broker(false),waitBroker:broker(true)})){
   const results=year(job)
   totals[k]=[...results,results.reduce((a,b)=>a+b,0)]
 }
 return {totals,steel:forge(),rations:kitchen(),cottage:cottage()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {totals,steel,rations,cottage}=playtest()
 console.log('Net Mudmarks per season, spring through winter twice, then total')
 console.table(totals);console.log({steel,rations});console.table(cottage)
}
