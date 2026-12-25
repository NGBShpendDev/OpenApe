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
 let flap=0,stride=0,lift=0,pace=0
 function pose(dt,t,speed,air,bank,nuzzle,fire,young){
   lift=damp(lift,air,6,dt)
   pace=damp(pace,min(1,speed*.45),9,dt)
   flap+=dt*(5.4+young*4.2)
   stride+=dt*min(16,speed*3.1)
   const walk=pace*(1-lift),breath=sin(2.6*t),beat=sin(flap),wag=1+2*nuzzle
   model.position.y=lift*(.104*cos(flap)+.12)+.036*walk*(1-cos(2*stride))
   model.rotation.z=lift*bank
   b.Withers.rotation.x=.022*breath-.09*lift
   b.Neck.rotation.x=.047*sin(t*2.1)-.24*lift-.22*nuzzle
   b.Nape.rotation.z=.095*sin(1.8*t)*(1-fire)+.23*nuzzle
   b.Skull.rotation.set(.18*lift+.04*breath+.22*nuzzle+.07*fire,.062*sin(1.9*t)+.23*nuzzle,.11*sin(1.05*t)*(1-fire))
   b.Mandible.rotation.x=-.55*fire-.13*nuzzle*(1+sin(14*t))
   const blink=.22+.78*smoothstep(Math.abs((t+1.7)%4.3-2),0,.1)
   for(let i=0;i<7;i++){
     const q=b['Tail'+i]
     q.rotation.z=wag*.091*sin(2.24*t-i*.56)+bank*.17
     q.rotation.x=-.017-.016*sin(2*t-i*.6)+lift*.026*cos(flap*.5-i*.4)
   }
   for(const s of [1,-1]){
     b['Lid'+s].scale.z=blink
     const side=s>0?'L':'R',wing=b['Wing'+side]
     wing.scale.set(lerp(.46,1,lift),lerp(.71,1,lift),1)
     wing.rotation.set(0,-s*lerp(.075+.025*breath,.01+.39*beat,lift),-s*.29*(1-lift))
     b['Carpus'+side].rotation.y=-s*lerp(.16,.13*sin(flap-.68),lift)
     b['Fan'+side].rotation.y=s*lerp(.69,.14*cos(flap),lift)
     for(const front of [true,false]){
       const leg=(front?'Fore':'Hind')+side
       const step=s*(front?1:-1),swing=step*sin(stride)*walk,flex=max(0,step*cos(stride))*walk
       b[leg].rotation.x=.38*swing+(front?-.58:-.31)*lift
       b[leg+'Shin'].rotation.x=(front?1:-1)*(.46*flex+.46*lift)
       b[leg+'Paw'].rotation.x=-.3*swing-.72*lift
     }
   }
 }
 return {root,pose,b}
}

// A jagged equator separates the two shell halves. Each sector breaks free.
function emberEgg(model){
 const group=new T.Group(),bits=[]
 let scales
 model.traverse(o=>{if(o.material?.name==='Petrol scales')scales=o.material})
 const shell=new T.MeshStandardMaterial({color:0x545057,metalness:0,roughness:.83,side:T.DoubleSide,
   map:scales?.map,normalMap:scales?.normalMap})
 const light=glow(0xffb74c,1.5,.6)
 group.add(light)
 const core=new T.Mesh(new T.SphereGeometry(.285,48,32),new T.MeshBasicMaterial({color:0xffc455}))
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

export function createDragon({model,scene,p,save,hud,fx,persist,floor,aim,blocked,damage,reduced}){
 const state=save.dragon=dragonState(save.dragon)
 const {root,pose,b}=drake(model),goal=vector(),origin=vector(),end=vector(),landing=vector()
 scene.add(root)
 let intro=!state.hatched,age=0,time=0,egg,caption,ready=0,meal=0,affection=0,pet=0
 let shot=null,assist=null,delay=0,reset=true,mounted=false,facing=0,walking=0
 const fire=Array.from({length:15},(_,i)=>{
   const o=glow(i%3===0?0xffdc65:0xff5512,1)
   o.visible=false;scene.add(o);return o
 })
 if(intro){
   egg=emberEgg(model);scene.add(egg.group)
   landing.set(p.x+1.27,0,p.z-.84);landing.y=floor(landing.x,landing.z)
   egg.group.position.copy(landing);egg.group.position.y+=.405
   caption=document.createElement('div')
   caption.id='hatching'
   caption.innerHTML='<small>The borrowed sun</small><strong>One ember escaped the king’s crown.</strong>'
   document.getElementById('overlay').append(caption)
 }
 function hatch(){
   if(state.hatched)return
   state.hatched=true;persist()
   sound('hatch')
   fx.emit(egg.group.position,0xffb551,.83,24)
   caption.innerHTML='<small>Cinder &nbsp; · &nbsp; Hatchling</small><strong>It chose you.</strong>'
 }
 function skip(){
   if(!intro)return
   hatch();intro=false;egg.dispose();caption.remove()
   hud.toast('Cinder hatched!  ·  P pet  ·  N feed  ·  L fire  ·  I pack',6800)
 }
 function earn(n){
   if(state.bond>=100||!state.hatched)return
   const from=state.bond,stage=strengthen(state,n)
   if(stage){
     if(stage==='Adult'&&save.selected==null)save.selected=3
     hud.toast(stage==='Adult'?'Cinder is grown!   ·   Y to ride   ·   Space to fly':'Cinder fledged! Your dragon now joins your attacks.',5400)
     fx.emit(root.position,0xffe7a0,1.7,22);sound('hatch')
   }
   if(stage||n>=1||Math.floor(from/4)!==Math.floor(state.bond/4))persist()
   return stage
 }
 function care(feed){
   if(mounted)return hud.toast('Land and dismount to care for Cinder')
   if(feed&&!save.meals)return hud.toast('Cook a meal for Cinder at the campfire')
   if(time<(feed?meal:pet))return hud.toast(feed?'Cinder is still chewing':'Cinder wants to play again soon')
   if(feed){meal=time+6;save.meals--}else pet=time+12
   affection=time+2.2;sound('chirp')
   if(!earn(feed?22:8))hud.toast((feed?'Shared a meal':'Cinder leans into your hand')+'  ·  Bond '+Math.floor(state.bond)+' / 100')
   persist()
 }
 function command(e,alt,manual=true){
   const fail=msg=>{if(manual)hud.toast(msg)}
   if(alt>2)return fail('Descend with C to breathe fire')
   if(ready>time)return fail('Cinder needs '+Math.ceil(ready-time)+'s to breathe again')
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
     shot=null;fire.forEach(o=>o.visible=false);return 0
   }
   if(!shot.hit){
     end.copy(e.pos);end.y+=e.h*.52
     if(h>=.54){
       shot.hit=true
       fx.emit(end,0xff782c,1.7,15)
       damage(e,8,1,{amount:12+Math.floor(state.bond*.22),label:'Cinder',color:'#ffbf63'})
     }
   }
   return smoothstep(h,0,.19)*(1-smoothstep(h,.58,.89))
 }
 function flame(){
   b.Breath.getWorldPosition(origin)
   const h=time-shot.start
   fire.forEach((o,i)=>{
     const f=(i/14)*smoothstep(h,.13,.54)+(1-i/14)*smoothstep(h,.55,.92)
     o.visible=h>.13;o.position.lerpVectors(origin,end,f)
     o.position.y+=sin(PI*f)*(.16+.13*sin(i*17+time*19))
     o.scale.setScalar((.45+f*1.62)*(1+.26*sin(i*41+time*27)))
     o.material.opacity=(1-smoothstep(h,.65,.92))*.86
   })
 }
 function tick(dt,t,ride,alt,hero,travel,turn,solids){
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
     air=smoothstep(alt,0,1.15);bank=clamp(-turn/dt*.065,-.36,.36);speed=travel/dt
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
   pose(dt,t,speed,air,bank,nuzzle,firing,young)
   if(mounted)b.Rider.getWorldPosition(hero.position)
   if(shot)flame()
 }
 function camera(cam,look){
   if(!intro)return 0
   const fade=reduced()?1:1-smoothstep(age,3.64,4.6)
   const d=max(1,1.33/cam.aspect)
   origin.copy(landing);origin.x+=.21;origin.y+=.89;origin.z+=1.78*d
   end.copy(landing);end.y+=.46+.145*smoothstep(age,1.28,1.77)
   cam.position.lerp(origin,fade);cam.lookAt(end.lerp(look,1-fade))
   caption.style.opacity=fade
   return fade
 }
 function recall(){
   skip();reset=true;shot=assist=null;fire.forEach(o=>o.visible=false)
 }
 return {root,tick,camera,skip,recall,care,command,earn,
   support(e){if(state.bond>=30&&time>=ready&&!assist){assist=e;delay=time+.62}},
   get carePhase(){return time<affection?1-(affection-time)/2.2:0},
   get grown(){return dragonStage(state)==='Adult'}}
}
