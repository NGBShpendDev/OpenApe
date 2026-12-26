import {createPvp} from './pvp.js'
import {createRoam} from './roam.js'
import {createVaults} from './vaults.js'
import {createStand,ring} from './stand.js'
// Movement is relayed from the local controller, with sanity and rate bounds.
import {randomBytes,randomInt} from 'node:crypto'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const codeFor=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
const cleanName=name=>typeof name==='string'?name.normalize('NFC').replace(/[^\p{L}\p{N} _'-]/gu,'').trim().slice(0,20):''
const clamp=(v,lo,hi,fallback=0)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):fallback
const target=round=>({hp:240,max:240,round,awake:false,nextAttack:0})
const grace=90_000
const cooldown=260
const damageBySpell=[20,32,28,36,34,25,40,30,22,25]
const pose=id=>({x:id===0?-1.5:1.5,y:0,z:12,yaw:0,seq:-1,speed:0,ride:-1,alt:0,turn:0,dy:0,
  bank:0,barrel:0,scale:1,spell:0,cast:0,dodge:0,hp:1,element:'fire'})

function movement(player,m,now){
  const {seq,x,y,z,yaw}=m
  if(!Number.isSafeInteger(seq)||seq<=player.seq||![x,y,z,yaw].every(Number.isFinite))return
  if(x< -1600||x>16000||Math.abs(z)>1600||Math.abs(y)>512)return
  // Fast dives can travel 52 m/s. Ignore isolated spikes but allow scripted
  // gate transitions and respawns to settle after a short interruption.
  const age=now-player.moved
  if(age<1500&&Math.hypot(x-player.pose.x,z-player.pose.z)>5+age*.07){
    if(!player.travel||player.travel.until<now||Math.abs(x-player.travel.x)>player.travel.radius)return
    player.travel=null
  }
  player.pose={
    x,y,z,yaw: yaw%(2*Math.PI),seq,
    speed:clamp(m.speed,0,90),ride:Number.isInteger(m.ride)?clamp(m.ride,-1,3):-1,
    alt:clamp(m.alt,0,64),turn:clamp(m.turn,-10,10),dy:clamp(m.dy,-100,100),
    bank:clamp(m.bank,-4,4),barrel:clamp(m.barrel,-7,7),scale:clamp(m.scale,.1,10,1),
    spell:Number.isInteger(m.spell)?clamp(m.spell,-1,9):0,
    cast:clamp(m.cast,0,5),dodge:clamp(m.dodge,0,5),hp:clamp(m.hp,0,1,1),
    element:['fire','ice','dark','cinder'].includes(m.element)?m.element:'fire'
  }
  player.seq=seq
  player.moved=now
}

function broadcast(room,message){
  for(const player of room.players.values())player.peer?.send(message)
}

function attack(room,player,m,now){
  if(room.mode!=='world')return
  const {enemy}=room,{spell}=m
  const {hp,x,z,alt}=player.pose
  if(!Number.isInteger(spell)||spell<0||spell>=damageBySpell.length)return
  if(!enemy.hp||now<player.nextAttack||player.seq<0||!hp||now-player.moved>2000)return
  if(Math.hypot(x,z-2,alt)>26)return
  player.nextAttack=now+cooldown
  player.contributed=true
  const chain=room.lastAttacker!=null&&room.lastAttacker!==player.id&&now-room.lastHit<=2000
  room.lastAttacker=player.id
  room.lastHit=now
  const damage=Math.min(enemy.hp,damageBySpell[spell]+(chain?10:0))
  enemy.hp-=damage
  if(!enemy.awake){
    enemy.awake=true
    enemy.nextAttack=(now-room.created)/1000+5
  }
  broadcast(room,{type:'hit',id:player.id,spell,damage,hp:enemy.hp,round:enemy.round,chain})
  if(enemy.hp)return
  enemy.awake=false
  enemy.nextAttack=0
  room.respawn=now+12_000
  // Wins are also in every snapshot. A lost event never costs a returning
  // contributor their win, even if disconnected when the last hit landed.
  for(const p of room.players.values())if(p.contributed){
    p.wins++
    broadcast(room,{type:'reward',id:p.id,round:enemy.round})
  }
}

function snapshot(room,now){
  const players=Array.from(room.players.values(),p=>({
    id:p.id,name:p.name,online:!!p.peer,wins:p.wins,...p.pose
  }))
  const {pvp,vaults,roam,stand}=room.games
  return {type:'world',players,enemy:{...room.enemy},time:(now-room.created)/1000,
    mode:room.mode,pvp:pvp.snapshot(now),vaults:vaults.snapshot(now),stand:stand.snapshot(now),roam:roam.snapshot(now)}
}

function updateTravel(room,now){
  const match=room.games.pvp.snapshot(now),run=room.games.vaults.snapshot(now),stand=room.games.stand.snapshot()
  const dest=match&&match.stage!=='invite'?1950:run&&run.phase!=='offer'?2200+240*run.index:stand&&stand.phase!=='offer'?ring.x:0
  if(room.zone===dest)return
  room.zone=dest
  for(const p of room.players.values()){
    if(dest)p.home=p.pose.x
    p.travel={x:dest||p.home,radius:dest===ring.x?20:dest?6:16,until:now+5500}
  }
}

export function createDuo({clock=Date.now,lan}={}){
  const rooms=new Map()

  function expire(room,now){
    for(const [key,p] of room.players)if(!p.peer&&now>=p.expires)room.players.delete(key)
    if(!room.players.size)rooms.delete(room.code)
  }

  function connect(peer){
    let room,player,done=false
    function reject(message){
      peer.send({type:'error',message})
      done=true
      peer.close()
    }
    function enter(m,now){
      const code=typeof m.code==='string'?m.code.trim().toUpperCase():''
      if(m.type==='create'){
        if(rooms.size>=64)return reject('All worlds are busy. Try again soon.')
        let next
        do next=codeFor();while(rooms.has(next))
        room={code:next,players:new Map(),created:now,enemy:target(1),mode:'world',zone:0}
        const emit=message=>broadcast(room,message)
        room.games={roam:createRoam(room,emit),vaults:createVaults(room,emit),stand:createStand(room,emit),pvp:createPvp(room,emit)}
        rooms.set(next,room)
      }else if(m.type==='join'||m.type==='resume'){
        room=rooms.get(code)
        if(room)expire(room,now)
        if(!rooms.has(code))return reject('World unavailable. Check the code or ask for a new invite.')
      }else return reject('Create or join a world first.')

      if(m.type==='resume'){
        player=Array.from(room.players.values()).find(p=>p.token===m.token)
        if(!player)return reject('Your seat expired. Join again with the room code.')
        const previous=player.peer
        player.peer=peer
        // A copied tab must not start a reconnect loop that steals the seat back.
        previous?.send({type:'error',message:'This seat is open in another tab.'})
        previous?.close()
      }else{
        if(room.players.size>=2)return reject('Both seats are taken. A reconnecting player keeps their seat for 90 seconds.')
        const id=room.players.has(0)?1:0
        const name=cleanName(m.name)||(id?'Reed':'Moss')
        player={id,name,token:randomBytes(24).toString('base64url'),peer,wins:0,
          pose:pose(id),nextAttack:0,nextPing:0,moved:now,contributed:false}
        room.players.set(id,player)
      }
      player.seq=-1
      peer.send({type:'welcome',code:room.code,token:player.token,id:player.id,name:player.name,lan})
      broadcast(room,snapshot(room,now))
    }

    function disconnect(leave=false){
      done=true
      if(!player||player.peer!==peer)return
      const now=clock()
      player.peer=null
      player.expires=leave?now:now+grace
      for(const game of Object.values(room.games))game.disconnect(player,now)
      updateTravel(room,now)
      expire(room,now)
      broadcast(room,snapshot(room,now))
    }
    function receive(m){
      if(done||!m||typeof m!=='object'||Array.isArray(m))return
      const now=clock()
      if(!player)return enter(m,now)
      if(player.peer!==peer)return
      switch(m.type){
      case 'state': movement(player,m,now);break
      case 'attack': attack(room,player,m,now);break
      case 'pvp': case 'vaults': case 'stand': case 'roam':
        room.games[m.type].receive(player,m,now)
        if(m.type!=='roam')updateTravel(room,now)
        break
      case 'ping':
        if(now<player.nextPing||!['rally','wave'].includes(m.kind))return
        player.nextPing=now+800
        const {x,y,z}=player.pose
        broadcast(room,{type:'ping',id:player.id,kind:m.kind,x,y,z})
        break
      case 'leave': disconnect(true);peer.close();break
      }
    }
    return {receive,disconnect}
  }

  function tick(){
    const now=clock()
    for(const room of rooms.values()){
      expire(room,now)
      if(!room.players.size)continue
      for(const game of Object.values(room.games))game.tick(now)
      updateTravel(room,now)
      if(!room.enemy.hp&&now>=room.respawn){
        room.enemy=target(room.enemy.round+1)
        room.lastAttacker=null
        for(const p of room.players.values())p.contributed=false
      }
      if(room.enemy.awake&&room.enemy.nextAttack<=(now-room.created)/1000){
        if(room.mode==='world')broadcast(room,{type:'pulse',round:room.enemy.round})
        // Skip missed pulses on machine wake instead of delivering a burst.
        room.enemy.nextAttack+=8*(1+Math.floor(((now-room.created)/1000-room.enemy.nextAttack)/8))
      }
      if(room.players.size)broadcast(room,snapshot(room,now))
    }
  }
  return {connect,tick,has:code=>rooms.has(code)}
}
