import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter,once} from 'node:events'
import {createDuo} from '../server/duo.js'
import {dockChannel,routedRooms} from '../server/duo-relay.js'

test('Dock instances relay only encrypted seats and preserve a single authority',async t=>{
 const sockets=new Set(),packets=[]
 class Realtime extends EventEmitter{
   constructor(url){
     super()
     assert.equal(url.protocol,'wss:')
     sockets.add(this)
     this.readyState=1
     this.bufferedAmount=0
     queueMicrotask(()=>this.emit('open'))
   }
   send(raw){
     const msg=JSON.parse(raw)
     if(msg.event==='phx_join'){
       this.topic=msg.topic
       this.emit('message',JSON.stringify({...msg,event:'phx_reply',payload:{status:'ok'}}))
     }
     if(msg.event==='broadcast'){
       packets.push(raw)
       for(const dest of sockets)if(dest!==this&&dest.topic===msg.topic)dest.emit('message',raw)
     }
   }
   terminate(){sockets.delete(this);this.emit('close')}
 }
 const channel=(code,callback)=>dockChannel(code,callback,{Socket:Realtime,secret:'testing',config:JSON.stringify({key:'stub',url:'https://test.invalid'})})
 const a=routedRooms(createDuo(),channel),b=routedRooms(createDuo(),channel)
 function client(rooms){
   const bus=new EventEmitter(),all=[]
   const conn=rooms.connect({send:m=>{all.push(m);bus.emit(m.type,m)},close:()=>{}})
   return {send:conn.receive,drop:conn.disconnect,next:key=>once(bus,key,{signal:AbortSignal.timeout(5000)}).then(([m])=>m),last:key=>all.findLast(m=>m.type===key)}
 }
 const h=client(a),g=client(b)
 const keep=setInterval(()=>a.tick(),50)
 t.after(()=>{clearInterval(keep);g.drop();h.drop();a.close();b.close()})
 h.send({type:'create',name:'TestHost'})
 const {code}=h.last('welcome')
 g.send({type:'join',code,name:'TestGuest'})
 const {token}=await g.next('welcome')
 g.send({type:'state',seq:1,x:1,y:2,z:10,yaw:3.14})
 g.send({type:'attack',spell:1})
 assert.equal(h.last('hit').hp,208)
 assert.deepEqual(g.last('hit'),h.last('hit'))
 assert.equal((await g.next('world')).players.length,2)
 g.drop()
 assert.equal(h.last('world').players[1].online,false)
 const back=client(b)
 t.after(back.drop)
 back.send({type:'resume',code,token})
 assert.equal((await back.next('welcome')).id,1)
 assert.equal((await back.next('world')).enemy.hp,208)
 assert.ok(packets.length>5)
 assert.ok(!packets.some(raw=>raw.includes(token)||raw.includes('TestGuest')))
})
