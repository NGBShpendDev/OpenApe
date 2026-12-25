import {mastered} from './paths.js'
import {createEchoes} from './milestones.js'
import {createLinks} from './combat-links.js'
import {Vector3,MathUtils} from 'three'
import {schools,styles} from './styles.js'
import {strikeProfile,techniqueProfile} from './reactions.js'
import {techniqueSound} from './foley.js'
const {max,min,hypot,round}=Math
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const vec=()=>new Vector3()

// Start the next windup during follow-through after a confirmed contact.
// Spinning moves must finish their turn, and a miss pays full recovery.
export function linkTime(a,assumeHit=false){
 const {m}=a
 if(m.ultimate||!a.landed&&!assumeHit)return m.duration
 const hold={cut:.105,thrust:.105,spin:.19,smash:.17,cross:.125,wave:.103,
   fork:.14,hail:.115,flame:.165,fault:.17,bash:.1,guard:.12,toll:.16,
   return:.115,rise:.1,glide:.1,dive:.21,gale:.16,wing:.13}[m.form]??.16
 const end=a.beats.at(-1)+hold
 if(['wing','gale','spin'].includes(m.form)||m.form==='cut'&&a.chain===2)
   return max(end,m.duration*.88)
 return min(m.duration,end)
}
const queueWindow=.26

// Integrate progress rather than velocity. This preserves exact reach at
// contact even if the last simulation step straddles the hit frame.
export function travelProgress(form,age,contact){
 const t=MathUtils.clamp(age/contact,0,1)
 if(form==='thrust')return MathUtils.smoothstep(t,.09,.97)
 if(form==='glide')return MathUtils.smoothstep(t**.82,0,1)
 if(form==='comet')return .36*MathUtils.smoothstep(t,0,.64)+.64*MathUtils.smoothstep(t,.56,1)
 return MathUtils.smoothstep(t,0,1)
}

// Blend player input back in as the weapon clears the target. Never
// redirect a lunge, interrupt a second hit or shorten a missed attack.
export function steeringWeight(a){
 const {m,age}=a,end=a.beats.at(-1)
 const ramp=(delay,fraction)=>MathUtils.smoothstep(age,end+delay,end+(m.duration-end)*fraction)
 if(m.ultimate)return ramp(.19,1)
 if(!a.landed)return ramp(.035,1)
 if(m.form==='dive'||m.form==='smash'||m.form==='toll'||m.form==='fault')
   return ramp(.035,.88)
 if(m.form==='spin'||m.form==='wing'||m.form==='gale'||m.form==='cut'&&a.chain===2)
   return ramp(.035,.96)
 return ramp(.012,a.id==='sky'?.68:a.id==='warden'?.86:.76)
}

// Each action commits a direction on entry. Travel is fed to the regular
// collision solver. Damage samples the resulting position on the contact frame.
export function createFighting({save,book,p,aim,enemies,combat,spellFx,visual,hit,fail,
  target,blocked,strike,read,spend,restore,launch,notify,persist,resetCast,onFinisher,onEcho}){
 const echoes=createEchoes()
 const links=createLinks(),charge={},ready={}
 for(const id of schools){charge[id]=0;ready[id]=Array(5).fill(0)}
 let tide=0
 let action=null,pending=null,now=0,chain=0,until=0,guard=0,answer=0
 const has=i=>book.has(save.style,i)
 function resetChain(){links.clear();chain=until=guard=answer=0;pending=null}
 function reset(){
   tide=0;echoes.reset();resetChain();action=null;visual.clear()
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
 function credit(id,bonus=false,slot,at,finisher=false){
   if(action?.m.ultimate&&action.id===id)return
   const before=charge[id]
   // Reward a completed combo or a timed defense. Free, repeatable attacks
   // contribute less than committed moves. Multi-hit moves pay out once.
   const gain=bonus?(id==='warden'?24:28):slot===0?(id==='magic'?16:12):20
   let extra=0
   if(bonus&&save.tide){
     tide=(tide+1)%3
     if(!tide){
       if(save.tide==='harbor')restore('hp',20)
       else extra=35
       visual.tide(save.tide)
     }
     hit(p,tide?'Tidecall · '+tide+'/3':extra?'Storm · +35 charge':'Harbor','#9cffe0',2)
   }
   const level=book.level?.(id)??1
   charge[id]=min(100,before+gain+extra+(level>=12?4:0))
   book.earn(id,bonus?24:15)
   const echo=at&&echoes.land(id,level,finisher)
   if(echo){
     if(mastered(i=>book.has(id,i)))charge[id]=min(100,charge[id]+8)
     onEcho?.(id,echo,at)
     for(const res of ['mana','hp','stamina'])if(echo[res])restore(res,echo[res])
     for(const foe of enemies){
       if(foe.dead||blocked(foe)||gap(foe.pos,at)>echo.radius||Math.abs(foe.pos.y-at.y)>echo.radius)continue
       if(strike(foe,echo.power,echo.name,styles[id].color,strikeProfile(id==='staff'?'smash':'bolt'),id)
          &&echo.freeze&&!foe.dead&&!(foe.frozen>now+echo.freeze))freeze(foe,echo.freeze)
     }
   }
   if(before<100&&charge[id]===100&&id===save.style)hit(p,'Z · '+book.moveFor(id,5).name,'#ffe7aa',2.52)
 }
 function parried(){
   if(save.style==='warden'){
     links.confirm(links.start('warden','Block',now),now)
     answer=now+3;guard=0;ready.warden[2]=0
     if(action?.m.form==='guard')action.landed=true
     credit('warden',true)
   }
 }
 function block(e){
   if(save.style!=='warden'||guard<=now)return false
   parried()
   e.rush=null
   visual.reflect(e);techniqueSound('warden','block')
   hit(p,'Guarded · 3 Riposte','#a5ffdc',2.2)
   if(has(15))restore('hp',10)
   if(has(2))strike(e,has(14)?65:35,'Rebuke',styles.warden.color,strikeProfile('reversal'))
   return true
 }
 function press(i,manual=true){
   const id=save.style,style=styles[id]
   if(id==='magic'&&i!==5)return
   const state=read(),m=book.moveFor(id,i)
   if(state.busy)return
   if(state.ride)return fail('Dismount with R to use this technique')
   const recovery=max((ready[id][i]||0)-now,state.recovery)
   const wait=max(recovery,action?linkTime(action)-action.age:0)
   if(wait>0){
     const earliest=max(recovery,action?linkTime(action,true)-action.age:0)
     if(manual&&earliest<=queueWindow)pending={i,end:now+queueWindow+.06}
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
   // Small footwork closes the last step of a melee attack on a retreating
   // target. Both this and full lunges pass through the traversal solver.
   const step=e&&['cut','bash','smash','cross'].includes(m.form)&&d<m.reach+.65
   const travel=m.travel?min(m.travel,max(0,d-1.9)):step?min(.72,max(0,d-m.reach+.5)):0
   const primed=answer>now&&['return','heal'].includes(m.form)
   const airborne=state.air
   if(m.ultimate)links.clear()
   const ticket=links.start(id,i+1,now)
   const a=action={id,i,m,ticket,branch:ticket.branch,age:0,beat:0,dir,center,e,remote,travel,offset:0,
     primed,airborne,chain,landed:false,beats:m.form==='comet'&&has(5)?[m.contact,m.contact+.26]:m.beats||[m.contact]}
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
 function freeze(e,seconds){
   const duration=e.seal||e.boss?min(1.6,seconds):seconds
   e.frozen=now+duration
   if(!e.seal&&!e.boss){combat.cancel(e);e.rush=null;e.cd=.5}
   spellFx.ice(e,duration)
 }
 function contact(a){
   const {id,m,i,beat,dir,e,primed}=a
   const left=m.variant===18,right=m.variant===19
   const f=m.form,last=beat===a.beats.length-1
   const at=a.remote?a.center.copy(e.pos):a.center.copy(p)
   const wet=e?.soaked>now
   const branch=links.valid(a.ticket)?a.branch:null
   let radius=(m.radius||m.reach)+(branch?.radius||0)
   if(f==='fork')radius=wet?(has(2)?10:6):0
   if(f==='return')radius=primed&&has(4)?5:0
   if(f==='wheel')radius*=.7+.1*beat
   if(f==='guard')return
   if(f==='heal')restore('hp',((has(3)?24:16)+(has(11)?12:0))*(primed?2:1))
   if(f==='dome'){
     guard=now+(right?10:5)
     if(right)restore('hp',45)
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
       if(forward<0||forward>m.reach||Math.abs(dx*dir.z-dz*dir.x)>(branch?3:2))continue
     }else if(radius===0?other!==e:gap(other.pos,at)>radius)continue
     if(facing&&forward<.16*hypot(dx,dz))continue
     let power=m.power*(branch?.power??1),label=''
     if(third||harvest){power*=2;label=third?'Flourish':'Reap'}
     if(harvest&&has(14))power*=1.35
     if(f==='wheel'&&right&&last)power*=6
     if(f==='orrery'&&left&&other.charged>now)power*=1.5
     if(f==='orrery'&&right)freeze(other,3)
     if(f==='dome'&&left&&answer>now)power*=1.5
     if(f==='comet'&&left)power*=1+.3*a.chain
     const crush=f==='wheel'&&last&&(has(5)||right)
     if(crush&&has(5))power*=2
     if(f==='wave')other.soaked=now+(has(1)?8:5)
     if(f==='hail'&&(other.soaked>now||has(3)||branch))freeze(other,other.soaked>now?(has(14)?5:3):1.5)
     if(f==='fork'&&wet){if(other===e)power*=1.5;label='Conduct';reacted=true}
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
       if(last&&left){other.soaked=now+8;freeze(other,4)}
       if(last&&right)other.burn={amount:18,next:now+.75,until:now+4}
     }
     if(f==='return'&&primed){power*=other===e?3:1.5;label='Reversal'}
     if(f==='wing'&&a.airborne)power*=has(3)?1.8:1.4
     if(dive){power*=1+(has(14)?.6:.4)*a.chain;label='Dive ×'+a.chain}
     if(f==='orrery')other.charged=now+(has(0)?5:3)
     if(f==='comet'&&beat===1)power=90
     const profile=techniqueProfile(a,!!label||!!branch)
     profile.crush=crush
     if(strike(other,round(power),label,styles[id].color,profile)){
       victims.push(other);landed=true
     }
   }
   visual.contact(a,at,radius,victims,reacted)
   if(landed||!m.power||m.ultimate)techniqueSound(id,m.ultimate?'crash':'hit',i)
   if(!landed)return
   // Record the specific beat that connected, even in a buffered combo.
   a.contactBeat=beat
   // Per-beat rewards only apply once, even in a crowd.
   if(f==='wheel'&&left)restore('stamina',8)
   if(branch?.stamina)restore('stamina',branch.stamina)
   if(branch&&f==='gale'&&last)launch(8)
   if(branch)visual.finishLink(id,at,dir,branch,radius,m.reach,victims.includes(e)?e:victims[0],beat)
   if(a.landed)return
   a.landed=true
   if(m.ultimate){
     onFinisher?.(id)
     if(f==='orrery'&&right)restore('mana',40)
     if(f==='comet'&&right){restore('stamina',50);ready.sky.fill(0)}
     return
   }
   if(third&&has(10))restore('stamina',12)
   if(f==='smash'&&has(11))restore('hp',8)
   if(f==='thrust'&&has(16))ready.staff[2]=0
   if(f==='wave'&&has(12))restore('mana',6)
   if(f==='flame'&&reacted&&has(15))restore('hp',12)
   if(f==='fork'&&reacted&&has(16))ready.elements[2]=0
   if(f==='return'&&primed&&has(16))ready.warden[4]=0
   if(f==='toll'&&has(17))ready.warden[3]=0
   if(f==='wing'&&a.airborne&&has(11))restore('stamina',10)
   if(f==='rise'&&has(15))ready.sky[2]=0
   if(links.confirm(a.ticket,now)){
     if(branch.heal)restore('hp',branch.heal)
     if(f==='hail')ready.elements[1]=0
     if(f==='toll')guard=now+1.6
     if(f==='dive')ready.sky[1]=0
   }
   credit(id,!!branch||reacted||harvest||third||dive||primed,i,victims[0].pos,!!branch)
   if(id==='staff'){
     if(f==='cut'){chain=third?0:a.chain+1;until=now+2}
     if(f==='smash'&&(branch||has(4))){chain=2;until=now+2}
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
   links.update(time,save.style!=='sky'||read().air)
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
   const u=travelProgress(a.m.form,a.age,a.m.contact)
   const total=a.travel*u
   a.stride=(total-a.offset)/max(dt,.00001)
   a.offset=total
   a.freedom=steeringWeight(a)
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
   return echoes.hint(save.style)
 }
 return {cycle,equip,advance,resolve,press,reset,parried,block,credit,cancel,hint,
   get link(){return links.state(now)},
   beginSpell(i){return links.start('magic',i+1,now)},
   spellBranch(ticket){return links.spellImpact(ticket,now)},
   spellHit(ticket,at,bonus,i){
     const branch=links.confirm(ticket,now)
     if(branch)visual.finishLink('magic',at,aim,branch,4.8)
     credit('magic',bonus||!!branch,i,at,!!branch)
     return branch
   },
   clearBuffer(){pending=null},hurt(){links.clear();chain=answer=0;pending=null},
   get action(){return action},get queuedKey(){return pending?.i},get pending(){return !!pending},
   get protected(){return !!action?.m.ultimate&&action.age<=action.beats.at(-1)+.1},
   get guarded(){return guard>now},get charge(){return charge[save.style]},
   cooldown:i=>max(0,ready[save.style][i]-now)}
}
