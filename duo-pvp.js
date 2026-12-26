import * as T from 'three'
import {spells} from './magic.js'
import {preferences} from './ui.js'

const messages={
  expired:'Challenge expired',cancelled:'Challenge cancelled',declined:'Challenge declined',
  unavailable:'Both players must be on foot and ready.',disconnect:'Connection lost · Duel cancelled',
  ring:'Ring out',time:'Time limit',yield:'Yielded',knockout:'Knockout',draw:'Draw'
}
const courtX=1950
const set=(node,text)=>{if(node.textContent!==text)node.textContent=text}

export async function createPvp({room,scene,load,p,fx,enemies,combat,hit,hud,peer,teleport,controls,duelState}){
 const court=await load('tidecourt/court')
 court.getObjectByName('Sentinel')?.removeFromParent()
 court.position.set(courtX,1.6,0)
 court.visible=false
 court.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 // Match the ring embedded in the existing Tidecourt deck.
 const boundary=new T.Mesh(new T.RingGeometry(7.99,8.18,96),new T.MeshBasicMaterial({
   color:0xffca71,transparent:true,opacity:.86,depthWrite:false,toneMapped:false}))
 boundary.rotation.x=-Math.PI/2
 boundary.position.y=.056
 court.add(boundary)
 scene.add(court)
 const overlay=document.getElementById('overlay')
 const board=document.createElement('section'),prompt=document.createElement('section')
 board.id='pvpBoard';board.hidden=true
 prompt.id='pvpPrompt';prompt.hidden=true
 prompt.setAttribute('aria-live','polite')
 const side='<div class="pvpSide"><div><b></b><span></span></div><progress max="100"></progress><small></small></div>'
 board.innerHTML=side+'<div class="pvpTime"><small></small><strong></strong></div>'+side+
   '<div id="pvpCue" role="status"></div><button id="pvpYield">Yield</button>'
 overlay.append(board,prompt)
 const sides=board.querySelectorAll('.pvpSide')
 const clock=board.querySelector('.pvpTime strong'),roundLabel=board.querySelector('.pvpTime small')
 const cue=board.querySelector('#pvpCue')
 let match=null,home=null,promptMode='',lastRound=0,closing=0,flashUntil=0,fightCueUntil=0
 const other=1-room.id
 const send=(action,fields)=>room.send({type:'pvp',action,id:match?.id,...fields})
 function close(){
   prompt.hidden=true
   promptMode=''
   prompt.replaceChildren()
 }
 function card(mode,label,title,body,actions){
   if(promptMode===mode)return
   promptMode=mode
   prompt.hidden=false
   prompt.innerHTML='<small></small><h2></h2><p></p><div></div>'
   prompt.querySelector('small').textContent=label
   prompt.querySelector('h2').textContent=title
   prompt.querySelector('p').textContent=body
   for(const [id,text,act] of actions){
     const b=document.createElement('button')
     b.id='pvp'+id;b.textContent=text
     b.onclick=()=>{close();act?.()}
     prompt.querySelector('div').append(b)
   }
 }
 function open(){
   if(match||room.world?.mode!=='world')return hud.toast('Finish the current activity first.')
   if(!room.online||!room.peer?.online)return hud.toast('Invite a friend to start a duel.')
   if(controls().ride>=0||room.peer.ride>=0||p.x>1800||room.peer.x>1800)return hud.toast('Meet on foot in the open world.')
   card('offer','Tidecourt · First to two','Challenge '+room.peer.name+'?',
     'Both players start each round with 100 health. Stay inside the gold ring. No gear or XP at stake.',
     [['Challenge','Send challenge',()=>send('challenge')],['Cancel','Back']])
 }
 function offer(){
   if(match.from===room.id)card('waiting','Tidecourt · Challenge sent','Waiting for '+room.peer.name,
     'Your friend can accept or decline within 20 seconds.',[['Cancel','Cancel request',()=>send('decline')]])
   else card('invited','Tidecourt · First to two',room.peer.name+' invites you to duel',
     'Enter a private arena with equal health. Return here afterward with your gear and resources.',
     [['Accept','Accept duel',()=>send('accept')],['Decline','Decline',()=>send('decline')]])
 }
 board.querySelector('#pvpYield').onclick=()=>card('yield','Tidecourt · Match in progress','Yield the duel?',
   'Your opponent will win. Both players return to the world.',[['Stay','Keep fighting'],['Concede','Yield match',()=>send('yield')]])
 const proxy={id:'pvp',name:'Challenger',o:peer.root,pos:new T.Vector3(),h:2.1,shared:true,
   x:courtX,z:0,max:100,hp:100,dead:Infinity,phase:1,wind:0,
   duoAttack(spell){
     if(match?.stage!=='fight'||spell===8)return false
     return send('attack',{spell,round:match.round})
   }}
 enemies.push(proxy)
 function round(){
   close()
   if(!home){
     const {yaw}=controls()
     home={x:p.x,z:p.z,yaw}
     duelState('start')
     court.visible=true;board.hidden=false;overlay.classList.add('pvpActive')
   }
   lastRound=match.round
   teleport(courtX,room.id?-4.5:4.5,room.id?Math.PI:0)
   duelState('round')
   fx.emit(p,0xffdb85,1.2,12)
 }
 function finish(data){
   closing=data.id
   close()
   match=null
   proxy.dead=Infinity
   if(!home){
     if(messages[data.reason])hud.toast(messages[data.reason])
     return
   }
   court.visible=false;board.hidden=true;overlay.classList.remove('pvpActive')
   teleport(home.x,home.z,home.yaw)
   duelState('end')
   home=null
   lastRound=0
   if(data.winner==null)return hud.toast(messages[data.reason]||'Duel ended')
   const victory=data.winner===room.id
   if(victory)fx.emit(p,0xffce77,2.1,20)
   flashUntil=room.time+7
   card('result','Tidecourt · '+messages[data.reason],victory?'Victory':'Defeat',
     'Final score · '+data.score[room.id]+' – '+data.score[other]+'     Your resources are restored.',
     [['Rematch','Offer rematch',open],['Done','Done']])
 }
 function refresh(data){
   const m=data.pvp
   if(!m){
     if(match)finish({id:match.id,reason:'disconnect'})
     if(promptMode==='offer'&&(!room.peer?.online||data.mode!=='world'))close()
     return
   }
   if(m.id===closing)return
   match=m
   if(m.stage==='invite'){
     if(room.peer?.online)offer()
     return
   }
   if(m.round!==lastRound)round()
   if(board.dataset.stage!==m.stage){
     board.dataset.stage=m.stage
     if(m.stage==='fight'){
       fightCueUntil=room.time+.85
       if(!preferences.motion)fx.seal(new T.Vector3(courtX,1.66,0),0xffcf72,3.5)
     }
   }
   proxy.dead=m.stage==='fight'?0:Infinity
   proxy.hp=m.hp[other]
   for(const i of [0,1]){
     const id=i?other:room.id,side=sides[i],hp=m.hp[id]
     const name=i?room.peer?.name||'Rival':'You'
     if(i)proxy.name=name
     set(side.querySelector('b'),name)
     set(side.querySelector('span'),hp+' HP')
     const bar=side.querySelector('progress')
     if(bar.value!==hp)bar.value=hp
     set(side.querySelector('small'),'◆'.repeat(m.score[id])+'◇'.repeat(2-m.score[id]))
   }
   set(roundLabel,'Round '+m.round)
 }
 function receive(data){
   if(data.type==='world')return refresh(data)
   if(data.type==='offline'){
     if(match)finish({id:match.id,reason:'disconnect'})
     else close()
     return
   }
   if(data.type!=='pvp')return
   if(data.action==='notice'){
     if(data.to===room.id)hud.toast(data.text)
     return
   }
   if(data.id!==match?.id)return
   if(data.action==='end')return finish(data)
   if(data.action!=='hit'||data.round!==match.round)return
   const received=data.from!==room.id,at=received?p:proxy.pos
   const color=data.amount?(received?'#ff9784':'#ffda87'):'#86ffe8'
   hit(at,data.amount?(data.burst?'Detonate · ':'')+'−'+data.amount:'Evaded',color,2.5)
   if(!preferences.motion&&received&&peer.root.visible){
     const endpoint=at.clone()
     endpoint.y+=1.25
     combat.lightning(peer.tip.getWorldPosition(new T.Vector3()),endpoint,spells[data.spell]?.color||0xffb455)
   }
   if(data.amount)fx.emit(at,color,1.4,11)
 }
 function update(){
   if(promptMode==='result'&&room.time>flashUntil)close()
   if(!home)return
   const {stage,until,out,last}=match
   const time=room.time
   const left=Math.max(0,Math.ceil(until-time))
   set(clock,String(stage==='countdown'?Math.min(3,left):left))
   const dx=p.x-courtX,d=Math.hypot(dx,p.z)
   if(stage==='countdown'){
     p.x=courtX;p.z=room.id?-4.5:4.5
   }else if(d>10.25){
     p.x=courtX+dx*10.25/d;p.z*=10.25/d
   }
   proxy.pos.copy(peer.root.position)
   proxy.x=proxy.pos.x;proxy.z=proxy.pos.z
   const edge=out[room.id]
   boundary.material.color.setHex(edge?0xff5040:0xffca71)
   cue.classList.toggle('outside',!!edge&&stage==='fight')
   if(stage==='countdown')set(cue,left?'Face your rival   ·   T lock on   ·   F dodge':'Waiting for both fighters…')
   else if(stage==='break'){
     const outcome=last.winner==null?'Draw':last.winner===room.id?'Round won':'Round lost'
     set(cue,outcome+'   ·   '+messages[last.reason])
   }else if(edge)set(cue,'Return to the ring · '+Math.max(0,edge-time).toFixed(1)+'s')
   else set(cue,time<fightCueUntil?'Fight!':'First to two   ·   1 then 2 to detonate   ·   F dodge')
 }
 return {receive,update,open}
}
