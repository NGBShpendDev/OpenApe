import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPvp} from '../server/pvp.js'

function fixture(){
 let now=1750000000000
 const room={mode:'world',created:now,players:new Map()}
 const seats=[0,1].map(id=>{
   const actor={id,peer:{},seq:5,moved:now,wins:4,pose:{x:id?1:-1,y:2,z:11,yaw:0,alt:0,ride:-1,dodge:0,hp:.65}}
   room.players.set(id,actor)
   return actor
 })
 const events=[]
 const pvp=createPvp(room,m=>events.push(m))
 const state=()=>pvp.snapshot(now)
 const send=(id,action,extra)=>pvp.receive(seats[id],{type:'pvp',action,id:state()?.id,round:state()?.round,...extra},now)
 const step=(ms=0)=>{
   now+=ms
   for(const seat of seats)seat.moved=now
   pvp.tick(now)
 }
 function nextRound(){
   seats.forEach(({pose},id)=>Object.assign(pose,{x:1950,y:1.6,z:id?-4.5:4.5,yaw:id?0:Math.PI,dodge:0}))
   step(3200)
   assert.equal(state().stage,'fight')
 }
 function begin(){
   send(0,'challenge')
   send(1,'accept')
   nextRound()
 }
 function hit(id=0,spell=0,fields={}){
   send(id,'attack',{spell,damage:9000,...fields})
 }
 return {room,seats,events,pvp,state,step,send,begin,nextRound,hit}
}
test('Tidecourt requires two on-foot players, an open world and fresh consent',()=>{
 const {room,seats,events,state,send,step,hit}=fixture()
 room.mode='vaults'
 send(1,'challenge')
 assert.equal(state(),null)
 room.mode='world'
 seats[1].pose.ride=3
 send(1,'challenge')
 assert.equal(state(),null)
 seats[1].pose.ride=-1
 send(0,'challenge')
 assert.equal(state().stage,'invite')
 const stale=state().id
 send(0,'accept')
 hit()
 assert.equal(state().stage,'invite')
 send(1,'decline')
 assert.equal(state(),null)
 assert.equal(room.mode,'world')
 send(0,'challenge')
 assert.equal(state(),null)
 step(10001)
 send(0,'challenge')
 send(1,'accept',{id:stale})
 assert.equal(state().stage,'invite')
 step(20001)
 assert.equal(state(),null)
 assert.equal(events.at(-1).reason,'expired')
})
test('Tidecourt enforces the countdown, opponent arrival and no damage after a disconnect',()=>{
 const {events,pvp,state,send,step,hit,room,seats}=fixture()
 send(0,'challenge')
 send(1,'accept')
 step(1000)
 hit()
 assert.deepEqual(state().hp,[100,100])
 step(2300)
 assert.equal(state().stage,'countdown')
 step(5000)
 assert.equal(state(),null)
 assert.equal(events.at(-1).reason,'unavailable')
 send(1,'challenge')
 send(0,'accept')
 pvp.disconnect(seats[0])
 hit()
 assert.equal(state(),null)
 assert.equal(room.mode,'world')
 assert.equal(events.at(-1).reason,'disconnect')
})
test('Server resolves HP, timed evasion, attack cooldowns, combos and no dragon assists',()=>{
 const {events,seats,step,state,begin,hit}=fixture()
 begin()
 hit(0,8)
 hit(0,-1)
 hit(0,3.5)
 hit(0,7)
 assert.deepEqual(state().hp,[100,100])
 seats[1].pose.dodge=.9
 hit()
 assert.equal(events.at(-1).amount,0)
 step(300)
 hit()
 assert.deepEqual(state().hp,[100,100])
 step(200)
 hit()
 assert.deepEqual(state().hp,[100,87])
 hit(0,1)
 assert.deepEqual(state().hp,[100,87])
 step(400)
 hit(0,1)
 assert.deepEqual(state().hp,[100,57])
 assert.equal(events.at(-1).burst,true)
 step(400)
 hit(0,1)
 assert.deepEqual(state().hp,[100,57])
 hit(1,2)
 assert.deepEqual(state().hp,[85,64])
 seats[0].pose.yaw=0
 hit()
 assert.deepEqual(state().hp,[85,64])
})
test('A first-to-two match scores one knockout, ignores stale strikes, and ends on ring out',()=>{
 const {seats,events,step,state,begin,nextRound,hit,room}=fixture()
 begin()
 for(let i=0;i<8;i++){step(510);hit()}
 assert.equal(state().stage,'break')
 assert.deepEqual(state().score,[1,0])
 step(2200)
 nextRound()
 hit(0,0,{round:1})
 assert.deepEqual(state().hp,[100,100])
 seats[1].pose.x+=8.8
 step()
 step(1450)
 assert.equal(state().stage,'fight')
 step(60)
 assert.equal(state(),null)
 assert.equal(events.at(-1).winner,0)
 assert.equal(events.at(-1).reason,'ring')
 assert.deepEqual(events.at(-1).score,[2,0])
 assert.equal(room.mode,'world')
 assert.deepEqual(seats.map(p=>[p.pose.hp,p.wins]),[[.65,4],[.65,4]])
})
test('Ring escape, round timeout and intentional yield',()=>{
 const {seats,events,send,step,state,begin,nextRound,hit}=fixture()
 begin()
 seats[0].pose.z=9
 step()
 seats[0].pose.z=5
 step(1000)
 assert.equal(state().out[0],0)
 hit(1)
 step(44000)
 assert.equal(state().last.reason,'time')
 assert.deepEqual(state().score,[0,1])
 step(2200)
 nextRound()
 send(1,'yield')
 assert.equal(events.at(-1).winner,0)
 assert.equal(events.at(-1).reason,'yield')
 assert.equal(state(),null)
})

test('Real room envelope isolates duels and restores a seat after disconnect',async()=>{
 const {createDuo}=await import('../server/duo.js')
 let time=1000
 const server=createDuo({clock:()=>time})
 const step=(ms=50)=>{time+=ms;server.tick()}
 const login=hello=>{
   const inbox=[]
   const transport=server.connect({send:m=>inbox.push(m),close(){}})
   transport.receive(hello)
   const welcome=inbox[0]
   const state=()=>inbox.findLast(e=>e.type==='world')
   const act=action=>transport.receive({type:'pvp',id:state().pvp?.id,action,spell:0,round:state().pvp?.round})
   let seq=0
   const move=(x,z)=>transport.receive({type:'state',seq:++seq,x,y:1.6,z,yaw:welcome.id?0:Math.PI,ride:-1,alt:0,hp:1})
   return {welcome,state,act,move,disconnect:transport.disconnect}
 }
 const a=login({type:'create'}),code=a.welcome.code
 const b=login({type:'join',code})
 a.move(0,12);b.move(1,12)
 a.act('challenge')
 step()
 b.act('accept')
 step()
 assert.equal(a.state().mode,'pvp')
 a.move(1950,4.5);b.move(1950,-4.5)
 step(2000)
 a.move(1950,4.5);b.move(1950,-4.5)
 step(1200)
 a.act('attack')
 step()
 assert.deepEqual(b.state().pvp.hp,[100,87])
 b.disconnect()
 assert.equal(a.state().mode,'world')
 a.move(0,12)
 const c=login({type:'resume',code,token:b.welcome.token})
 c.move(1,12)
 step()
 assert.equal(c.state().pvp,null)
 assert.deepEqual(a.state().players.map(p=>p.x),[0,1])
})
