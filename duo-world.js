import * as T from 'three'
import {createMonster} from './monsters.js'
import {createPvp} from './duo-pvp.js'
import {createVaults} from './duo-vaults.js'
import {createRoam} from './duo-roam.js'
import {createStand} from './duo-stand.js'
import {createPeer} from './duo-peer.js'
import {spells} from './magic.js'
import {preferences} from './ui.js'

// The guardian participates in normal aiming, hit delivery and animation.
// Only the room may resolve its health, synchronized pulse or victory.
export async function createDuoWorld(ctx){
 const {room,scene,camera,load,fx,floor,p,enemies,combat,hit,hud,pulse}=ctx
 const [peer,o]=await Promise.all([
   createPeer({scene,load,camera,fx,floor,player:p}),
   createMonster('iceshard',4.1,load)
 ])
 ctx.peer=peer
 const roam=await createRoam(ctx),vaults=await createVaults(ctx),pvp=await createPvp(ctx),stand=await createStand(ctx)
 room.activities={vaults,pvp,stand}
 const modules=[roam,vaults,pvp,stand]
 const x=0,z=2
 o.position.set(x,floor(x,z),z)
 o.name='Bellguard'
 const target={id:'bellguard',shared:true,o,name:'The Bellguard',x,z,h:4.1,pos:o.position,
   dead:Infinity,hp:240,max:240,wind:0,duration:2,telegraph:'Bell shock · F to dodge',phase:1}
 enemies.push(target)
 scene.add(o)
 o.visible=false
 const center=o.position.clone().add(new T.Vector3(0,2.35,0))
 const ring=(color,inner=.93)=>{
   const a=new T.Mesh(new T.RingGeometry(inner,1,96),new T.MeshBasicMaterial({
     color,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}))
   a.rotation.x=-Math.PI/2
   a.visible=false
   scene.add(a)
   return a
 }
 const rune=ring(0x85ffe7),wave=ring(0xff9951,.98),marker=ring(0x75fff0)
 rune.position.copy(o.position);rune.position.y+=.12
 wave.position.copy(rune.position);wave.position.y+=.1
 const rally=document.createElement('div')
 rally.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);color:#aaffef;background:#061614ea;border:1px solid #79fbd8aa;padding:6px 10px;font:600 12px Inter;white-space:nowrap'
 rally.hidden=true
 document.getElementById('overlay').append(rally)
 const projected=new T.Vector3(),view=new T.Vector3()
 let waveStart=-2,flinch=0,impact=0,fall=0,markedUntil=0,round=0
 function snapshot(data){
   const a=room.peer
   peer.receive(a?.online&&a.seq>=0?a:null,data.time)
   const e=data.enemy
   if(!e.hp&&!target.dead)fall=1.4
   if(round!==e.round){
     if(round&&p.distanceTo(center)<28)fx.emit(center,0x85ffe7,2,18)
     round=e.round;impact=flinch=fall=0
   }
   target.dead=e.hp&&data.mode==='world'?0:Infinity
   target.hp=e.hp;target.max=e.max
   target.chasing=e.awake&&p.distanceTo(center)<23
 }
 room.receive=data=>{
   for(const feature of modules)feature.receive(data)
   if(data.type==='offline')return peer.receive(null)
   if(data.type==='world')return snapshot(data)
   const own=data.id===room.id
   if(data.type==='ping'){
     const at=new T.Vector3(data.x,data.y,data.z)
     if(data.kind==='rally'){
       marker.position.copy(at);marker.position.y+=.18
       markedUntil=room.time+22
       hud.toast(own?'Rally point shared':(room.peer?.name||'Friend')+' called a rally')
     }else{
       if(own)waveStart=room.time
       else peer.wave()
       hit(at,own?'You waved':(room.peer?.name||'Friend')+' waved','#9affe7',2.7)
       if(!own)hud.toast((room.peer?.name||'Friend')+' waved to you')
     }
     fx.emit(at,0x83ffed,1.8,15)
   }
   if(data.type==='reward'&&own)hud.toast('Bellguard defeated · +1 clubhouse win',3600)
   if(data.type==='pulse'&&data.round===round){
     impact=.55
     if(p.distanceTo(center)<32){
       fx.emit(center,0xff9f4d,3,24)
       fx.seal(o.position,0xff963e,5)
       pulse(o.position)
     }
   }
   if(data.type!=='hit'||data.round!==round||p.distanceTo(center)>56)return
   flinch=.19
   const tint=data.chain?0xffdf76:own?0xafffe9:0x74cfff
   if(!own&&peer.root.visible){
     const from=peer.tip.getWorldPosition(new T.Vector3())
     if(!preferences.motion)combat.lightning(from,center,spells[data.spell]?.color||tint)
     fx.emit(from,tint,.8,6)
   }
   hit(o.position,(data.chain?'Twin strike  ':'')+'−'+data.damage,data.chain?'#ffdb7d':own?'#aaffdc':'#90ceff',own?3:3.7)
   fx.emit(center,tint,data.hp?1.4:3,data.hp?10:28)
 }
 if(room.world)snapshot(room.world)
 function update(dt){
   peer.update(dt)
   for(const feature of modules)feature.update(dt)
   const time=room.time,e=room.world?.enemy
   marker.visible=time<markedUntil&&room.world?.mode==='world'
   rally.hidden=!marker.visible
   if(marker.visible){
     marker.scale.setScalar(1.3+.12*Math.sin(time*3))
     marker.material.opacity=.84
     projected.copy(marker.position);projected.y+=2.6
     view.copy(projected).applyMatrix4(camera.matrixWorldInverse)
     projected.project(camera)
     const behind=view.z>0
     const u=behind?(view.x<0?-1:1):projected.x
     rally.style.left=T.MathUtils.clamp(50+u*50,13,87)+'%'
     rally.style.top=T.MathUtils.clamp(behind?57:50-projected.y*50,25,76)+'%'
     rally.textContent=(u<-.8?'◀ ':'')+'⚑ Rally · '+Math.round(p.distanceTo(marker.position))+' m'+(u>.8?' ▶':'')
   }
   const distance=p.distanceTo(o.position)
   o.visible=!!e&&room.world.mode==='world'&&distance<58&&(!target.dead||fall>0)
   rune.visible=wave.visible=false
   if(!o.visible)return
   const left=e.nextAttack-time
   const winding=e.awake&&left>0&&left<=target.duration
   target.wind=winding?left:0
   o.enrage(target.hp/target.max)
   o.animate(target.dead?'death':impact>.22?'attack':winding?'special':flinch>0?'hit':'idle',dt)
   flinch-=dt;impact-=dt;fall-=dt
   if(target.dead)return
   rune.visible=true
   rune.material.color.setHex(winding?0xff7329:0x87fbea)
   rune.material.opacity=.66+.2*Math.sin(time*(winding?18:3))
   rune.scale.setScalar(winding?1.8+left:1.85)
   wave.visible=winding||impact>0
   if(wave.visible){
     wave.scale.setScalar(winding?13*(1-left/2):13)
     wave.material.opacity=winding?.85:impact*1.75
   }
 }
 return {update,vaultAction:vaults.action,greeting:()=>Math.sin(Math.PI*T.MathUtils.clamp(room.time-waveStart,0,1))}
}
