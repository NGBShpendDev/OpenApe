// Tidecourt uses separate resources from the adventure. Only a live invitation
// can admit both seats, and only this room can advance the round or award it.
const courtX=1950
const ring=8.1
const health=100
const countdown=3200,roundTime=45000
// Spell id matches the local damage pipeline. Companion hits (8) are excluded.
const damage=[13,22,15,17,27,15,11,17]
const delay=[440,3500,5800,4700,6700,920,3200,340]
const playersOf=room=>[room.players.get(0),room.players.get(1)]
const onFoot=p=>p?.peer&&p.seq>=0&&p.pose.ride===-1&&p.pose.alt<1
const distance=p=>Math.hypot(p.pose.x-courtX,p.pose.z)
const atCourt=p=>onFoot(p)&&distance(p)<11&&p.pose.y>=1.2&&p.pose.y<8

export function createPvp(room,emit){
 let match=null,serial=0
 const nextInvite=[0,0]
 const send=(action,fields)=>emit({type:'pvp',action,...fields})
 const ready=now=>playersOf(room).every(p=>onFoot(p)&&p.pose.hp>0&&p.pose.x<1800&&now-p.moved<2500)
 function finish(reason,winner=null){
   if(!match)return
   const {id,score}=match
   match=null
   room.mode='world'
   send('end',{id,reason,winner,score:[...score]})
 }
 function beginRound(now){
   const m=match
   m.round++
   m.stage='countdown'
   m.until=now+countdown
   m.hp=[health,health]
   m.next=[0,0]
   m.skills=[[],[]]
   m.dodge=[0,0]
   m.evadeUntil=[0,0]
   m.out=[0,0]
   m.last=null
   m.mark=[0,0]
 }
 function endRound(now,winner,reason){
   const m=match
   if(winner!=null)m.score[winner]++
   if(winner!=null&&m.score[winner]===2)return finish(reason,winner)
   if(m.round>=7)return finish('draw')
   m.last={winner,reason}
   m.stage='break'
   m.until=now+2200
 }
 function defenses(now){
   const m=match
   for(const p of playersOf(room)){
     const id=p.id
     // A new roll arms one timed window. Holding a pose cannot loop i-frames.
     if(!p.pose.dodge)m.dodge[id]=Math.abs(m.dodge[id])
     else if(m.dodge[id]>=0&&now>=m.dodge[id]){
       m.evadeUntil[id]=now+320
       m.dodge[id]=-(now+820)
     }
   }
 }
 function strike(player,spell,now){
   const m=match,id=player.id,other=1-id,foe=room.players.get(other)
   if(!Number.isInteger(spell)||spell<0||spell>=damage.length)return
   if(!atCourt(player)||!atCourt(foe)||now-player.moved>1500||now-foe.moved>1500)return
   if(now<m.next[id]||now<(m.skills[id][spell]||0))return
   const dx=foe.pose.x-player.pose.x,dz=foe.pose.z-player.pose.z
   const d=Math.hypot(dx,dz)
   if(d>(spell===7?7:21)||distance(player)>ring+.6)return
   if(d>3&&Math.sin(player.pose.yaw)*dx+Math.cos(player.pose.yaw)*dz<-.2*d)return
   m.next[id]=now+235
   m.skills[id][spell]=now+delay[spell]
   defenses(now)
   const evaded=m.evadeUntil[other]>now
   const burst=!evaded&&spell===1&&m.mark[other]>now
   const amount=evaded?0:Math.min(m.hp[other],damage[spell]+(burst?8:0))
   if(!evaded){
     m.hp[other]-=amount
     if(spell===0||spell===3)m.mark[other]=now+3000
     if(burst)m.mark[other]=0
     if(spell===2)m.hp[id]=Math.min(health,m.hp[id]+7)
   }
   send('hit',{id:m.id,round:m.round,from:id,spell,amount,burst})
   if(!m.hp[other])endRound(now,id,'knockout')
 }
 function receive(player,msg,now){
   if(msg.type!=='pvp'||room.players.get(player.id)!==player||!player.peer)return
   const {id}=player
   if(msg.action==='challenge'){
     if(match||room.mode!=='world')return
     if(now<nextInvite[id])return send('notice',{to:id,text:'Wait a moment before inviting again.'})
     if(!ready(now))return send('notice',{to:id,text:'Both players must be on foot in the open world.'})
     nextInvite[id]=now+10000
     room.mode='pvp'
     match={id:++serial,stage:'invite',from:id,until:now+20000,score:[0,0],round:0}
     return
   }
   const m=match
   if(!m||msg.id!==m.id)return
   if(m.stage==='invite'){
     if(now>=m.until)return finish('expired')
     if(msg.action==='decline')return finish(id===m.from?'cancelled':'declined')
     if(msg.action==='accept'&&m.from!==id){
       if(!ready(now))return finish('unavailable')
       beginRound(now)
     }
     return
   }
   if(msg.action==='yield')return finish('yield',1-id)
   if(m.stage==='fight'&&msg.action==='attack'&&msg.round===m.round&&now<m.until)strike(player,msg.spell,now)
 }
 function tick(now){
   const m=match
   if(!m)return
   const seats=playersOf(room)
   if(!seats.every(p=>p?.peer))return finish('disconnect')
   if(m.stage==='invite'){
     if(now>=m.until)finish('expired')
     return
   }
   if(m.stage==='break'){
     if(now>=m.until)beginRound(now)
     return
   }
   if(m.stage==='countdown'){
     if(now<m.until)return
     if(!seats.every(p=>atCourt(p)&&now-p.moved<2500)){
       if(now>=m.until+5000)finish('unavailable')
       return
     }
     m.stage='fight'
     m.until=now+roundTime
   }
   if(!seats.every(p=>onFoot(p)&&now-p.moved<5000))return finish('disconnect')
   defenses(now)
   for(const p of seats){
     const id=p.id
     if(distance(p)<=ring)m.out[id]=0
     else if(!m.out[id])m.out[id]=now+1500
   }
   const outside=m.out.map(t=>t&&now>=t)
   if(outside[0]||outside[1])return endRound(now,outside[0]&&outside[1]?null:outside[0]?1:0,'ring')
   if(now>=m.until)endRound(now,m.hp[0]===m.hp[1]?null:m.hp[0]>m.hp[1]?0:1,'time')
 }
 const seconds=t=>(t-room.created)/1000
 function snapshot(){
   if(!match)return null
   const {id,stage,from,round,until,score,hp,last,out}=match
   return {id,stage,from,round,until:seconds(until),score:[...score],hp:hp?.slice(),last,
     out:out?.map(t=>t&&seconds(t))}
 }
 return {receive,tick,snapshot,disconnect:()=>finish('disconnect')}
}
