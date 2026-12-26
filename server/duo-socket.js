import {networkInterfaces} from 'node:os'
import {WebSocketServer} from 'ws'
import {routedRooms} from './duo-relay.js'
import {createDuo} from './duo.js'

function lanAddress(host){
  if(host!=='0.0.0.0')return host==='127.0.0.1'||host==='localhost'?undefined:host
  const all=networkInterfaces()
  return [...(all.en0||[]),...Object.values(all).flat()].find(n=>
    n.family==='IPv4'&&!n.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)
  )?.address
}

export function attachDuo(server,host='127.0.0.1',{dock=false}={}){
  const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
  const local=createDuo({lan:dock?undefined:lanAddress(host)})
  const rooms=dock?routedRooms(local):local
  const attempts=new Map()
  function upgrade(req,socket,head){
    const {origin,host}=req.headers,ip=dock?req.headers['x-forwarded-for']?.split(',')[0]||req.socket.remoteAddress:req.socket.remoteAddress
    const path=req.url.split('?')[0]
    if(dock?!['/api/mudtopia/','/api/mudtopia'].includes(path):path!=='/duo')return socket.destroy()
    if(wss.clients.size>=128||
      (origin&&origin!=='http://'+host&&origin!=='https://'+host))return socket.destroy()
    const count=attempts.get(ip)||0
    if(count>=(dock?20:60))return socket.destroy()
    attempts.set(ip,count+1)
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
  }
  server.on('upgrade',upgrade)
  wss.on('connection',ws=>{
    const hello=setTimeout(()=>ws.terminate(),14_000)
    const connection=rooms.connect({
      send(message){
        if(ws.readyState!==1)return
        if(message.type==='welcome')clearTimeout(hello)
        if(ws.bufferedAmount>256*1024)return ws.terminate()
        if(message.type==='world'&&ws.bufferedAmount>16*1024)return
        ws.send(JSON.stringify(message))
      },
      close:()=>ws.close()
    })
    let second=0,count=0
    ws.live=true
    ws.on('pong',()=>{ws.live=true})
    ws.on('message',(data,binary)=>{
      const now=Math.floor(performance.now()/1000)
      if(second!==now){second=now;count=0}
      if(binary||++count>100)return ws.close(1008)
      let message
      try{message=JSON.parse(data)}catch{return ws.close(1007)}
      connection.receive(message)
    })
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>{clearTimeout(hello);connection.disconnect()})
  })
  const frames=setInterval(rooms.tick,50)
  const heartbeat=setInterval(()=>{
    for(const ws of wss.clients){
      if(!ws.live){ws.terminate();continue}
      ws.live=false
      ws.ping()
    }
  },5000)
  const window=setInterval(()=>attempts.clear(),60_000)
  for(const timer of [frames,heartbeat,window])timer.unref()
  server.once('close',()=>{
    for(const timer of [frames,heartbeat,window])clearInterval(timer)
    rooms.close?.()
    server.off('upgrade',upgrade)
    for(const ws of wss.clients)ws.terminate()
    wss.close()
  })
  return wss
}
