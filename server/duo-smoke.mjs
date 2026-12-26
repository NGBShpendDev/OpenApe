// Optional live transport check. Run with node --test server/duo-smoke.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {WebSocket} from 'ws'
import {attachDuo} from './duo-socket.js'

test('Duo sockets • private invite, movement, combat, disconnect and resume',{timeout:6000},async t=>{
  const server=createServer()
  attachDuo(server)
  const sockets=[]
  t.after(()=>{
    for(const socket of sockets)socket.terminate()
    server.close()
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port

  async function open(hello){
    const socket=new WebSocket('ws://'+host+'/duo',{origin:'http://'+host})
    sockets.push(socket)
    await once(socket,'open')
    function send(m){socket.send(JSON.stringify(m))}
    async function next(type,where=()=>true){
      for(;;){
        const [data]=await once(socket,'message')
        const m=JSON.parse(data)
        if(m.type===type&&where(m))return m
      }
    }
    send(hello)
    return {socket,send,next}
  }
  const hostPlayer=await open({type:'create',name:'Ash'})
  const {token,code}=await hostPlayer.next('welcome')
  const guest=await open({type:'join',code,name:'Sky'})
  assert.equal((await guest.next('welcome')).id,1)
  const extra=await open({type:'join',code})
  assert.match((await extra.next('error')).message,/taken/)
  const state={type:'state',x:1,y:4,z:8,yaw:0,seq:1,ride:3,alt:4}
  hostPlayer.send(state)
  guest.send({...state,x:-1})
  const world=await guest.next('world',m=>m.players.every(p=>p.seq===1))
  assert.equal(world.players[0].alt,4)
  hostPlayer.send({type:'attack',spell:0})
  assert.equal((await guest.next('hit')).hp,220)
  guest.send({type:'attack',spell:2})
  assert.equal((await hostPlayer.next('hit')).chain,true)
  hostPlayer.socket.terminate()
  await guest.next('world',m=>!m.players[0].online)
  const resumed=await open({type:'resume',code,token})
  assert.equal((await resumed.next('welcome')).id,0)
  const synced=await resumed.next('world')
  assert.equal(synced.enemy.hp,182)
  assert.equal(synced.players.length,2)
  assert.ok(synced.players.every(p=>p.online))
})
