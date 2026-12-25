// Brief material responses on the struck surface. Snapshot the contact
// while it is valid. Only the returning siphon tracks a moving character.
import {MathUtils} from 'three'
const {PI,sin,cos,atan2,min}=Math
const ease=u=>1-(1-u)**3
const flare=u=>.32+.68*sin(PI*u)**.58
const fallback={Cinder:'Jet',Spray:'Jet',Prism:'Fracture',Channel:'Fracture',Lance:'Jet',Plume:'Edge'}
const spellForms=['bolt','fire','drain','ice','storm']

export function strikeFlow(model,p,batch,low,reduced,wakes){
 const parts={}
 model.traverse(o=>{
   if(!o.isMesh||o.name==='Splinter')return
   parts[o.name]=o.geometry
   o.geometry.userData.flow=o.name
 })
 function release(at,yaw,form,color,sign,beat,ultimate,variant){
   const first=variant===18,second=variant===19
   const calm=reduced(),spin=calm?0:1
   const size=(ultimate?2.15:1)*(calm?.67:1)
   const up=form==='rise'||form==='gale'
   const place=(q,x,y,z)=>{
     q.position.set(at.x+cos(yaw)*x+sin(yaw)*z,at.y+y,at.z-sin(yaw)*x+cos(yaw)*z)
   }
   function show(name,n,d,animate){
     // Keep a cached older GLB usable while the new export propagates.
     const part=parts[name]||parts[fallback[name]]
     batch(part,color,calm?1:low?min(4,n):n,d,animate)
   }
   if(form==='orrery'||form==='drain'||form==='bolt'){
     const pull=form==='drain',collapse=ultimate&&first
     show('Orbit',ultimate?3:pull?2:1,pull?.59:ultimate?.69:.29,(q,u,i,b)=>{
       const t=ease(u),a=b+spin*(collapse?-1:1)*t*2.4
       const r=size*(collapse?1.84-1.61*t:second?.47+1.13*t:.23+.79*t)
       place(q,0,0,-.32)
       if(pull&&!calm){
         const travel=MathUtils.smoothstep(u,.08*i,1)
         q.position.lerp(p,travel)
         q.position.y+=1.35*travel+.56*sin(PI*travel)
       }
       q.rotation.set(ultimate?.8*sin(b):.3,yaw+.66*cos(b),a,'YXZ')
       q.scale.setScalar(r*(pull?1-.7*u:1))
     })
   }else if(form==='bash'||form==='toll'||form==='return'||form==='dome'||form==='heal'||form==='guard'){
     const guard=form==='guard',heal=form==='heal',riposte=form==='return'
     const count=form==='bash'?1:ultimate?4:2
     show('Brace',count,ultimate?.68:heal?.59:riposte?.34:.43,(q,u,i,b)=>{
       // Guard meets the incoming weapon in front of the hands. Riposte
       // sends two successive pressure rings through the contact plane.
       const t=ease(MathUtils.smoothstep(u,riposte?.095*i:0,.92))
       const r=size*(.46+.86*t)*(heal?1-.53*u:riposte?1-.24*i:1)
       const a=form==='bash'?-PI/2:b+(first?PI/4:0)
       const z=guard?.72+.46*t:riposte?1.33*t-.65-.45*i:-.44*t
       place(q,0,heal?1.44*u-.67+.24*i:0,z)
       q.rotation.set(form==='toll'?.94:heal?1.17:second?.51:0,yaw,
         a+spin*(heal?u*2.41:guard?.24*(1-t):0),'YXZ')
       q.scale.set(r,guard?r*1.14:first?r*1.25:r*.84,r)
     })
   }else if(['wave','flame','fire','fork','storm','ice','hail','fault','volcano'].includes(form)){
     const cold=form==='ice'||form==='hail'||ultimate&&(first||!second&&beat===0)
     const hot=form==='fire'||form==='flame'||ultimate&&(second||!first&&beat===1)
     const wave=form==='wave'
     const bolt=form==='fork'||form==='storm'
     const name=wave?'Spray':hot?'Cinder':cold?'Prism':bolt?'Channel':'Fracture'
     show(name,ultimate?7:4,ultimate?.55:cold?.48:bolt?.26:hot?.46:.37,(q,u,i,b)=>{
       const t=ease(u),a=b+beat*.78+(cold?.36:bolt?.62:0)
       const x=cos(a),y=sin(a),r=size*(.09+(hot?.78:wave?1.14:.68)*t)
       // Flames curl up in the wake of pressure. Frost breaks off in
       // tumbling facets and drops. Water fans out along the surface.
       const gravity=cold?1.34*u*u:wave?.67*u*u:0
       const side=i%2?-1:1
       const angle=hot?PI/2-(i%2?.53:1.1)*cos(b+.48)*(1-.66*t):
         wave?(side<0?PI:0)+side*(.22-.44*u):a+spin*(cold?side*u*1.32:.18)
       const lateral=wave?side*r*(i<2?.68:1):hot?cos(b+.48)*r:x*r
       const vertical=hot?u*(1.22+.31*y):wave?(i<2?.09:.39)*t:y*r*.86
       // Scatter frost back toward the caster so a broad enemy silhouette
       // cannot hide the break. The initial fracture stays on the hit.
       const depth=.39*sin(3*a)-.24-(cold?.91*t:hot?.41*t:0)
       place(q,lateral,vertical-gravity,depth)
       q.rotation.set(.18*sin(a),yaw+.32*cos(a),angle,'YXZ')
       const h=size*flare(u)
       q.scale.set(h*(i%2?1.09:1.49),h*(wave?side:hot?1.86:cold?1.64:1.32),h)
     })
   }else{
     const slam=form==='smash'||form==='dive'||form==='wheel'&&beat===3&&!first||form==='comet'&&!second
     const point=form==='thrust'||form==='glide'
     const tilt=slam?-PI/2:up?PI/2:form==='cross'?sign*.85:form==='wing'?.62:sign*.28
     const sky=up||form==='wing'||form==='dive'||form==='comet'
     const name=sky?'Plume':point?'Lance':slam?'Jet':'Edge'
     show(name,slam?4:point?3:ultimate?3:1,ultimate?.49:.32,(q,u,i,b)=>{
       const t=ease(u),slide=spin*(t-.52)
       if(slam||point){
         const a=slam?(calm?PI/2:PI*(i+.5)/4):b
         const r=size*(.08+.74*t)+(sky?.52:0)
         place(q,cos(a)*r,sin(a)*r-(slam?.65+.63*u*u:0),-.25+.21*cos(3*b))
         q.rotation.set(0,yaw,a,'YXZ')
       }else{
         const a=tilt+(ultimate?b*.5:0)
         place(q,sign*slide*cos(a),slide*sin(a)+(up?.57*t:0),-.28)
         q.rotation.set(.21*sin(b),yaw,a+(sign<0?PI:0),'YXZ')
       }
       q.scale.set(size*(.57+.79*t)*(sky?1.54:1),size*flare(u)*(sky?1.71:1.43),size)
     })
   }
 }
 function contact(a,victims){
   // A confirmed combo already has its own formation.
   if(a.branch)return
   const {m,dir}=a
   const e=victims.includes(a.e)?a.e:victims[0]
   if(!e&&m.power)return
   const at=(e?e.pos:p).clone()
   if(e){
     at.addScaledVector(dir,-min(.98,e.h*.23))
     at.y+=e.h*(m.form==='smash'||m.form==='comet'||m.form==='dive'?.32:.48)
   }else at.y+=1.24
   return at
 }
 function technique(a,victims,c){
   const at=contact(a,victims)
   if(!at)return
   if(a.m.ultimate&&wakes(a,at,c))return
   const {dir,m,beat,chain}=a
   release(at,atan2(dir.x,dir.z),m.form,c,(chain+beat)%2?-1:1,beat,m.ultimate,m.variant)
 }
 function spell(i,point,c){
   const yaw=atan2(point.x-p.x,point.z-p.z)
   release(point.clone(),yaw,spellForms[i],c,1,0,false)
 }
 return {technique,spell}
}
