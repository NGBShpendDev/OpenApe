import {Vector3} from 'three'
const {min,max,cos,sin,PI,atan2}=Math
const high=(v,h)=>{const p=v.clone();p.y+=h;return p}
const kinds={sun:'sun',astral:'storm',leaf:'wind',earth:'dust',jade:'ward',rose:'soul',light:'ward'}
const rise=u=>1-(1-u)**3
const pulse=u=>sin(PI*u)**.65

// Reuse the instanced Blender forms, pooled trails and shared particle atlas.
// Only anticipation belongs to the action. Released impacts decay on their own.
export function artEffects({p,insignia,hero,combat,fx,batch,geo,glyph,low,reduced,arc,burst,impacts,spires}){
 const motifs=Object.fromEntries(['storm','blood','iron','talon','shade'].map(id=>[id,insignia.getObjectByName('Pair_'+id).geometry]))
 const crest=a=>a.m.field?insignia.getObjectByName(a.m.source).geometry:glyph(a.id)
 // Emblems fan away from the point of contact. Schooling fish bank,
 // embers and leaves drift upward and masonry locks into a moving wall.
 function signature(a,origin,yaw,c){
   const {source:id,radius,side}=a.m
   const flight=id==='fire'||id==='dark'||id==='ice'
   const n=low?5:9,sign=side===2?-1:1
   batch(crest(a),c,n,.84,(q,u,i,b)=>{
     const t=rise(u),size=pulse(u),r=min(2.65,radius*.68)
     let angle=b+sign*u*1.8,d=(.48+t)*r,y=2.6*u,roll=.42+u,scale=.53
     if(id==='construction'){
       angle=b;d=r*(1.55-.4*t);y=1.45*t;roll=0;scale=1.02
     }else if(id==='fishing'){
       angle=b+sign*u*2.5;d=r*(.6+t);y=.65+sin(u*PI)*1.1+.39*sin(b+6*u)
       roll=.43*cos(PI*u);scale=.85
     }else if(id==='taming'){
       angle=yaw+(i/(n-1)-.5)*1.9;d=.46+r*1.8*t;y=.26+sin(u*PI)*1.4;roll=sin(b)*.38;scale=.82
     }else if(id==='woodcutting'){
       angle=b;d=r*(.6+t);y=.52+sin(u*PI)*1.96;roll=sign*u*PI*2;scale=.92
     }else if(id==='vitality'){
       d=r*(1.48-t);y=.4+t*1.55;roll=0;scale=.69+.18*sin(u*PI*4)
     }else if(id==='foraging'||id==='cooking'){
       d=r*(.43+.63*t);y=.4+u*(2.4+sin(b));roll=id==='cooking'?.23*sin(b+u*6):b-u*3
     }else if(flight){
       angle=b+sign*u;d=r*(1.36-.45*t);y=.7+t*(1.7+.58*sin(b));roll=.26*sin(b+u*8);scale=.92
     }
     q.position.set(origin.x+d*sin(angle),origin.y+y,origin.z+d*cos(angle))
     q.rotation.set(0,angle,roll,'YXZ');q.scale.setScalar(scale*size)
   })
 }
 function artBegin(a){
   const {m,dir}=a,c=m.color,yaw=atan2(dir.x,dir.z)
   if(reduced())return
   const tip=new Vector3()
   batch(crest(a),c,low?3:4+m.rank,m.contact,(q,u,i,b)=>{
     hero.tip.getWorldPosition(tip)
     const angle=b+u*2.4,r=(1-u)*.72+.15
     q.position.copy(tip)
     q.position.x+=r*cos(angle)*cos(yaw);q.position.z-=r*cos(angle)*sin(yaw)
     q.position.y+=r*sin(angle)
     q.rotation.set(0,yaw,angle,'YXZ');q.scale.setScalar((m.field?.48:.24)*pulse(u))
   },a)
   if(!a.route&&(m.shape==='leap'||m.element==='wind'||m.effects.includes('rise'))){
     batch(geo('Pinions'),c,2,m.contact+.22,(q,u,i)=>{
       const s=i?1:-1,k=(.44+.14*m.rank)*pulse(u)
       q.position.copy(p).addScaledVector(dir,-.22);q.position.y+=1.52
       q.rotation.set(0,yaw+s*.4,s*(.85-1.24*u),'YXZ');q.scale.set(s*k,k,k)
     },a)
   }
   // Trade the usual cast ring for the closing gesture on a linked move.
   if(a.route){
     const shape=motifs[a.route.id]
     batch(shape,c,2,m.contact,(q,u,i)=>{
       const s=i?1:-1
       q.position.copy(p).addScaledVector(dir,.48)
       q.position.x+=s*dir.z*(1.38-.89*u);q.position.z-=s*dir.x*(1.38-.89*u)
       q.position.y+=1.16+.69*u
       q.rotation.set(0,yaw,s*(1-u)*1.2,'YXZ')
       const k=.76*pulse(u);q.scale.set(s*k,k,k)
     },a)
     return
   }
   if(m.rank<2)return
   const f=m.form
   const n=low?6:10
   batch(geo('Lancet'),c,n,m.contact,(q,u,i,b)=>{
     const angle=b+u*(m.side===2?-1:1),r=1.42-u*.81
     if(m.shape==='line'||m.travel){
       const side=i%2?1:-1
       q.position.copy(p).addScaledVector(dir,(1-u)*(i/n)*4)
       q.position.x+=side*dir.z*r;q.position.z-=side*dir.x*r;q.position.y+=.48
       q.rotation.set(PI/2,yaw,0,'YXZ')
     }else{
       q.position.copy(m.remote?a.center:p)
       const radius=m.remote?m.radius*(1-.68*u):r
       q.position.x+=radius*sin(angle);q.position.z+=radius*cos(angle)
       q.position.y+=f==='meteor'?6*(1-u*u)+.4:.18+u*(f==='ward'?2:1.26)
       q.rotation.set(f==='meteor'?PI:.45,angle,0,'YXZ')
     }
     q.scale.setScalar((.22+.1*m.rank)*pulse(u))
   },a)
 }
 function artContact(a,point,victims,finale){
   const {m,dir,beat}=a,f=m.form,r=m.radius,c=m.color
   const at=point.clone(),yaw=atan2(dir.x,dir.z),spin=beat%2?-1:1
   const first=victims[0],impact=first?high(first.pos,first.h*.47):high(at,.55)
   const kind=kinds[m.element]||m.element
   // A linked hit already has a full-size silhouette. Keep the normal
   // impact for reduced motion but leave floor attack warnings readable.
   if(a.weave&&!reduced()){
     if(!beat||finale)burst(impact,c,1.08,low?4:8)
     return
   }
   impacts.burst(kind,impact,min(4,r),finale)
   if(reduced())return
   const tip=hero.tip.getWorldPosition(new Vector3())
   const center=high(at,.19)
   const pale=m.side===1?0xb6ffed:m.side===0?0xffe4a2:0xffccf5
   if(m.shape==='line'){
     if(f==='rift')spires(at,c,m.reach,.85,dir)
     const n=low?9:16
     batch(geo('Lancet'),c,n,.45,(q,u,i,b)=>{
       const t=i/n,angle=4*PI*t+u*4,spread=r*(.23+u*.58)
       q.position.copy(center).addScaledVector(dir,m.reach*(t*.8+.2*u))
       q.position.x+=cos(angle)*dir.z*spread;q.position.z-=cos(angle)*dir.x*spread
       q.position.y+=1.03+spread*sin(angle)
       q.rotation.set(PI/2,yaw,b,'YXZ');q.scale.set(.22,.92,.22).multiplyScalar(pulse(u))
     })
     if(f==='lance')combat.lightning(tip,high(at,1).addScaledVector(dir,m.reach),c)
   }else if(m.shape==='cone'){
     const half=m.rank===3?1.32:1.02,n=low?5:9
     batch(geo('Lancet'),c,n,.48,(q,u,i)=>{
       const angle=yaw+half*(2*i/(n-1)-1),d=m.reach*rise(u)
       q.position.set(at.x+d*sin(angle),at.y+.84+.54*sin(u*PI),at.z+d*cos(angle))
       q.rotation.set(PI/2,angle,0,'YXZ');q.scale.set(.26,.69,.24).multiplyScalar(pulse(u))
     })
     arc(high(at,.93),c,m.reach*.65,yaw,.48*spin,false,.37,spin)
   }else if(f==='rush'||f==='sweep'){
     arc(high(at,.87),c,r,yaw,.32*spin,true,.38,spin)
     if(m.rank>1)arc(high(at,1.3),pale,r*.81,yaw,-.35,true,.46,-spin)
   }else if(f==='siphon'||f==='volley'){
     const end=first?impact:high(at,1),drain=f==='siphon'
     combat.lightning(tip,end,c)
     const n=low?7:13
     batch(glyph('magic'),c,n,.58,(q,u,i,b)=>{
       const t=min(1,max(0,1.55*u-i*.55/n)),angle=b+5*u
       q.position.lerpVectors(tip,end,drain?1-t:t)
       q.position.x+=.4*cos(angle)*dir.z;q.position.z-=.4*cos(angle)*dir.x
       q.position.y+=sin(PI*t)*(.74+.44*sin(angle))
       q.rotation.set(0,yaw,angle,'YXZ');q.scale.setScalar(.27*pulse(t))
     })
     arc(center,c,r,yaw,0,true)
   }else{
     const inward=f==='snare',bloom=f==='bloom',ward=f==='ward'
     if(f==='bell'||f==='meteor'||f==='vault')spires(at,c,r*.67,.76,undefined)
     if(f==='meteor')combat.lightning(high(at,8),center,c)
     if(inward||bloom||ward&&!beat){
       batch(geo('Diadem'),c,low?6:10,.8,(q,u,i,b)=>{
         const d=ward?1.89:inward?r*(1-.74*rise(u)):r*.78*rise(u)
         const angle=b+spin*u*.82
         q.position.set(at.x+d*sin(angle),at.y+.17+u*(ward?2.1:1.3),at.z+d*cos(angle))
         q.rotation.set(bloom?-.8:.26,angle,.37*spin,'YXZ')
         q.scale.setScalar((ward?.41:.51)*pulse(u))
       },null,ward?.52:1)
     }
     if(!ward||!beat)arc(center,c,r,yaw,0,true,.55,spin)
     if(!beat&&!ward)fx.seal(at,c,r*1.7)
   }
   if(m.rank>1&&first)burst(impact,c,min(r,3),low?9:18)
   if(finale&&!a.weave){
     const origin=m.shape==='line'||m.shape==='cone'?impact:center
     arc(origin,pale,min(r+1.4,5),yaw,-.31,true,.57,-spin)
     signature(a,origin,yaw,pale)
   }
   fx.flash(impact,c,finale?2.4:1.2)
 }
 function finishPair(a,target,arcs){
   if(reduced())return
   const at=high(target.pos,min(2.25,target.h*.51))
   for(const e of arcs)combat.lightning(at,high(e.pos,min(2.25,e.h*.51)),0x9aefff)
   pairedImpact(a,at)
 }
 function pairedImpact(a,at){
   const {id}=a.weave,g=motifs[id],dir=a.dir,yaw=atan2(dir.x,dir.z)
   const rank=a.m.rank,reach=.86+.09*rank
   const tint={storm:0x5bdfff,blood:0xff396b,iron:0xffdf81,talon:0x83fff3,shade:0xc873ff}[id]
   const root=hero.tip.getWorldPosition(new Vector3())
   const position=(q,from,x,y,z)=>{
     q.position.copy(from).addScaledVector(dir,z)
     q.position.x+=dir.z*x;q.position.z-=dir.x*x;q.position.y+=y
   }
   // Keep the boss's feet clear so the floor telegraph remains visible.
   if(id==='storm'){
     const n=low?3:5
     for(const side of [-1,1]){
       const start=high(at,3.8)
       start.x+=side*dir.z*1.7;start.z-=side*dir.x*1.7
       combat.lightning(start,at,tint)
     }
     batch(g,tint,n,.66,(q,u,i,b)=>{
       const angle=b+.65*u,d=(1.16+1.16*rise(u))*reach
       position(q,at,d*cos(angle),3.4*(1-u)**3+1.3*sin(angle),-1.25+.62*sin(angle))
       q.rotation.set(0,yaw,PI+.38*cos(angle),'YXZ')
       q.scale.setScalar((1.43+.29*sin(b))*pulse(u))
     })
   }else if(id==='blood'){
     // Opposing sickles cross at the target and separate past the shoulders.
     batch(g,tint,2,.53,(q,u,i)=>{
       const s=i?1:-1
       position(q,at,s*(3.42*rise(u)-1.92),.5-u,-1.04-.74*sin(PI*u))
       q.rotation.set(.13*s,yaw+.28*s,s*(.08+u*1.43),'YXZ')
       q.scale.setScalar(3.2*reach*pulse(u))
     })
   }else if(id==='iron'){
     batch(g,tint,low?3:5,1.18,(q,u,i)=>{
       const k=i-(low?1:2),angle=k*(.42+.22*rise(u))
       position(q,p,2.18*sin(angle),1.05+.34*sin(PI*u)-.06*Math.abs(k),2.18*cos(angle))
       q.rotation.set(-.27*(1-u),yaw+angle,0,'YXZ')
       q.scale.setScalar((1.35-.18*Math.abs(k))*reach*pulse(u))
     })
   }else if(id==='talon'){
     batch(g,tint,2,.85,(q,u,i)=>{
       const s=i?1:-1,k=2.6*reach*pulse(u)
       position(q,p,s*.31,1.25+u*.58,-.35)
       q.rotation.set(0,yaw+s*(.3+.5*u),s*(.92-1.51*rise(u)+.66*u*u),'YXZ')
       q.scale.set(s*k,k,k)
     })
   }else{
     const moon=high(at,1.82).addScaledVector(dir,-1.3)
     batch(g,tint,1,.9,(q,u)=>{
       position(q,moon,0,.34*sin(u*PI),-1)
       q.rotation.set(0,yaw,.4-u,'YXZ')
       q.scale.setScalar(2.79*reach*pulse(u))
     })
     batch(g,tint,low?4:7,.84,(q,u,i,b)=>{
       const f=min(1,max(0,u*1.48-i*.07))
       q.position.lerpVectors(moon,root,f)
       q.position.x+=dir.z*cos(b+u*6)*sin(PI*f);q.position.z-=dir.x*cos(b+u*6)*sin(PI*f)
       q.position.y+=sin(b+u*6)*sin(PI*f)
       q.rotation.set(0,yaw,b+u*4,'YXZ');q.scale.setScalar(.52*pulse(f))
     })
   }
 }
 // Echo the paired silhouette on the player's deliberately timed third input.
 function followThrough(a){
   if(reduced())return
   const diving=a.raptor,yaw=atan2(a.dir.x,a.dir.z)
   batch(motifs[diving?'talon':'blood'],diving?0x7affec:0xff4469,2,a.m.contact+.15,(q,u,i)=>{
     const s=i?1:-1,k=(diving?1.84:1.46)*pulse(u)
     if(diving){
       q.position.copy(p).addScaledVector(a.dir,-.26)
       q.position.y+=1.23+.27*u
       q.rotation.set(0,yaw+s*.36,s*(1.33-u*1.67),'YXZ')
     }else{
       const turn=yaw+u*PI+i*PI
       q.position.copy(p);q.position.x+=1.59*sin(turn);q.position.z+=1.59*cos(turn)
       q.position.y+=.84+.4*u
       q.rotation.set(-1.32,turn,0,'YXZ')
     }
     q.scale.set(s*k,k,k)
   },a)
 }
 return {artBegin,artContact,finishPair,followThrough}
}
