// Mainland vault geometry in metres. The room service runs independently of
// the browser assets. test/duo-vaults.test.js checks this against depths.js.
export function vaultPlan(i){
 const cx=2200+240*i
 const wings=[[-24,-24],[-12,-36],[-36,-12],[-36,-36]][i]
 const shrines=wings.map((z,j)=>[cx+(j?27:-27),z])
 const targets=wings.map((z,j)=>[cx+(j?22:-22),z])
 targets.push([cx,-63])
 return {cx,shrines,targets}
}
const dist=(p,x,z)=>Math.hypot(p.x-x,p.z-z)
const fresh=(p,now)=>p.peer&&p.seq>=0&&now-p.moved<2500&&p.pose.hp>0&&p.pose.ride===-1
const ready=(p,now)=>fresh(p,now)&&Math.hypot(p.pose.x,p.pose.z)<1500
const damage=[20,32,28,36,34,25,40,30,22,25]

export function createVaults(room,emit){
 let state=null,plan,clock=0,serial=0,limit=0,missing=0
 const members=()=>Array.from(room.players.values())
 const seconds=now=>(now-room.created)/1000
 const send=(event,details={})=>emit({type:'vaults',event,run:state.run,...details})
 function stop(reason){
   send('end',{reason})
   room.mode='world'
   state=null
   missing=0
 }
 function disconnect(player,now){
   if(!state)return
   if(player.expires<=now||state.phase!=='active')return stop('left')
   // Preserve the exact encounter while a rider reclaims their seat.
   if(!missing)missing=now+30000
   state.pausedUntil=seconds(missing)
   for(const g of state.guards)g.shock=null
 }
 function inRange(g,p){
   const {cx,targets}=plan
   const [x,z]=targets[g]
   // A defender may only be struck from its own aisle. A shot through a
   // side wall or a closed portcullis cannot hit the target.
   if(g===2)return state.lit===3&&p.z< -42&&p.z> -78&&Math.abs(p.x-cx)<18&&dist(p,x,z)<=26
   return Math.abs(p.z-z)<5.45&&dist(p,x,z)<=26
 }
 function receive(player,m,now){
   if(m.type!=='vaults')return
   const {id,pose}=player
   if(m.action==='invite'){
     if(room.mode!=='world'||state||!Number.isInteger(m.index)||m.index<0||m.index>3||
        room.players.size!==2||!members().every(p=>ready(p,now))||now<(player.nextVault||0))return
     player.nextVault=now+5000
     limit=now+30000
     room.mode='vaults'
     state={phase:'offer',run:++serial,sender:id,index:m.index,expires:seconds(limit)}
     return
   }
   if(!state||m.run!==state.run||room.mode!=='vaults')return
   if(m.action==='exit')return stop(state.phase==='won'?'cleared':state.phase==='offer'?'declined':'retreat')
   if(state.phase==='offer'){
     if(m.action!=='accept'||state.sender===id)return
     if(now>=limit||!members().every(p=>ready(p,now)))return stop('unready')
     plan=vaultPlan(state.index)
     const guards=[135,135,385].map(max=>({hp:max,max,shock:null}))
     Object.assign(state,{phase:'active',lit:0,bearers:[null,null],guards,pausedUntil:0})
     clock=now+2000
     for(const p of members())p.nextVaultHit=now
     return
   }
   if(state.phase!=='active'||missing||!fresh(player,now))return
   const {guard:j,spell}=m
   const guards=state.guards
   if(m.action==='light'){
     if((j!==0&&j!==1)||guards[j].hp||state.bearers.includes(id)||state.bearers[j]!=null||
       dist(pose,...plan.shrines[j])>4.5)return
     state.lit|=1<<j
     state.bearers[j]=id
     send('light',{id,guard:j,lit:state.lit})
     return
   }
   if(m.action==='claim'){
     if(state.lit!==3||guards[2].hp||dist(pose,plan.cx,-74)>4.5)return
     state.phase='won'
     for(const p of members())p.wins++
     send('claim',{id})
     return
   }
   if(m.action!=='attack'||!Number.isInteger(j)||j<0||j>2||!guards[j].hp||
      !Number.isInteger(spell)||spell<0||spell>=damage.length||!inRange(j,pose)||now<player.nextVaultHit)return
   player.nextVaultHit=now+260
   const g=guards[j]
   const chain=g.last!=null&&g.last!==id&&now-g.time<=2000
   g.last=id
   g.time=now
   const amount=Math.min(g.hp,damage[spell]+(chain?10:0))
   g.hp-=amount
   if(!g.hp)g.shock=null
   send('hit',{guard:j,id,spell,amount,hp:g.hp,chain})
 }
 function tick(now){
   if(!state)return
   if(state.phase==='offer'){
     if(now>=limit)stop('expired')
     return
   }
   if(state.phase!=='active')return
   const players=members()
   if(missing){
     if(now>=missing||players.length!==2)return stop('left')
     if(players.some(p=>!p.peer||p.seq<0))return
     missing=state.pausedUntil=0
     clock=now+2000
   }
   for(const [j,g] of state.guards.entries()){
     if(!g.hp)continue
     if(g.shock){
       if(seconds(now)>=g.shock.at){
         send('strike',{guard:j,...g.shock})
         g.shock=null
       }
       continue
     }
     if(now<clock)continue
     const targets=players.filter(p=>fresh(p,now)&&inRange(j,p.pose))
     if(!targets.length)continue
     const heavy=j===2
     const enraged=heavy&&g.hp<g.max*.5
     const victim=targets[(g.turn||0)%targets.length]
     g.turn=(g.turn||0)+1
     // The warden alternates a focused slam with twin casts. The marker is
     // locked at the original point, so a player can roll away or sidestep.
     const both=heavy&&(enraged||g.turn%2===0)
     const circles=(both?targets:[victim]).map(({pose})=>[+pose.x.toFixed(2),+pose.z.toFixed(2)])
     const duration=enraged?1.05:1.45
     g.shock={at:seconds(now)+duration,duration,circles,radius:heavy?3.4:2.6,power:heavy?20:13}
   }
   if(now>=clock)clock=now+(state.guards[2].hp<192?2950:3900)
 }
 function snapshot(){
   if(!state)return null
   if(!state.guards)return {...state}
   return {...state,bearers:[...state.bearers],guards:state.guards.map(({hp,max,shock})=>({hp,max,shock}))}
 }
 return {tick,receive,snapshot,disconnect}
}
