import {elementOf} from './dragon-elements.js'
import {dragonBreath} from './dragon-fx.js'
import {dragonMotion} from './dragon-motion.js'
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
     o.castShadow=o.receiveShadow=true
     o.frustumCulled=false
     if(o.material.map)o.material.map.anisotropy=4
   }
 })
 const sample=dragonMotion()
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
 return {root,pose,b}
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

export function createDragon({model,breath,scene,p,save,hud,fx,persist,floor,aim,blocked,damage,reduced}){
 const state=save.dragon=dragonState(save.dragon)
 const element=elementOf(state),{name,tint,core}=element
 const {root,pose,b}=drake(model),goal=vector(),origin=vector(),end=vector(),landing=vector()
 scene.add(root)
 let intro=!state.hatched,age=0,time=0,egg,caption,ready=0,meal=0,affection=0,pet=0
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
   state.hatched=true;persist()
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
   const from=state.bond,stage=strengthen(state,n)
   if(stage){
     if(stage==='Adult'&&save.selected==null)save.selected=3
     hud.toast(stage==='Adult'?name+' is grown!   ·   Y to ride   ·   Space to fly':name+' fledged! Your dragon now joins your attacks.',5400)
     fx.emit(root.position,core,1.7,22);sound('hatch')
   }
   if(stage||n>=1||Math.floor(from/4)!==Math.floor(state.bond/4))persist()
   return stage
 }
 function care(feed){
   if(mounted)return hud.toast('Land and dismount to care for '+name)
   if(feed&&!save.meals)return hud.toast('Cook a meal for '+name+' at the campfire')
   if(time<(feed?meal:pet))return hud.toast(feed?name+' is still chewing':name+' wants to play again soon')
   if(feed){meal=time+6;save.meals--}else pet=time+12
   affection=time+2.2;sound('chirp')
   if(!earn(feed?22:8))hud.toast((feed?'Shared a meal':name+' leans into your hand')+'  ·  Bond '+Math.floor(state.bond)+' / 100')
   persist()
 }
 function command(e,alt,manual=true){
   const fail=msg=>{if(manual)hud.toast(msg)}
   if(alt>2)return fail('Descend with C to use '+element.attack)
   if(ready>time)return fail(name+' needs '+Math.ceil(ready-time)+'s to breathe again')
   if(!e||e.dead||p.distanceTo(e.pos)>30)return fail('Face a target within 30 m')
   if(blocked(e))return fail(blocked(e))
   assist=null;shot={e,start:time,hit:false};ready=time+5
   sound('breath')
 }
 function combat(alt){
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
       fx.emit(end,tint,1.7,15)
       damage(e,8,1,{amount:12+Math.floor(state.bond*.22),label:name,color:tint})
     }
   }
   return smoothstep(h,0,.19)*(1-smoothstep(h,.58,.89))
 }
 function tick(dt,t,ride,alt,hero,travel,turn,solids,flight){
   time=t;age+=dt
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
   const young=1-state.bond/100,vault=p.x>800
   const size=vault?.27:.31+.34*(1-young)
   let air=0,bank=0,speed=0
   if(intro){
     root.position.copy(landing)
     root.scale.setScalar(.31*smoothstep(age,1.28,1.74))
     root.rotation.y=-.24
     air=.68*sin(PI*smoothstep(age,1.54,2.67))
     root.position.y+=air*.21
     reset=false
   }else if(ride===3){
     mounted=true;reset=true
     root.position.copy(p);root.rotation.y=hero.rotation.y
     root.scale.setScalar(1)
     air=smoothstep(alt,0,1.15);bank=flight.bank;speed=travel/dt
   }else{
     mounted=false
     const side=lerp(1.31+1.29*size,.36+size*1.89,nuzzle)
     goal.set(p.x-aim.z*side+aim.x*.63,0,p.z+aim.x*side+aim.z*.63)
     // Prefer the open shoulder when a tree, wall or villager occupies the other one.
     const occupied=()=>solids.some(a=>Math.hypot(goal.x-a.x,goal.z-a.z)<a.r+size*.74)
     if(occupied()){
       goal.x+=aim.z*side*2;goal.z-=aim.x*side*2
       if(occupied())goal.copy(p).addScaledVector(aim,-1.25)
     }
     const ground=floor(goal.x,goal.z)
     let distance=Math.hypot(goal.x-root.position.x,goal.z-root.position.z)
     if(reset||distance>13){
       distance=0;root.position.copy(goal);root.position.y=ground;root.scale.setScalar(size)
       root.rotation.y=atan2(-aim.x,-aim.z)-.46
       reset=false
     }
     walking=damp(walking,travel/dt>1.1||distance>1?1:0,6,dt)
     air=vault?0:max(smoothstep(p.y-ground,.43,1.6),walking*smoothstep(distance,.47,1.5))
     goal.y=max(ground,p.y-.15)+nuzzle*max(0,1.05-2.09*size)+air*(.69+.1*sin(4*t))
     const dx=goal.x-root.position.x,dz=goal.z-root.position.z
     root.position.lerp(goal,1-Math.exp(-dt*(nuzzle?7:4)))
     root.position.y=max(root.position.y,floor(root.position.x,root.position.z))
     root.scale.setScalar(damp(root.scale.x,size,6,dt))
     speed=min(7,4*Math.hypot(dx,dz))/size
     if(shot)facing=atan2(end.x-root.position.x,end.z-root.position.z)
     else if(nuzzle>.1)facing=atan2(p.x-root.position.x,p.z-root.position.z)
     else if(distance>.34||walking>.54)facing=atan2(dx,dz)
     else if(walking<.05)facing=atan2(-aim.x,-aim.z)+((goal.x-p.x)*aim.z-(goal.z-p.z)*aim.x>0?.49:-.49)
     const a=delta(root.rotation.y,facing)
     root.rotation.y+=a*(1-Math.exp(-dt*(shot?18:6)));bank=clamp(-a*.29,-.32,.32)
   }
   const frame=pose(dt,t,speed,air,bank,nuzzle,max(firing,flight?.fire||0),young,flight)
   if(mounted){
     b.Rider.getWorldPosition(hero.position)
     hero.rotation.x=-frame.pitch;hero.rotation.z=frame.bank
     flight.roll=frame.bank;flight.thump=frame.thump
   }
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
   skip();reset=true;shot=assist=null;stream.hide()
 }
 return {root,element,breath,tick,camera,skip,recall,care,command,earn,
   mouth(out){return b.Breath.getWorldPosition(out)},
   tip(s,out){
     const side=s>0?'L':'R'
     // Future rigs may supply tip sockets. The existing rig uses the outer digit.
     if(b['Tip'+side])return b['Tip'+side].getWorldPosition(out)
     return b['Fan'+side].localToWorld(out.set(s*2.11,-.528,-.65))
   },
   support(e){if(state.bond>=30&&time>=ready&&!assist){assist=e;delay=time+.62}},
   get carePhase(){return time<affection?1-(affection-time)/2.2:0},
   get grown(){return dragonStage(state)==='Adult'}}
}
