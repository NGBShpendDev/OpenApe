import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createDuo} from '../server/duo.js'

function setup(){
  let now=0
  const rooms=createDuo({clock:()=>now})
  function connect(first){
    const inbox=[]
    let closed=false
    const session=rooms.connect({send:m=>inbox.push(m),close:()=>{closed=true}})
    session.receive(first)
    return {
      messages:type=>inbox.filter(m=>m.type===type),
      last:type=>inbox.findLast(m=>m.type===type),
      get closed(){return closed},
      send:m=>session.receive(m),
      move:(seq,x=1.5,extra={})=>session.receive({type:'state',seq,x,y:1,z:12,yaw:3,...extra}),
      attack:(spell=0)=>session.receive({type:'attack',spell,damage:100000}),
      drop:()=>session.disconnect()
    }
  }
  const host=connect({type:'create',name:'River'})
  const {code}=host.last('welcome')
  const join=()=>connect({type:'join',code:code.toLowerCase(),name:'Reed'})
  const resume=token=>connect({type:'resume',code,token})
  return {connect,host,code,join,resume,step(ms=0){now+=ms;rooms.tick()}}
}

test('Duo • holds two seats for 90s, rejects invalid resumes, expires empty rooms',()=>{
  const {host,code,join,resume,step}=setup()
  assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/)
  const friend=join()
  const {token}=host.last('welcome')
  assert.equal(friend.last('welcome').id,1)
  assert.equal(host.last('world').players.length,2)
  assert.equal(JSON.stringify(friend.last('world')).includes(token),false)
  assert.equal(join().closed,true)
  host.drop()
  assert.equal(friend.last('world').players[0].online,false)
  step(89_999)
  assert.match(join().last('error').message,/taken/)
  assert.match(resume('wrong').last('error').message,/expired/)
  const back=resume(token)
  assert.equal(back.last('welcome').id,0)
  back.drop()
  step(90_000)
  assert.match(resume(token).last('error').message,/expired/)
  const visitor=join()
  assert.equal(visitor.last('welcome').id,0)
  friend.send({type:'leave'})
  visitor.send({type:'leave'})
  assert.match(join().last('error').message,/unavailable/)
})

test('Duo • replacing a stale connection never creates a second actor or evicts the new one',()=>{
  const {host,join,resume,step}=setup()
  const friend=join()
  host.move(50,-1)
  const back=resume(host.last('welcome').token)
  assert.ok(host.closed)
  host.move(51,2)
  host.send({type:'leave'})
  host.drop()
  back.move(0,-2)
  step()
  const {players}=friend.last('world')
  assert.equal(players.length,2)
  assert.equal(players[0].online,true)
  assert.equal(players[0].x,-2)
})

test('Duo • snapshots filter spoofed IDs, out-of-order frames, spikes, invalid values and ping spam',()=>{
  const {host,join,step}=setup()
  const guest=join()
  guest.move(1,2,{id:0,ride:3,bank:.55,barrel:1.2,scale:2,alt:25,spell:6,element:'ice',wins:12,name:'spoof'})
  guest.move(0,3)
  guest.move(2,1300)
  guest.move(3,Infinity)
  step(50)
  const guestPose=host.last('world').players[1]
  assert.equal(guestPose.seq,1)
  assert.equal(guestPose.id,1)
  assert.equal(guestPose.bank,.55)
  assert.equal(guestPose.alt,25)
  assert.equal(guestPose.ride,3)
  assert.equal(guestPose.element,'ice')
  assert.equal(guestPose.wins,0)
  assert.equal(guestPose.name,'Reed')
  guest.send({type:'ping',kind:'unknown'})
  guest.send({type:'ping',kind:'rally',id:0,x:400})
  guest.send({type:'ping',kind:'wave'})
  assert.deepEqual(host.messages('ping'),[{type:'ping',kind:'rally',id:1,x:2,y:1,z:12}])
  step(800)
  guest.send({type:'ping',kind:'wave'})
  assert.equal(host.last('ping').kind,'wave')
})

test('Duo • range, stale poses, health, altitude and cooldown protect the shared target',()=>{
  const {host,step}=setup()
  host.attack()
  step(1800)
  host.move(1,60)
  host.attack()
  step(1800)
  host.move(2,1,{hp:0})
  host.attack()
  host.move(3,1,{alt:50})
  host.attack()
  host.move(4)
  step(2100)
  host.attack()
  host.move(5)
  host.attack(42)
  assert.equal(host.messages('hit').length,0)
  host.attack()
  host.attack()
  step()
  assert.equal(host.messages('hit').length,1)
  assert.equal(host.last('world').enemy.hp,220)
})

test('Duo • telegraph begins on first hit, pulses repeat every eight seconds without a wake-up burst',()=>{
  const {host,join,step}=setup()
  const guest=join()
  step(9000)
  assert.equal(host.last('world').enemy.awake,false)
  host.move(0)
  host.attack()
  step(4999)
  assert.equal(guest.last('world').enemy.nextAttack,14)
  assert.equal(guest.messages('pulse').length,0)
  step(1)
  assert.equal(guest.messages('pulse').length,1)
  assert.equal(guest.last('world').enemy.nextAttack,22)
  step(8000)
  assert.equal(guest.messages('pulse').length,2)
  step(40_000)
  assert.equal(guest.messages('pulse').length,3)
  assert.equal(guest.last('world').enemy.nextAttack,70)
})

test('Duo • alternating strikes, once-only rewards through reconnect and next-round eligibility',()=>{
  const {host,join,resume,step}=setup()
  const guest=join()
  host.move(1)
  guest.move(1)
  host.attack(6)
  assert.equal(host.last('hit').damage,40)
  guest.attack(6)
  assert.equal(host.last('hit').chain,true)
  assert.equal(host.last('hit').damage,50)
  guest.drop()
  for(let i=0;i<6;i++){step(300);host.attack(6)}
  assert.equal(host.last('world').enemy.awake,false)
  assert.equal(host.last('world').enemy.hp,0)
  assert.deepEqual(host.messages('reward').map(r=>r.id),[0,1])
  const back=resume(guest.last('welcome').token)
  assert.equal(back.last('world').players[1].wins,1)
  assert.equal(back.messages('reward').length,0)
  step(12000)
  assert.equal(back.last('world').enemy.round,2)
  for(let i=0;i<6;i++){host.move(2+i);host.attack(6);step(300)}
  assert.deepEqual(back.last('world').players.map(p=>p.wins),[2,1])
  assert.deepEqual(back.messages('reward'),[{type:'reward',id:0,round:2}])
})
