import {buildMove} from './duel-moves.js'
import {disciplines,ledger,chooseRoute,apexFor,challenges} from './duel-kit.js'
import {strikeProfile} from './reactions.js'
import {styles} from './styles.js'
import {techniqueSound} from './foley.js'
const {min,max,hypot,round}=Math
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function createDuel({save,p,aim,enemies,visual,hit,fail,target,blocked,strike,read,spend,restore,launch,
 notify,persist,onFinisher,practice,record,clock,current,commit,credit,meter,empty,linkTime}){
 let winding=null
 let path='',expires=0,last=-10,airHits=0,answer='',until=0,broken=0,hold=null,queue=null,signature=0
 const clear=()=>{hold=null;winding=null;queue=null}
 function reset(){clear();path=answer='';last=-10;airHits=0}
 function reaction(type,defense){
   answer=type;until=clock()+(type==='evade'?.84:1.32)
   record?.(defense||'block')
 }
 function blocking(){
   const s=read()
   return s.guard&&!s.air&&!s.busy&&!s.ride&&!s.recovery&&!current()&&!s.casting&&clock()>=broken
 }
 function block(e){
   if(!blocking())return false
   const cost=save.style==='warden'?(ledger(save).style.picks[0]===0?7:14):21
   if(read().stamina<cost){
     broken=clock()+1.35;hit(p,'Guard broken','#ff9273',2.2);return false
   }
   spend('stamina',cost);visual.reflect(e);reaction('punish')
   hit(p,'Blocked · retaliate','#a2ffed',2.1);return true
 }
 function input(key,held=0){
   const now=clock(),s=read(),a=current()
   if(s.busy||s.ride||s.casting||a?.m.ultimate){if(key==='up')clear();return}
   if(key==='down'){
     if(hold==null)hold=now
     queue=null;return
   }
   if(key==='up'){
     if(hold==null)return
     held=now-hold;key='H'
   }
   clear()
   const packet={key,held,at:now,side:s.side,back:s.back}
   if(!play(packet))queue=packet
 }
 function play(packet){
   const {key,held,at,side,back}=packet,now=clock(),a=current(),id=save.style
   const s=read(),data=ledger(save),{style,weapon,expert}=data
   if(s.busy||s.ride||s.casting||a?.m.ultimate)return true
   if(s.recovery>0||a&&a.age<linkTime(a))return false
   const advanced=style.xp>=8?style.picks[1]:-1
   const timed=at-last>=.095&&at-last<=.225&&now<expires&&key!=='Z'
   const r=key==='Z'?apexFor(save)?.route:chooseRoute({key,path:now<expires?path:'',air:s.air,held,
     answer:until>now?answer:'',side,back,expert,advanced,timed})
   if(!r)return true
   const m=buildMove(id,r,data,timed),resource=styles[id].resource
   const reject=msg=>{fail(msg);return true}
   if(m.weapon&&!practice&&weapon.xp<6)return reject('Weapon art · land '+(6-weapon.xp)+' more attacks')
   if(m.weapon&&now<signature)return reject('Weapon art · '+(signature-now).toFixed(1)+'s')
   if(m.ultimate&&meter()<100&&!practice)return reject('Build charge · '+meter()+'%')
   if(s[resource]<m.cost)return reject('Recover '+resource)
   const e=target(),d=e?gap(p,e.pos):Infinity
   const dir=e?e.pos.clone().sub(p):aim.clone()
   dir.y=0
   if(dir.lengthSq()<.001)dir.copy(aim)
   dir.normalize()
   const center=p.clone()
   if(m.area==='splash')center.addScaledVector(dir,min(m.reach,d))
   if(m.ultimate&&!practice&&!enemies.some(o=>!o.dead&&!blocked(o)&&inside(m,o.pos,p,dir)))return reject('Face a closer enemy')
   if(!practice&&e&&blocked(e)&&d<=m.reach+Math.max(0,m.travel))return reject(blocked(e))
   const travel=m.travel<0?m.travel:min(m.travel,max(0,d-1.65))
   const next={m,id,held,i:m.ultimate?5:m.heavy?1:0,age:0,beat:0,beats:m.beats,dir,center,e,travel,offset:0,
     chain:path.length,landed:false,timed,airborne:s.air,data,advanced,side:side||1}
   commit(next);spend(resource,m.cost)
   if(m.ultimate){empty();if(id==='sky'&&r==='crown')launch(11)}
   if(m.weapon)signature=now+3
   path=answer='';last=-10
   visual.duelBegin(next);techniqueSound(id,m.ultimate?'rise':'swing',next.i)
   return true
 }
 function inside(m,q,at,dir){
   const dx=q.x-at.x,dz=q.z-at.z,d=hypot(dx,dz),z=dx*dir.x+dz*dir.z
   if(Math.abs(q.y-at.y)>5.8)return false
   if(m.area==='splash')return d<=m.radius
   if(m.area==='line')return z>=-.3&&z<=m.reach&&Math.abs(dx*dir.z-dz*dir.x)<(m.ultimate?3:1.38)
   return d<=m.reach&&(m.area==='ring'||z>=.11*d)
 }
 function contact(a){
   const {m,id,dir,beat,data,timed,advanced}=a,{route:r}=m,{style,weapon}=data
   const at=m.area==='splash'?a.center:p,lastBeat=beat===a.beats.length-1
   const victims=[],color=styles[id].color
   const element=r==='apex'&&id==='elements'?['water','ice','lightning'][beat]:m.element
   let drain=false
   for(const foe of enemies){
     if(foe.dead||blocked(foe)||!inside(m,foe.pos,at,dir))continue
     const profile=strikeProfile(m.form,lastBeat&&(m.finish||m.ultimate),a.side*(a.chain%2?-1:1))
     profile.crush=m.crush;profile.element=element
     const mark=id==='magic'&&m.heavy&&foe.charged>clock()
     if(!strike(foe,round(m.power*(mark?1.28:1)),beat?'':m.name,color,profile,id))continue
     victims.push(foe)
     if(mark){foe.charged=0;drain=true}
     if(m.special&&advanced===0){
       if(id==='staff')foe.openUntil=clock()+2
       if(id==='elements')foe.soaked=clock()+6
     }
     if(id==='magic'&&(!m.heavy||r==='apex'))foe.charged=clock()+4
     if(r==='crown'){
       if(id==='staff'||id==='warden')foe.openUntil=clock()+2
       if(id==='elements')foe.burn={amount:9,next:clock()+.75,until:clock()+3,school:id}
     }
   }
   visual.duelContact(a,at,victims,element)
   if(!victims.length)return
   a.contactBeat=beat;techniqueSound(id,m.ultimate&&lastBeat?'crash':'hit',a.i)
   if(a.landed)return
   a.landed=true
   if(m.ultimate){
     if(id==='magic'&&r==='crown')restore('hp',22)
     if(id==='sky'&&r==='apex')restore('stamina',40)
     if(id==='warden'&&r==='apex')restore('hp',32)
     onFinisher?.(id);return
   }
   if(m.special){
     if(id==='warden')restore(advanced?'shell':'hp',advanced?2:10)
     if(id==='magic'&&advanced)restore('mana',14)
     if(id==='staff'&&advanced)restore('stamina',12)
     if(id==='sky')launch(9)
   }
   if(r==='LH')launch(id==='sky'?11:9)
   if(r==='air'&&++airHits<=(id==='sky'?style.picks[0]===0?3:2:1))launch(5)
   if(id==='staff'&&m.finish)restore('stamina',12)
   if(id==='staff'&&timed&&style.picks[0]===1)restore('stamina',8)
   if(id==='warden'&&['counter','punish'].includes(r))restore('hp',8)
   if(id==='magic'&&drain&&style.picks[0]===1)restore('hp',5)
   if(id==='elements'&&m.finish&&style.picks[0]===1)restore('mana',10)
   if(timed){hit(p,'On beat','#ffdf96',2.1);restore(styles[id].resource,4)}
   path=['L','LL','H','HL'].includes(r)?r:timed&&m.finish?'H':advanced===0&&r==='evade'?'LL':''
   last=clock();expires=last+.96
   record?.(r==='perfect'&&!a.held?'HH':r,timed,m.finish)
   if(!practice){
     study(id,data)
     for(const seal of challenges)if((r===seal&&(seal!=='perfect'||a.held>=.62)||seal==='finish'&&m.finish)&&!weapon.seals.includes(seal))weapon.seals.push(seal)
     if(!data.expert&&weapon.xp>=24&&weapon.seals.length===3)notify('Weapon mastered · '+data.arm[0]+' II')
     if(m.finish)persist()
   }
   credit(id,m.finish||timed,0,victims[0].pos,m.finish)
 }
 function tick(){
   const s=read()
   if(!s.air)airHits=0
   if(s.ride||s.busy)clear()
   if(queue&&(clock()-queue.at>(answer?.46:.31)||play(queue)))queue=null
 }
 function hint(){
   const t=clock()
   if(hold!=null)return t-hold<.44?'Charging…':t-hold<.62?'Hold…':t-hold<=.84?'Release now!':'Charged'
   if(answer&&until>t)return disciplines[save.style].names[answer]+'  ·  , or .'
   if(t<broken)return 'Guard broken'
   if(blocking())return 'Guarding'
   if(path&&expires>t)return path.split('').join(' → ')+'   ·   '+(path.length===2?'H + direction':path==='L'?'H to launch':'L or H')
   return current()?.m.duel?current().m.name:''
 }
 function study(id,data=ledger(save,id)){
     if(practice||!disciplines[id])return
     const {weapon,style,arm}=data
     style.xp++;weapon.xp++
     if(weapon.xp===6)notify('Weapon art unlocked · '+arm[0]+'  [;]')
     if(style.xp===8||style.xp===24)notify('New discipline tier · K')
     if(weapon.xp<=24||style.xp<=24)persist()
 }
 return {study,chargeTime:()=>hold==null?null:clock()-hold,ready:()=>clock()>=broken,refresh(){signature=broken=0},input,contact,tick,clear,reset,block,blocking,hint,parry:()=>reaction('counter','parry'),
   evade:perfect=>reaction(perfect?'counter':'evade','evade'),apex:()=>apexFor(save),
   get windup(){
     if(hold==null||current())return null
     if(!winding){
       const m=buildMove(save.style,'charge',ledger(save))
       winding={m,id:save.style,age:0,chain:0,beats:m.beats,beat:0,side:1}
     }
     winding.age=min(winding.m.contact*.51,(clock()-hold)*.48)
     return winding
   }}
}
