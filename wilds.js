import * as T from 'three'
import {dialog} from './ui.js'
import {river,canopy,training,challenges,dives,rewards} from './wild-travel.js'
import {distanceTo,wall} from './parkour.js'

const {hypot,abs,sin,cos,min,max}=Math
export function createWilds({save,p,scene,model,height,world,sites,fx,hud,persist,sound}){
 const course=training(save),water=river(),grip=canopy()
 const spawn=(id,x,y,z)=>{
   const o=model.getObjectByName(id).clone()
   o.position.set(x,y,z);scene.add(o)
   return o
 }
 // The top meets the existing mantle platform. The root follows a ramp
 // beneath the individual steps sampled by the ankle solver.
 const landing=world.solids.find(a=>a.x===0&&a.z===24.92&&a.top!=null)
 if(landing){
   const x=landing.x-landing.w,z=landing.z
   const stairs=wall(x-2,z,2,.87,landing.top)
   stairs.stairs=landing.top-height(x-4.32,z)
   world.solids.push(stairs)
   const mesh=spawn('WestStair',x,landing.top,z)
   mesh.scale.y=stairs.stairs/4
   mesh.receiveShadow=true
 }
 const limbs=sites.filter(s=>s.tree&&(s.z<22||abs(s.x)>30)&&height(s.x,s.z)>=0).map(site=>{
   const {x,z}=site,y=height(x,z),side=x<0?1:-1
   const mesh=spawn('Bough',x,y,z)
   if(side<0)mesh.rotation.y=Math.PI
   return {x,y,z,site,mesh,live:true,side}
 })
 const shells=dives.map(([x,z],i)=>{
   const y=height(x,z),mesh=spawn('Nacre',x,y,z)
   mesh.material=mesh.material.clone()
   mesh.material.emissive.setHex(0x35decd)
   const leaves=[-1,1].map(sign=>{
     const a=x+sign*1.21,b=z+.8
     return spawn('Kelp',a,height(a,b)-.04,b)
   })
   return {mesh,x,y,z,leaves}
 })
 const mist=new T.Color(0x205358)
 const ceiling=new T.Mesh(new T.CircleGeometry(55,40),new T.MeshBasicMaterial({color:0x92e9db,transparent:true,opacity:.51,depthWrite:false}))
 ceiling.rotation.x=Math.PI/2;ceiling.visible=false;scene.add(ceiling)
 const tint=document.createElement('div'),gauge=document.createElement('aside')
 tint.style.cssText='position:fixed;inset:0;pointer-events:none;background:linear-gradient(#3adfc02b,#036c844d 55%,#05334996);opacity:0'
 gauge.style.cssText='position:fixed;z-index:3;left:50%;bottom:25%;transform:translateX(-50%);max-width:88vw;border:1px solid #88d8ce88;background:#081f28db;color:#e8fff2;padding:9px 16px;border-radius:12px;text-align:center;font:600 13px/1.4 system-ui;pointer-events:none'
 gauge.innerHTML='<span></span><div style="height:4px;margin-top:6px;background:#45737a;border-radius:3px;overflow:hidden"><div style="height:100%;transform-origin:left"></div></div>'
 const bar=gauge.lastChild.firstChild
 gauge.hidden=true
 document.getElementById('overlay').prepend(tint,gauge)
 const count=()=>course.book.shells.filter(Boolean).length
 const state={cameraDip:0,idle:0,sit:false,run:0,roll:0,canopy:null,swim:0,depth:0,reach:0,look:0}
 let charge=0,gestureTime=0
 function win(id){
   if(id==null||!course.event(id))return
   hud.toast(challenges[id][0]+'  ·  '+rewards[course.rank-1])
   sound('take');fx.emit(p,0xffcf68,1.7,13);persist()
 }
 return {state,water,grip,limbs,win,get rank(){return course.rank},
   reset(){
     water.reset();grip.reset();course.reset()
     charge=gestureTime=state.cameraDip=state.run=state.roll=state.idle=state.swim=0
     state.sit=false;state.canopy=null
     gauge.hidden=true;tint.style.opacity='0';ceiling.visible=false
   },
   journal(){
     const entries=challenges.map(([title,info],i)=>'<p><strong style="color:#ffda94">'+(course.book.done[i]?'✓ ':'◇ ')+title+(i===3?' · '+count()+'/3':'')+'</strong><br>'+info+'</p>').join('')
     const prizes=rewards.map((reward,i)=>'<div style="color:'+(i<course.rank?'#98e8c0':'#dad6bb')+'">'+(i<course.rank?'✓':i+1)+'  ·  '+reward+'</div>').join('')
     dialog('Mire trails','<div style="max-height:57vh;overflow:auto;line-height:1.44"><b>Complete in any order</b>'+entries+'<h3>Mastery</h3>'+prizes+
       '<p>Hold Shift to run on knuckles. Jump toward a banded tree and hold Space. Move to climb or circle the trunk. Press Space again to leap away, or C to drop. Jump along the path under a blue grip and release Space to launch.</p><p>Dive with C, surface with Space. Press End to sit and move to stand.</p></div>',null,'Traversal  ·  '+course.rank+' / 5')
   },
   gesture(kind){state.action=kind;gestureTime=.78},
   drive(dt,t,canRun){
     for(const l of limbs){
       l.live=!(l.site.ready>t)
       l.mesh.visible=l.live&&hypot(l.x-p.x,l.z-p.z)<53
     }
     charge=canRun?min(.7,charge+dt):0
     state.run=T.MathUtils.smoothstep(charge,.24,.57)
     return state.run
   },
   branch(dt,v,input,solids){
     return grip.advance(dt,p,v,limbs,input,(x,y,z,l)=>!solids.some(a=>
       hypot(a.x-l.x,a.z-l.z)>.05&&distanceTo(a,x,z)<.405&&(a.top==null||a.top>y+.06)))
   },
   land(dt,kind,impact,roll){
     if(course.line(dt,kind))win(0)
     if(roll&&impact>9.5){state.roll=1;sound('roll');win(4)}
     else state.roll=max(0,state.roll-dt/.51)
   },
   tick(dt,t,still,near,angle){
     state.canopy=grip.active;state.swim=water.blend;state.depth=water.depth
     state.dive=water.vertical
     state.idle=still?state.idle+dt:0
     if(!still)state.sit=false
     state.cameraDip=T.MathUtils.damp(state.cameraDip,state.sit?.67:state.run*.62,9,dt)
     state.rain=scene.userData.rain||0
     const focus=near?Math.atan2(near.x-p.x,near.z-p.z)-angle:0
     state.look=T.MathUtils.damp(state.look,Math.atan2(sin(focus),cos(focus))||0,6,dt)
     gestureTime=max(0,gestureTime-dt)
     state.reach=sin(Math.PI*gestureTime/.78)**2
     for(const [i,d] of shells.entries()){
       const range=hypot(d.x-p.x,d.z-p.z)
       d.mesh.visible=range<26&&!course.book.shells[i]
       for(const leaf of d.leaves){
         leaf.visible=range<26
         if(leaf.visible)leaf.rotation.z=.095*sin(t*1.7+leaf.position.x)
       }
       if(!d.mesh.visible)continue
       d.mesh.material.emissiveIntensity=.47+.33*sin(t*3+i)
       if(water.depth>.48&&range<1.46&&p.y<d.y+1.05){
         course.book.shells[i]=true;save.pearls=(save.pearls||0)+1
         d.mesh.visible=false;fx.emit(p,0x87ffe7,1.8,9)
         if(count()===dives.length)win(3)
         else{hud.toast('River pearl  ·  '+count()+' / 3');sound('take');persist()}
       }
     }
     gauge.hidden=!water.active
     if(water.active){
       const msg=water.forced?'Out of breath · Surfacing':water.breath<.24?'Low breath · Hold Space':'C dive   ·   Space rise'
       const label=msg+'   ·   '+water.depth.toFixed(1)+' m   ·   '+count()+'/3 pearls'
       if(gauge.firstChild.textContent!==label)gauge.firstChild.textContent=label
       bar.style.transform='scaleX('+water.breath+')'
       bar.style.background=water.breath<.24?'#ff9863':'#79fbe2'
     }
     return state
   },
   atmosphere(){
     if(!ceiling.visible)return
     scene.fog.color.lerp(mist,.88)
     scene.fog.density=.102
   },
   camera(cam,look){
     const sub=T.MathUtils.smoothstep(water.depth,.08,.68)
     if(water.active){
       look.y=T.MathUtils.lerp(look.y,p.y+1.08,water.blend)
       cam.y=max(height(cam.x,cam.z)+.31,T.MathUtils.lerp(cam.y,p.y+1.39,sub))
     }
     ceiling.visible=water.active&&cam.y<0
     if(ceiling.visible)ceiling.position.set(p.x,.01,p.z)
     const opacity=ceiling.visible?String(sub):'0'
     if(tint.style.opacity!==opacity)tint.style.opacity=opacity
   }
 }
}
