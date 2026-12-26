import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createVaults,vaultPlan} from '../server/vaults.js'
import {vaults,layout,dungeonFoes} from '../depths.js'

function fixture(){
 let now=10_000
 const room={created:now-3000,mode:'world',players:new Map()}
 const events=[]
 const service=createVaults(room,e=>events.push(e))
 const snapshot=()=>service.snapshot(now)
 const step=ms=>{now+=ms;service.tick(now)}
 function bind(id){
   const player={id,peer:true,seq:0,wins:0}
   room.players.set(id,player)
   const move=(x=id?1.5:-1.5,z=12)=>{player.pose={x,z,hp:1,ride:-1};player.moved=now;player.seq++}
   move()
   const send=(action,extra={})=>service.receive(player,{type:'vaults',action,run:snapshot()?.run,...extra},now)
   const attack=(guard,spell=6)=>send('attack',{guard,spell})
   const kill=guard=>{
     const g=snapshot().guards[guard]
     for(let n=0;n<Math.ceil(g.hp/40);n++){
       player.moved=now;attack(guard);step(300)
     }
     assert.equal(snapshot().guards[guard].hp,0)
   }
   const drop=(leave=false)=>{
     player.peer=null
     player.expires=now+(leave?0:90000)
     service.disconnect(player,now)
   }
   return {send,attack,kill,player,move,drop}
 }
 const a=bind(0),b=bind(1)
 function start(index=0){
   a.send('invite',{index})
   b.send('accept')
   assert.equal(snapshot().phase,'active')
   return vaultPlan(index)
 }
 return {a,b,events,room,snapshot,start,step}
}

test('Vault • both players must accept a valid, fresh expedition',()=>{
 const {a,b,room,snapshot,step}=fixture()
 for(const index of [null,-1,'0',1.5,4,1e30])a.send('invite',{index})
 assert.equal(snapshot(),null)
 room.mode='pvp';a.send('invite',{index:0})
 assert.equal(snapshot(),null)
 room.mode='world';b.player.pose.ride=3;a.send('invite',{index:0})
 assert.equal(snapshot(),null)
 b.move();a.send('invite',{index:0})
 assert.equal(room.mode,'vaults')
 a.send('accept');b.send('accept',{run:-1})
 assert.equal(snapshot().phase,'offer')
 b.send('exit')
 assert.equal(room.mode,'world')
 step(6000);a.move();b.move()
 b.send('invite',{index:2})
 step(30000)
 assert.equal(room.mode,'world')
 assert.equal(snapshot(),null)
})

for(const [index,d] of vaults.entries())test('Vault • '+d.name+' uses the game layout with two shrines, a sealed warden and shared relic',()=>{
 const {a,b,room,start,step,snapshot,events}=fixture()
 const {cx,targets,shrines}=start(index)
 assert.equal(layout(index).cx,cx)
 assert.deepEqual(layout(index).shrines,shrines)
 assert.deepEqual(targets,dungeonFoes.slice(index*3,index*3+3).map(row=>row.slice(2,4)))
 a.move(cx,-60);a.attack(2);a.send('claim')
 assert.equal(snapshot().guards[2].hp,385)
 a.move(cx-25,shrines[0][1]);a.send('light',{guard:0})
 assert.equal(snapshot().lit,0)
 a.kill(0);a.send('light',{guard:0})
 assert.equal(snapshot().lit,1)
 b.move(cx+25,shrines[1][1]);b.kill(1)
 a.move(cx+25,shrines[1][1]);a.send('light',{guard:1})
 assert.equal(snapshot().lit,1,'one rider cannot light both shrines')
 b.move(cx+25,shrines[1][1]);b.send('light',{guard:1})
 assert.equal(snapshot().lit,3)
 assert.deepEqual(snapshot().bearers,[0,1])
 a.move(cx,-50);a.attack(2)
 b.move(cx,-51);b.attack(2)
 assert.equal(events.at(-1).chain,true)
 assert.equal(snapshot().guards[2].hp,295)
 step(300);a.kill(2)
 a.send('claim')
 assert.equal(snapshot().phase,'active','claim requires proximity to the far altar')
 b.move(cx,-71);b.send('claim')
 a.move(cx,-71);a.send('claim');b.send('claim')
 assert.equal(snapshot().phase,'won')
 assert.equal(events.filter(e=>e.event==='claim').length,1)
 assert.deepEqual([a.player.wins,b.player.wins],[1,1])
 b.send('exit')
 assert.equal(room.mode,'world')
 assert.equal(snapshot(),null)
})

test('Vault • casts cannot hit through walls, bypass cooldown or use stale poses',()=>{
 const {a,start,snapshot,step}=fixture()
 const {cx}=start()
 a.move(cx-8,-15);a.attack(0)
 a.move(cx,-24);a.attack(0,99)
 a.attack(0,6.5);a.attack(0,0);a.attack(0,6)
 assert.equal(snapshot().guards[0].hp,115)
 step(3000);a.attack(0)
 assert.equal(snapshot().guards[0].hp,115)
 a.send('exit')
 step(3000);a.move()
})

test('Vault • attack markers stay where cast, strikes resolve once and disconnects freeze the room',()=>{
 const {a,b,start,snapshot,step,events,room}=fixture()
 const {cx}=start()
 a.move(cx-14,-24);b.move(cx+10,-24);step(2000)
 const marker=snapshot().guards[0].shock
 assert.deepEqual(marker.circles,[[cx-14,-24]])
 a.move(cx-19,-24)
 step(1450)
 assert.equal(events.filter(e=>e.event==='strike').length,2)
 assert.deepEqual(events.find(e=>e.event==='strike').circles,marker.circles)
 a.move(cx-18,-24);a.attack(0)
 const hp=snapshot().guards[0].hp
 b.drop();step(6000);a.move(cx-18,-24);a.attack(0)
 assert.equal(snapshot().guards[0].hp,hp)
 assert.ok(snapshot().pausedUntil)
 b.player.peer=true;b.move(cx+10,-24);step(50)
 assert.equal(snapshot().pausedUntil,0)
 a.attack(0)
 assert.ok(snapshot().guards[0].hp<hp)
 a.drop();step(30000)
 assert.equal(room.mode,'world')
 assert.equal(snapshot(),null)
})

test('Vault • voluntary departure and disconnected invitation both release room immediately',()=>{
 for(const early of [true,false]){
   const {a,b,start,room,snapshot}=fixture()
   if(early)a.send('invite',{index:0})
   else start()
   b.drop(!early)
   assert.equal(room.mode,'world')
   assert.equal(snapshot(),null)
   assert.equal(a.player.wins,0)
 }
})

test('Vault • integrated room transfers, consent, isolation and rejoin',async()=>{
 const {createDuo}=await import('../server/duo.js')
 let now=500
 const service=createDuo({clock:()=>now})
 function open(msg){
   let state,welcome,seq=0
   const client=service.connect({send:m=>{
     if(m.type==='world')state=m
     if(m.type==='welcome')welcome=m
   },close(){}})
   client.receive(msg)
   return {welcome,get state(){return state},
     move:(x,z)=>client.receive({type:'state',x,y:1.6,z,ride:-1,seq:++seq,yaw:0,hp:1}),
     send:(action,props={})=>client.receive({type:'vaults',action,run:state.vaults?.run,...props}),
     close:()=>client.disconnect(),strike:()=>client.receive({type:'attack',spell:1})}
 }
 const a=open({type:'create'}),b=open({type:'join',code:a.welcome.code})
 a.move(-1,12);b.move(1,12)
 a.send('invite',{index:3});service.tick()
 assert.equal(b.state.mode,'vaults')
 b.send('accept');service.tick()
 assert.equal(a.state.vaults.phase,'active')
 b.strike()
 const {cx}=layout(3)
 a.move(cx-1,-1);b.move(cx+1,-1);service.tick()
 assert.deepEqual(a.state.players.map(p=>p.x),[cx-1,cx+1])
 assert.deepEqual(a.state.vaults,b.state.vaults)
 assert.equal(a.state.enemy.hp,a.state.enemy.max)
 b.close()
 assert.ok(a.state.vaults.pausedUntil)
 now+=6000
 const back=open({type:'resume',token:b.welcome.token,code:b.welcome.code})
 back.move(cx+1,-1);service.tick()
 assert.equal(a.state.vaults.pausedUntil,0)
 a.move(cx-1,-1)
 back.send('exit');service.tick()
 a.move(-1,12);back.move(1,12);service.tick()
 assert.deepEqual(a.state.players.map(p=>p.x),[-1,1])
 assert.equal(a.state.mode,'world')
 assert.equal(a.state.vaults,null)
})
