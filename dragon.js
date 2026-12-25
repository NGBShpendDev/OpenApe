import {resonance,breathFrame,windup} from './dragon-cast.js'
import {echoFx} from './dragon-echo.js'
import {dragonId,chosen,ultimates} from './paths.js'
import {vitality,dragonGauge} from './dragon-vitals.js'
import {dragonAura} from './dragon-aura.js'
import {elementOf} from './dragon-elements.js'
import {dragonBreath} from './dragon-fx.js'
import {dragonMotion} from './dragon-motion.js'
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
export function drake(model){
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
 const sample=dragonMotion(kind)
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
   model.position.y=frame.bob
   model.rotation.x=frame.pitch
   model.rotation.z=-frame.bank
   for(const name in frame.angles)b[name]?.rotation.fromArray(frame.angles[name])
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

export function createDragon({enemies,handle,model,breath,echo,impacts,onRelease,scene,p,save,skills,heal,hud,fx,persist,floor,aim,blocked,damage,reduced}){
 const state=save.dragon=dragonState(save.dragon)
 const element=elementOf(state),{name,tint,core}=element
 const {root,pose,b,tip}=drake(model),goal=vector(),origin=vector(),end=vector(),landing=vector()
 scene.add(root)
 let intro=!state.hatched,age=0,time=0,egg,caption,ready=0,meal=0,affection=0,pet=0
 const training=save.skills.dragon,height=restHeight(model)
 let grown=growth(training.xp),lastAlt=0
 const life=vitality(()=>skills.level('dragon')),gauge=dragonGauge(element,life,skills,()=>handle('Digit6'))
 const kind=dragonId(element.id),knows=i=>skills.has('dragon',i)
 const special=()=>ultimates[kind][chosen(training)-18]
 const meter=resonance(),echoes=echoFx(scene,echo,element,kind,reduced)
 let ritual=null
 function link(){
   if(!special()||life.resting||ritual||!state.hatched)return
   meter.link(time)
   hud.toast(meter.charge===100?'Concord · Cast 6 within 5s for +20%':'Concord · Dragon charge '+meter.charge+'%')
 }
 function castUltimate(e){
   const move=special()
   if(!move)return hud.toast('Train a dragon ultimate in Skills · K')
   if(life.resting)return hud.toast(name+' is resting')
   if(ritual||shot&&!shot.hit)return hud.toast(name+' is casting')
   if(meter.charge<100)return hud.toast('Land dragon attacks · '+meter.charge+'%')
   if(!e||e.dead||blocked(e))return hud.toast('Face an unguarded enemy')
   const variant=chosen(training),contact=windup(kind,variant)
   ritual={move,variant,contact,e,start:time,linked:meter.release(time),at:e.pos.clone(),hit:false}
   shot=assist=null;affection=0;stream.hide()
   sound('breath')
 }
 function release({move,at,variant,linked}){
   const [label,,,power,range]=move
   impact(at,range)
   sound('impact');fx.seal(at,tint,range*1.8);fx.flash(at,tint,3)
   hud.toast((linked?'Concord +20% · ':name+' · ')+label)
   for(const target of enemies){
     if(target.dead||blocked(target)||target.pos.distanceTo(at)>range)continue
     fx.emit(target.pos,core,2,12)
     damage(target,8,1,{amount:Math.round(breathDamage()*power*(linked?1.2:1)),label,color:tint,variant})
   }
   if(kind==='fire'&&variant===19){life.heal(life.max);heal(40)}
   train(25)
   onRelease(variant,kind)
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
   flinch=1
   fx.emit(root.position,0xff7d51,root.scale.x*1.6,7)
   if(life.resting){
     if(ritual&&!ritual.hit)meter.add(100)
     ritual=shot=assist=null;stream.hide();echoes.hide()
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
   if(levels)life.levelUp()
   if(levels||!promotion||time-rewardAt>1.6){
     rewardAt=time;promotion=levels>0
     gauge.reward(time,training.xp-before,levels)
   }
 }
 let shot=null,assist=null,delay=0,reset=true,mounted=false,facing=0,walking=0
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
   hud.toast(name+' hatched!  ·  P pet  ·  N feed  ·  L breath  ·  I pack',6800)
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
   if(!feed&&knows(13))life.heal({fire:25,ice:30,dark:20}[kind])
   if(feed&&knows(17))heal({fire:20,ice:35,dark:45}[kind])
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
   assist=null;shot={e,start:time,hit:false};ready=time+(skills.has('dragon',8)?3.5:5)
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
     if(age>=contact+.64){ritual=null;stream.hide();return 0}
     const h=breathFrame(age,contact)
     return smoothstep(h,.06,.31)*(1-smoothstep(h,.59,.89))
   }
   if(assist&&time>delay){command(assist,alt,false);assist=null}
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
   const firing=combat(alt),nuzzle=sin(PI*clamp((affection-t)/2.2,0,1))
   if(ride>=0||travel>dt*1.8)affection=0
   if(ride<0&&!intro)earn(min(.55,travel*.32))
   if(!intro&&(ride<0||ride===3)){
     const moved=ride===3?Math.hypot(travel,alt-lastAlt):travel
     training.trail=(training.trail||0)+min(moved,dt*40)
     if(training.trail>=60){training.trail-=60;train(15)}
   }
   lastAlt=ride===3?alt:0
   const young=max(0,1-(grown.metres-1)/3),vault=p.x>800||root.userData.indoors
   const size=vault?min(.32,grown.metres/height):grown.metres/height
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
     air=smoothstep(alt,0,1.15);bank=flight.bank;speed=travel/dt
   }else{
     mounted=false
     // Give a large companion room to turn its muzzle back towards the
     // player. Keep the tail clear of the chase camera.
     const extra=max(0,size-.65)
     const side=lerp(1.31+1.29*size+extra*.9,.36+size*2.42,nuzzle)
     const ahead=.63+extra*3.45*(1-.65*nuzzle)
     goal.set(p.x-aim.z*side+aim.x*ahead,0,p.z+aim.x*side+aim.z*ahead)
     // Prefer the open shoulder when a tree, wall or villager occupies the other one.
     const occupied=()=>solids.some(a=>Math.hypot(goal.x-a.x,goal.z-a.z)<a.r+size*.74)
     if(occupied()){
       goal.x+=aim.z*side*2;goal.z-=aim.x*side*2
       if(occupied()){
         goal.x=p.x-aim.z*side+aim.x*(ahead+size*1.65)
         goal.z=p.z+aim.x*side+aim.z*(ahead+size*1.65)
         if(vault&&occupied())goal.copy(p).addScaledVector(aim,-1.25)
       }
     }
     const homeGoal=root.userData.homeGoal
     if(homeGoal)goal.copy(homeGoal)
     const ground=floor(goal.x,goal.z)
     let distance=Math.hypot(goal.x-root.position.x,goal.z-root.position.z)
     if(reset||distance>13){
       distance=0;root.position.copy(goal);root.position.y=ground;root.scale.setScalar(size)
       root.rotation.y=atan2(-aim.x,-aim.z)-.46
       reset=false
     }
     walking=damp(walking,travel/dt>1.1||distance>1?1:0,6,dt)
     air=vault?0:max(smoothstep(p.y-ground,.43,1.6),walking*smoothstep(distance,.47,1.5))
     goal.y=homeGoal?ground+.18:max(ground,p.y-.15)+nuzzle*max(0,1.05-2.09*size)+air*(.69+.1*sin(4*t))
     const dx=goal.x-root.position.x,dz=goal.z-root.position.z
     root.position.lerp(goal,1-Math.exp(-dt*(nuzzle?7:4)))
     root.position.y=max(root.position.y,floor(root.position.x,root.position.z))
     root.scale.setScalar(damp(root.scale.x,size,2.4,dt))
     speed=min(7,4*Math.hypot(dx,dz))/size
     if(homeGoal&&root.userData.homeAim)facing=atan2(goal.x-root.position.x,root.userData.homeAim-root.position.z)
     else if(shot||ritual)facing=atan2(end.x-root.position.x,end.z-root.position.z)
     else if(nuzzle>.1)facing=atan2(p.x-root.position.x,p.z-root.position.z)
     else if(distance>.34||walking>.54)facing=atan2(dx,dz)
     else if(walking<.05){
       const glance=.49+.31*smoothstep(size,.65,2)
       facing=atan2(-aim.x,-aim.z)+((goal.x-p.x)*aim.z-(goal.z-p.z)*aim.x>0?glance:-glance)
     }
     const a=delta(root.rotation.y,facing)
     root.rotation.y+=a*(1-Math.exp(-dt*(shot||ritual?18:6)));bank=clamp(-a*.29,-.32,.32)
   }
   const pressure=max(firing,flight?.fire||0)
   const frame=pose(dt,t,speed,air,bank,nuzzle,pressure,young,flight,life.resting,flinch,ritual)
   gauge.update(t,mounted,special(),meter.charge,meter.remaining(t),ritual)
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
     flight.roll=frame.bank;flight.thump=frame.thump
   }
   if(ritual){
     const h=breathFrame(time-ritual.start,ritual.contact)
     if(h<.93)stream.draw(b.Breath.getWorldPosition(origin),end,h)
     else stream.hide()
     echoes.cast(ritual,time,origin,end)
   }else echoes.idle(time,point,burstAt,radius)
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
   skip();reset=true;meter.reset();echoes.hide();ritual=shot=assist=null;stream.hide();burstAt=rewardAt=-10;halo.hide();blast.hide()
 }
 const breathDamage=()=>Math.round((12+Math.floor(state.bond*.22))*skills.power('dragon'))
 return {link,get casting(){return !!ritual},castUltimate,empower,knows,kind,get ultimate(){return special()},get charge(){return meter.charge},root,element,life,hurt,impact,breath,breathDamage,tick,camera,skip,recall,care,command,earn,train,
   get growth(){return grown},
   mouth(out){return b.Breath.getWorldPosition(out)},
   tip,
   get recovery(){return {pet:Math.max(0,Math.ceil(pet-time)),feed:Math.max(0,Math.ceil(meal-time)),breath:Math.max(0,Math.ceil(ready-time))}},
   toggleAssist(){save.dragonManual=!save.dragonManual;if(save.dragonManual)assist=null;persist()},
   support(e){if(!ritual&&!life.resting&&!save.dragonManual&&state.bond>=30&&time>=ready&&!assist){assist=e;delay=time+.62}},
   get carePhase(){return time<affection?1-(affection-time)/2.2:0},
   get grown(){return dragonStage(state)==='Adult'}}
}
