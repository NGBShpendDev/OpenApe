import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three.module.js'
import {ledger,arsenal,chooseRoute,disciplines,apexFor,applyMix,reactions} from '../duel-kit.js'
import {buildMove} from '../duel-moves.js'
import {duelPose} from '../duel-motion.js'
import {allWeapons} from '../art/armory/catalog.js'
import {accord,duet,qualifies,register} from '../concord-mastery.js'
import {concords,planBeats} from '../concord.js'

test('confirmed paths branch on direction, defense, air and release time',()=>{
 const heavy={path:'LL',key:'H'}
 for(const [input,name] of [[{},'drive'],[{side:-1},'wheel'],[{back:true},'retreat'],[{air:true},'dive'],
   [{answer:'counter'},'counter'],[{held:.61},'charge'],[{held:.74},'perfect'],[{held:.85},'charge'],
   [{path:'L'},'LH'],[{path:'H',advanced:1,timed:true},'perfect'],[{key:'S',expert:true},'echo']])
   assert.equal(chooseRoute({...heavy,...input}),name)
})
test('every style and weapon produces finite poses, one ordered beat schedule and full recovery',()=>{
 assert.deepEqual(Object.keys(arsenal).sort(),allWeapons.map(w=>w.id).sort())
 for(const id of Object.keys(disciplines)){
   const save={style:id}
   assert.equal(apexFor(save),null)
   const {style}=ledger(save)
   style.xp=24;style.picks[2]=1
   assert.equal(apexFor(save).route,'crown')
   for(const key of Object.keys(arsenal)){
     save.gear={weapon:key}
     const data=ledger(save)
     for(const r of Object.keys(disciplines[id].names)){
       const m=buildMove(id,r,data)
       assert.ok(m.name&&m.power>0&&m.reach>0)
       assert.equal(m.contact,m.beats[0])
       assert.ok(m.beats.every((v,i)=>v>(m.beats[i-1]||0)&&v<m.duration))
       for(const age of [0,m.contact*.5,...m.beats,m.duration]){
         const pose=duelPose({m,id,age,beats:m.beats,chain:1,landed:true},{})
         for(const [k,v] of Object.entries(pose)){
           assert.ok(Number.isFinite(v),id+' '+r+' '+k)
           if(age===m.duration)assert.ok(Math.abs(k==='turn'?Math.sin(v):v)<.0001)
         }
       }
     }
   }
 }
})
test('aura pairs react in either order, consume both elements and expire',()=>{
 assert.equal(Object.keys(reactions).length,15)
 for(const [pair,result] of Object.entries(reactions)){
   const [a,b]=pair.split('-')
   for(const [one,two] of [[a,b],[b,a]]){
     const e={},land=(el,t)=>applyMix(e,el,t,()=>{},{},'elements')
     assert.equal(land(one,0),undefined)
     assert.equal(land(two,4.1),undefined)
     assert.equal(land(one,5),result)
     assert.equal(e.duelAura,null)
   }
 }
})
test('all 15 Concord records advance per landed cast, never per victim or beat',()=>{
 const save={},p=new Vector3(),at=new Vector3(0,0,5)
 const e={pos:at,hp:1,max:100,charged:2,frozen:2,soaked:2}
 for(const row of Object.values(concords))for(const combo of Object.values(row)){
   for(let i=0;i<=6;i++){
     const cast={at,combo,beats:planBeats(combo,at,p,[e],()=>false)}
     const n=cast.beats.length
     duet(save,cast,p)
     assert.equal(cast.score.rank,i<2?1:i<6?2:3)
     assert.equal(cast.beats.length,n+cast.score.rank)
     assert.equal(accord(save,combo).count,i)
     for(const beat of cast.beats)register(save,cast,beat,e)
     assert.equal(accord(save,combo).count,Math.min(i+1,6))
     if(i===6){
       assert.ok(qualifies(cast,e,1))
       assert.ok(!qualifies(cast,{hp:100,max:100},1))
     }
   }
 }
 assert.equal(Object.keys(save.concordXP).length,15)
})

test('campaign controller pays once, honors canceled inputs and persists weapon challenges',async()=>{
 const {registerHooks}=await import('node:module')
 const hooks=registerHooks({resolve(id,ctx,next){
   return next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)
 }})
 globalThis.window=globalThis.document={addEventListener(){}}
 const {createFighting}=await import('../fighting.js')
 hooks.deregister()
 const save={style:'staff',gear:{weapon:'stormbell'}}
 const hero=new Vector3(),aim=new Vector3(0,0,1),foe={pos:new Vector3(0,0,2)}
 let t=0,energy=100,count=0,finishes=0,guard=false
 const nothing=()=>{}
 const f=createFighting({save,p:hero,aim,enemies:[foe,foe],target:()=>foe,blocked:()=>false,
   book:{has:()=>false,earn:nothing,moveFor:()=>({name:'Z'})},
   read:()=>({guard,stamina:energy,recovery:0}),spend:(_,n)=>energy-=n,restore:nothing,
   visual:{duelBegin:nothing,duelContact:nothing,reflect:nothing,tick:nothing,clear:nothing},
   launch:nothing,strike:()=>++count,notify:nothing,hit:nothing,fail:nothing,persist:nothing,onFinisher:()=>finishes++})
 const step=n=>{while(n-->0){f.advance(.025,t+=.025);f.resolve(.025)}}
 const key=k=>f.duel.input(k)
 key('S');assert.equal(f.action,null)
 key('down');step(30);f.cancel();key('up');assert.equal(f.action,null)
 key('down');step(30);key('up')
 assert.equal(f.action.m.route,'perfect')
 step(30)
 assert.equal(count,2)
 const {weapon,style}=ledger(save)
 assert.equal(weapon.xp,1);assert.deepEqual(weapon.seals,['finish','perfect'])
 guard=true;energy=3;assert.equal(f.duel.block(foe),false)
 energy=100;assert.equal(f.duel.block(foe),false)
 step(60);assert.equal(f.duel.block(foe),true)
 guard=false;key('L');assert.equal(f.action.m.route,'punish')
 step(25);f.parried();key('L');assert.equal(f.action.m.route,'counter')
 step(30);assert.equal(weapon.seals.length,3)
 for(let i=0;i<21;i++){key('L');step(25)}
 assert.equal(weapon.xp,24)
 key('L');step(13)
 assert.equal(ledger(JSON.parse(JSON.stringify(save))).expert,true)
 key('S');assert.equal(f.action.m.route,'echo')
 const xp=weapon.xp;step(40);assert.equal(weapon.xp,xp+1)
 assert.equal(f.charge,100)
 style.picks[2]=1;f.press(5);assert.equal(f.charge,0);step(70)
 assert.equal(finishes,1);assert.equal(f.charge,0)
 save.gear.weapon='mire';key('S');assert.equal(f.action,null)
 assert.equal(ledger(save).weapon.xp,0)
})
