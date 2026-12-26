import * as T from 'three'
import {families,schools,variant,affinity} from './resonance.js'
import {descend} from './underways.js'
import {glow} from './scene.js'
import {vaultCenter,surfaceLimit} from './biomes.js'
import {transact} from './wallet.js'
const {min,max,cos,sin,PI,hypot}=Math
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)

export function createChoir(ctx){
 const {actors,p,scene,save,sites,floor,hud,saga,persist,clock,hit,fx,teleport,combat,ecology,camera,ready,reduced,heal}=ctx
 const {state,wild,piece}=actors
 const monuments=[],claims=[],falling=[]
 let event,arrival=85,intro,scan=0
 const board=(heading,lines,choices)=>saga.talk('The Broken Choir   ·   '+state.shards+' shards',heading,lines,choices)
 function atlas(){
   if(p.underway)return board(p.underway.name,[p.underway.route()[0],'Moon is west. Sun is east. A cracked wall hides another voice. The central lever opens a shorter path back.'],[['Continue',saga.close],['Leave this run',()=>{saga.close();p.underway.leave()}]])
   const lines=['Follow a gold circle on the radar. Heavy blows crack armour. Change tactics when a foe braces.',
     event&&!event.dead?event.name+' · '+event.family.habitat+' · '+Math.round(gap(p,event.pos))+' m':'A wandering keeper answers a call of two shards.']
   if(state.rank)lines.push('Depth '+state.rank+' · Gilded cadence grants 8% more finisher damage.'+(state.unbroken?' Crown of Endurance reduces incoming strikes by 6%.':''))
   const choices=families.map((f,i)=>[(state.marks&1<<i?'◆ ':'')+f.hall+' · '+f.habitat,()=>offer(i,false)])
   board('Five silent bells',lines,[...choices,['Close',saga.close]])
 }
 function offer(i,local){
   const f=families[i],won=state.wins[i]>0
   const rank=state.rank+1
   function begin(mode,level){
     if(!ready())return hud.toast('Dismount and leave combat first')
     const back=[p.x,p.z]
     saga.close()
     descend(ctx,i,level,mode,back)
   }
   const choices=[]
   if(local){
     choices.push(['Explore the halls',()=>begin('delve',0)])
     if(won){
       choices.push(['Rematch · Depth '+rank,()=>begin('rematch',rank)],
        ['Delve · Depth '+rank,()=>begin('delve',rank)],['Survive four waves',()=>begin('survival',rank)])
     }
     if(p.x<surfaceLimit)choices.push(['Call a world boss · 2 shards',()=>{
       if(state.shards<2||event)return
       state.shards-=2;saga.close();summon(i);persist()
     },state.shards<2||!!event])
   }else if(p.x<surfaceLimit){
     choices.push(['Travel to bell',()=>{
       if(!ready())return
       saga.close();teleport(f.gate[0],f.gate[1]+1.8)
     },!ready()])
     if(event&&!event.dead&&event.index===i)choices.push(['Track '+event.name,()=>{
       if(!ready())return
       saga.close();teleport(event.pos.x,event.pos.z+18)
     },!ready()])
   }
   choices.push(['Back',local?saga.close:atlas])
   const region=claims[i]
   board(f.hall,[f.boss+' · '+f.line,'Weak to '+schools[f.weak]+' · resists '+schools[f.resist]+'. '+f.relic+' · '+f.gift+'.',
     (region?'Territory held by '+region+'. ':'')+(won?'Cleared '+state.wins[i]+' times. Next curse · '+variant(i,rank).curse+'.':'Defeat the keeper to unlock rematches, survival and deeper halls.')],choices)
 }
 function marker(i,x,z){
   const o=piece('Reliquary')
   o.position.set(x,floor(x,z),z);o.scale.setScalar(1.28)
   const orb=glow(families[i].tint,3.6,.86);orb.position.y=1.86;o.add(orb)
   scene.add(o);monuments.push(o)
   sites.push({x,z,type:'choir',label:families[i].hall+' · Shift M for hunts',range:3.25,use:()=>offer(i,true)})
 }
 families.forEach((f,i)=>{
   marker(i,...f.gate)
   if(i<4)marker(i,vaultCenter(i)+3.7,-7)
 })
 function summon(i){
   const [x,z]=families[i].lair
   event=actors.make(i,x-9,z-6,'event',Math.min(4,Math.floor(state.hunts/3)))
   event.path=[x,z];event.march=0
   event.o.rotation.y=PI
   const aura=piece('Orrery')
   aura.scale.setScalar(1.6);aura.position.y=.12
   event.o.add(aura);event.aura=aura
   hud.reveal(event.name+' · '+event.family.habitat)
   hud.toast('Shift M · Select the matching bell to track the hunt',4800)
 }
 // A saved region victory changes the strength of future event hunts.
 function travel(dt,t){
   if(!event){
     if(p.x<surfaceLimit&&(arrival-=dt)<=0)summon((state.hunts+state.seed)%5)
     return
   }
   if(event.dead){
     if(event.deathAge>=1.4){
       actors.remove(event);event=null;arrival=150
     }
     return
   }
   const e=event
   if(!e.chasing&&!e.attack&&!e.angry&&e.hp===e.max){
     const a=e.march+=dt*.115,[x,z]=e.path
     const tx=x-9*cos(a),tz=z-6+10*sin(a)
     e.o.rotation.y=Math.atan2(tx-e.pos.x,tz-e.pos.z)
     e.x=tx;e.z=tz;e.pos.set(tx,floor(tx,tz),tz)
     if(gap(e.pos,p)<55)e.o.animate('walk',dt,.72)
   }
   if(!reduced())e.aura.rotation.y=t*.14
 }
 function decorate(e){
   if(e.pillars||e.kind==="champion")return
   const tint=families[e.boss-1]?.tint||e.family?.tint||0xffbf73
   e.pillars=[]
   for(let j=0;j<6;j++){
     const a=e.instance?PI*(j+.5)/6:PI*(j+.5)/3,r=e.instance?16:13
     const x=e.x+r*cos(a),z=e.z+(e.instance?-Math.abs(r*sin(a))*.73:r*sin(a))
     const o=piece('Spire');o.position.set(x,floor(x,z),z)
     const flame=glow(tint,3.5,.85);flame.position.y=4.35;o.add(flame)
     scene.add(o);e.pillars.push(o)
   }
 }
 function start(e,t){
   if(e.boss||e.sovereign)decorate(e)
   if(!e.sovereign||e.seen)return
   e.seen=true
   const duration=reduced()?.65:1.85
   intro={e,t,duration}
   e.cd=duration+.6;e.risingUntil=t+duration
   hud.reveal(e.name)
   hud.toast(e.family.line,4100)
   fx.seal(e.pos,e.family.tint,e.h*1.75)
 }
 function frame(t){
   if(!intro)return
   const {e,t:at,duration}=intro,u=(t-at)/duration
   if(u>=1||e.dead||!e.chasing||gap(p,e.pos)>28){intro=null;return}
   if(reduced()||e.kind==='event'||e.kind==='champion')return
   const focus=e.pos.clone();focus.y+=e.h*.48
   const a=(u-.5)*.88,d=e.h*1.67
   const goal=focus.clone().add(new T.Vector3(d*sin(a),-e.h*.14,d*cos(a)))
   const w=Math.min(1,5*u,4*(1-u))
   const base=camera.quaternion.clone()
   camera.position.lerp(goal,w);camera.lookAt(focus)
   camera.quaternion.slerp(base,1-w)
 }
 function phase(e,t){
   if(!e.sovereign&&!e.boss)return
   decorate(e)
   for(let j=0;j<2;j++){
     const o=e.pillars?.pop()
     if(o)falling.push({o,t,sign:j?1:-1})
   }
   if(e.family){
     if(e.index===0)e.shell=4
     if(e.index===1)e.tempo+=.075
     if(e.index===2)e.thorns=true
     if(e.index===3)e.counterCast=true
     if(e.index===4)e.siphon=true
   }
 }
 function reset(e){
   if(e.pillars){
     for(const o of e.pillars){scene.remove(o);o.children[0].material.dispose()}
     delete e.pillars
   }
   if(e.diadem)e.diadem.visible=true
   if(e.family){e.o.rotation.x=e.o.rotation.z=0;e.o.scale.setScalar(1)}
   e.guardTime=e.repeat=e.lastAttack=e.injured=e.counterCast=e.seen=e.thorns=e.siphon=0
   e.shell=e.elite?.mods.includes(0)||e.curse==='Iron hides'?5:0
   e.tempo=e.baseTempo??(e.elite?.mods.includes(3)?1.22:1)
 }
 function slain(e){
   reset(e)
   if(e.instance)p.underway?.slain(e)
   if(e===event){
     state.hunts++;e.dead=Infinity;state.shards+=4
     transact(save,125,e.name);hud.reveal('Wandering keeper · 125 Mudmarks')
   }else if(e.elite){
     state.shards+=2;transact(save,42,e.name)
     hit(e.pos,'Elite · 2 shards + 42 Mudmarks','#ffcd65',e.h+1)
   }else if(e.family&&e.kind==='wild')state.shards++
   if(state.marks&16)ctx.restoreMana(6)
 }
 function factor(e,school,t,profile,dragon,burn){
   const s=school===8&&dragon?({ice:3,fire:1,dark:2}[dragon]??8):school
   const flank=(p.x-e.pos.x)*sin(e.o.rotation.y)+(p.z-e.pos.z)*cos(e.o.rotation.y)<0
   if(flank||s===5)e.guardTime=0
   const base=affinity(e,s,t,state.marks)
   if(!burn&&e.family){
     if(e.shell>0){
       e.shell=max(0,e.shell-(profile.weight>=.75||s===e.family.weak?3:1))
       if(!e.shell){
         if(e.diadem)e.diadem.visible=false
         hit(e.pos,'Plate shattered','#ffe6a1',e.h+.42)
         fx.emit(e.pos,0xffad52,1.8,12);e.openUntil=t+1.45
       }
     }
     if(e.lastAttack>t&&e.school===s)e.repeat++
     else e.repeat=1
     e.lastAttack=t+3;e.school=s
     if(e.repeat>=3&&!(e.defended>t)&&!e.attack){
       e.guardTime=t+1.45;e.defended=t+5;e.counterCast=true;e.repeat=0
       if(e.roam)e.roam.pack.scatter=t+1.24
       hit(e.pos,'Braced · flank','#ffdb83',e.h+.35)
     }
   }
   return base*(state.marks&1&&profile.weight>=.75?1.12:1)*(state.laurel&&profile.finish?1.08:1)
 }
 function wound(e,h,school,t){
   if(e.hp<=0){
     if(e.family){
       e.collapse=school===3?'freeze':h.slam?'crush':h.weight>.68?'tumble':'sink'
       e.deathSide=h.side||1
     }
     if(e.family)fx.emit(e.pos,school===3?0x66dfff:school===1?0xff751e:e.family.tint,e.h*(h.slam?1.4:.82),h.finish?28:14)
     return
   }
   if(!e.family)return
   if(e.hp<e.max*.27&&!e.injured){
     e.injured=true
     if(e.roam)e.roam.pack.scatter=t+1.65
     hit(e.pos,'Wounded','#ffad75',e.h+.17)
   }
   if(h.weight>.65&&!e.sovereign&&!e.instance&&e.roam){
     const dx=e.pos.x-p.x,dz=e.pos.z-p.z
     ecology.steer(e,e.pos.x+dx,e.pos.z+dz,.42+h.weight*.84)
   }
 }
 function collapse(e){
   if(!e.family)return
   const u=min(1,e.deathAge/1.3)
   e.o.scale.setScalar(1-.93*max(0,(u-.68)/.32))
   if(e.collapse==='crush')e.o.scale.y*=1-.63*sin(PI*min(1,u*2.5))-.4*u
   if(e.collapse==='freeze')e.o.scale.setScalar(1-.97*max(0,(u-.5)*2))
   if(e.collapse==='tumble'&&!reduced())e.o.rotation.z=e.deathSide*u*1.12
 }
 function tick(dt,t){
   p.underway?.tick(dt)
   travel(dt,t)
   for(const o of monuments)o.visible=gap(o.position,p)<62
   for(let j=falling.length-1;j>=0;j--){
     const {o,t:at,sign}=falling[j],u=t-at
     o.rotation.z=reduced()?0:sign*u*u*2.65
     o.position.y-=dt*u*4
     if(u>.75){
       fx.emit(o.position,0xffbd82,2,14);scene.remove(o);o.children[0].material.dispose();falling.splice(j,1)
     }
   }
   if(t<scan||p.x>surfaceLimit)return
   scan=t+.62
   for(const e of wild){
     if(e.dead||e.chasing||e.attack||gap(e.pos,p)>40||e.territory==null||e.roam.safe)continue
     const rival=wild.find(a=>a.territory===e.territory&&a.faction!==e.faction&&!a.dead&&!a.chasing&&gap(e.pos,a.pos)<12)
     if(!rival||!ecology.sight(e.pos,rival.pos))continue
     if(gap(e.pos,rival.pos)>3){
       // Steer the living patrol rather than teleporting it to a contest.
       if(e.roam.pack.prey?.active)continue
       ecology.steer(e,rival.pos.x,rival.pos.z,.96)
     }else if(!(e.duel>t)){
       e.duel=t+1.9;rival.hp=max(1,rival.hp-26)
       fx.emit(rival.pos,e.family.tint,.79,6)
       if(rival.hp===1){
         claims[e.territory]=e.faction
         rival.dead=24;rival.deathAge=0;rival.hp=0
         hud.toast(e.faction+' hold '+families[e.territory].habitat+' · their patrols are stronger')
       }
     }
   }
 }
 return {atlas,start,phase,frame,collapse,factor,wound,reset,slain,tick,state,
   strength:e=>claims[e.territory]&&claims[e.territory]===e.faction?1.16:1,
   get event(){return event}}
}
