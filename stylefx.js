import * as T from 'three'
import {glow} from './scene.js'
import {tint} from './styles.js'

const {PI,sin,cos,max,min,atan2}=Math,tau=PI*2
const V=(...args)=>new T.Vector3(...args)
const up=(p,h)=>p.clone().add(V(0,h,0))
const ease=u=>1-(1-u)**3
const fade=u=>min(1,u*10,(1-u)*2)
const palette={wave:0x4cdfff,fork:0xffdf7b,hail:0x80deff,flame:0xff5b21,fault:0xffa248}
const colorOf=a=>palette[a.m.form]??tint(a.id)

// Tapered crescent with a flared leading edge and a softer trailing edge.
// All attacks reuse the same two geometries, even during a multi-hit spin.
function crescent(span){
 const g=new T.BufferGeometry(),pos=[],light=[],idx=[]
 for(let j=0;j<=64;j++){
   const u=j/64,angle=(u-.5)*span,w=sin(PI*u)**.72
   for(const [r,h,k] of [[1-.33*w,0,.015],[1-.045*w,.036*w,.5],[1,.052*w,1],[1+.024*w,0,.03]]){
     pos.push(sin(angle)*r,h,cos(angle)*r)
     light.push(k*w,k*w,k*w)
   }
   if(j)for(let k=j*4;k<j*4+3;k++)idx.push(k-4,k,k+1,k-4,k+1,k-3)
 }
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(light,3))
 return g
}

export function createStyleFx(scene,hero,p,fx,combat,forms){
 const active=[],short=crescent(PI*1.09),wide=crescent(tau*.99)
 const geo=name=>forms.getObjectByName(name).geometry
 const shard=new T.OctahedronGeometry(1),matrix=new T.Object3D()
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
 // Keep the weapon trail in world space so the blade follows both the grip
 // animation and the collision-corrected travel of the player.
 const history=[],ribbon=new T.BufferGeometry(),indices=[],colors=[]
 const coords=new T.BufferAttribute(new Float32Array(12*3*3),3)
 coords.setUsage(T.DynamicDrawUsage)
 for(let i=0;i<12;i++){
   const k=3*i,g=1-i/12
   colors.push(.02*g,.01*g,0,g,.9*g,.68*g,.1*g,.05*g,.01*g)
   if(i)indices.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1)
 }
 ribbon.setAttribute('position',coords)
 ribbon.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 ribbon.setIndex(indices)
 const trail=mesh(ribbon,0xffbc57)
 trail.material.blending=T.AdditiveBlending
 trail.frustumCulled=trail.visible=false;scene.add(trail)
 function trace(dt,a){
   for(const row of history)row.age+=dt
   while(history.at(-1)?.age>.145)history.pop()
   if(a&&(a.id==='staff'||a.id==='sky')){
     trail.material.color.setHex(tint(a.id))
     history.unshift({age:0,tip:hero.tip.getWorldPosition(V()),grip:hero.staff.getWorldPosition(V())})
     if(history.length>12)history.pop()
   }
   trail.visible=history.length>=2
   if(!trail.visible)return
   const q=V()
   for(const [i,row] of history.entries()){
     for(const [j,r] of [.66,.04,0].entries()){
       q.copy(row.tip).lerp(row.grip,r*(1-row.age/.145))
       coords.setXYZ(i*3+j,q.x,q.y,q.z)
     }
   }
   coords.needsUpdate=true
   trail.material.opacity=.63*(1-history[0].age/.145)
   ribbon.setDrawRange(0,(history.length-1)*12)
 }
 function add(o,d,run,owner){
   scene.add(o);active.push({o,d,run,owner,age:0})
   return o
 }
 function mesh(g,color,count=0){
   const material=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,
     vertexColors:!!g.attributes.color,blending:g===short||g===wide?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide})
   material.forceSinglePass=true
   const o=count?new T.InstancedMesh(g,material,count):new T.Mesh(g,material)
   if(count)o.frustumCulled=false
   return o
 }
 function batch(g,c,n,d,pose,owner){
   const o=mesh(g,c,n)
   add(o,d,u=>{
     o.material.opacity=fade(u)*(g===geo('Spire')?.55:.86)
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
     o.rotation.set(0,yaw+spin*(u-.34)*(full?3:1.6),tilt,'YZX')
     o.material.opacity=(1-u*u)*1.45
   })
 }
 function burst(at,c,r,n=32){
   const origin=at.clone()
   batch(shard,c,n,.64,(q,u,i,b)=>{
     const distance=(.2+.8*(i*13%31)/31)*r*ease(u)
     q.position.copy(origin).add(V(distance*sin(b),.3+(1.3+i%6*.44)*4*u*(1-u)-u,distance*cos(b)))
     q.rotation.set(u*3,b,0,'YXZ')
     q.scale.set(.036,.075,(.12+.36*(1-u))*(1-u))
   })
 }
 function spires(at,c,r,scale,dir){
   const origin=at.clone()
   batch(geo('Spire'),c,dir?10:12,.89,(q,u,i,b)=>{
     const v=min(1,max(0,u*1.36-(dir?i*.04:i%3*.09)))
     const growth=sin(PI*v**.58)
     q.position.copy(origin)
     if(dir)q.position.addScaledVector(dir,i*2+1)
     else q.position.add(V(r*sin(b),0,r*cos(b)))
     q.rotation.set(.25,dir?atan2(dir.x,dir.z):b,0,'YXZ')
     q.scale.setScalar(growth*scale*(.7+i%3*.19))
   })
 }
 function begin(a){
   const {m,dir}=a,f=m.form,c=colorOf(a),d=m.contact,yaw=atan2(dir.x,dir.z)
   const at=a.remote?a.center.clone():p.clone()
   const flame=glow(c,1.4)
   add(flame,d,u=>{
     hero.tip.getWorldPosition(flame.position)
     flame.scale.setScalar((m.ultimate?3.5:1.45)*sin(PI*u))
   },a)
   if(m.ultimate)fx.seal(at,c,6)
   if(a.id==='sky'){
     batch(geo('Pinions'),0x986aff,2,d+.19,(q,u,i)=>{
       const side=i?1:-1,s=(m.ultimate?1:.54)*sin(PI*u)**.55
       q.position.copy(p).addScaledVector(dir,-.24);q.position.y+=1.39
       q.rotation.set(0,yaw+side*.37*sin(PI*u),side*(.53-.95*u),'YXZ')
       q.scale.set(side*s,s,s)
     },a)
   }
   if(f==='orrery'){
     const target=up(at,a.e.h*.52)
     batch(geo('Diadem'),0x92f3ff,7,d,(q,u,i,b)=>{
       const r=(1-u**5)*4.3
       q.position.copy(target).add(V(sin(b+3*u)*r,cos(b+3*u)*r,0).applyAxisAngle(V(0,1,0),yaw))
       q.rotation.set(0,yaw,u*3,'YXZ');q.scale.setScalar(.54*fade(u))
     },a)
     fx.seal(target,c,11,dir)
   }
   if(f==='dome'){
     batch(geo('Lancet'),0x58ffbe,11,1.58,(q,u,i)=>{
       const b=yaw+(i-5)*.397,r=6.2
       q.position.copy(at).add(V(r*sin(b),0,r*cos(b)))
       q.rotation.y=b
       q.scale.set(1.14,1.6*min(1,max(0,u*3.8-.08*Math.abs(i-5)))*(1-u**9),1)
     },a)
   }
   if(a.id==='elements'){
     const source=hero.tip.getWorldPosition(V()),dest=up(at,a.e.h*.45)
     batch(shard,c,16,d,(q,u,i,b)=>{
       const v=u**1.6,r=sin(v*PI)*.62
       q.position.copy(source).lerp(dest,v).add(V(r*sin(b+u*6),r*cos(b+u*6)+r,r*cos(b)))
       q.scale.set(.06,.06,.42);q.rotation.y=yaw
     },a)
   }
 }
 function contact(a,point,r,victims,reacted){
   const {m,dir,beat}=a,ult=m.ultimate,f=m.form,at=point.clone()
   let c=colorOf(a)
   if(f==='volcano')c=[0x62dfff,0xff5921,0xffdf7b][beat]
   const yaw=atan2(dir.x,dir.z),height=a.remote?a.e.h*.46:1
   const center=up(at,height)
   const spin=f==='spin'||f==='wheel'||f==='gale'||f==='cut'&&a.chain===2
   const reverse=(beat+a.chain)%2?-1:1
   if(a.id==='staff'||f==='wing'||f==='glide'||f==='gale'||f==='bash'){
     const slam=f==='smash'||f==='wheel'&&beat===3
     const tilt=slam?0:spin?.21*reverse:.38*reverse
     const origin=slam?up(at,.22):center
     const size=f==='thrust'||f==='glide'?3:r
     arc(origin,c,size,yaw,tilt,spin||slam,.35,reverse)
     arc(up(origin,.18),0xfff5c8,size*.82,yaw,tilt*1.3,spin||slam,.23,reverse)
     if(slam)spires(at,c,3,.74)
   }else if(f!=='return'&&f!=='fork'){
     arc(up(at,.24),c,r||2,yaw,0,true,.52)
     if(ult||reacted||a.id==='warden')fx.seal(at,c,max(3,r*1.9))
   }
   if(f==='comet'||f==='dive'||f==='rise'||f==='dome'||f==='orrery'||f==='toll'){
     for(let j=0;j<3;j++)arc(up(at,.43+j*.59),j===1?0xffedb4:c,(r||4)*(.53+.17*j),yaw,.24*(j-1),true,.48+.11*j)
   }
   if(f==='fault')spires(p,c,0,1.13,dir)
   if(f==='hail'||f==='flame'||f==='volcano'&&beat<2)spires(at,c,r*.48,ult?2.48:1.08)
   if(f==='return'||f==='fork'||f==='volcano'&&beat===2||f==='orrery'){
     const from=f==='return'?hero.tip.getWorldPosition(V()):up(at,15)
     combat.lightning(from,center,c)
     for(const e of victims)if(e!==a.e)combat.lightning(center,up(e.pos,e.h*.48),c)
   }
   if(f==='dome'||f==='comet'||f==='volcano'){
     const sun=mesh(geo('Diadem'),0xffde8b)
     sun.position.copy(at);sun.position.y+=.29
     add(sun,.74,u=>{
       sun.rotation.set(-PI/2,0,u*.65)
       sun.scale.setScalar(r*ease(u)*.54);sun.material.opacity=fade(u)
     })
   }
   if(ult||reacted||f==='smash')burst(center,c,r||4,ult?64:24)
   if(ult||victims.length)fx.flash(center,c,ult?4.5:1.5)
   const light=glow(reacted?0xb6ffff:c,1)
   light.position.copy(center)
   add(light,.43,u=>{
     light.scale.setScalar((ult?6:3.2)*(1+u))
     light.material.opacity=.84*(1-u)
   })
   if(!ult&&!reacted&&f!=='smash')burst(center,c,1.8,14)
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
 function reflect(e){
   const dir=e.pos.clone().sub(p).normalize()
   fx.seal(up(p,1.3).add(dir),0x7bffe1,3,dir)
   burst(up(p,1.4),0x90ffda,2)
 }
 function tick(dt,a){
   trace(dt,a)
   for(let i=active.length-1;i>=0;i--){
     const x=active[i],o=x.o
     x.age+=dt
     if(x.age>=x.d||x.owner&&x.owner!==a){
       active.splice(i,1);scene.remove(o);o.material.dispose()
       if(o.isInstancedMesh)o.dispose()
     }else x.run(x.age/x.d)
   }
 }
 return {begin,contact,tick,reflect,tide,clear:()=>tick(Infinity)}
}
