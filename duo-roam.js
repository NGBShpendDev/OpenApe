import * as T from 'three'
import {spells} from './magic.js'
import {footfall} from './gait.js'
const reduced=()=>document.body.classList.contains('reduced')

const {hypot,atan2,sin,cos,exp,round,max,min}=Math
const tells={hunter:'Fang strike',caster:'Hex bloom',breaker:'Groundbreaker'}

// Keep the original encounter's model, rig, ground shadow and lock-on marker.
// The terrain can tilt considerably across a wide strike. Drape the warning
// on its surface once per cast, sharing neither mutable geometry nor uniforms.
function warn(actor,cast,floor,remaining){
 const {ring}=actor.e
 if(actor.tellAt!==cast.at){
   actor.tellAt=cast.at
   if(!actor.rim){
     actor.rim=ring.geometry.clone()
     ring.geometry=actor.rim
     actor.flat=actor.rim.attributes.position.array.slice()
   }
   const p=actor.rim.attributes.position
   for(let i=0;i<p.count;i++){
     const x=actor.flat[3*i]*cast.r,z=-actor.flat[3*i+1]*cast.r
     p.setXYZ(i,x,-z,max(.02,floor(cast.x+x,cast.z+z))+.12)
   }
   p.needsUpdate=true
   actor.rim.computeBoundingSphere()
   ring.position.set(cast.x,0,cast.z)
   ring.material.color.setHex(cast.kind==='caster'?0xff76df:0xff883f)
 }
 ring.material.opacity=reduced()? .9:.75+.23*cos(remaining*21)
 ring.visible=true
}

export async function createRoam({room,p,enemies,fx,floor,hit,hud,peer,combat,injure}){
 const actors=new Map(),near=new Set()
 function hide(a){
   const {e}=a
   e.dead=Infinity
   e.wind=0;e.chasing=false
   e.o.visible=e.ring.visible=false
   a.state=null
 }
 for(const e of enemies){
   if(!e.roam||e.ferry||e.shared||e.dungeon||e.instance)continue
   const key=round(e.x)+','+round(e.z)
   const a={e,state:null,flinch:0,impact:0,fall:0}
   e.shared=true
   e.duoAttack=spell=>{
     if(!a.state?.hp||room.world?.mode!=='world'||!room.online)return false
     return room.send({type:'roam',key,round:a.state.round,spell})
   }
   hide(a)
   actors.set(key,a)
 }
 function snapshot(rows){
   for(const a of near)a.seen=false
   for(const m of rows){
     const a=actors.get(m.key)
     if(!a)continue
     const {e}=a
     const first=!a.state||m.round!==a.state.round
     if(first){
       e.pos.set(m.x,floor(m.x,m.z),m.z)
       e.o.rotation.y=m.yaw
       a.flinch=a.impact=a.fall=0
     }else if(a.state.hp&&!m.hp)a.fall=1.26
     a.state=m;a.seen=true
     e.hp=m.hp;e.max=m.max
     e.dead=m.hp?0:Infinity
     e.chasing=m.target!=null&&!!m.hp
     e.phase=1
     near.add(a)
   }
   for(const a of near)if(!a.seen){
     hide(a)
     near.delete(a)
   }
 }
 function receive(data){
   if(data.type==='offline')return snapshot([])
   if(data.type==='world')return snapshot(data.mode==='world'?data.roam||[]:[])
   if(data.type!=='roam'||room.world?.mode!=='world')return
   const a=actors.get(data.key)
   if(!a)return
   const {e}=a
   if(data.event==='kill'){
     if(data.winners.includes(room.id))hud.toast(e.name+' defeated · +1 clubhouse win')
     if(e.o.visible)fx.emit(e.pos,0xffd892,2.4,18)
   }else if(data.event==='strike'){
     if(data.victims.includes(room.id))injure(data.harm,e.name)
     if(!e.o.visible)return
     a.impact=.44
     const at=new T.Vector3(data.x,max(.05,floor(data.x,data.z))+.1,data.z)
     if(!reduced()&&at.distanceTo(e.pos)>4){
       const origin=e.pos.clone();origin.y+=e.h*.72
       combat.lightning(origin,at,0xff76df)
     }
     fx.emit(at,0xff8c41,2.15,15)
   }else if(data.event==='hit'&&e.o.visible){
     const own=data.id===room.id
     a.flinch=data.interrupt?.5:.16
     if(!own&&peer.root.visible&&!reduced()){
       const at=e.pos.clone();at.y+=e.h*.58
       const from=peer.tip.getWorldPosition(new T.Vector3())
       if(from.distanceTo(at)<40)combat.lightning(from,at,spells[data.spell]?.color??0x65e5ff)
     }
     const label=data.interrupt?'Interrupted  ':data.chain?'Twin strike  ':''
     hit(e.pos,label+'−'+data.damage,data.chain?'#ffde86':own?'#c7ffe6':'#86dbff',e.h+(own?.18:.8))
   }
 }
 function update(dt){
   const t=room.time,u=1-exp(-16*dt)
   for(const a of near){
     const {state:m,e}=a
     const d=hypot(m.x-p.x,m.z-p.z)
     a.impact-=dt;a.flinch-=dt;a.fall-=dt
     e.o.visible=d<56&&!!(m.hp||a.fall>0)
     e.ring.visible=false
     if(!e.o.visible)continue
     const dx=m.x-e.pos.x,dz=m.z-e.pos.z
     const pace=min(2.1,hypot(dx,dz)*7)
     const {x,z}=e.pos
     e.pos.x+=dx*u;e.pos.z+=dz*u
     e.pos.y=floor(e.pos.x,e.pos.z)
     const angle=m.yaw-e.o.rotation.y
     e.o.rotation.y+=atan2(sin(angle),cos(angle))*u
     const remaining=m.cast?max(0,m.cast.at-t):0
     e.wind=remaining
     if(remaining>0){
       e.duration=m.cast.duration
       e.telegraph=tells[m.cast.kind]+' · Dodge'
       warn(a,m.cast,floor,remaining)
     }
     const action=!m.hp?'death':a.impact>0?'attack':remaining?'special':
       a.flinch>0?'hit':pace>.12?'walk':'idle'
     e.o.enrage?.(e.hp/e.max)
     e.o.animate(action,dt,action==='walk'?footfall(e,x,z,dt):action==='death'?1.25:1)
   }
 }
 if(room.world)receive(room.world)
 return {update,receive}
}
