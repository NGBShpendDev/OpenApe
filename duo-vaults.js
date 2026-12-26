import * as T from 'three'
import {vaults,layout,depthIndex} from './depths.js'
import {dialog,preferences} from './ui.js'
import {sound} from './foley.js'

const $=id=>document.getElementById(id)
const point=(...args)=>new T.Vector3(...args)
const combatNames=['Forge surge','Shattering note','Thorn bloom','Starfall']
const tint=d=>'#'+d.hue.toString(16).padStart(6,'0')
const button=(id,label)=>'<button id="'+id+'">'+label+'</button>'

// All three guard rigs already exist in each chamber. Temporarily hand these
// actors to the room and drive the same shrine, gate and relic presentation
// as the solo story. The server decides which sentinels and seals have fallen.
export async function createVaults({room,scene,fx,floor,p,save,enemies,combat,hit,hud,peer,teleport,injure,controls}){
 let state,run,actors,returnTo,restore,confirm=false,lastPanel='',promptTime=0
 const panel=document.createElement('section')
 panel.id='duoVault'
 panel.hidden=true
 panel.setAttribute('aria-label','Co-op vault')
 const hazards=[]
 const ring=new T.RingGeometry(.93,1,64)
 const disk=new T.CircleGeometry(1,48)
 for(let i=0;i<2;i++){
   const group=new T.Group()
   for(const [geometry,color,opacity] of [[disk,0xe9592d,.18],[ring,0xffb062,.9],[ring,0xffdfb0,.96]]){
     const mat=new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,toneMapped:false})
     const mesh=new T.Mesh(geometry,mat)
     mesh.rotation.x=-Math.PI/2
     group.add(mesh)
   }
   group.visible=false
   scene.add(group);hazards.push(group)
 }
 function send(action,extra={}){
   return room.send({type:'vaults',action,run:state?.run,...extra})
 }
 function open(){
   if(state){
     if(run&&state.phase==='active')confirm=!confirm
     present()
     return
   }
   if(!room.online||!room.peer?.online||room.peer.seq<0)return hud.toast('Wait for both players to arrive')
   if(room.world?.mode!=='world')return hud.toast('Finish the current activity first')
   if(controls().ride>=0||room.peer.ride>=0||depthIndex(p.x)>=0||depthIndex(room.peer.x)>=0)return hud.toast('Both riders must be on foot in the open world')
   if(controls().muted)return
   const cards=vaults.map((d,i)=>'<button data-vault="'+i+'" style="--tone:'+tint(d)+'"><span>'+d.village+'</span><strong>'+d.name+'</strong><small>'+d.warden+'</small><small>'+d.relic+' · '+d.gift+'</small></button>').join('')
   const box=dialog('Choose a vault','<div id="duoVaultList"><p>Invite your friend. Each of you lights one shrine. Defeat the warden together to share a blessing for this session.</p><div>'+cards+'</div></div>',null,'Two players · Expedition')
   for(const b of box.querySelectorAll('[data-vault]'))b.onclick=()=>{
     if(send('invite',{index:Number(b.dataset.vault)}))promptTime=room.time+3
     box.close()
   }
 }
 function present(){
   const holder=$('duoHud')
   if(!holder)return
   if(!panel.isConnected)holder.append(panel)
   panel.hidden=!state
   if(!state){lastPanel='';return}
   const {index,phase,sender,lit,guards,bearers}=state,d=vaults[index]
   const offering=phase==='offer'
   const key=[state.run,phase,!!state.pausedUntil,confirm,lit,...(guards||[]).map(g=>g.hp>0)].join('-')
   if(key!==lastPanel){
     panel.style.setProperty('--tone',tint(d))
     let label,copy,actions
     if(offering){
       const host=sender===room.id
       label=host?'Waiting for your friend':'Expedition invite'
       copy='One shrine each. Both players travel on acceptance.'
       actions=(host?'':button('vaultAccept','Enter together'))+button('vaultDecline',host?'Cancel':'Decline')
     }else if(phase==='won'){
       label=d.relic+' · +1 win'
       copy=d.gift+' for both players this session.'
       actions=button('vaultReturn','Return together')
     }else if(confirm){
       label='Leave this vault?'
       copy='Both players will return. This attempt will end.'
       actions=button('vaultConfirm','Leave together')+button('vaultStay','Stay')
     }else{
       if(state.pausedUntil){
         label='Waiting for your ally'
         copy='The vault is held while your friend reconnects.'
       }else{
         label=d.wing.map((name,i)=>(lit&(1<<i)?'✓ ':'◇ ')+name).join('  ·  ')
         if(lit===3)copy=guards[2].hp?'Through the central gate · Defeat '+d.warden.split(',')[0]:'E at the far altar · Claim '+d.relic
         else{
           const j=lit===1?1:lit===2?0:room.id
           const route=(j?'Right':'Left')+' aisle · '+d.branches[j]*12+' m from entrance'
           copy=bearers.includes(room.id)?'Help your friend light '+d.wing[j]+' · '+route:route+' · '+(guards[j].hp?'Defeat the sentinel':'Press E at the shrine')
         }
       }
       actions=button('vaultAbandon','Retreat')
     }
     panel.innerHTML='<strong>'+d.name+'</strong><span>'+label+'</span><small>'+copy+'</small><small id="vaultTimer"></small><div>'+actions+'</div>'
     lastPanel=key
   }
   const end=offering?state.expires:state.pausedUntil
   const timer=$('vaultTimer')
   const time=end?Math.max(0,Math.ceil(end-room.time))+'s remaining':''
   if(timer.textContent!==time)timer.textContent=time
 }
 panel.addEventListener('click',event=>{
   switch(event.target.id){
     case 'vaultAccept':send('accept');break
     case 'vaultReturn':case 'vaultDecline':case 'vaultConfirm':send('exit');break
     case 'vaultAbandon':confirm=true;present();break
     case 'vaultStay':confirm=false;present();break
   }
 })
 function action(s){
   if(!run){
     if(s.kind!=='vaultDoor')return false
     open();return true
   }
   if(s.kind==='vaultExit'){
     if(state.phase==='won')send('exit')
     else{confirm=true;present()}
   }else if(s.kind==='shrine'){
     if(state.lit&(1<<s.index))hud.toast('This shrine is awake')
     else if(state.bearers.includes(room.id))hud.toast('Your friend must light this shrine')
     else if(state.guards[s.index].hp)hud.toast('Defeat the sentinel first')
     else send('light',{guard:s.index})
   }else if(s.kind==='treasure'){
     if(state.phase==='won')hud.toast('Both players received the blessing')
     else if(state.guards[2].hp)hud.toast('Defeat the warden first')
     else send('claim')
   }else hud.toast('Explore the side stories in solo play')
   return true
 }
 function arrive(){
   const {index}=state
   const {cx}=layout(index)
   teleport(cx+(room.id?1.25:-1.25),-1,0)
 }
 function begin(){
   const {index}=state
   run=state.run
   const existing=save.depths[index]
   restore={lit:existing.lit,fallen:existing.fallen,taken:existing.taken}
   returnTo=depthIndex(p.x)<0?[p.x,p.z,controls().yaw]:[room.id?1.5:-1.5,12,0]
   actors=[0,1,2].map(j=>{
     const e=enemies.find(o=>o.dungeon&&o.vault===index&&o.guard===j&&o.hall==null)
     const actor={e,hit:0,attack:0,fall:0}
     e.pos.set(e.x,floor(e.x,e.z),e.z)
     e.o.rotation.y=j===0?Math.PI/2:j===1?-Math.PI/2:0
     e.shared=true
     e.duoAttack=spell=>state.phase==='active'&&!state.pausedUntil&&send('attack',{guard:j,spell})
     return actor
   })
   arrive()
   sound('gate')
   hud.reveal(vaults[index].name)
 }
 function finish(){
   const {index}=state
   if(state.phase!=='won')Object.assign(save.depths[index],restore)
   for(const {e} of actors){
     delete e.shared;delete e.duoAttack
     e.chasing=e.o.visible=false
     e.wind=0;e.telegraph=''
     e.dead=save.depths[index].fallen&(1<<e.guard)?Infinity:0
     e.deathAge=2;e.hp=e.dead?0:e.max
   }
   for(const h of hazards)h.visible=false
   actors=null;run=null
   teleport(...returnTo)
 }
 function sync(next){
   if(run&&next?.run!==run)finish()
   state=next
   if(!state){confirm=false;present();return}
   promptTime=0
   if($('duoVaultList')&&$('system').open)$('system').close()
   if(state.phase!=='offer'){
     if(!run)begin()
     const {index,lit,guards,phase}=state
     const record=save.depths[index]
     record.lit=lit
     record.taken=phase==='won'
     record.fallen=0
     for(const [j,g] of guards.entries()){
       const a=actors[j],{e}=a
       if(g.hp===0){
         if(!e.dead)a.fall=1.3
         record.fallen|=1<<j
       }
       e.hp=g.hp;e.max=g.max
       e.dead=e.hp?0:Infinity
     }
   }
   present()
 }
 function receive(data){
   if(data.type==='world')return sync(data.vaults)
   if(data.type!=='vaults'||data.run!==state?.run)return
   const d=vaults[state.index]
   if(data.event==='end'){
     const reason={left:'Your friend left the expedition',declined:'Expedition cancelled',expired:'Vault invitation expired',unready:'Both players need to be on foot',retreat:'Returned from the vault',cleared:'Expedition complete'}
     hud.toast(reason[data.reason]||'Expedition ended')
     sync(null)
     return
   }
   if(!run)return
   if(data.event==='light'){
     const [x,z]=layout(state.index).shrines[data.guard]
     fx.emit(point(x,floor(x,z)+2,z),d.hue,2.4,14)
     sound(data.lit===3?'gate':'relic')
     hud.reveal(data.lit===3?'The inner gate rises':d.wing[data.guard]+' is awake')
   }else if(data.event==='claim'){
     hud.reveal(d.relic)
     sound('relic')
     fx.emit(p,d.hue,3,28)
     // A return may arrive before the next world packet.
     state.phase='won'
     save.depths[state.index].taken=true
     present()
   }else if(data.event==='hit'){
     const a=actors[data.guard],{e}=a
     a.hit=.18
     const top=e.pos.clone();top.y+=e.h*.58
     if(data.id!==room.id&&peer.root.visible&&!preferences.motion)combat.lightning(peer.tip.getWorldPosition(point()),top,d.hue)
     fx.emit(top,d.hue,data.hp?1.4:2.8,data.hp?9:21)
     hit(e.pos,(data.chain?'Twin strike  ':'')+'−'+data.amount,data.chain?'#ffdb7d':'#aaffdc',e.h*.85)
     if(!data.hp)hud.toast(data.guard===2?'The relic is unguarded':d.wing[data.guard]+' · Press E at the shrine')
   }else if(data.event==='strike'){
     actors[data.guard].attack=.4
     let caught=false
     for(const [x,z] of data.circles){
       const at=point(x,floor(x,z)+.14,z)
       fx.seal(at,d.hue,data.radius)
       fx.emit(at,d.hue,2.3,15)
       if(Math.hypot(x-p.x,z-p.z)<=data.radius)caught=true
     }
     if(caught)injure(data.power,combatNames[state.index])
   }
 }
 function update(dt){
   if(promptTime&&room.time>=promptTime){promptTime=0;hud.toast('Both players need to be ready on foot')}
   if(!run)return
   // Local defeat normally returns to Lantern Mire. While this run is still
   // live, respawn at its entrance and keep the party's objective progress.
   if(depthIndex(p.x)!==state.index)arrive()
   let n=0
   for(const [j,a] of actors.entries()){
     const {e}=a
     const shock=state.guards[j].shock
     const active=room.online&&!state.pausedUntil&&(j<2||state.lit===3)
     e.o.visible=!e.dead||a.fall>0
     if(!e.o.visible)continue
     e.chasing=active&&!e.dead&&e.pos.distanceTo(p)<25
     e.wind=active&&shock?Math.max(0,shock.at-room.time):0
     e.duration=shock?.duration||1
     e.telegraph=combatNames[state.index]+' · F to dodge'
     if(e.wind)for(const [x,z] of shock.circles){
       const h=hazards[n++]
       h.visible=true
       h.position.set(x,floor(x,z)+.12,z)
       h.scale.setScalar(shock.radius)
       h.children[2].scale.setScalar(Math.max(.04,1-e.wind/e.duration))
     }
     e.o.enrage?.(e.hp/e.max)
     e.o.animate(e.dead?'death':a.attack>0?'attack':e.wind?'special':a.hit>0?'hit':'idle',dt)
     a.hit-=dt;a.attack-=dt;a.fall-=dt
   }
   while(n<hazards.length)hazards[n++].visible=false
 }
 if(room.world)sync(room.world.vaults)
 return {update,receive,open,action}
}
