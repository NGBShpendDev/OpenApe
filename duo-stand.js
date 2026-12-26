import * as T from 'three'
import {dialog,preferences} from './ui.js'
import {sound} from './foley.js'
import {arena} from './drowned-ring.js'
import {createBoard} from './run-board.js'
import {createMonster} from './monsters.js'

const breeds=[['dreadling',1.7,'Dreadling'],['frostclaw',2,'Frostclaw'],['ashknight',2.6,'Ashknight'],['bogfiend',2.2,'Bogfiend'],['pyreking',4.1,'The Drowned Pyre King']]
const reach=2.7,waves=10
const point=(...a)=>new T.Vector3(...a)
const button=(id,label)=>'<button id="'+id+'">'+label+'</button>'
// Presents the room's last stand. The room decides every hit, death and toll.
export async function createStand({room,scene,load,fx,p,enemies,combat,hit,hud,peer,teleport,injure,controls}){
  let state=null,run=0,place=null,pool=null,bell=null,back,offset=0,confirm=false,lastPanel='',promptTime=0,swing=0,loading=null
  const actors=new Map(),board=createBoard('standBoard')
  const panel=document.createElement('section')
  panel.id='duoStand';panel.hidden=true;panel.setAttribute('aria-label','Last stand')
  const marks=[0,1].map(()=>{
    const group=new T.Group()
    for(const [g,color,opacity] of [[new T.CircleGeometry(1,48),0xe9592d,.2],[new T.RingGeometry(.93,1,64),0xffb062,.9],[new T.RingGeometry(.93,1,64),0xffdfb0,.96]]){
      const m=new T.Mesh(g,new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;group.add(m)
    }
    group.visible=false;scene.add(group);return group
  })
  const send=(action,extra={})=>room.send({type:'stand',action,run:state?.run,...extra})
  const clock=()=>state.pausedUntil||!room.online?state.clock:Math.max(state.clock,Math.min(state.clock+1,room.time+offset))
  // Build the arena when an invitation appears, so accepting feels immediate.
  function prepare(){
    return loading??=(async()=>{
      place=await arena(load);scene.add(place.root)
      const kit=await load('world/drowned-ring')
      // The bell to defend reuses one of the arena's hanging bells.
      const source=kit.getObjectByName('Gold').geometry,at=source.attributes.position,keep=[],index=source.index
      const angle=Math.PI/12,cx=Math.cos(angle)*18.6,cz=-Math.sin(angle)*18.6
      for(let i=0;i<index.count;i+=3){
        const v=index.getX(i)
        if(at.getY(v)>5&&Math.hypot(at.getX(v)-cx,at.getZ(v)-cz)<1.4)keep.push(v,index.getX(i+1),index.getX(i+2))
      }
      const g=source.clone();g.setIndex(keep);g.translate(-cx,-8.45,-cz)
      const body=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.72}));body.castShadow=true
      bell=new T.Group();body.scale.setScalar(1.75);body.position.y=3.1;bell.add(body);bell.body=body
      const wood=new T.MeshStandardMaterial({color:0x4b3323,roughness:.85})
      for(const x of [-1.75,1.75]){const post=new T.Mesh(new T.CylinderGeometry(.13,.17,3.5,7),wood);post.position.set(x,1.75,0);post.castShadow=true;bell.add(post)}
      const beam=new T.Mesh(new T.BoxGeometry(4.1,.26,.3),wood);beam.position.y=3.45;beam.castShadow=true;bell.add(beam)
      bell.position.set(arena.x,1.6,arena.z);bell.visible=false;scene.add(bell)
      pool=await Promise.all([0,0,1,1,2,2,3,3,4].map(async kind=>{
        const [id,h,name]=breeds[kind],o=await createMonster(id,h,load)
        o.visible=false;scene.add(o)
        const e={id,name,kind,x:arena.x,z:arena.z,h,o,pos:o.position,hp:0,max:1,dead:Infinity,wind:0,duration:1.35,telegraph:'Tolling mark · F to dodge',phase:1,shared:true,boss:0,seal:0,fall:0,flinch:0,strike:0}
        enemies.push(e);return e
      }))
    })().catch(e=>{loading=null;throw e})
  }
  function open(){
    if(state){if(state.phase==='active')confirm=!confirm;return present()}
    if(!room.online||!room.peer?.online||room.peer.seq<0)return hud.toast('Wait for both players to arrive')
    if(room.world?.mode!=='world')return hud.toast('Finish the current activity first')
    if(controls().ride>=0||room.peer.ride>=0||p.x>1800||room.peer.x>1800)return hud.toast('Both riders must be on foot in the open world')
    if(controls().muted)return
    const box=dialog('The Last Bell','<p>Stand back to back on the Drowned Ring. Foes march on the bell from every side. Strike to shove them back, share a target for Twin strikes and hold for ten waves.</p><div class="pauseList"><button id="standInvite">Invite '+'<span></span></button></div>',null,'Clubhouse')
    box.querySelector('#standInvite span').textContent=room.peer.name
    box.querySelector('#standInvite').onclick=()=>{if(send('invite'))promptTime=room.time+3;box.close()}
  }
  function present(){
    const holder=document.getElementById('duoHud')
    if(!holder)return
    if(!panel.isConnected)holder.append(panel)
    panel.hidden=!state
    if(!state){lastPanel='';return}
    const {phase,sender}=state,key=[state.run,phase,!!state.pausedUntil,confirm].join('-')
    if(key!==lastPanel){
      lastPanel=key
      let label,copy='',actions
      if(phase==='offer'){
        const host=sender===room.id
        label=host?'Waiting for your friend':'Last stand invite';copy='Hold the bell for ten waves together.'
        actions=(host?'':button('standAccept','Stand together'))+button('standLeave',host?'Cancel':'Decline')
      }else if(phase==='won'){label='The bell still rings · +1 win';copy='All ten waves held.';actions=button('standLeave','Return together')}
      else if(phase==='lost'){label='The bell has fallen';copy='You held until wave '+state.wave+'.';actions=button('standLeave','Return together')}
      else if(confirm){label='Leave the bell?';copy='Both players will return.';actions=button('standLeave','Leave together')+button('standStay','Stay')}
      else{label=state.pausedUntil?'Waiting for your ally':'Keep foes off the bell';copy=state.pausedUntil?'The stand is held while your friend reconnects.':'';actions=button('standRetreat','Retreat')}
      panel.innerHTML='<strong>The Last Bell</strong><span>'+label+'</span><small>'+copy+'</small><small class="standTimer"></small><div>'+actions+'</div>'
    }
    const end=phase==='offer'?state.expires:state.pausedUntil,text=end?Math.max(0,Math.ceil(end-room.time))+'s remaining':''
    const timer=panel.querySelector('.standTimer');if(timer.textContent!==text)timer.textContent=text
  }
  panel.addEventListener('click',({target})=>{
    if(target.id==='standAccept')send('accept')
    if(target.id==='standLeave')send('exit')
    if(target.id==='standRetreat'){confirm=true;present()}
    if(target.id==='standStay'){confirm=false;present()}
  })
  const arrive=()=>teleport(arena.x+(room.id?2.2:-2.2),arena.z+5.5,0)
  function begin(){
    run=state.run
    back=p.x<1800?[p.x,p.z,controls().yaw]:[room.id?1.5:-1.5,12,0]
    place.show(true);bell.visible=true;document.body.classList.add('onRun')
    arrive();sound('gate');hud.reveal('The Last Bell')
  }
  function finish(){
    for(const e of pool){e.hp=0;e.dead=Infinity;e.fall=0;e.o.visible=e.chasing=false}
    actors.clear();for(const m of marks)m.visible=false
    place.show(false);bell.visible=false;board.hide();document.body.classList.remove('onRun')
    run=0;confirm=false;teleport(...back)
  }
  function sync(next,time){
    if(run&&next?.run!==run)finish()
    state=next
    if(!state){confirm=false;return present()}
    promptTime=0
    if(!pool)prepare().then(()=>{if(state)sync(state,time)}).catch(e=>{console.warn(e);hud.toast('The arena could not be loaded');if(state)send('exit')})
    if(state.phase==='offer'||!pool)return present()
    offset=state.clock-time
    if(!run)begin()
    const live=new Set()
    for(const f of state.foes){
      live.add(f.id)
      let e=actors.get(f.id)
      if(!e){
        e=pool.find(o=>o.kind===f.kind&&o.dead&&o.fall<=0)||pool.find(o=>o.kind===f.kind&&o.dead)
        if(!e)continue
        actors.set(f.id,e);e.fall=e.flinch=e.strike=0;e.drawn=f.r;e.dead=0
        e.duoAttack=spell=>state?.phase==='active'&&!state.pausedUntil&&send('attack',{foe:f.id,spell})
        fx.emit(point(arena.x+Math.sin(f.a)*f.r,1.7,arena.z+Math.cos(f.a)*f.r),0x6bffc8,e.h,12)
      }
      e.path=f;e.hp=f.hp;e.max=f.max
    }
    for(const [id,e] of actors)if(!live.has(id)){e.hp=0;e.dead=Infinity;e.fall=1.4;e.chasing=false;actors.delete(id)}
    present()
  }
  function receive(data){
    if(data.type==='world')return sync(data.stand||null,data.time)
    if(data.type!=='stand'||data.run!==state?.run)return
    if(data.event==='end'){
      hud.toast({left:'Your friend left the stand',declined:'Last stand cancelled',expired:'Last stand invitation expired',unready:'Both players need to be on foot',retreat:'Returned from the ring',done:'Returned together'}[data.reason]||'Last stand ended')
      return sync(null,room.time)
    }
    if(!run)return
    if(data.event==='wave'){hud.reveal(data.wave%5?'Wave '+data.wave:'Wave '+data.wave+' · The Drowned Pyre King');sound('gate')}
    if(data.event==='clear')hud.toast('Wave '+data.wave+' held · Bell +45')
    if(data.event==='won'){hud.reveal('The bell still rings');sound('relic');fx.emit(point(arena.x,4,arena.z),0xffdf86,4,40)}
    if(data.event==='fell'){hud.reveal('The bell has fallen');sound('impact',1)}
    if(data.event==='toll'){swing=1;sound('impact',.8);const e=actors.get(data.foe);if(e)e.strike=.45;hit(point(arena.x,1.6,arena.z),'Bell '+data.bell,'#ff9d78',4.6)}
    if(data.event==='hit'){
      const e=actors.get(data.foe)
      if(!e)return
      e.flinch=.2
      const top=e.pos.clone();top.y+=e.h*.58
      if(data.id!==room.id&&peer.root.visible&&!preferences.motion)combat.lightning(peer.tip.getWorldPosition(point()),top,0x74cfff)
      fx.emit(top,data.chain?0xffdf76:0xafffe9,data.hp?1.2:2.4,data.hp?8:20)
      hit(e.pos,(data.chain?'Twin strike  ':'')+'−'+data.amount,data.chain?'#ffdb7d':data.id===room.id?'#aaffdc':'#90ceff',e.h*.85)
    }
    if(data.event==='strike'){
      const e=actors.get(data.foe);if(e)e.strike=.45
      let caught=false
      for(const [x,z] of data.circles){
        fx.seal(point(x,1.72,z),0xff963e,data.radius)
        if(Math.hypot(x-p.x,z-p.z)<=data.radius)caught=true
      }
      if(caught)injure(data.power,'Tolling mark')
    }
  }
  function update(dt){
    if(promptTime&&room.time>=promptTime){promptTime=0;hud.toast('Both players need to be ready on foot')}
    if(!run)return
    const dx=p.x-arena.x,dz=p.z-arena.z,r=Math.hypot(dx,dz)
    if(r>30)arrive()
    else if(r>arena.limit){p.x=arena.x+dx*arena.limit/r;p.z=arena.z+dz*arena.limit/r}
    else if(r<1.7&&r>.01){p.x=arena.x+dx*1.7/r;p.z=arena.z+dz*1.7/r}
    const t=state.foes?clock():0
    place.tick(room.time);swing=Math.max(0,swing-dt)
    bell.body.rotation.x=preferences.motion?0:Math.sin(swing*18)*swing*.34
    for(const e of pool){
      if(e.dead){
        e.o.visible=e.fall>0
        if(e.fall>0){e.fall-=dt;e.o.animate('death',dt,1.4)}
        continue
      }
      const f=e.path,goal=Math.max(reach,f.r-f.speed*Math.max(0,t-f.since))
      // Ease shoves and late packets instead of snapping to them.
      const before=e.drawn;e.drawn+=(goal-e.drawn)*(1-Math.exp(-dt*14))
      e.pos.set(arena.x+Math.sin(f.a)*e.drawn,1.6,arena.z+Math.cos(f.a)*e.drawn)
      e.x=e.pos.x;e.z=e.pos.z;e.o.rotation.y=f.a+Math.PI;e.o.visible=true
      const own=state.shock?.foe===f.id
      e.chasing=!state.pausedUntil&&e.pos.distanceTo(p)<30;e.wind=own?Math.max(0,state.shock.at-t):0
      const walking=before-e.drawn>dt*.2
      e.o.animate(e.strike>0?'attack':e.flinch>0?'hit':e.wind?'special':walking?'walk':goal<=reach?'idle':'walk',dt,walking?Math.min(1.6,f.speed/1.6):1)
      e.strike-=dt;e.flinch-=dt
    }
    let n=0
    if(state.shock)for(const [x,z] of state.shock.circles){
      const m=marks[n++];m.visible=true;m.position.set(x,1.72,z);m.scale.setScalar(state.shock.radius)
      m.children[2].scale.setScalar(Math.max(.04,1-Math.max(0,state.shock.at-t)/state.shock.duration))
    }
    while(n<marks.length)marks[n++].visible=false
    if(state.phase==='active')board.show(state.wave?'Wave '+state.wave+' of '+waves:'Get ready','Bell '+Math.round(state.bell/state.max*100)+'%',state.rest?'Next wave in '+Math.max(1,Math.ceil(state.rest-t))+'s':state.left+(state.left===1?' foe left':' foes left'))
    else board.show(state.phase==='won'?'Held':'Fallen','Wave '+state.wave)
  }
  if(room.world)sync(room.world.stand||null,room.world.time)
  return {update,receive,open}
}
