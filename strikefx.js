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
   if(f==='wave'||f==='flame'||f==='volcano'&&beat===1){
     const water=f==='wave',huge=f==='volcano'
     formation(water?'Breaker':'Flare',huge?14:10,water?.54:.67,(q,u,i,b,n)=>{
       const v=max(0,min(1,(u-.04*(i%3))*1.1))
       const radius=r*(.16+(water?.62:.57)*ease(v))
       const angle=yaw+b
       q.position.set(at.x+sin(angle)*radius,at.y-.04,at.z+cos(angle)*radius)
       q.rotation.set(water?v*.28:.31-.53*v,angle,.13*sin(b*4+v*7),'YXZ')
       const h=peak(v)*(huge?5.2:water?1.37:2.72)*(.91+.19*sin(b*4))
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
 return {begin,contact,lens,reflect:dir=>shield(p.clone(),dir,2,true)}
}
