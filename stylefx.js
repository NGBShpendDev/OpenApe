import {artEffects} from './branch-fx.js'
import {ultimateWakes,wakeMaterial,rippleMaterial} from './ultimate-wakes.js'
import {strikeFlow} from './strike-flow.js'
import {comboMaterial,createFinishers} from './combo-fx.js'
import {weaponTrail} from './weapon-trail.js'
import * as T from 'three'
import {height} from './world.js'
import {glow,load} from './scene.js'
import {strikeFx} from './strikefx.js'
import {spells} from './magic.js'
import {tint} from './styles.js'

const {PI,sin,cos,max,min,atan2}=Math,tau=PI*2
const V=(...args)=>new T.Vector3(...args)
const up=(p,h)=>p.clone().add(V(0,h,0))
const ease=u=>1-(1-u)**3
const fade=u=>min(1,u*10,(1-u)*2)
const palette={wave:0x4cdfff,fork:0xffdf7b,hail:0x80deff,flame:0xff5b21,fault:0xffa248}
const variants={magic:[0xffb236,0x7baaff],staff:[0xcaff83,0xff8239],elements:[0x86ecff,0xff5217],
  warden:[0xffd06a,0x5effdc],sky:[0xfc89f0,0x71cdff]}
const colorOf=a=>a.m.variant?variants[a.id][a.m.variant-18]:palette[a.m.form]??tint(a.id)

// Tapered crescent with a flared leading edge and a softer trailing edge.
// All attacks reuse the same two geometries, even during a multi-hit spin.
function crescent(span,steps){
 const g=new T.BufferGeometry(),pos=[],light=[],idx=[],uv=[]
 for(let j=0;j<=steps;j++){
   const u=j/steps,angle=(u-.5)*span,w=sin(PI*u)**.72
   // Thin illuminated edge, a translucent wash and a counterstroke.
   // Vertex alpha keeps overlapping sweeps from washing out the arena.
   for(const [offset,h,k,alpha] of [[-.27,0,.36,0],[-.21,.018,1,.55],[-.196,.02,.6,.05],
       [-.05,.041,.81,.46],[-.014,.052,1.8,1],[.002,.05,1,.71],[.029,0,.5,0]]){
     const r=1+offset*w
     pos.push(sin(angle)*r,h*w,cos(angle)*r)
     light.push(k,k,k,alpha*w)
     uv.push(u,(offset+.27)/.299)
   }
   if(j)for(let k=j*7;k<j*7+6;k++)idx.push(k-7,k,k+1,k-7,k+1,k-6)
 }
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(light,4))
 return g
}

// Draw the hot edge and trailing filaments together. Sample the mist tile
// along the stroke to break up the wash without adding another sprite layer.
function edgeMaterial(tint,atlas){
 return new T.ShaderMaterial({
   vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
   uniforms:{tint:{value:new T.Color(tint)},atlas:{value:atlas},age:{value:0},spin:{value:1},fade:{value:0}},
   vertexShader:`
     varying vec4 edge;
     varying vec2 st;
     void main(){
       edge=color;
       st=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec4 edge;
     varying vec2 st;
     uniform vec3 tint;
     uniform sampler2D atlas;
     uniform float spin,age,fade;
     void main(){
       float along=spin<0.?1.-st.x:st.x;
       float flow=along-age*.33;
       float mist=texture2D(atlas,.045+.41*vec2(fract(flow*2.2),st.y)).r;
       float strand=pow(.5+.5*cos(st.y*52.+flow*8.+2.4*mist),6.);
       float front=exp(-85.*pow(abs(along-(.32+.66*age)),2.));
       float blade=smoothstep(.82,.86,st.y)*(1.-smoothstep(.87,.94,st.y));
       float detail=.14+.52*mist+.42*strand+.68*blade;
       vec3 col=tint*edge.r*(.88+mist)+vec3(blade*(.42+front)+strand*.24);
       float opacity=edge.a*fade*clamp(detail+.45*front,0.,1.);
       gl_FragColor=vec4(col,opacity);
       #include <colorspace_fragment>
     }`
 })
}

export function createStyleFx(scene,hero,p,fx,combat,forms,ornaments,shapes,reduced,impacts,comboForms,flowForms,insignia){
 const low=new URLSearchParams(location.search).get('low')==='1'
 const active=[],short=crescent(PI*1.09,low?32:56),wide=crescent(tau*.99,low?44:64)
 // Reuse common trail materials and instance buffers across actions.
 // Pool only a bounded number of idle batches, keyed by mesh and capacity.
 const spare=new Map()
 const ripple=new T.RingGeometry(.22,1,low?48:80)
 ripple.userData.ripple=true
 const geo=name=>forms.getObjectByName(name).geometry
 const shard=flowForms.getObjectByName('Splinter').geometry,matrix=new T.Object3D()
 // Turn the Blender light mask into polished edges, with a bright spine.
 for(const name of ['Pinions','Diadem','Lancet','Spire']){
   const colors=geo(name).attributes.color
   const values=[]
   for(let i=0;i<colors.count;i++){
     const k=colors.getX(i),edge=k**8
     values.push(.15+k*.65+edge*2,.13+.75*k+edge*3,.2+.8*k+edge*1.7)
   }
   geo(name).setAttribute('color',new T.Float32BufferAttribute(values,3))
 }
 const trace=weaponTrail(scene,hero,low,reduced)
 function add(o,d,run,owner){
   scene.add(o);active.push({o,d,run,owner,age:0})
   return o
 }
 function mesh(g,color,count=0){
   const key=g.id+'/'+count
   const cached=spare.get(key)?.pop()
   if(cached){
     if(cached.material.isShaderMaterial)cached.material.uniforms.tint.value.setHex(color)
     else cached.material.color.setHex(color)
     cached.material.opacity=0
     return cached
   }
   const material=g===ripple?rippleMaterial(color,impacts.atlas):
     g.userData.wake?wakeMaterial(color,impacts.atlas):
     g.userData.combo||g.userData.flow?comboMaterial(color,impacts.atlas,!!g.userData.flow):
     g===short||g===wide?edgeMaterial(color,impacts.atlas):
     new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,vertexColors:!!g.attributes.color,side:T.DoubleSide})
   material.forceSinglePass=true
   const o=count?new T.InstancedMesh(g,material,count):new T.Mesh(g,material)
   if(count){o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage)}
   if(count||g===short||g===wide||g===ripple)o.userData.fxKey=key
   return o
 }
 function batch(g,c,n,d,pose,owner,opacity=1){
   const o=mesh(g,c,n)
   add(o,d,u=>{
     o.material.opacity=opacity*fade(u)*(g===geo('Spire')?.55:.86)
     if(g.userData.combo||g.userData.flow){
       const uniforms=o.material.uniforms
       uniforms.fade.value=o.material.opacity*(reduced()?.72:1)
       uniforms.progress.value=reduced()?.42:u
     }
     for(let i=0;i<n;i++){
       matrix.rotation.set(0,0,0);matrix.scale.setScalar(1)
       pose(matrix,u,i,i*tau/n)
       matrix.updateMatrix();o.setMatrixAt(i,matrix.matrix)
     }
     o.instanceMatrix.needsUpdate=true
   },owner)
 }
 function arc(at,c,r,yaw,tilt=0,full=false,d=.39,spin=1){
   const o=mesh(full?wide:short,c)
   o.position.copy(at)
   add(o,d,u=>{
     const size=r*(.5+.62*ease(u))
     o.scale.set(size,size*(1-u),size)
     const calm=reduced(),uniforms=o.material.uniforms
     o.rotation.set(0,yaw+spin*(u-.34)*(calm?.45:full?3:1.6),tilt,'YZX')
     uniforms.spin.value=spin
     uniforms.age.value=calm?.45:u
     uniforms.fade.value=(1-u*u)*(calm?.56:.98)
   })
 }
 // All simultaneous hit showers share a fixed buffer, including crowd hits.
 const capacity=low?72:150
 const debris=mesh(shard,0xffffff,capacity),dust=[],paint=new T.Color()
 debris.visible=false;scene.add(debris)
 function burst(at,c,r,n=32){
   dust.push({origin:at.clone(),c,r,age:0,n:min(capacity,reduced()?4:low?Math.ceil(n*.62):n)})
 }
 // Local hit streaks share the crowd buffer. Their axes follow the cut,
 // lift or dive. The origin stays on the struck surface after knockback.
 function sparks(at,c,yaw,angle,spread,inward=false){
   if(reduced())return
   dust.push({origin:at.clone(),c,age:0,n:low?6:10,yaw,angle,spread,inward})
 }
 function updateDust(dt){
   if(!dust.length)return
   let count=0
   for(let k=dust.length-1;k>=0;k--){
     const group=dust[k],{origin,c,r,n}=group
     const streak=group.angle!==undefined
     const u=(group.age+=dt)/(streak?.31:.64)
     if(u>=1){dust.splice(k,1);continue}
     const fade=(1-u)**.6
     paint.setHex(c).multiplyScalar(fade)
     for(let i=0;i<n&&count<capacity;i++){
       if(streak){
         const a=group.angle+group.spread*((i+.5)/n-.5)
         const v=group.inward?1-u*u:ease(u)
         const radius=(.77+.26*(i%3))*v
         const x=cos(a)*radius,z=.32*sin(i*7)*v
         const dx=sin(group.yaw),dz=cos(group.yaw)
         matrix.position.set(origin.x+dz*x+dx*z,origin.y+sin(a)*radius-.36*u*u,origin.z-dx*x+dz*z)
         matrix.rotation.set(-a,group.yaw+PI/2,0,'YXZ')
         matrix.scale.set(.041*fade,.028*fade,(.19+.1*(i%3))*fade)
       }else{
         const b=i*tau/n,distance=(.2+.8*(i*13%31)/31)*r*ease(u)
         matrix.position.set(origin.x+distance*sin(b),origin.y+.3+(1.3+i%6*.44)*4*u*(1-u)-u,origin.z+distance*cos(b))
         matrix.rotation.set(u*3,b,0,'YXZ')
         matrix.scale.set(.036*fade,.075*fade,(.12+.36*(1-u))*(1-u))
       }
       matrix.updateMatrix()
       debris.setMatrixAt(count,matrix.matrix)
       debris.setColorAt(count++,paint)
     }
   }
   debris.count=count;debris.visible=!!count
   if(count){
     debris.instanceMatrix.needsUpdate=true
     debris.instanceColor.needsUpdate=true
   }
 }
 const strokes=strikeFx(shapes,p,batch,low,reduced)
 const glyph=id=>ornaments.getObjectByName(id).geometry
 // A three-dimensional spell aperture expands away from the staff's socket.
 function castSpell(i,origin,dir,color){
   strokes.lens(i,origin,dir)
   const yaw=atan2(dir.x,dir.z)
   const shape=i===3?'elements':i===1?'staff':'magic'
   const speed=reduced()?0:[1,1.6,-1.4,.4,2][i]
   batch(glyph(shape),color,low?4:7,i===4?.46:.34,(q,u,j,b)=>{
     const a=b+u*speed,r=(.38+.56*ease(u))*(i===2?1-u*.7:1)
     q.position.copy(origin).addScaledVector(dir,.15+u*(i===0?1.35:.48))
     q.position.x+=cos(yaw)*sin(a)*r;q.position.y+=cos(a)*r;q.position.z-=sin(yaw)*sin(a)*r
     q.rotation.set(0,yaw,-a,'YXZ')
     if(i===4)q.position.y+=u*1.65
     q.scale.setScalar((i===3?.36:.26)*fade(u))
   })
 }
 // Stream the optional final beat without holding up entry to the world.
 const wakes=ultimateWakes(load('ultimate-wakes'),batch,low,reduced)
 const flow=strikeFlow(flowForms,p,batch,low,reduced,wakes)
 const finishLink=createFinishers(comboForms,p,batch,low,reduced)
 function spires(at,c,r,scale,dir){
   const origin=at.clone()
   const toward=atan2(p.x-origin.x,p.z-origin.z)
   const n=dir?Math.ceil(r/2):12
   batch(geo('Spire'),c,n,.89,(q,u,i,b)=>{
     const v=min(1,max(0,u*1.36-(dir?i*.4/n:i%3*.09)))
     const growth=sin(PI*v**.58)
     q.position.copy(origin)
     if(dir){
       q.position.addScaledVector(dir,(i+.5)*r/n)
       q.position.y=max(.05,height(q.position.x,q.position.z))
     }
     else q.position.add(V(r*sin(b),0,r*cos(b)))
     q.rotation.set(.25,dir?atan2(dir.x,dir.z):b,0,'YXZ')
     // Open the caster's view down Fault Line as the ridge travels away.
     const near=dir?1-T.MathUtils.smoothstep(i/n,0,.6):T.MathUtils.smoothstep(cos(b-toward),.12,.9)
     const size=growth*scale*(.7+i%3*.19)
     q.scale.set(size,size*(1-.66*near),size)
   })
 }
 function begin(a){
   if(a.raptor||a.harvest)arts.followThrough(a)
   strokes.begin(a)
   const {m,dir}=a,f=m.form,c=colorOf(a),d=m.contact,yaw=atan2(dir.x,dir.z)
   if(f==='guard')flow.technique(a,[],c)
   const at=a.remote?a.center.clone():p.clone()
   const flame=glow(c,1.4)
   add(flame,d,u=>{
     hero.tip.getWorldPosition(flame.position)
     flame.scale.setScalar((m.ultimate?3.5:1.45)*sin(PI*u))
   },a)
   if(m.ultimate)fx.seal(at,c,6,null,a.remote?pos=>{
     pos.copy(a.e.pos);pos.y+=.22
   }:null)
   if(a.branch||m.ultimate||f==='guard'){
     const n=low?4:7
     batch(glyph(a.id),c,n,d+.06,(q,u,i,b)=>{
       const first=m.variant===18,calm=reduced()
       let angle=yaw+b+(calm?0:u*.77),r=1.45-.56*u,h=.28+u*1.48,tilt=0
       // Anticipation stays on the player's side of the arena. Leave
       // the target-side glyphs free to communicate the impact footprint.
       if(m.variant&&!calm){
         const side=i%2?1:-1,k=(i+.5)/n
         if(f==='wheel'){
           angle=yaw+b+(first?4:-2)*u
           h=first?.86+.35*sin(b+4*u):.23+2.18*u*u
           tilt=first?PI/2:PI*u
         }else if(f==='volcano'){
           r=first?2.1-u:.7+.8*u
           h=first?2.4-1.96*u:.15+u*u*(1+k)
           tilt=first?-.72:.54
         }else if(f==='dome'){
           angle=yaw+(k-.5)*(first?3.5-2*u:1.6+3*u)
           h=first?2.1-1.42*u:.39+1.91*u
           r=first?1.12:1.1+.77*u
         }else if(f==='comet'){
           angle=yaw+PI+side*(first?1-u:.3+u)
           r=.43+.94*k
           h=.54+k+(first?1-u:u)
           tilt=side*(first?.78:1.4)
         }else if(f==='orrery'){
           angle=yaw+b+(first?2.3:-2.3)*u
           r=first?1.67-1.4*u:.37+u*1.22
           h=first?.46+2.13*u:2.39-1.6*u
           tilt=first?u:-u
         }
       }
       q.position.set(p.x+r*sin(angle),p.y+h,p.z+r*cos(angle))
       q.rotation.set(0,angle,tilt,'YXZ')
       q.scale.setScalar((m.variant?.76:.55)*fade(u))
     },a)
   }
   if(a.id==='sky'){
     batch(geo('Pinions'),m.variant?c:0x986aff,2,d+.19,(q,u,i)=>{
       const side=i?1:-1,s=(m.ultimate?1:.54)*sin(PI*u)**.55
       q.position.copy(p).addScaledVector(dir,-.24);q.position.y+=1.39
       q.rotation.set(0,yaw+side*.37*sin(PI*u),side*(.53-.95*u),'YXZ')
       q.scale.set(side*s,s,s)
     },a)
   }
   if(f==='orrery'){
     const target=up(at,a.e.h*.52)
     batch(geo('Diadem'),m.variant?c:0x92f3ff,7,d,(q,u,i,b)=>{
       const r=(1-u**5)*4.3
       const spin=reduced()?0:u*3,side=sin(b+spin)*r
       q.position.copy(a.e.pos)
       q.position.x+=side*dir.z;q.position.z-=side*dir.x
       q.position.y+=a.e.h*.52+cos(b+spin)*r
       q.rotation.set(0,yaw,spin,'YXZ');q.scale.setScalar(.54*fade(u))
     },a)
     fx.seal(target,c,11,dir,pos=>{pos.copy(a.e.pos);pos.y+=a.e.h*.52})
   }
   if(f==='dome'){
     batch(geo('Lancet'),m.variant?c:0x58ffbe,11,1.58,(q,u,i)=>{
       const b=yaw+(i-5)*.397,r=6.2*(m.radius||9)/9
       q.position.copy(at).add(V(r*sin(b),0,r*cos(b)))
       q.rotation.y=b
       q.scale.set(1.14,1.6*min(1,max(0,u*3.8-.08*Math.abs(i-5)))*(1-u**9),1)
     },a)
   }
   if(a.id==='elements'){
     const source=V(),dest=V(),path=V(),calm=reduced()
     let pitch,heading,length
     batch(shard,c,calm?4:low?9:16,d,(q,u,i,b)=>{
       // Gather at the live socket, then trail toward the moving hit point.
       if(!i){
         hero.tip.getWorldPosition(source)
         dest.copy(a.e.pos);dest.y+=a.e.h*.45
         path.subVectors(dest,source)
         length=min(.62,path.length()*.033)
         pitch=-atan2(path.y,Math.hypot(path.x,path.z));heading=atan2(path.x,path.z)
       }
       const v=u**(1.28+(i%4)*.21),r=sin(v*PI)*(calm?.2:.57)
       const side=r*sin(b+(calm?0:u*5))
       q.position.lerpVectors(source,dest,v)
       q.position.x+=dir.z*side;q.position.z-=dir.x*side
       q.position.y+=r*(1+cos(b+(calm?0:u*5)))
       q.scale.set(.056,.056,.18+length*sin(v*PI))
       q.rotation.set(pitch,heading,0,'YXZ')
     },a)
   }
 }
 function contact(a,point,r,victims,reacted){
   const {m,dir,beat}=a,ult=m.ultimate,f=m.form,at=point.clone()
   let c=colorOf(a)
   if(f==='volcano'&&!m.variant)c=[0x62dfff,0xff5921,0xffdf7b][beat]
   const yaw=atan2(dir.x,dir.z),height=a.remote?a.e.h*.46:1
   const center=up(at,height)
   // Each pulse follows the same target snapshot and beat as damage.
   const kind=f==='volcano'?(m.variant===18?'ice':m.variant===19?'fire':['ice','fire','storm'][beat]):
     f==='orrery'?(m.variant===19?'ice':m.variant===18?'sun':'storm'):
     ({flame:'fire',wave:'water',hail:'ice',fork:'storm',fault:'dust',toll:'ward',return:'ward',
       bash:'ward',dome:'ward',comet:'wind',dive:'wind',rise:'wind',smash:'dust',wheel:'dust'})[f]
   if(kind&&(ult||victims.length||a.remote)){
     const hit=!ult&&!a.remote&&victims.length?up(victims[0].pos,victims[0].h*.4):center
     impacts.burst(kind,hit,min(r||3,ult?7:4.6),ult||reacted)
   }
   strokes.contact(a,at,r,victims)
   flow.technique(a,victims,c)
   const spin=f==='spin'||f==='wheel'||f==='gale'||f==='cut'&&a.chain===2
   const reverse=(beat+a.chain)%2?-1:1
   if(a.id==='staff'||f==='wing'||f==='glide'||f==='gale'||f==='bash'){
     const slam=f==='smash'||f==='wheel'&&beat===3&&m.variant!==18
     const tilt=slam?0:spin?.21*reverse:f==='cross'?.78*reverse:.38*reverse
     const origin=slam?up(at,.22):center
     const size=f==='thrust'||f==='glide'?3:r
     arc(origin,c,size,yaw,tilt,spin||slam,.35,reverse)
     arc(up(origin,.18),0xfff5c8,size*.82,yaw,tilt*1.3,spin||slam,.23,reverse)
     if(slam)fx.seal(at,c,r*1.6)
   }else if(f!=='return'&&f!=='fork'&&f!=='fault'){
     arc(up(at,.24),c,r||2,yaw,0,true,.52)
     if(ult||reacted||a.id==='warden')fx.seal(at,c,max(3,r*1.9))
   }
   if(f==='comet'||f==='dive'||f==='rise'||f==='dome'||f==='orrery'||f==='toll'){
     for(let j=0;j<(reduced()||a.branch?1:ult?3:2);j++)arc(up(at,.43+j*.59),j===1?0xffedb4:c,(r||4)*(.53+.17*j),yaw,.24*(j-1),true,.48+.11*j)
   }
   if(f==='fault')spires(p,c,m.reach,1.13,dir)
   if(f==='return'||f==='fork'||f==='volcano'&&!m.variant&&beat===2||f==='orrery'&&m.variant!==19){
     const from=f==='return'?hero.tip.getWorldPosition(V()):up(at,15)
     combat.lightning(from,center,c)
     for(const e of victims)if(e!==a.e)combat.lightning(center,up(e.pos,e.h*.48),c)
   }
   if(f==='dome'||f==='comet'||f==='volcano'){
     const front=mesh(ripple,c),uniforms=front.material.uniforms
     uniforms.kind.value=f==='comet'?0:f==='dome'?1:2
     front.position.copy(at);front.position.y+=.18
     front.rotation.set(-PI/2,0,yaw)
     add(front,.74,u=>{
       const calm=reduced()
       front.scale.setScalar(r*(calm?.84:.19+.99*ease(u)))
       uniforms.age.value=calm?.45:u
       uniforms.fade.value=fade(u)*(calm?.46:.95)
     })
   }
   if(!victims.length&&m.power&&!ult)return
   if(!kind&&(ult||reacted))burst(center,c,r||4,ult?48:20)
   if(ult||victims.length)fx.flash(center,c,ult?4.5:1.5)
   const light=glow(reacted?0xb6ffff:c,1)
   light.position.copy(center)
   if(!a.remote&&!ult&&victims.length){
     const target=victims.includes(a.e)?a.e:victims[0]
     light.position.copy(target.pos).addScaledVector(dir,-min(.92,target.h*.22))
     light.position.y+=target.h*.48
   }
   add(light,.43,u=>{
     light.scale.setScalar((ult?6:3.2)*(1+u))
     light.material.opacity=.84*(1-u)
   })
   if(!ult&&!reacted&&f!=='smash'&&!victims.length)burst(center,c,1.8,14)
   if(victims.length&&!ult&&a.branch){
     const angle=f==='rise'?PI/2:f==='dive'||f==='smash'||f==='fault'?-PI/2:
       a.id==='staff'&&f!=='thrust'?(reverse===1?.42:PI-.42):PI/2
     const spread=a.id==='warden'?PI:a.id==='elements'||f==='thrust'?tau:1.48
     sparks(light.position,c,yaw,angle,spread)
   }
   for(const e of victims.slice(0,4)){
     const point=up(e.pos,e.h*.47)
     if(point.distanceTo(center)>.75)burst(point,c,1.24,10)
   }
 }
 function tide(choice){
   const at=p.clone(),c=choice==='harbor'?0x57ffd9:0xffc356
   at.y+=.2
   arc(at,c,2.6,0,.12,true,.68)
   arc(at,c,1.8,1,-.22,true,.56,-1)
   batch(shard,c,14,.86,(q,u,i,b)=>{
     const r=1.7-.9*u,a=b+u*2
     q.position.copy(at)
     q.position.x+=r*sin(a);q.position.z+=r*cos(a)
     q.position.y+=u*(2+i%3*.52)
     q.rotation.set(.2,a,.46);q.scale.set(.07,.32,.07)
   })
 }
 // A successful defense throws the equipped style's crest away from
 // the actual intercept. Keep the start fixed through the recovery roll.
 function defend(id,direction,parry){
   const at=p.clone(),dir=direction.clone()
   dir.y=0;dir.normalize()
   const yaw=atan2(dir.x,dir.z)
   if(!reduced())batch(glyph(id),tint(id),parry?6:4,parry?.38:.29,(q,u,i,b)=>{
     const r=(.28+.78*ease(u))*(parry?1:.7)
     q.position.copy(at).addScaledVector(dir,parry?.86+.52*u:-.68*u)
     q.position.x+=cos(yaw)*r*sin(b);q.position.z-=sin(yaw)*r*sin(b)
     q.position.y+=(parry?1.3:.81)+r*cos(b)
     q.rotation.set(0,yaw,-b,'YXZ')
     q.scale.setScalar((parry?.47:.28)*fade(u))
   })
   if(parry)burst(up(at,1.25).add(dir),tint(id),1.38,12)
 }
 function reflect(e){
   const dir=e.pos.clone().sub(p).normalize()
   strokes.reflect(dir)
   fx.seal(up(p,1.3).add(dir),0x7bffe1,3,dir)
   burst(up(p,1.4),0x90ffda,2)
 }
 function tick(dt,a){
   // Both projectile and technique contacts have resolved for this frame.
   impacts.tick(dt)
   updateDust(dt);trace(dt,a)
   for(let i=active.length-1;i>=0;i--){
     const x=active[i],o=x.o
     x.age+=dt
     if(x.age>=x.d||x.owner&&x.owner!==a){
       active.splice(i,1);scene.remove(o)
       const key=o.userData.fxKey
       if(key){
         if(!spare.has(key))spare.set(key,[])
         const bucket=spare.get(key)
         if(bucket.length<(o.isInstancedMesh?1:4)){bucket.push(o);continue}
       }
       o.material.dispose()
       if(o.isInstancedMesh)o.dispose()
     }else x.run(x.age/x.d)
   }
 }
 function spellHit(i,point,charged,branch){
   if(!branch)flow.spell(i,point,spells[i].color)
   strokes.spellHit(i,point,charged)
   if(branch)sparks(point,spells[i].color,atan2(point.x-p.x,point.z-p.z),i===4?-PI/2:PI/2,
     i===4?1.3:i===3?PI:tau,i===2)
 }
 const arts=artEffects({p,insignia,hero,combat,fx,batch,geo,glyph,low,reduced,arc,burst,impacts,spires})
 const hues={fire:0xff6923,dark:0xbf76ff,ice:0x91ebff,lightning:0xffde75,water:0x46dfff,wind:0x77ffc9}
 function duelBegin(a){
   const {m,id}=a,c=hues[m.element],calm=reduced()
   const flame=glow(c,1.32)
   add(flame,m.contact,u=>{
     hero.tip.getWorldPosition(flame.position)
     flame.scale.setScalar((m.ultimate&&!calm?2.7:1.18)*sin(PI*u))
   },a)
   if(!m.ultimate||calm)return
   const origin=p.clone(),n=low?4:8
   const yaw=atan2(a.dir.x,a.dir.z),crown=m.route==='crown'
   // A separate silhouette for each school. Stage it behind or outside
   // the caster, leaving the centre clear for threat indicators.
   if(id==='sky'){
     batch(geo('Pinions'),crown?0xff9847:0xbca5ff,2,m.duration,(q,u,i)=>{
       const side=i?1:-1,size=(crown?1.04:.86)*fade(u)
       q.position.copy(p).addScaledVector(a.dir,-.23);q.position.y+=1.38
       q.position.x+=a.dir.z*side*.36;q.position.z-=a.dir.x*side*.36
       q.rotation.set(.15,yaw+side*.26,side*(-.17+.32*cos(PI*u*4)),'YXZ')
       q.scale.set(side*size,size,size)
     },a,.54)
   }else if(id==='magic'){
     batch(geo('Diadem'),crown?0xde8dff:0x8edcff,n,m.duration,(q,u,i,b)=>{
       const angle=b+(crown?-1:1)*u*3.7,r=1.42+sin(PI*u)*.42
       q.position.copy(p).addScaledVector(a.dir,crown?u**3*9:-.57)
       q.position.x+=r*sin(angle)*a.dir.z;q.position.z-=r*sin(angle)*a.dir.x
       q.position.y+=2.19+r*cos(angle)
       q.rotation.set(0,yaw,-angle,'YXZ')
       q.scale.setScalar(.29*fade(u))
     },a,.66)
   }else if(id==='warden'){
     batch(geo('Lancet'),crown?c:0x62ffcb,n,m.duration,(q,u,i)=>{
       const b=yaw+(i/(n-1)-.5)*3.4,r=crown?5-3*u:1.56+u*3
       q.position.copy(origin).add(V(sin(b)*r,0,cos(b)*r))
       q.rotation.y=b;q.scale.set(.8,1.65*fade(u),.8)
     },a)
   }else if(id==='elements'){
     batch(shard,crown?0xff693a:0x66ddff,n*2,m.duration,(q,u,i,b)=>{
       const r=.7+4*u,angle=b+u*4,h=crown?3.9*(1-u)**2:.16+1.88*sin(PI*u)
       q.position.copy(origin).add(V(sin(angle)*r,h,cos(angle)*r))
       q.rotation.set(crown?2.7:1.22,angle,.27,'YXZ')
       q.scale.set(.16,.86,.16).multiplyScalar(fade(u))
     },a)
   }else{
     batch(glyph('staff'),crown?0xfab662:0xffe69b,n,m.duration,(q,u,i,b)=>{
       const angle=b+u*7,r=crown?3.6-2*u:1.32+3.4*u
       q.position.copy(origin).add(V(sin(angle)*r,.66+sin(angle+u*3)*.41,cos(angle)*r))
       q.rotation.set(0,angle,crown?.32:1.31,'YXZ')
       q.scale.set(.47,1.75,.47).multiplyScalar(fade(u))
     },a)
   }
   fx.seal(origin,c,4)
   batch(glyph(id),c,n,m.contact+.15,(q,u,i,b)=>{
     const angle=b+u*3.7,r=3.4*(1-u)+.48
     q.position.copy(origin).add(V(r*sin(angle),.18+u*(1.4+i%2),r*cos(angle)))
     q.rotation.set(.23,angle,PI*u);q.scale.setScalar(.42*sin(PI*u))
   })
 }
 function duelContact(a,at,victims,element){
   const {m,dir,id,beat}=a,c=hues[element],last=beat===a.beats.length-1
   const yaw=atan2(dir.x,dir.z),calm=reduced(),ring=m.area==='ring',ult=m.ultimate
   const tip=hero.tip.getWorldPosition(V()),spot=victims[0]?.pos||at
   if(m.area==='line'||m.area==='splash'){
     const end=victims.length?up(spot,.95):m.area==='splash'?up(at,.6):up(p,1).addScaledVector(dir,m.reach)
     if(!calm)combat.lightning(tip,end,c)
   }else if(!ult||id==='staff'||id==='sky')arc(up(at,ult?.65+beat*.16:.94),c,calm?1.36:min(m.reach,ult?3.7:2.8),yaw,m.form==='rise'?1.24:m.heavy?-.42:.19,ring,.27,beat%2?-1:1)
   if(!victims.length&&!ult)return
   const kind=({water:'ice',lightning:'storm',dark:'soul'})[element]||element
   impacts.burst(kind,spot,calm?1.1:ult&&last?4:m.heavy?2:1.25,ult&&last&&!calm)
   if(calm)return
   if(ult){
     if(id==='sky'||id==='magic'&&last)combat.lightning(up(spot,6).add(V(beat%2?2:-2,0,1)),spot,c)
     if(last){
       fx.seal(at,c,ring?m.reach*1.8:5);fx.flash(spot,c,2)
       if(id==='warden'||id==='elements')spires(at,c,m.reach*.85,1.03)
       else burst(up(at,.27),c,4,low?12:29)
     }
   }else if(m.crush||a.timed)fx.seal(spot,c,2.55)
 }
 return {...arts,duelBegin,duelContact,begin,contact,tick,reflect,defend,tide,finishLink,castSpell,spellHit,clear:()=>tick(Infinity)}
}
