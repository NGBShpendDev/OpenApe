// Each formation reuses one batch and a single vertex-coloured Blender mesh.
// Pose in the attack's local frame (+Z forward). Take a world-space snapshot
// for the release so the effect stays put if the player rolls or links early.
const {sin,cos,PI,atan2,min,max}=Math
const ease=u=>1-(1-u)**3
const peak=u=>sin(PI*u)**.68
export function strikeFx(shapes,p,batch,low,reduced){
 const parts={}
 for(const name of ['Reed','Breaker','Flare','Bastion','Quill','Nova'])
   parts[name]=shapes.getObjectByName(name).geometry
 function place(q,at,dir,side,h,forward){
   q.position.set(at.x+dir.z*side+dir.x*forward,at.y+h,at.z-dir.x*side+dir.z*forward)
 }
 function formation(name,count,duration,pose,owner){
   const n=reduced()?min(3,count):low?Math.ceil(count*.66):count
   batch(parts[name],0xffffff,n,duration,(q,u,i,b)=>pose(q,u,i,b,n),owner)
 }
 function begin(a){
   const {m,dir}=a,f=m.form,yaw=atan2(dir.x,dir.z),start=p.clone()
   if(f==='thrust'||f==='glide'||f==='comet'){
     // The wake follows solved travel, including stopping short at cover.
     const sky=a.id==='sky'
     formation(sky?'Quill':'Reed',8,m.contact+.09,(q,u,i,b,n)=>{
       const t=(i+.5)/n,side=i%2?1:-1
       const w=side*(.42+.45*t)
       q.position.lerpVectors(p,start,t*.85)
       q.position.x+=dir.z*w;q.position.z-=dir.x*w
       q.position.y+=.96+.43*cos(b*2)
       q.rotation.set(f==='comet'&&u>.76?2.46:1.56,yaw+side*.13,side*.2,'YXZ')
       q.scale.set(.56,.55,(.51+min(2.1,p.distanceTo(start)*.38))*peak(u))
     },a)
   }
   if(f==='guard'||f==='bash'){
     formation('Bastion',3,m.duration,(q,u,i,b,n)=>{
       const angle=yaw+(i-(n-1)/2)*.88,r=.58+.7*ease(u)
       q.position.set(p.x+sin(angle)*r,p.y+1.12,p.z+cos(angle)*r)
       q.rotation.set(-.12,angle,0,'YXZ')
       q.scale.setScalar((f==='bash'?1.22:1.52)*peak(u))
     },a)
   }
   if(f==='dive'||f==='comet'){
     formation('Quill',10,m.contact,(q,u,i,b)=>{
       const r=.28+(1-u)*1.4,angle=b+(reduced()?0:u*1.8)
       q.position.set(p.x+r*sin(angle),p.y+.4+(i%3)*.35,p.z+r*cos(angle))
       q.rotation.set(.84-u,angle,0,'YXZ')
       q.scale.set(.75,.67,.8+u*1.54)
     },a)
   }
 }
 function shield(at,dir,r,parry){
   const yaw=atan2(dir.x,dir.z)
   formation('Bastion',parry?5:12,parry?.42:.68,(q,u,i,b,n)=>{
     const angle=parry?yaw+(i-(n-1)/2)*.56:yaw+b
     const d=parry?.9+ease(u)*1.28:r*(.18+.77*ease(u))
     q.position.set(at.x+sin(angle)*d,at.y+(parry?1.28:.82)+.32*peak(u),at.z+cos(angle)*d)
     q.rotation.set(u*.42,angle,0,'YXZ')
     q.scale.setScalar((parry?1.18:1.52)*peak(u))
   })
 }
 function contact(a,at,r,victims){
   const {dir,beat}=a,f=a.m.form,yaw=atan2(dir.x,dir.z)
   const variant=a.m.variant,first=variant===18,second=variant===19
   if(f==='orrery'&&variant){
     // A sun implodes toward a marked foe. An ice cage closes over the rim.
     formation(first?'Flare':'Nova',first?13:17,.78,(q,u,i,b)=>{
       const angle=b+yaw,rad=r*(first?.76*(1-u*u)+.1:.32+ease(u)*.59)
       q.position.set(at.x+sin(angle)*rad,at.y+(first?1.9+.75*cos(3*b):.24+peak(u)*(2.7+.8*sin(b*5))),at.z+cos(angle)*rad)
       q.rotation.set(first?-1.36:0,angle,second?u*.85:0,'YXZ')
       q.scale.setScalar(peak(u)*(first?3.38:2.05))
     })
   }else if(f==='wheel'&&first){
     formation('Reed',12,.44,(q,u,i,b)=>{
       const angle=b+yaw+(reduced()?0:ease(u)*1.8),d=r*(.22+.56*ease(u))
       q.position.set(at.x+sin(angle)*d,at.y+.28+u*(1.5+i%3),at.z+cos(angle)*d)
       q.rotation.set(.3,angle,-1.16,'YXZ')
       q.scale.set(.84,.84,peak(u)*2.2)
     })
   }else if(f==='wheel'&&second&&beat===3){
     formation('Flare',15,.67,(q,u,i,b)=>{
       const d=r*ease(u)*.66
       q.position.set(at.x+sin(b)*d,at.y,at.z+cos(b)*d)
       q.rotation.set(.62,b,0,'YXZ');q.scale.setScalar(peak(u)*(i%2?2.65:1.53))
     })
   }else if(f==='dome'&&second||f==='heal'){
     // Two banks of inward-facing shields close over the caster.
     const gate=f==='dome'
     formation('Bastion',gate?12:6,gate?1.04:.66,(q,u,i,b,n)=>{
       const hand=i%2?1:-1
       const v=Math.floor(i/2)/Math.ceil(n/2)
       const height=(gate?4.8:2.64)*(ease(u)*.65+.35*v)
       const d=(gate?3.1:1.5)*(1-.6*u)
       place(q,at,dir,hand*d,height,(v-.35)*(gate?6:2))
       q.rotation.set(-u*.86,yaw-hand*PI*.5,0,'YXZ')
       q.scale.setScalar((gate?1.96:.92)*peak(u))
     })
   }else if(f==='dome'&&first){
     formation('Reed',17,.68,(q,u,i,b)=>{
       const d=r*(.22+.58*(i%3)/2)
       const v=min(1,max(0,u*1.7-.22*(i%3)))
       q.position.set(at.x+d*sin(b),at.y+.12+6*(1-v)**3,at.z+d*cos(b))
       q.rotation.set(PI,b,0,'YXZ')
       q.scale.set(1.45,2.8,.84)
     })
   }else if(f==='wave'||f==='flame'||f==='volcano'&&(variant||beat===1)){
     const water=f==='wave'||first,huge=f==='volcano'
     formation(water?'Breaker':'Flare',huge?14:10,water?.54:.67,(q,u,i,b,n)=>{
       const v=max(0,min(1,(u-.04*(i%3))*1.1))
       const radius=r*(.16+(water?.62:.57)*ease(v))*(huge&&variant?.56+.22*beat:1)
       const angle=yaw+b
       q.position.set(at.x+sin(angle)*radius,at.y-.04,at.z+cos(angle)*radius)
       q.rotation.set(water?v*.28:.31-.53*v,angle,.13*sin(b*4+v*7),'YXZ')
       const h=peak(v)*(huge?water?2.82:5.2:water?1.37:2.72)*(.91+.19*sin(b*4))
       q.scale.set((water?1.45:huge?2.8:1.93)*peak(v),h,h)
     })
   }else if(f==='toll'||f==='dome'||f==='bash'){
     shield(at,dir,r,f==='bash')
   }else if(f==='return'||f==='thrust'){
     const n=f==='return'?(a.primed?9:5):6
     const focal=victims[0]
     const end=focal?focal.pos.clone():at.clone().addScaledVector(dir,1.6)
     end.y+=focal?focal.h*.48:1.2
     formation(f==='return'?'Bastion':'Reed',n,.36,(q,u,i,b)=>{
       const d=(.25+.83*ease(u))*(a.primed?1.6:1)
       place(q,end,dir,d*sin(b),d*cos(b),u*1.34-.67)
       q.rotation.set(f==='return'?0:PI/2,yaw,-b,'YXZ')
       q.scale.set(.67,.67,f==='return'?1:1.38*peak(u))
     })
   }else if(f==='smash'||f==='wheel'&&beat===3){
     formation('Reed',14,.46,(q,u,i,b)=>{
       const angle=b+yaw,d=.34+ease(u)*r*.78
       q.position.set(at.x+d*sin(angle),at.y+.04+.34*peak(u),at.z+d*cos(angle))
       q.rotation.set(1.01+u*.5,angle,0,'YXZ')
       q.scale.set(1.22,.9,peak(u)*(.88+.62*(i%2)))
     })
   }else if(a.id==='sky'){
     const lift=f==='rise'||f==='gale',fall=f==='dive'||f==='comet'
     if(f==='comet'&&variant){
       formation(first?'Quill':'Nova',first?10:18,.72,(q,u,i,b)=>{
         const d=r*(first?.68*(1-u):.22+.67*ease(u))
         const angle=yaw+b+(reduced()?0:u*.65)
         q.position.set(at.x+sin(angle)*d,at.y+(first?4*(1-u):.45+peak(u)*3.24),at.z+cos(angle)*d)
         q.rotation.set(first?-2.38:0,angle,u*.5,'YXZ');q.scale.setScalar(peak(u)*(first?2.5:1.52))
       })
     }
     formation('Quill',fall?14:9,fall?.64:.48,(q,u,i,b,n)=>{
       const angle=yaw+(lift||fall?b:(i/(n-1)-.5)*2.45)+(reduced()?0:lift?ease(u)*2.1:0)
       const d=(.17+ease(u)*(lift?.3:.67))*r
       q.position.set(at.x+d*sin(angle),at.y+(lift?-1+ease(u)*3:fall?.18+peak(u):.77+.34*cos(b)),at.z+d*cos(angle))
       q.rotation.set(lift?.24:1.14+u*.52,angle,lift?-.65:.34*sin(b),'YXZ')
       q.scale.set(.95,1,peak(u)*(fall?2.36:1.54))
     })
   }
 }
 function lens(i,origin,dir){
   const yaw=atan2(dir.x,dir.z),pitch=-atan2(dir.y,Math.hypot(dir.x,dir.z))
   formation('Nova',i===4?3:2,.32,(q,u,j)=>{
     q.position.copy(origin).addScaledVector(dir,.18+j*.46+u*.45)
     q.rotation.set(pitch,yaw,(j?1:-1)*(reduced()?.32:1.25*u),'YXZ')
     q.scale.setScalar((i===4?2.84:1.98)*(.32+.76*ease(u))*(1-.24*j))
   })
 }
 function spellHit(i,point,charged){
   if(i!==0&&i!==4&&!charged)return
   const at=point.clone(),dir=at.clone().sub(p)
   dir.y=0;dir.normalize()
   const yaw=atan2(dir.x,dir.z)
   if(i===0){
     // Arc Bolt imprints the same lens it passed through at release.
     formation('Nova',2,.38,(q,u,j)=>{
       place(q,at,dir,0,0,-.46)
       q.rotation.set(0,yaw,(j?1:-1)*(reduced()?.29:u*.85),'YXZ')
       q.scale.setScalar((1.98-j*.83)*(.55+ease(u)))
     })
   }else{
     formation('Nova',charged?11:6,.62,(q,u,j,b)=>{
       const v=min(1,max(0,u*1.26-.062*(j%5)))
       const radius=(charged?4.2:2.4)*ease(v)
       place(q,at,dir,cos(b)*radius,sin(b)*radius*.75+v*.48,.52*sin(b*3))
       q.rotation.set(0,yaw,reduced()?b:b+v*1.73,'YXZ')
       q.scale.setScalar((.57+.22*(j%3))*peak(v))
     })
   }
 }
 return {begin,contact,lens,spellHit,reflect:dir=>shield(p.clone(),dir,2,true)}
}
