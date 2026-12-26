import {glyph} from './glyphs.js'
import {duet,qualifies,register,accord} from './concord-mastery.js'
import {sanctuary} from './dragon-sanctuary.js'
import {instincts,recordCast,relate,nature,forms,stageAt} from './dragon-lives.js'
import {livingSkin} from './dragon-regalia.js'
import {caparison} from './art/world/regalia.js'
import {surfaceLimit} from './biomes.js'
import {companionFlight} from './dragon-companion.js'
import {companionFx} from './companion-fx.js'
import {concords,planBeats,resolveBeat} from './concord.js'
import {concordFx} from './concord-fx.js'
import {resonance,breathFrame,windup} from './dragon-cast.js'
import {echoFx} from './dragon-echo.js'
import {dragonId,chosen,ultimates} from './paths.js'
import {vitality,dragonGauge} from './dragon-vitals.js'
import {dragonAura} from './dragon-aura.js'
import {elementOf} from './dragon-elements.js'
import {dragonBreath} from './dragon-fx.js'
import {dragonFooting} from './dragon-footing.js'
import {dragonMotion} from './dragon-motion.js'
import {mastered} from './paths.js'
import {growth,restHeight} from './dragon-growth.js'
import * as T from 'three'
import {glow} from './scene.js'
import {sound} from './foley.js'
import {dragonState,dragonStage,strengthen} from './dragon-bond.js'

const {PI,sin,cos,min,max,atan2}=Math
const {damp,lerp,smoothstep,clamp}=T.MathUtils
const vector=()=>new T.Vector3()
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))

// Blender's bone axes are +Y along the spine and +Z up, inside a Y-up GLB.
export function drake(model,heraldry){
 const root=new T.Group(),b={}
 root.add(model)
 model.rotation.y=PI
 model.traverse(o=>{
   if(o.isBone)b[o.name]=o
   if(o.isSkinnedMesh){
     if(o.material.name==='Dragon eyes'){
       o.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
       o.material.color.setScalar(1.65)
     }
     o.castShadow=o.receiveShadow=true
     o.frustumCulled=false
     if(o.material.map)o.material.map.anisotropy=4
   }
 })
 const kind=['fire','ice','dark'].find(key=>model.getObjectByName(key))||'cinder'
 const inlay=heraldry&&caparison(heraldry,kind,b.Skull,model)
 const sample=dragonMotion(kind)
 // The GLB root carries the axis conversion. Compose local hip rotation
 // with the bind transform and always measure joint glide from rest.
 const pelvis=b.Root??b.Barrel,bind=pelvis?.quaternion.clone()
 const origin={},offset=vector()
 for(const leg of ['ForeL','ForeR','HindL','HindR'])origin[leg]=b[leg]?.position.clone()
 // Store the extreme wing vertices in bind space. Use the weighted skin
 // each frame, since some starter wingtips sit across two finger groups.
 const tips={}
 for(const s of [1,-1]){
   let edge=0
   model.traverse(o=>{
     if(!o.isSkinnedMesh)return
     const pos=o.geometry.attributes.position
     for(let i=0;i<pos.count;i++){
       const span=s*pos.getX(i)
       if(span>edge){edge=span;tips[s]={o,pos,i}}
     }
   })
 }
 function tip(s,out){
   const socket=b[s>0?'TipL':'TipR']
   if(socket)return socket.getWorldPosition(out)
   const {o,pos,i}=tips[s]
   return o.localToWorld(o.applyBoneTransform(i,out.fromBufferAttribute(pos,i)))
 }
 model.rotation.order='YXZ'
 function pose(...args){
   const frame=sample(...args)
   inlay?.(args[6]||0,args[9])
   model.position.y=frame.bob
   model.rotation.x=frame.pitch
   model.rotation.z=-frame.bank
   for(const name in frame.angles)b[name]?.rotation.fromArray(frame.angles[name])
   if(bind&&frame.angles[pelvis.name])pelvis.quaternion.premultiply(bind)
   for(const name in frame.offsets)if(origin[name])b[name].position.copy(origin[name]).add(offset.fromArray(frame.offsets[name]))
   for(const name in frame.scale)b[name]?.scale.fromArray(frame.scale[name])
   return frame
 }
 return {root,pose,b,tip}
}

// A jagged equator separates the two shell halves. Each sector breaks free.
function emberEgg(model,element){
 const group=new T.Group(),bits=[]
 let scales
 model.traverse(o=>{if(['Petrol scales','Drake skin'].includes(o.material?.name))scales=o.material})
 const shell=new T.MeshStandardMaterial({color:element.shade,metalness:0,roughness:.83,side:T.DoubleSide,
   map:scales?.map,normalMap:scales?.normalMap})
 const light=glow(element.tint,1.5,.6)
 group.add(light)
 const core=new T.Mesh(new T.SphereGeometry(.285,48,32),new T.MeshBasicMaterial({color:element.core}))
 const pos=core.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
   const taper=1-.144*pos.getY(i)/.285
   pos.setXYZ(i,pos.getX(i)*taper,pos.getY(i)*1.34,pos.getZ(i)*taper)
 }
 group.add(core)
 for(let i=0;i<6;i++)for(const s of [-1,1]){
   const xyz=[],ids=[],uv=[]
   for(let k=0;k<=8;k++)for(let j=0;j<=8;j++){
     const a=(i+(j*.986+.007)/8)*PI/3
     const h=lerp(.19*sin(18*a)+.082*cos(7*a)+s*.035,s*PI*.5,k/8)
     const r=.30*cos(h)*(1-.144*sin(h))
     xyz.push(r*sin(a),.402*sin(h),r*cos(a))
     uv.push(1.15*a/PI,.89*h/PI)
     const n=k*9+j
     if(j*k)ids.push(...(s>0?[n-10,n-9,n,n,n-1,n-10]:[n,n-9,n-10,n-10,n-1,n]))
   }
   const g=new T.BufferGeometry()
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ids);g.computeVertexNormals()
   const o=new T.Mesh(g,shell)
   group.add(o);bits.push({o,a:(i+.5)*PI/3,s})
 }
 return {group,update(age){
   const f=clamp((age-1.28)/.84,0,1)
   core.visible=!f
   group.rotation.z=(1-f)*sin(age*24)*age*.057
   light.material.opacity=(.34+age*.25+.21*sin(10*age)+1.9*sin(f*PI))*(1-f)
   for(const {o,a,s} of bits){
     o.position.set(sin(a)*f*.77,1.6*f*(1-f)+s*.18*f-.36*f,cos(a)*f*.77)
     o.rotation.set(f*3*sin(a),0,f*3*cos(a))
     o.scale.setScalar(1-f)
   }
 },dispose(){
   group.removeFromParent()
   group.traverse(o=>o.geometry?.isBufferGeometry&&!o.isSprite&&o.geometry.dispose())
   light.material.dispose();core.material.dispose();shell.dispose()
 }}
}

export function createDragon({compactFollower=false,heraldry,enemies,handle,model,breath,echo,concordModel,concordReward,impacts,onRelease,scene,p,save,skills,heal,hud,fx,persist,floor,aim,blocked,damage,reduced}){
 const state=save.dragon=dragonState(save.dragon)
 const element=elementOf(state),{name,tint,core}=element
 const {root,pose,b,tip}=drake(model,heraldry),follow=companionFlight(),origin=vector(),end=vector(),landing=vector()
 const footing=dragonFooting(element.id,root,model,b,floor)
 const slipstream=companionFx(scene,element,b,tip)
 scene.add(root)
 let intro=!state.hatched,age=0,time=0,egg,caption,ready=0,meal=0,affection=0,pet=0
 const training=save.skills.dragon,height=restHeight(model)
 let grown=growth(training.xp),lastAlt=0
 const life=vitality(()=>skills.level('dragon')),gauge=dragonGauge(element,life,skills,()=>handle('Digit6'))
 const kind=dragonId(element.id),knows=i=>skills.has('dragon',i)
 let denRest=0
 const house=sanctuary(save,element,life,train,earn,persist,action=>{
   denRest=action==='rest'?time+8:0
   affection=denRest?0:time+2.2
   mind.react(action==='rest'?'Content':action==='train'?'Focused':'Delighted',time,5)
   sound('chirp')
 })
 const memory=house.d,mind=instincts(kind,memory)
 const skin=livingSkin({scene,model,root,b,element,house,fx,legs:footing.legs,reduced,floor})
 let gaze=0
 function connect(action){
   const learned=relate(memory,action)
   mind.react(action==='feed'||action==='favorite'?'Satisfied':'Affectionate',time,5)
   if(learned.length)hud.toast(name+' learned '+learned.join(' · '))
 }
 const special=()=>ultimates[kind][chosen(training)-18]
 const meter=resonance(),echoes=echoFx(scene,echo,element,kind,reduced)
 const trails=concordFx(scene,concordModel,element,reduced)
 const linkedMove=()=>concords[meter.style(time)]?.[kind]
 let ritual=null
 function link(id){
   if(!special()||life.resting||ritual||!state.hatched)return
   meter.link(time,id)
   hud.toast(linkedMove().name+' · '+(meter.charge===100?'Press 6 within 5s':'Dragon charge '+meter.charge+'%'))
 }
 function castUltimate(e){
   const move=special()
   if(!move)return hud.toast('Train a dragon ultimate in Skills · K')
   if(life.resting)return hud.toast(name+' is resting')
   if(ritual||shot&&!shot.hit&&(shot.manual||!linkedMove()))return hud.toast(name+' is casting')
   if(meter.charge<100)return hud.toast('Land dragon attacks · '+meter.charge+'%')
   if(!e||e.dead||blocked(e))return hud.toast('Face an unguarded enemy')
   const variant=chosen(training),contact=windup(kind,variant)
   // Capture the opener before release consumes it. A style swap cannot
   // turn a landed Staff finisher into a different Concord.
   const combo=linkedMove()
   ritual={move,variant,contact,e,start:time,combo,linked:meter.release(time),at:e.pos.clone(),hit:false,next:0}
   shot=assist=null;affection=0;stream.hide()
   sound('breath')
 }
 function release(cast){
   const {move,at,variant,combo,linked}=cast
   if(combo){
     cast.beats=planBeats(combo,at,p,enemies,blocked)
     duet(save,cast,p)
     cast.base=breathDamage()
   }
   const [label,,,power,range]=move
   impact(at,range)
   sound('impact');fx.seal(at,tint,range*1.8);fx.flash(at,tint,3)
   hud.toast((combo?combo.name+' · ':name+' · ')+label)
   let landed=false
   for(const target of enemies){
     if(target.dead||blocked(target)||target.pos.distanceTo(at)>range)continue
     fx.emit(target.pos,core,2,12)
     if(damage(target,8,1,{amount:Math.round(breathDamage()*power*(linked?1.2:1)),label,color:tint,variant}))landed=true
   }
   if(landed){
     const {rank,rare}=recordCast(memory,house.stage(),!!combo)
     skin.awaken(time,rank,rare)
     mind.react(rare?'Ascendant':'Triumphant',time,4)
     if(rank)cast.echo={rank,rare,range,amount:Math.round(breathDamage()*(rare?2.5:rank*.18))}
     persist()
   }
   if(kind==='fire'&&variant===19){life.heal(life.max);heal(40)}
   train(25)
   onRelease(variant,kind)
 }
 function ascend(cast){
   const {rare,range,amount,rank}=cast.echo
   cast.echo=null
   const label=nature[kind].ascend,at=cast.at,r=range*(rare?1.32:.88)
   if(rare)hud.toast(label+' · Ascendant Concord')
   fx.seal(at,core,r*2)
   if(!reduced()){
     for(let j=0;j<(rare?8:4);j++){
       const angle=j*PI/(rare?4:2)
       center.copy(at)
       center.x+=r*.62*cos(angle);center.z+=r*.62*sin(angle)
       center.y+=kind==='dark'?1.35:kind==='fire'?.6:.1
       fx.emit(center,tint,rare?3:1.5,8)
     }
   }
   let siphon=0
   for(const e of enemies){
     if(e.dead||blocked(e)||e.pos.distanceTo(at)>r)continue
     const drain=min(e.hp,amount)
     if(!damage(e,8,1,{amount:kind==='fire'?Math.ceil(amount*1.3):amount,label,color:core,concord:true}))continue
     if(kind==='ice'&&!e.boss&&!e.seal)e.frozen=max(e.frozen||0,time+(rare?3:.5*rank))
     if(kind==='dark')siphon+=drain
   }
   if(siphon)life.heal(min(siphon*.4,rare?50:15))
 }
 function followThrough(cast,elapsed){
   const {combo,beats,base}=cast
   // Catch up exactly once per strike, including frames spanning two beats.
   while(cast===ritual&&cast.next<beats.length&&elapsed>=beats[cast.next].delay){
     const beat=beats[cast.next++]
     const skip=e=>blocked(e)||beat.partner===3&&!qualifies(cast,e,time)
     if(beat.partner===3&&!enemies.some(e=>!e.dead&&!skip(e)&&e.pos.distanceTo(beat.at)<=beat.width))continue
     if(beat.partner===3)cast.finale=true
     if(beat.partner&&!reduced()){
       const from=(beat.partner===2?p:root.position).clone()
       from.y+=1.15
       fx.emit(from,tint,1.15,6);fx.seal(beat.at,tint,beat.width*1.4)
     }
     impacts.burst(kind==='dark'?'soul':kind,beat.at,min(2.7,beat.width),false)
     resolveBeat(combo,beat,enemies,skip,time,base,(enemy,amount)=>{
       // Secondary blows inherit the initial cast's element without a second
       // roll of its burn, freeze, drain, charge or talent procs.
       if(register(save,cast,beat,enemy)){
         persist()
         const next=accord(save,combo)
         if(next.rank>cast.score.rank)hud.toast('Concord evolved · '+next.name+' '+next.rank)
       }
       damage(enemy,8,1,{amount,label:beat.partner===3?'Finale · '+cast.score.name:beat.partner?cast.score.name:combo.name,color:core,concord:true})
     },concordReward)
   }
 }
 function empower(e,amount,variant){
   const primed=kind==='ice'?e.frozen>time:kind==='fire'?e.burn?.until>time:e.hp<e.max*.5
   if(!variant&&special())meter.add(primed&&knows(16)?50:25)
   if(primed&&variant===18&&kind!=='fire')return amount*2
   if(primed&&knows(kind==='fire'?14:12))return Math.round(amount*(kind==='ice'?1.4:kind==='dark'?1.35:1.3))
   return amount
 }
 const halo=dragonAura(scene,element,reduced),blast=dragonAura(scene,element,reduced)
 const point=vector(),center=vector()
 let rewardAt=-10,promotion=false,burstAt=-10,radius=0,flinch=0
 function impact(at,r){
   point.copy(at);radius=r;burstAt=time
   impacts.burst(kind==='dark'?'soul':kind,at,min(4.5,r),!!ritual)
 }
 function hurt(amount){
   if(intro||!state.hatched)return
   const taken=life.hurt(amount*(knows(11)?{fire:.8,ice:.75,dark:.85}[kind]:1))
   if(!taken)return
   mind.react(kind==='fire'?'Defiant':kind==='ice'?'Startled':'Vigilant',time)
   flinch=1
   fx.emit(root.position,0xff7d51,root.scale.x*1.6,7)
   if(life.resting){
     if(ritual&&!ritual.hit)meter.add(100)
     ritual=shot=assist=null;stream.hide();echoes.hide();trails(null)
     hud.toast(name+' is resting · Attacks return in 7s')
   }
 }
 function train(amount){
   const before=training.xp
   const levels=skills.award('dragon',amount)
   if(before===training.xp)return
   const previous=grown.size
   grown=growth(training.xp)
   if(intro)return
   if(previous!==grown.size){
     fx.emit(root.position,tint,root.scale.x*2.6,24)
     hud.toast(name+' grew to '+grown.size+'  ·  '+grown.metres.toFixed(1)+' m',4200)
   }
   if(stageAt(before)!==house.stage())hud.toast(name+' · '+forms[house.stage()]+' form',4000)
   if(levels)life.levelUp()
   if(levels||!promotion||time-rewardAt>1.6){
     rewardAt=time;promotion=levels>0
     gauge.reward(time,training.xp-before,levels)
   }
 }
 let shot=null,assist=null,delay=0,reset=true,mounted=false,facing=0
 const stream=dragonBreath(scene,breath,element,reduced)
 if(intro){
   egg=emberEgg(model,element);scene.add(egg.group)
   landing.set(p.x+1.27,0,p.z-.84);landing.y=floor(landing.x,landing.z)
   egg.group.position.copy(landing);egg.group.position.y+=.405
   caption=document.createElement('div')
   caption.id='hatching'
   caption.innerHTML='<small>The borrowed sun</small><strong>'+element.caption+'</strong>'
   document.getElementById('overlay').append(caption)
 }
 function hatch(){
   if(state.hatched)return
   state.hatched=true;train(30);persist()
   sound('hatch')
   fx.emit(egg.group.position,tint,.83,24)
   caption.innerHTML='<small>'+name+' &nbsp; · &nbsp; '+element.type+' hatchling</small><strong>It chose you.</strong>'
 }
 function skip(){
   if(!intro)return
   hatch();intro=false;egg.dispose();caption.remove()
   hud.toast(name+(document.body.classList.contains('usingPad')?glyph(' hatched! · L2 + → breath · ↓ pack'):' hatched!  ·  P pet  ·  N feed  ·  L breath  ·  I pack'),6800)
 }
 function earn(n){
   if(state.bond>=100||!state.hatched)return
   const from=state.bond,stage=strengthen(state,n*skills.speed('dragon'))
   if(stage){
     if(stage==='Adult'&&save.selected==null)save.selected=3
     hud.toast(stage==='Adult'?name+' trusts you to ride!   ·   Y to ride   ·   Space to fly':name+' fledged! Your dragon now joins your attacks.',5400)
     fx.emit(root.position,core,1.7,22);sound('hatch')
   }
   if(stage||n>=1||Math.floor(from/4)!==Math.floor(state.bond/4))persist()
   return stage
 }
 function care(feed){
   if(mounted)return hud.toast('Land and dismount to care for '+name)
   if(feed&&!save.meals)return hud.toast('Cook a meal for '+name+' at the campfire')
   if(time<(feed?meal:pet))return hud.toast(feed?name+' is still chewing':name+' wants to play again soon')
   if(feed){meal=time+6;save.meals--;life.feed()}else pet=time+12
   affection=time+2.2;sound('chirp')
   if(!feed&&skills.has('dragon',4))heal(12)
   if(!feed&&skills.level('dragon')>=12)life.heal(10)
   if(!feed&&knows(13))life.heal({fire:25,ice:30,dark:20}[kind])
   if(feed&&knows(17))heal({fire:20,ice:35,dark:45}[kind])
   connect(feed?(kind==='fire'?'favorite':'feed'):'pet')
   if(!feed&&memory.affection>=30)life.heal(14)
   train(feed?40:20)
   if(!earn(feed?22:8))hud.toast((feed?'Shared a meal':name+' leans into your hand')+'  ·  Bond '+Math.floor(state.bond)+' / 100')
   persist()
 }
 function command(e,alt,manual=true){
   const fail=msg=>{if(manual)hud.toast(msg)}
   if(life.resting)return fail(name+' is resting · '+life.wait+'s')
   if(alt>2)return fail('Descend with C to use '+element.attack)
   if(ritual)return fail(name+' is casting')
   if(ready>time)return fail(name+' needs '+Math.ceil(ready-time)+'s to breathe again')
   if(!e||e.dead||p.distanceTo(e.pos)>30)return fail('Face a target within 30 m')
   if(blocked(e))return fail(blocked(e))
   assist=null;shot={e,start:time,hit:false,manual};ready=time+(skills.has('dragon',8)?3.5:5)-(mastered(knows)?.75:0)
   sound('breath')
 }
 function combat(alt){
   if(ritual){
     const {e,at,start,contact}=ritual,age=time-start
     if(!ritual.hit){
       // Track the target during anticipation. Commit to a point before
       // impact so fleeing enemies can escape the area.
       if(age<contact-.14&&!e.dead&&!blocked(e))at.copy(e.pos)
       end.copy(at);end.y+=min(2.4,e.h*.5)
       if(age>=contact){ritual.hit=true;release(ritual)}
     }
     if(ritual?.hit&&ritual.combo)followThrough(ritual,age-contact)
     if(!ritual)return 0
     // Beats are only planned on contact. The elemental echo follows the
     // entire duet, including any newly unlocked partner or finale.
     if(ritual.hit){
       const finish=ritual.beats?.at(-1)?.delay
       if(ritual.echo&&age>=contact+(finish==null?.53:finish+.08))ascend(ritual)
       if(age>=contact+(finish==null?.64:finish+.2)){ritual=null;stream.hide();return 0}
     }
     const h=breathFrame(age,contact)
     return smoothstep(h,.06,.31)*(1-smoothstep(h,.59,.89))
   }
   if(assist&&time>delay&&!(linkedMove()&&meter.charge===100)){command(assist,alt,false);assist=null}
   if(!shot)return 0
   const {e,start}=shot,h=time-start
   if(h>.93||alt>2||!shot.hit&&(e.dead||blocked(e)||p.distanceTo(e.pos)>32)){
     shot=null;stream.hide();return 0
   }
   if(!shot.hit){
     end.copy(e.pos);end.y+=e.h*.52
     if(h>=.54){
       shot.hit=true
       impact(end,min(3,e.h*.62+.9))
       fx.flash(end,tint,1.8)
       if(skills.level('dragon')>=7)life.heal(5)
       train(12)
       damage(e,8,1,{amount:breathDamage(),label:name,color:tint})
     }
   }
   return smoothstep(h,0,.19)*(1-smoothstep(h,.58,.89))
 }
 function tick(dt,t,ride,alt,hero,travel,turn,solids,flight){
   time=t;age+=dt
   life.tick(dt);flinch=max(0,flinch-dt*2.9)
   if(intro){
     egg.update(age)
     if(age>1.28)hatch()
     if(age>4.6)skip()
   }
   root.visible=state.hatched
   if(!root.visible)return
   if(ride>=0||travel>dt*.5||flinch||shot||ritual||time<affection)denRest=0
   const settled=life.resting||t<denRest
   const firing=combat(alt),nuzzle=sin(PI*clamp((affection-t)/2.2,0,1))
   if(ride>=0||travel>dt*1.8)affection=0
   if(ride<0&&!intro)earn(min(.55,travel*.32))
   if(!intro&&(ride<0||ride===3)){
     const moved=ride===3?Math.hypot(travel,alt-lastAlt):travel
     training.trail=(training.trail||0)+min(moved,dt*40)
     if(training.trail>=60){training.trail-=60;train(skills.level('dragon')>=3?25:15)}
   }
   lastAlt=ride===3?alt:0
   // Fold the wings on a village visit, as in interiors. Mounted travel stays full size.
   const radius2=p.x*p.x+p.z*p.z
   const visiting=ride<0&&radius2>438**2&&radius2<482**2&&solids.some(a=>a.islander&&(a.x-p.x)**2+(a.z-p.z)**2<49)
   const young=max(0,1-(grown.metres-1)/3),vault=p.x>surfaceLimit||root.userData.indoors||visiting
   // In a duo the second rider and shared telegraphs need sight lines on foot.
   const size=vault?min(.32,grown.metres/height):compactFollower&&ride<0?min(2.5,grown.metres)/height:grown.metres/height
   const explore=mind.think(t,p,aim,!intro&&ride<0&&!vault&&!root.userData.homeGoal&&!shot&&!ritual&&!settled&&nuzzle<.01&&travel<dt*.16,scene.userData,floor,enemies,solids,life)
   let air=0,bank=0,speed=0
   if(intro){
     root.position.copy(landing)
     root.scale.setScalar(size*smoothstep(age,1.28,1.74))
     root.rotation.y=-.24
     air=.68*sin(PI*smoothstep(age,1.54,2.67))
     root.position.y+=air*.21
     reset=false
   }else if(ride===3){
     mounted=true;reset=true
     root.position.copy(p);root.rotation.y=hero.rotation.y
     // A newly selected hatchling borrows a rideable form at full bond.
     root.scale.setScalar(damp(root.scale.x,max(.91,size),4,dt))
     air=smoothstep(alt,0,1.15);bank=flight.bank;speed=travel/max(.001,dt)
     speed/=lerp(max(.01,root.scale.x),1,air)
   }else{
     mounted=false
     const {homeGoal,homeAim}=root.userData
     const motion=follow(dt,t,p,aim,root.position,size,floor,solids,reset,vault,homeGoal||explore,nuzzle,settled,reduced())
     if(motion.reset){
       root.rotation.y=atan2(-aim.x,-aim.z)-.46
       root.scale.setScalar(size)
       reset=false
     }
     root.scale.setScalar(damp(root.scale.x,size,2.4,dt))
     air=motion.air
     speed=motion.speed/size
     flight=motion
     if(homeGoal&&homeAim!=null)facing=atan2(homeGoal.x-root.position.x,homeAim-root.position.z)
     else if(shot||ritual)facing=atan2(end.x-root.position.x,end.z-root.position.z)
     else if(nuzzle>.1)facing=atan2(p.x-root.position.x,p.z-root.position.z)
     else if(mind.look&&motion.speed<.36)facing=atan2(mind.look.x-root.position.x,mind.look.z-root.position.z)
     else if(motion.steering)facing=motion.heading
     else if(air<.4&&motion.speed<.36){
       const glance=.49+.31*smoothstep(size,.65,2)
       facing=atan2(-aim.x,-aim.z)-motion.side*glance
     }
     const a=delta(root.rotation.y,facing)
     motion.turnRate=clamp(a*6,-3,3)
     root.rotation.y+=a*(1-Math.exp(-dt*(shot||ritual?18:air>.3?8:5)))
     bank=clamp(motion.bank-a*.11,-.44,.44)
   }
   if(flight)flight.wind=scene.userData.wind||0
   const pressure=max(firing,flight?.fire||0)
   const frame=pose(dt,t,speed,air,bank,nuzzle,pressure,young,flight,settled,flinch,ritual)
   const look=mind.look
   gaze=damp(gaze,look?clamp(delta(root.rotation.y,atan2(look.x-root.position.x,look.z-root.position.z)),-.72,.72):0,6,dt)
   const idle=(1-air)*(1-pressure)*(1-nuzzle)*(1-frame.walk)
   b.Neck.rotation.z-=gaze*.38
   b.Skull.rotation.z-=gaze*.53
   b.Skull.rotation.x+=idle*(kind==='ice'?.065*sin(4*t):kind==='dark'?-.075:.075)+nuzzle*.065*sin(10*t)
   b.Neck.rotation.x+=idle*(explore?-.18:mind.mood==='Standing guard'?.13:0)
   if(mounted&&flight.barrel){
     // Roll around the thorax instead of the ground-level object origin.
     const pivot=kind==='dark'?1.46:1.35
     const before=frame.bank
     frame.bank+=flight.barrel;model.rotation.z=-frame.bank
     model.position.y+=pivot*(cos(before)-cos(frame.bank))*cos(frame.pitch)
     frame.rollOffset=pivot*(sin(frame.bank)-sin(before))
   }
   footing.update(dt,frame,air,flight,intro||!!root.userData.homeGoal)
   if(mounted&&flight.barrel)model.position.x+=frame.rollOffset
   skin.update(dt,t,frame,air,intro||vault||!!root.userData.homeGoal,ritual)
   if(reduced()||vault||life.resting||root.userData.homeGoal)slipstream.clear()
   else slipstream.update(dt,flight,frame,root.scale.x,pressure)
   gauge.update(t,mounted,special(),meter.charge,meter.remaining(t),ritual,linkedMove())
   const elapsed=t-rewardAt,scale=root.scale.x
   if(elapsed<(promotion?1.6:.74)){
     b.Withers.getWorldPosition(center)
     center.y=root.position.y+scale*height*.46
     halo.draw(center,promotion?3:2,t,elapsed/(promotion?1.6:.74),scale*height)
   }else if(!life.resting&&air<.35&&speed<1&&pressure<.05){
     halo.draw(b.Breath.getWorldPosition(center),0,t,0,scale*1.12)
   }else halo.hide()
   if(t-burstAt<.84)blast.draw(point,1,t,(t-burstAt)/.84,radius)
   else blast.hide()
   if(mounted){
     b.Rider.getWorldPosition(hero.position)
     hero.rotation.x=-frame.pitch;hero.rotation.z=frame.bank
     // The front bolster clears the neck spines, even at full growth.
     hero.translateZ(-(kind==='dark'?.23:.135)*scale)
     hero.translateY((kind==='dark'?.124:.074)*scale)
     flight.roll=frame.bank-(flight.barrel||0);flight.thump=frame.thump
   }
   if(ritual){
     const h=breathFrame(time-ritual.start,ritual.contact)
     if(h<.93)stream.draw(b.Breath.getWorldPosition(origin),end,h)
     else stream.hide()
     echoes.cast(ritual,time,origin,end,p)
   }else echoes.idle(time,point,burstAt,radius)
   trails(ritual,time,p)
   if(shot)stream.draw(b.Breath.getWorldPosition(origin),end,time-shot.start)
 }
 function camera(cam,look){
   if(!intro)return 0
   const fade=reduced()?1:1-smoothstep(age,3.64,4.6)
   const d=max(1,1.33/cam.aspect)
   origin.copy(landing);origin.x+=.21;origin.y+=.89;origin.z+=(element.id==='cinder'?1.78:2.12)*d
   end.copy(landing);end.y+=.46+.145*smoothstep(age,1.28,1.77)
   cam.position.lerp(origin,fade);cam.lookAt(end.lerp(look,1-fade))
   caption.style.opacity=fade
   return fade
 }
 function recall(){
   skin.reset()
   slipstream.clear()
   skip();reset=true;meter.reset();echoes.hide();trails(null);ritual=shot=assist=null;stream.hide();burstAt=rewardAt=-10;halo.hide();blast.hide()
 }
 const breathDamage=()=>Math.round((12+Math.floor(state.bond*.22))*skills.power('dragon'))
 return {mind,sanctuary:house,relate:connect,feet:footing.legs,link,focus(){if(special())meter.add(25)},get concordCast(){return ritual?.combo?ritual:null},get concord(){return ritual?.combo??linkedMove()},get casting(){return !!ritual},castUltimate,empower,knows,kind,get ultimate(){return special()},get charge(){return meter.charge},root,element,life,hurt,impact,breath,breathDamage,tick,camera,skip,recall,care,command,earn,train,
   get growth(){return grown},
   mouth(out){return b.Breath.getWorldPosition(out)},
   tip,
   get recovery(){return {pet:Math.max(0,Math.ceil(pet-time)),feed:Math.max(0,Math.ceil(meal-time)),breath:Math.max(0,Math.ceil(ready-time))}},
   toggleAssist(){save.dragonManual=!save.dragonManual;if(save.dragonManual)assist=null;persist()},
   support(e){if(!ritual&&!life.resting&&!save.dragonManual&&state.bond>=30&&time>=ready&&!assist){assist=e;delay=time+(memory.loyalty>=40?.35:.62)}},
   get carePhase(){return time<affection?1-(affection-time)/2.2:0},
   get grown(){return dragonStage(state)==='Adult'}}
}
