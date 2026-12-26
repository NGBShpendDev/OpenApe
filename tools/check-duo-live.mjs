// Exercise an isolated two-seat room. Never log invite codes or seat credentials.
import {WebSocket} from 'ws'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const url=new URL(process.env.DUO_ENDPOINT||'wss://www.theswampdock.com/api/mudtopia/')
const clients=[]
async function open(hello){
 const ws=new WebSocket(url,{origin:url.origin.replace(/^ws/,'http'),handshakeTimeout:15000})
 const c={ws,send:data=>ws.send(JSON.stringify(data))}
 clients.push(c)
 ws.on('open',()=>c.send(hello))
 ws.on('message',raw=>{
   const m=JSON.parse(raw)
   if(m.type==='error')c.error=Error(m.message)
   if(m.type==='welcome'||m.type==='world')c[m.type]=m
 })
 ws.on('error',e=>c.error=e)
 ws.on('close',()=>c.error??=Error('Socket closed'))
 await until(hello.type,()=>c.welcome)
 return c
}
async function until(label,ok){
 for(let i=0;i<500;i++){
   for(const c of clients)if(c.error)throw c.error
   if(ok())return
   await wait(40)
 }
 throw Error('Timed out waiting for '+label)
}
let input
try{
 const a=await open({type:'create',name:'Ash'})
 const b=await open({type:'join',name:'Reed',code:a.welcome.code})
 assert.equal(b.welcome.id,1)
 let seq=0
 input=setInterval(()=>{
   seq++
   for(const c of clients)if(c.ws.readyState===1)c.send({type:'state',seq,x:c===a?-1.5:1.5,y:1.6,z:12,yaw:3,ride:-1,hp:1})
 },120)
 const both=predicate=>clients.every(c=>c.world&&predicate(c.world))
 await until('movement and patrols',()=>both(w=>w.players.length===2&&w.players.every(p=>p.seq>0)&&w.roam.some(m=>m.key==='3,-9')))
 console.log('Two players synced movement and patrols')
 a.send({type:'pvp',action:'challenge'})
 await until('challenge',()=>both(w=>w.pvp?.stage==='invite'))
 b.send({type:'pvp',action:'decline',id:b.world.pvp.id})
 await until('return',()=>both(w=>w.mode==='world'))
 console.log('Duel request declined and world restored')
 a.send({type:'vaults',action:'invite',index:0})
 await until('vault invite',()=>both(w=>w.vaults?.phase==='offer'))
 const run=b.world.vaults.run
 b.send({type:'vaults',action:'accept',run})
 await until('vault start',()=>both(w=>w.vaults?.phase==='active'))
 b.send({type:'vaults',action:'exit',run})
 await until('exit',()=>both(w=>w.mode==='world'))
 console.log('Both players entered and left Brass Ossuary')
}finally{
 clearInterval(input)
 for(const c of clients)if(c.ws.readyState===1){c.send({type:'leave'});c.ws.close()}else c.ws.terminate()
}
