// Session-scoped clubhouse transport. The invite contains only the room code.
// A resume credential belongs to this tab, never to a character save or link.
import {createDuoUI} from './duo-ui.js'
import {createClock} from './duo-clock.js'

const storageKey='openape.duo.resume'
export function setupDuo(enter){
 const page=new URL(location.href)
 page.searchParams.delete('flight')
 const inviteCode=page.searchParams.get('join')||''
 let socket,session,retry,timer,retries=0,closed=false,playing=false
 let latest,seenAt=0,online=false,position,seq=0,lastSent=-Infinity,refreshAt=0
 const clock=createClock()
 const ui=createDuoUI({inviteCode,leave,activity:key=>room.activities?.[key].open(),ping:kind=>send({type:'ping',kind}),
   create:name=>open({type:'create',name}),join:(name,code)=>open({type:'join',name,code})})
 function store(info){
   try{
     if(info)sessionStorage.setItem(storageKey,JSON.stringify(info))
     else sessionStorage.removeItem(storageKey)
   }catch{}
 }
 function send(data){
   if(!online||socket?.readyState!==WebSocket.OPEN)return false
   socket.send(JSON.stringify(data))
   return true
 }
 function leave(){
   closed=true
   clearTimeout(retry);clearTimeout(timer)
   send({type:'leave'});socket?.close()
   store(null)
   page.searchParams.delete('join');page.searchParams.delete('duo')
   location.replace(page)
 }
 const room={
   get id(){return session.id},
   get online(){return online},
   get world(){return latest},
   // Run on one steady clock. Warnings and hits stay in step with the room
   // when a snapshot is held up. Stop shortly after the last one.
   get time(){return latest?Math.max(latest.time,Math.min(latest.time+.3,clock.now(performance.now()/1000))):0},
   get peer(){return latest?.players.find(actor=>actor.id!==session.id)},
   leave,send,
   playing(){playing=true;ui.playing();refresh()},
   attack(spell){return send({type:'attack',spell})},
   pose({heading,...state}){
     position={...state,heading}
     const now=performance.now()
     if(now-lastSent<47||socket?.bufferedAmount>8192)return
     if(send({...state,type:'state',seq:++seq}))lastSent=now
   }
 }
 function refresh(){
   if(!session||!playing)return
   const peer=room.peer
   const distance=position&&peer?.seq>=0?Math.hypot(position.x-peer.x,position.y-peer.y,position.z-peer.z):null
   let bearing=''
   if(distance>4){
     const angle=Math.atan2(peer.x-position.x,position.z-peer.z)-position.heading
     bearing='↑↗→↘↓↙←↖'[Math.round(angle*4/Math.PI)&7]
   }
   ui.update({mode:latest?.mode,peer,distance,bearing,drafting:room.drafting,online,wins:latest?.players.find(a=>a.id===session.id)?.wins||0})
 }
 function welcome(data){
   const first=!session
   session={code:data.code,id:data.id,token:data.token,name:data.name}
   online=true;retries=0;seq=0;lastSent=-Infinity;clock.reset()
   store(session)
   if(!first){
     ui.notice('Back in the clubhouse')
     refresh()
     return
   }
   page.searchParams.delete('join')
   page.searchParams.set('duo',session.code)
   history.replaceState(null,'',page)
   const link=new URL(page)
   link.search=''
   link.hash=''
   if(data.lan&&['localhost','127.0.0.1'].includes(link.hostname))link.hostname=data.lan
   link.searchParams.set('join',session.code)
   ui.connected({name:data.name,code:data.code,id:data.id,url:link.href})
   enter(room)
 }
 function failure(message){
   clearTimeout(timer)
   const old=socket
   socket=null
   old?.close()
   online=false
   store(null)
   if(!session)return ui.error(message)
   refresh()
   room.receive?.({type:'offline'})
   ui.lost(message)
 }
 function open(request){
   if(closed||socket)return
   const endpoint=new URL(location.pathname.startsWith('/mudtopia/')?'/api/mudtopia/':'/duo',location.href)
   endpoint.protocol=location.protocol==='https:'?'wss:':'ws:'
   let ws
   try{ws=socket=new WebSocket(endpoint)}
   catch{return failure('Could not reach the room server.')}
   timer=setTimeout(()=>{if(ws===socket)ws.close()},17000)
   ws.onopen=()=>{if(ws===socket)ws.send(JSON.stringify(request))}
   ws.onmessage=event=>{
     if(ws!==socket||closed)return
     const data=JSON.parse(event.data)
     if(data.type==='error')return failure(data.message)
     if(data.type==='welcome'){
       clearTimeout(timer)
       return welcome(data)
     }
     if(!online)return
     if(data.type==='world'){
       const old=room.peer
       latest=data;seenAt=performance.now()
       clock.stamp(data.time,seenAt/1000)
       const peer=room.peer
       if(playing&&peer?.online!==old?.online){
         if(peer?.online)ui.notice(peer.name+' joined the crew')
         else if(old?.online)ui.notice(peer?old.name+' lost signal · Seat held for 90s':old.name+' left the crew')
       }
       if(seenAt>=refreshAt){refreshAt=seenAt+180;refresh()}
     }
     room.receive?.(data)
   }
   ws.onclose=()=>{
     if(ws!==socket||closed)return
     socket=null;online=false;clearTimeout(timer)
     if(!session)return failure('Could not reach the clubhouse. Check the server and try again.')
     refresh()
     if(!retries){room.receive?.({type:'offline'});ui.notice('Connection lost · Rejoining…')}
     retry=setTimeout(()=>open({...session,type:'resume'}),Math.min(4000,400*2**retries++))
   }
 }
 // On a reload resume this tab's seat. Opening a copied address in a new tab
 // never attempts to evict the original player.
 if(!inviteCode&&page.searchParams.has('duo')&&performance.getEntriesByType('navigation')[0]?.type==='reload'){
   let saved
   try{saved=JSON.parse(sessionStorage.getItem(storageKey))}catch{}
   if(saved?.code===page.searchParams.get('duo')){
     ui.resuming(saved.code)
     open({...saved,type:'resume'})
   }
 }
}
