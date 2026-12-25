import {Vector3,MathUtils} from 'three'
import {schools,styles} from './styles.js'
import {techniqueSound} from './foley.js'
const {max,min,hypot,round}=Math
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const vec=()=>new Vector3()

// Each action commits a direction on entry. Travel is fed to the regular
// collision solver. Damage samples the resulting position on the contact frame.
export function createFighting({save,book,p,aim,enemies,combat,spellFx,visual,hit,fail,
  target,blocked,strike,read,spend,restore,launch,impact,notify,persist,resetCast}){
 const charge={},ready={}
 for(const id of schools){charge[id]=0;ready[id]=Array(5).fill(0)}
 let action=null,pending=null,now=0,chain=0,until=0,guard=0,answer=0
 const has=i=>book.has(save.style,i)
 function resetChain(){chain=until=guard=answer=0;pending=null}
 function reset(){
   resetChain();action=null;visual.clear()
   for(const id of schools){charge[id]=0;ready[id].fill(0)}
 }
 function equip(id){
   if(id===save.style)return true
   if(!schools.includes(id))return false
   if(action||read().busy||read().casting){fail('Finish your move before switching');return false}
   resetChain();resetCast()
   save.style=id;persist()
   notify(styles[id].name+'   ·   '+styles[id].chain)
   return true
 }
 function cycle(step=1){
   equip(schools[(schools.indexOf(save.style)+step+schools.length)%schools.length])
 }
 function credit(id,bonus=false){
   const before=charge[id]
   charge[id]=min(100,before+(bonus?34:20))
   if(book.earn(id,bonus?24:15))notify(styles[id].name+' talent available   ·   K')
   if(before<100&&charge[id]===100&&id===save.style)hit(p,'Z · '+styles[id].moves[5].name,'#ffe7aa',2.52)
 }
 function parried(){
   if(save.style==='warden'){
     answer=now+3;guard=0;ready.warden[2]=0
     credit('warden',true)
   }
 }
 function block(e){
   if(save.style!=='warden'||guard<=now)return false
   parried()
   e.rush=null
   visual.reflect(e);techniqueSound('warden','block')
   hit(p,'Guarded · 3 Riposte','#a5ffdc',2.2)
   if(has(2))strike(e,35,'Rebuke',styles.warden.color)
   return true
 }
 function press(i,manual=true){
   const id=save.style,style=styles[id]
   if(id==='magic'&&i!==5)return
   const state=read(),m=book.moveFor(id,i)
   if(state.busy)return
   if(state.ride)return fail('Dismount with R to use this technique')
   const wait=max((ready[id][i]||0)-now,action?action.m.duration-action.age:0,state.recovery)
   if(wait>0){
     if(manual&&wait<.2)pending={i,end:now+.27}
     return
   }
   pending=null
   if(m.ultimate&&charge[id]<100)return fail('Build charge with hits and counters · '+charge[id]+'%')
   if(state[style.resource]<m.cost)return fail('Recover '+style.resource)
   const e=target(),d=e?gap(e.pos,p):Infinity
   const remote=m.remote||id==='elements'||m.form==='return'
   if(remote&&(!e||d>m.reach))return fail('Face an enemy within '+m.reach+' m')
   if(e&&blocked(e)&&(remote||m.power&&d<m.reach))return fail(blocked(e))
   if(m.ultimate&&!remote&&!enemies.some(o=>!o.dead&&!blocked(o)&&gap(o.pos,p)<=m.reach+(o===e?m.travel||0:0)))
     return fail('Move closer to an enemy')
   if(m.form==='heal'&&state.full)return fail('Already at full health')
   const dir=e?vec().subVectors(e.pos,p):aim.clone()
   dir.y=0
   if(dir.lengthSq()<.001)dir.copy(aim)
   dir.normalize()
   const center=remote?e.pos.clone():p.clone()
   const travel=m.travel?min(m.travel,max(0,d-1.9)):0
   const primed=answer>now&&['return','heal'].includes(m.form)
   const airborne=state.air
   const a=action={id,i,m,age:0,beat:0,dir,center,e,remote,travel,offset:0,
     primed,airborne,chain,landed:false,beats:m.beats||[m.contact]}
   if(m.ultimate)charge[id]=0
   else ready[id][i]=now+m.cd
   spend(style.resource,m.cost)
   if(m.form==='guard')guard=now+(has(1)?2.5:1.6)
   if(primed)answer=0
   if(id==='sky'){
     if(m.form==='rise')launch(has(1)?12:10)
     if(m.form==='glide')launch(7)
     if(m.form==='gale')launch(8)
     if(m.form==='dive')launch(airborne?0:3.2)
     if(m.form==='comet')launch(13)
   }
   visual.begin(a)
   techniqueSound(id,m.ultimate?'rise':'swing',i)
 }
 function interrupt(e,seconds){
   if(e.boss||e.seal)return
   combat.cancel(e);e.rush=null;e.stunned=now+seconds;e.cd=.45
 }
 function freeze(e,seconds){
   const duration=e.seal||e.boss?min(1.6,seconds):seconds
   e.frozen=now+duration
   if(!e.seal&&!e.boss){combat.cancel(e);e.rush=null;e.cd=.5}
   spellFx.ice(e,duration)
 }
 function contact(a){
   const {id,m,i,beat,dir,e,primed}=a
   const f=m.form,last=beat===a.beats.length-1
   const at=a.remote?a.center.copy(e.pos):a.center.copy(p)
   const wet=e?.soaked>now
   let radius=m.radius||m.reach
   if(f==='fork')radius=wet?(has(2)?10:6):0
   if(f==='return')radius=primed&&has(4)?5:0
   if(f==='wheel')radius*=.7+.1*beat
   if(f==='guard')return
   if(f==='heal')restore('hp',(has(3)?24:16)*(primed?2:1))
   if(f==='dome'){
     guard=now+5
     if(has(5)){restore('hp',35);answer=now+3;ready.warden[2]=0}
   }
   const third=f==='cut'&&a.chain===2
   const harvest=f==='spin'&&a.chain===2
   const dive=f==='dive'&&a.chain>0
   const facing=['cut','thrust','cross','bash','wing','glide'].includes(f)&&!third
   let landed=false,reacted=false
   const victims=[]
   if(m.power)for(const other of enemies){
     if(other.dead||blocked(other))continue
     const dx=other.pos.x-p.x,dz=other.pos.z-p.z
     const forward=dir.x*dx+dir.z*dz
     if(f==='fault'){
       if(forward<0||forward>m.reach||Math.abs(dx*dir.z-dz*dir.x)>2)continue
     }else if(radius===0?other!==e:gap(other.pos,at)>radius)continue
     if(facing&&forward<.16*hypot(dx,dz))continue
     let power=m.power,label=''
     if(third||harvest){power*=2;label=third?'Flourish':'Reap'}
     if(f==='smash'||f==='toll'||f==='fault')interrupt(other,1)
     if(f==='wheel'&&last&&has(5)){power*=2;interrupt(other,1)}
     if(f==='wave')other.soaked=now+(has(1)?8:5)
     if(f==='hail'&&(other.soaked>now||has(3)))freeze(other,other.soaked>now?3:1.5)
     if(f==='fork'&&wet){label='Conduct';reacted=true}
     if(f==='flame'&&(other.soaked>now||other.frozen>now)){
       const ice=other.frozen>now
       if(ice)spellFx.ice(other,.72,true)
       power*=ice?2:1.5;label=ice?'Shatter':'Steam';reacted=true
       other.soaked=other.frozen=other.charged=0
     }
     if(f==='volcano'){
       if(beat===0)freeze(other,1)
       if(beat===1){other.frozen=0;spellFx.ice(other,.65,true)}
       if(last&&has(5)){power*=2;freeze(other,2)}
     }
     if(f==='return'&&primed){power*=other===e?3:1.5;label='Reversal'}
     if(f==='wing'&&a.airborne)power*=has(3)?1.8:1.4
     if(dive){power*=1+.4*a.chain;label='Dive ×'+a.chain}
     if(f==='orrery')other.charged=now+(has(0)?5:3)
     if(f==='comet'&&beat===1)power=90
     if(strike(other,round(power),label,styles[id].color)){
       victims.push(other);landed=true
     }
   }
   if(f==='comet'&&beat===0&&has(5))a.beats=[m.contact,m.contact+.26]
   visual.contact(a,at,radius,victims,reacted)
   if(landed||!m.power||m.ultimate)techniqueSound(id,m.ultimate?'crash':'hit',i)
   if(!landed)return
   impact(m.ultimate&&last?.095:reacted||harvest||third||dive||primed?.059:.027)
   if(a.landed)return
   a.landed=true
   if(!m.ultimate)credit(id,reacted||harvest||third||dive||primed)
   if(id==='staff'){
     if(f==='cut'){chain=third?0:a.chain+1;until=now+2}
     if(f==='smash'&&has(4)){chain=2;until=now+2}
     if(f==='spin'){
       if(harvest&&has(2)){restore('stamina',20);restore('hp',12)}
       chain=0
     }
   }
   if(f==='flame'&&reacted&&has(4))restore('mana',12)
   if(f==='bash')restore('stamina',5)
   if(f==='toll')ready.warden[1]=0
   if(id==='sky'){
     if(f==='wing'&&a.airborne&&a.chain<3)launch(4.7)
     if(f==='dive'){
       if(a.chain>=2&&has(4))restore('hp',15)
       chain=0
     }else if(read().air&&!m.ultimate)chain=min(3,chain+1)
   }
 }
 function advance(dt,time){
   now=time
   if(save.style==='staff'&&now>=until)chain=0
   if(save.style==='sky'&&!read().air&&action?.m.form!=='dive')chain=0
   if(action){
     action.age+=dt
     if(action.age>=action.m.duration)action=null
   }
   if(pending){
     if(now>pending.end)pending=null
     else press(pending.i,false)
   }
   if(!action)return
   const a=action
   const u=MathUtils.smoothstep(a.age,0,a.m.contact)
   const total=a.travel*u
   a.stride=(total-a.offset)/dt
   a.offset=total
 }
 function resolve(dt){
   const a=action
   if(a){
     while(a.beat<a.beats.length&&a.age>=a.beats[a.beat]){
       contact(a);a.beat++
     }
   }
   visual.tick(dt,a,guard>now)
 }
 function cancel(){
   pending=null
   if(!action?.m.ultimate)action=null
 }
 function hint(){
   if(save.style==='staff'&&chain)return chain===2?'Thresh · 3   /   Flourish · 1':'Reed Cut · 1 more hit'
   if(save.style==='sky'&&chain)return 'Dive ×'+chain+' · 4'
   if(save.style==='warden'){
     if(answer>now)return 'Riposte · 3 · '+(answer-now).toFixed(1)+'s'
     if(guard>now)return 'Guard · '+(guard-now).toFixed(1)+'s'
   }
   return ''
 }
 return {cycle,equip,advance,resolve,press,reset,parried,block,credit,cancel,hint,
   clearBuffer(){pending=null},hurt(){chain=answer=0},
   get action(){return action},get pending(){return !!pending},
   get guarded(){return guard>now},get charge(){return charge[save.style]},
   cooldown:i=>max(0,ready[save.style][i]-now)}
}
