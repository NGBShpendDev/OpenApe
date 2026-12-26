import {bond,earn,discover,memories,landmark,canAssist} from './koda-bond.js'

// One gesture at a time. A cast must still have a legal target at release.
// In particular it cannot cross a dungeon gate, recall, death or fast travel.
export function kodaActions({p,actor,save,sites,fx,hud,persist,hit,enemies,blocked,sight,beam,deal,health,heal,allowed,quiet,reduced,sound}){
 const k=save.koda??={read:0}
 const q=actor.position
 const markers=memories.map((_,i)=>landmark(sites,i))
 const timer={spark:0,guard:0,heal:0,storm:0,pat:0}
 let gesture=null,scan=0,local=-1,celebrate=false
 const active=()=>k.read&&!k.stay&&allowed()
 const dist=a=>Math.hypot(a.x-p.x,a.z-p.z)
 const valid=e=>canAssist(e,q,p,blocked,sight)
 function nearest(ignore,center){
   let best=null,range=Infinity
   for(const e of enemies){
     if(e===ignore||e.dead||!(e.angry>0||e.chasing))continue
     const d=dist(e.pos)
     if(d>=range||d>16||center&&center.distanceTo(e.pos)>6||!valid(e))continue
     range=d;best=e
   }
   return best
 }
 function play(kind,duration,target=null){
   gesture={kind,duration,target,u:0,fired:false}
   return gesture
 }
 function train(n){
   if(!active())return
   const before=bond(k),amount=earn(k,n)
   if(!amount)return
   const now=bond(k)
   if(now.level>before.level){
     celebrate=true
     hit(q,'Koda  ·  Lv '+now.level,'#ffe191',1.8)
   }else hit(q,'Koda +'+amount+' XP','#83f8eb',1.55)
 }
 function effect(at,color){
   fx.emit(at,color,1.25,reduced()?3:11)
   if(!reduced())fx.seal(at,color,1.6)
 }
 function fire(e,storm,power){
   const color=storm?0xffda76:0x65edff
   const from=q.clone(),to=e.pos.clone()
   from.y+=.65;to.y+=e.h*.54
   if(!reduced())beam(from,to,color)
   fx.emit(to,color,.72,reduced()?2:6)
   deal(e,power,storm?'Bellstorm':'Koda',storm?'#ffe19b':'#79f5ff')
 }
 function resolve(g){
   const b=bond(k)
   if(g.kind==='heal'){
     heal(b.heal);effect(p,0x63ffad)
   }else if(g.kind==='spark'||g.kind==='storm'){
     if(!valid(g.target)){
       timer[g.kind]=.6
       return
     }
     const storm=g.kind==='storm'
     const second=(storm||b.level>=5)?nearest(g.target,g.target.pos):null
     fire(g.target,storm,storm?b.storm:b.power)
     if(second&&valid(second))fire(second,storm,Math.round((storm?b.storm:b.power)*.6))
     if(storm)effect(q,0xffd576)
   }else if(g.kind==='search'&&dist(g.target)<5&&discover(save,g.index)){
     const [npc,,title,,item,n]=memories[g.index]
     train(45);effect(q,0xffdf80);sound('take')
     if(save.chronicle.focus==='koda:'+g.index)save.chronicle.focus=null
     persist()
     hud.toast(npc+' · '+title+'  +'+n+' '+(item==='ward'?'wards':item)+'  ·  J → Koda')
   }else if(g.kind==='pat'){
     hit(q,'Happy chirp','#ffdb99',1.55);fx.emit(q,0xffcf74,.6,5)
   }
 }
 function guard(){
   if(!active()||k.mode==='peace'||timer.guard||bond(k).level<2||dist(q)>5)return false
   timer.guard=bond(k).ward
   if(!gesture||gesture.fired)play('guard',.82)
   effect(p,0x6affef);hit(p,'Koda  ·  Shellguard','#7fffee')
   return true
 }
 function cancel(){gesture=null;local=-1;scan=0;celebrate=false}
 function tick(dt,locked){
   for(const id in timer)timer[id]=Math.max(0,timer[id]-dt)
   if(!active()){cancel();return}
   scan-=dt
   if(gesture){
     const g=gesture
     if(g.kind==='pat'&&!quiet()){gesture=null;return}
     g.u=Math.min(1,g.u+dt/g.duration)
     if(!g.fired&&g.u>=.45){g.fired=true;resolve(g)}
     if(g.u===1)gesture=null
     return
   }
   if(celebrate){
     celebrate=false;play('cheer',1);effect(q,0xffd274);sound('take')
     return
   }
   if(scan>0)return
   scan=.16
   const i=markers.findIndex((a,j)=>a&&!(k.places&1<<j)&&dist(a)<4.5)
   if(i!==local){
     local=i
     if(i>=0){
       play('point',1.05,markers[i])
       hud.toast('Koda recognizes '+memories[i][0]+'  ·  Press 7 to investigate')
       return
     }
   }
   if(k.mode==='peace')return
   const b=bond(k)
   if(!timer.heal&&b.level>=3&&health()<(k.mode==='guard'?.68:.46)){
     timer.heal=26;play('heal',1.1);return
   }
   if(timer.spark)return
   const target=valid(locked)?locked:nearest()
   if(target){
     timer.spark=b.interval;play('spark',.81,target)
   }
 }
 function command(locked){
   if(!k.read)return hud.toast('Meet Koda in Lantern Mire · J → Koda')
   if(!active())return hud.toast(k.stay?'Call Koda from J → Koda':'Call Koda on foot in the open world')
   if(gesture&&!['point','cheer','pat','spark'].includes(gesture.kind))return
   const i=markers.findIndex((a,j)=>a&&!(k.places&1<<j)&&dist(a)<4.5)
   if(i>=0){
     const g=play('search',1.5,markers[i]);g.index=i
     return
   }
   const target=valid(locked)?locked:nearest()
   if(target){
     if(k.mode==='peace')return hud.toast('Koda is peaceful · Change tactics in J → Koda')
     if(bond(k).level<4)return hud.toast('Bellstorm unlocks at Koda level 4')
     if(timer.storm)return hud.toast('Bellstorm  ·  '+Math.ceil(timer.storm)+'s')
     timer.storm=17;play('storm',1.12,target);return
   }
   if(!quiet()||timer.pat)return
   timer.pat=2.5;play('pat',1.48)
 }
 function gather(kind){
   if(!active()||!['foraging','fishing','woodcutting','cooking','construction','taming'].includes(kind))return
   train(7)
   if(!gesture)play(kind==='foraging'?'searchWork':'cheer',.89)
 }
 function prompt(target){
   if(!active())return ''
   if(local>=0&&!(k.places&1<<local)&&dist(markers[local])<4.5)return 'Investigate with Koda'
   if(k.mode==='peace'||!target||bond(k).level<4||!valid(target))return ''
   return 'Bellstorm  ·  '+(timer.storm?Math.ceil(timer.storm)+'s':'Ready')
 }
 return {tick,guard,cancel,command,train,gather,timer,prompt,get gesture(){return gesture},
   get pat(){return gesture?.kind==='pat'?Math.sin(Math.PI*gesture.u):0}}
}
