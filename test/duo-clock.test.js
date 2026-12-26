import test from 'node:test'
import assert from 'node:assert/strict'
import {createClock} from '../duo-clock.js'

// A 50 ms room tick with repeatable, uneven delivery in packet order.
function deliver(delays){
 let arrival=0
 return delays.map((d,i)=>({server:i*.05,local:arrival=Math.max(arrival,100+i*.05+d)}))
}
test('Snapshots held up in transit keep their true spacing',()=>{
 const clock=createClock()
 const packets=deliver(Array.from({length:240},(_,i)=>.04+(i%7===3?.09:i%3*.006)))
 const times=packets.map(a=>clock.stamp(a.server,a.local))
 const gaps=a=>a.slice(41).map((v,i)=>Math.abs(v-a[i+40]-.05))
 assert.ok(Math.max(...gaps(times))<.004)
 assert.ok(Math.max(...gaps(packets.map(a=>a.local)))>.05)
 // The next snapshot always arrives before the buffer runs dry.
 for(const [i,a] of packets.entries())if(i>40)assert.ok(times[i-1]>=a.local-clock.delay)
 assert.ok(clock.delay<=.225)
})
test('A steady connection keeps the original short buffer',()=>{
 const clock=createClock()
 for(const a of deliver(Array(100).fill(.03)))clock.stamp(a.server,a.local)
 assert.equal(clock.delay,.095)
 assert.ok(Math.abs(clock.now(105)-4.97)<.002)
})
test('The clock follows a slower route and a replaced room',()=>{
 const clock=createClock()
 for(let i=0;i<20;i++)clock.stamp(i*.05,100+i*.05+.02)
 for(let i=20;i<420;i++)clock.stamp(i*.05,100+i*.05+.08)
 assert.ok(clock.delay<.12)
 clock.stamp(3,900)
 assert.ok(Math.abs(clock.now(900)-3)<1e-9)
})
