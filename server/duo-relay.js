// One simulation owns a room. Other Vercel instances tunnel a remote seat
// to it via the Dock's existing Realtime service. No browser gets a service
// key, database access, or a general-purpose channel. Same-instance play
// always runs directly and never sends gameplay data through Realtime.
import {createHmac,createCipheriv,createDecipheriv,randomBytes,randomUUID} from 'node:crypto'
import {WebSocket} from 'ws'

export function dockChannel(code,receive,{config=process.env.LITTLE_LIVES_ROOMS,secret=process.env.SWAMP_DOCK_PROFILE_KEY,Socket=WebSocket}={}){
 let access
 try{access=JSON.parse(config)}catch{return}
 if(!access?.url||!access?.key||!secret)return
 const url=new URL('/realtime/v1/websocket',access.url)
 if(url.protocol!=='https:')return
 url.protocol='wss:'
 url.searchParams.set('apikey',access.key)
 url.searchParams.set('vsn','1.0.0')
 const derive=label=>createHmac('sha256',secret).update('mudtopia-duo-v1/'+label+'/'+code).digest()
 const topic='realtime:mudtopia-'+derive('topic').toString('hex')
 const key=derive('transport'),sender=randomUUID()
 let socket,joined=false,closed=false,retry,serial=0,ref=0
 const last=new Map()
 function send(event,payload,channel=topic){
   if(socket?.readyState!==1||socket.bufferedAmount>131072)return false
   socket.send(JSON.stringify({topic:channel,event,payload,ref:String(++ref)}))
   return true
 }
 function publish(packet){
   if(!joined)return false
   const iv=randomBytes(12),box=createCipheriv('aes-256-gcm',key,iv)
   const body=Buffer.concat([box.update(JSON.stringify({sender,n:++serial,at:Date.now(),packet})),box.final()])
   return send('broadcast',{type:'broadcast',event:'seat',payload:{data:Buffer.concat([iv,box.getAuthTag(),body]).toString('base64')}})
 }
 function connect(){
   if(closed)return
   const ws=socket=new Socket(url,{handshakeTimeout:5000,maxPayload:262144,perMessageDeflate:false})
   ws.on('open',()=>send('phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[]}}))
   ws.on('error',()=>ws.terminate())
   ws.on('close',()=>{
     joined=false
     if(!closed)retry=setTimeout(connect,1800)
   })
   ws.on('message',raw=>{
     let message
     try{message=JSON.parse(raw)}catch{return}
     if(message.topic!==topic)return
     if(message.event==='phx_reply'){
       if(message.payload?.status==='ok')joined=true
       else ws.close()
       return
     }
     if(message.event==='phx_error'||message.event==='phx_close')return ws.close()
     if(message.event!=='broadcast'||message.payload?.event!=='seat')return
     let value
     try{
       const data=Buffer.from(message.payload.payload.data,'base64')
       const box=createDecipheriv('aes-256-gcm',key,data.subarray(0,12))
       box.setAuthTag(data.subarray(12,28))
       value=JSON.parse(Buffer.concat([box.update(data.subarray(28)),box.final()]))
     }catch{return}
     if(value.sender===sender||Math.abs(Date.now()-value.at)>12000||value.n<=(last.get(value.sender)||0))return
     last.set(value.sender,value.n)
     if(last.size>256)last.delete(last.keys().next().value)
     receive(value.packet)
   })
 }
 connect()
 const heart=setInterval(()=>send('heartbeat',{},'phoenix'),20000)
 heart.unref()
 return {publish,close(){
   closed=true;clearInterval(heart);clearTimeout(retry)
   socket?.terminate()
 }}
}

export function routedRooms(local,channel=dockChannel){
 const hosts=new Map()
 function host(code){
   if(hosts.has(code))return
   const guests=new Map()
   const link=channel(code,packet=>{
     const {id,op,data}=packet
     let guest=guests.get(id)
     if(op==='open'&&!guest&&local.has(code)){
       if(!['join','resume'].includes(data?.type)||data.code!==code||guests.size>=8)return
       const session=local.connect({
         send:msg=>link.publish({id,op:'reply',data:msg}),
         close(){guests.delete(id);link.publish({id,op:'close'})}
       })
       guest={session,last:Date.now()}
       guests.set(id,guest)
       session.receive(data)
       return
     }
     if(!guest)return
     guest.last=Date.now()
     if(op==='input')guest.session.receive(data)
     if(op==='drop'){guests.delete(id);guest.session.disconnect()}
   })
   if(link)hosts.set(code,{link,guests})
 }
 function tick(){
   local.tick()
   for(const [code,{link,guests}] of hosts){
     for(const [id,g] of guests)if(Date.now()-g.last>10000){
       guests.delete(id);g.session.disconnect()
     }
     if(!local.has(code)){link.close();hosts.delete(code)}
   }
 }
 function connect(peer){
   let direct,link,timer,started=false,accepted=false,stopped=false,last=Date.now(),lastKeep=last
   const id=randomUUID()
   function stop(){
     if(stopped)return
     stopped=true;clearInterval(timer)
     direct?.disconnect()
     if(link){link.publish({id,op:'drop'});link.close()}
   }
   function receive(m){
     if(stopped)return
     if(direct)return direct.receive(m)
     if(started){
       if(accepted)link.publish({id,op:'input',data:m})
       return
     }
     started=true
     const code=typeof m?.code==='string'?m.code.trim().toUpperCase():''
     if((m?.type==='join'||m?.type==='resume')&&/^[A-Z2-9]{6}$/.test(code)&&!local.has(code)){
       link=channel(code,packet=>{
         if(packet.id!==id||stopped)return
         last=Date.now()
         if(packet.op==='close'){stop();peer.close()}
         if(packet.op!=='reply')return
         if(packet.data.type==='welcome')accepted=true
         peer.send(packet.data)
         if(packet.data.type==='error'){stop();peer.close()}
       })
       if(link){
         timer=setInterval(()=>{
           if(Date.now()-last>8500){
             if(!accepted)peer.send({type:'error',message:'World unavailable. Check the code or ask for a new invite.'})
             stop();peer.close();return
           }
           if(!accepted)link.publish({id,op:'open',data:{...m,code}})
           else if(Date.now()-lastKeep>3000){
             link.publish({id,op:'keep'});lastKeep=Date.now()
           }
         },350)
         timer.unref()
         return
       }
     }
     direct=local.connect({close:()=>peer.close(),send:message=>{
       if(message.type==='welcome')host(message.code)
       peer.send(message)
     }})
     direct.receive(m)
   }
   return {receive,disconnect:stop}
 }
 function close(){
   for(const {link} of hosts.values())link.close()
   hosts.clear()
 }
 return {connect,tick,close}
}
