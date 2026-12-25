import {surfaceLimit} from './biomes.js'
import {transact} from './wallet.js'
import {LineSegments,LineBasicMaterial,BufferGeometry,Float32BufferAttribute} from 'three'
import {glow} from './scene.js'
import {sound,fieldSound} from './foley.js'
import {day} from './calendar.js'
import {preferences} from './ui.js'

const {hypot,sin,cos,atan2,min,max,PI}=Math
const ponds=[[8,-4],[-25,21],[27,42],[-93,-9],[101,-9],[15,98],[-13,-114],[-227,16],[208,-32],[34,204],[29,-207]]
const names=['Lantern','Reed','Willow','Cinder','Rime','Pollen','Dusky','Brass','Snow','Thorn','Star']
const today=save=>Math.floor(save.worldTime/day)
export function createRunners({model,scene,ecology,p,floor,sites,save,hud,fx,persist}){
 const memo=save.runners??={caught:{},rescued:{},total:0}
 const distance=a=>hypot(a.x-p.x,a.z-p.z)
 const free=(x,z)=>!ecology.blocked(x,z,.48)&&floor(x,z)>-.24
 function settle(x,z){
  for(let j=0;j<70;j++){
   const a=j*2.4,r=Math.sqrt(j)*.68,u=x+r*sin(a),w=z+r*cos(a)
   if(free(u,w)&&!sites.some(s=>hypot(s.x-u,s.z-w)<2.75))return [u,w]
  }
  return [x,z]
 }
 function actor(captive){
  const body=model.clone(),light=glow(captive?0xff9863:0xffdd7e,1.6,.62)
  body.visible=false;body.add(light);light.position.y=.41;scene.add(body)
  body.name=captive?'Snared runner':'Reed runner'
  return {body,light}
 }
 const stray=actor(false),hostage=actor(true)
 // A single additive-free line mesh stays legible over lava and snow.
 const lines=[]
 for(let j=0;j<8;j++){
  const arc=(i,dir)=>{
   const y=i/18,r=.72*Math.cos(y*1.57)
   const a=j*PI/4+dir*y*1.65
   return [sin(a)*r,1.55*y,cos(a)*r]
  }
  for(const dir of [-1,1])for(let i=0;i<18;i++)lines.push(...arc(i,dir),...arc(i+1,dir))
  for(let i=0;i<12;i++){
   const a=(i+12*j)*PI/48,b=a+PI/48
   lines.push(.76*sin(a),.08,.76*cos(a),.76*sin(b),.08,.76*cos(b))
  }
 }
 const cage=new LineSegments(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(lines,3)),
  new LineBasicMaterial({color:0xffedb0,transparent:true,opacity:.85}))
 hostage.body.add(cage)
 const wild=ponds.map(([a,b],i)=>{
  const [x,z]=settle(a,b)
  const s={type:'runner',label:'Catch the '+names[i]+' runner',i,x,z,homeX:x,homeZ:z,range:2.28,disabled:true,yaw:0,phase:i,rest:0}
  sites.push(s)
  return s
 })
 const banner=document.createElement('div')
 banner.id='snare';banner.hidden=true
 banner.innerHTML='<b>Break the snare</b><span></span><i></i>'
 document.getElementById('overlay').append(banner)
 let mission,current,lastAlert=-20,retry=0
 function reward(a,key,id,gold,label){
  const d=today(save)
  if(memo[key][id]===d)return
  memo[key][id]=d;memo.total++;transact(save,gold,label)
  if(key==='rescued')save.ward++
  persist();sound('relic')
  if(!preferences.motion)fx.emit(a.body.position,0xffdc7b,1.7,21)
  hud.toast(label+' · +'+gold+' Mudmarks'+(key==='rescued'?' · +1 ward':''))
 }
 function catchRunner(s){
  if(s!==current||s.disabled||distance(s)>s.range)return
  reward(stray,'caught',s.i,12,'Reed runner caught')
  s.disabled=true;stray.body.visible=false;current=null
 }
 function roam(s,t,dt,front){
  const d=distance(s)
  const home=hypot(s.x-s.homeX,s.z-s.homeZ)
  const fleeing=d<(front.rain>.4?4.5:6.7)
  if(fleeing&&!s.announced&&t-lastAlert>15){
   s.announced=true;lastAlert=t
   hud.toast('Reed runner · Sprint close and tap E for Mudmarks')
   sound('chirp')
  }
  if(s.rest<=t){
   const towards=atan2(p.x-s.x,p.z-s.z)
   const turn=home>9?atan2(s.homeX-s.x,s.homeZ-s.z):fleeing?towards+PI+.87*sin(s.phase):s.phase*1.37
   let found=false
   for(const a of [0,.88,-.88,1.58,-1.58,PI]){
    const x=s.x+sin(turn+a)*1.55,z=s.z+cos(turn+a)*1.55
    if(!free(x,z)||hypot(x-s.homeX,z-s.homeZ)>12||Math.abs(floor(x,z)-floor(s.x,s.z))>.66)continue
    s.yaw=turn+a;found=true;break
   }
   s.span=fleeing?.34:.52;s.phase+=1.77;s.air=found?s.span:0
   s.rest=t+s.span+(fleeing?.04:1.45+.95*sin(s.phase))
   s.pace=fleeing?4.38:1.56
  }
  if(s.air>0){
   const step=min(dt,s.air)*s.pace
   const x=s.x+step*sin(s.yaw),z=s.z+step*cos(s.yaw)
   if(free(x,z)){s.x=x;s.z=z}
   s.air=max(0,s.air-dt)
   if(!s.air&&d<9&&!preferences.motion)fx.emit(stray.body.position,0xffdf7a,.37,2)
  }
  const o=stray.body
  o.visible=true;s.disabled=false
  const q=s.air/s.span
  o.position.set(s.x,floor(s.x,s.z)+4*q*(1-q)*.42,s.z)
  const a=(s.air?s.yaw:atan2(p.x-s.x,p.z-s.z))-o.rotation.y
  o.rotation.y+=atan2(sin(a),cos(a))*min(1,dt*13)
  o.rotation.x=s.air?.31*(.5-q):.06*sin(t*2)
  stray.light.material.opacity=preferences.motion?.35:.41+.2*sin(t*4)
 }
 function end(t){
  for(const e of mission.members)e.snare=false
  banner.hidden=true;hostage.body.visible=false;mission=null;retry=t+18
 }
 function rescue(t,dt){
  if(!mission&&t>=retry){
   const g=ecology.groups.find(g=>g.members.length>1&&g.members.every(e=>!e.dead)&&
     distance(g.members[0].pos)<20&&memo.rescued[g.members[0].name+':'+g.members[0].x+','+g.members[0].z]!==today(save))
   if(!g)return
   const lead=g.members[0],key=lead.name+':'+lead.x+','+lead.z
   const a=atan2(p.x-lead.pos.x,p.z-lead.pos.z)+.74
   const [x,z]=settle(lead.pos.x+sin(a)*3,lead.pos.z+cos(a)*3)
   for(const e of g.members)e.snare=true
   mission={members:g.members.slice(),key,x,z,remaining:45,pulse:0}
   banner.hidden=false;hostage.body.visible=true
   fieldSound('alarm')
  }
  if(!mission)return
  const m=mission,o=hostage.body
  m.remaining-=dt
  if(distance(m)>38||m.remaining<=0){
   if(distance(m)<38)hud.toast('The patrol took the runner · Seek another pack')
   return end(t)
  }
  o.position.set(m.x,floor(m.x,m.z)+.05+.04*sin(6*t),m.z)
  o.rotation.y=atan2(p.x-m.x,p.z-m.z)
  o.rotation.z=preferences.motion?0:.045*sin(7*t)
  cage.rotation.y=preferences.motion?0:.3*t
  // A 28-second respawn must not undo progress during the 45-second rescue.
  for(let i=m.members.length-1;i>=0;i--){
   if(!m.members[i].dead)continue
   m.members[i].snare=false
   m.members.splice(i,1)
   m.pulse=0
  }
  if(!m.members.length){
   reward(hostage,'rescued',m.key,35,'Runner freed')
   return end(t)
  }
  if(t>=m.pulse){
   m.pulse=t+.75
   banner.querySelector('span').textContent='Defeat the patrol · '+m.members.length+' left · '+Math.ceil(m.remaining)+'s'
   if(!preferences.motion)fx.seal(o.position,0xffe69b,2.1)
  }
  banner.style.setProperty('--time',100*m.remaining/45+'%')
 }
 function tick(t,dt,front,skip){
  let closest
  if(!skip&&p.x<surfaceLimit)for(const s of wild){
    const d=distance(s)
    if(memo.caught[s.i]!==today(save)&&d<36&&(!closest||distance(closest)>d))closest=s
  }
  if(current!==closest){
   if(current){current.disabled=true;current.announced=false}
   current=closest;stray.body.visible=false
  }
  if(current)roam(current,t,dt,front)
  if(skip||p.x>surfaceLimit){if(mission)end(t)}
  else rescue(t,dt)
 }
 return {tick,catchRunner,get mission(){return mission}}
}
