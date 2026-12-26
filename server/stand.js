// The Last Bell. Two players keep a bell standing through ten waves. The room
// owns every foe. A foe walks a straight line to the bell, so its position is
// a distance, a speed and a moment, and clients draw it without extra traffic.
export const ring={x:1900,z:150,edge:15,reach:2.7}
export const lastWave=10
const damage=[20,32,28,36,34,25,40,30,22,25]
const fresh=(p,now)=>p.peer&&p.seq>=0&&now-p.moved<2500&&p.pose.hp>0&&p.pose.ride===-1
const ready=(p,now)=>fresh(p,now)&&Math.hypot(p.pose.x,p.pose.z)<1500
const round=n=>Math.round(n*100)/100
// Kinds: Dreadling, Frostclaw, Ashknight, Bogfiend, then the champion.
const breeds=[{hp:.75,speed:2.3,bite:5},{hp:1,speed:1.9,bite:7},{hp:1.7,speed:1.35,bite:11},{hp:1.3,speed:1.5,bite:9},{hp:7,speed:.85,bite:20}]
export function standWave(n){
  const champion=n%5===0
  return {count:Math.min(11,2+n)-(champion?2:0),champion,hp:58+13*n,pace:1+.035*n,together:Math.min(6,3+Math.floor(n/3))}
}
export const distanceOf=(f,t)=>Math.max(ring.reach,f.r-f.speed*Math.max(0,t-f.since))

export function createStand(room,emit,random=Math.random){
  let state=null,serial=0,limit=0,missing=0,last=0,id=0,plan,queue=0,spawnAt=0,shockAt=0
  const members=()=>Array.from(room.players.values()),seconds=now=>(now-room.created)/1000
  const send=(event,details={})=>emit({type:'stand',event,run:state.run,...details})
  function stop(reason){send('end',{reason});room.mode='world';state=null;missing=0}
  function disconnect(player,now){
    if(!state)return
    if(player.expires<=now||state.phase!=='active')return stop('left')
    if(!missing)missing=now+30000
    state.pausedUntil=seconds(missing);state.shock=null
  }
  function spawn(kind){
    const breed=breeds[kind],max=Math.round(plan.hp*breed.hp)
    state.foes.push({id:++id,kind,hp:max,max,a:round(random()*Math.PI*2),r:ring.edge,speed:round(breed.speed*plan.pace),since:round(state.clock),bite:0})
  }
  function wave(){
    plan=standWave(++state.wave);queue=plan.count;spawnAt=state.clock;shockAt=state.clock+5
    state.left=queue+(plan.champion?1:0);state.rest=0
    if(plan.champion)spawn(4)
    send('wave',{wave:state.wave})
  }
  function receive(player,m,now){
    if(m.type!=='stand')return
    const {id:who,pose}=player
    if(m.action==='invite'){
      if(room.mode!=='world'||state||room.players.size!==2||!members().every(p=>ready(p,now))||now<(player.nextStand||0))return
      player.nextStand=now+5000;limit=now+30000;room.mode='stand'
      state={phase:'offer',run:++serial,sender:who,expires:seconds(limit)}
      return
    }
    if(!state||m.run!==state.run||room.mode!=='stand')return
    if(m.action==='exit')return stop(state.phase==='offer'?'declined':state.phase==='active'?'retreat':'done')
    if(state.phase==='offer'){
      if(m.action!=='accept'||state.sender===who)return
      if(now>=limit||!members().every(p=>ready(p,now)))return stop('unready')
      Object.assign(state,{phase:'active',wave:0,left:0,bell:300,max:300,clock:0,rest:5,foes:[],shock:null,pausedUntil:0})
      last=now
      for(const p of members())p.standHits=new Map()
      return
    }
    if(m.action!=='attack'||state.phase!=='active'||missing||!fresh(player,now)||!Number.isInteger(m.spell)||m.spell<0||m.spell>=damage.length)return
    const f=state.foes.find(f=>f.id===m.foe)
    if(!f)return
    const r=distanceOf(f,state.clock)
    if(Math.hypot(pose.x-ring.x-Math.sin(f.a)*r,pose.z-ring.z-Math.cos(f.a)*r)>26)return
    // A sweep may strike several foes, but each only once per beat.
    const hits=player.standHits
    for(const [key,at] of hits)if(now-at>=260)hits.delete(key)
    if(hits.has(f.id)||hits.size>=4)return
    hits.set(f.id,now)
    const chain=f.last!=null&&f.last!==who&&now-f.time<=2000
    f.last=who;f.time=now
    const amount=Math.min(f.hp,damage[m.spell]+(chain?10:0))
    f.hp-=amount
    // Blows shove a foe back along its path. The champion barely moves.
    f.r=round(Math.min(ring.edge,r+(f.kind===4?.08:.55)));f.since=round(state.clock);f.bite=0
    if(!f.hp){state.foes=state.foes.filter(o=>o!==f);state.left--}
    send('hit',{id:who,foe:f.id,spell:m.spell,amount,hp:f.hp,chain})
  }
  function tick(now){
    if(!state)return
    if(state.phase==='offer'){if(now>=limit)stop('expired');return}
    if(state.phase!=='active')return
    const players=members()
    if(missing){
      if(now>=missing||players.length!==2)return stop('left')
      if(players.some(p=>!p.peer||p.seq<0))return
      missing=state.pausedUntil=0;last=now
    }
    // Paused time never reaches the encounter clock. Neither does a machine nap.
    state.clock+=Math.min(.25,Math.max(0,now-last)/1000);last=now
    const t=state.clock
    if(state.rest){if(t>=state.rest)wave();return}
    if(queue&&state.foes.length<plan.together&&t>=spawnAt){
      const open=[0,1,2,3].slice(0,1+state.wave).filter(k=>state.foes.filter(f=>f.kind===k).length<2)
      if(open.length){spawn(open[Math.floor(random()*open.length)]);queue--;spawnAt=t+.8}
    }
    for(const f of state.foes){
      if(distanceOf(f,t)>ring.reach){f.bite=0;continue}
      if(!f.bite)f.bite=t+1
      else if(t>=f.bite){
        f.bite=t+1.9;state.bell=Math.max(0,state.bell-breeds[f.kind].bite)
        send('toll',{foe:f.id,bell:state.bell})
        if(!state.bell){state.phase='lost';state.foes=[];state.shock=null;send('fell',{wave:state.wave});return}
      }
    }
    if(state.shock){
      if(t>=state.shock.at){send('strike',state.shock);state.shock=null;shockAt=t+Math.max(2.2,4.6-.2*state.wave)}
    }else if(state.foes.length&&t>=shockAt){
      const targets=players.filter(p=>fresh(p,now)&&Math.hypot(p.pose.x-ring.x,p.pose.z-ring.z)<22)
      if(targets.length)state.shock={foe:state.foes[Math.floor(random()*state.foes.length)].id,at:round(t+1.35),duration:1.35,radius:2.7,power:11+state.wave,
        circles:(state.wave%5===0?targets:[targets[Math.floor(random()*targets.length)]]).map(p=>[round(p.pose.x),round(p.pose.z)])}
    }
    if(!queue&&!state.foes.length){
      state.shock=null
      if(state.wave===lastWave){state.phase='won';for(const p of players)p.wins++;send('won');return}
      state.bell=Math.min(state.max,state.bell+45);state.rest=t+5
      send('clear',{wave:state.wave})
    }
  }
  function snapshot(){
    if(!state)return null
    if(!state.foes)return {...state}
    return {...state,clock:round(state.clock),foes:state.foes.map(({id,kind,hp,max,a,r,speed,since})=>({id,kind,hp,max,a,r,speed,since}))}
  }
  return {tick,receive,snapshot,disconnect}
}
