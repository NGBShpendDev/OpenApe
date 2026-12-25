import {MathUtils} from 'three'
const {smoothstep:s}=MathUtils
const {sin,PI}=Math
const rest={lean:0,twist:0,bank:0,sink:0,right:0,left:0,reach:0,open:0,pitch:0,roll:0,turn:0,flip:0,knee:0,
  hipX:0,hipZ:0,hipTurn:0,plant:0,stepLift:0,trailLift:0,spreadFeet:0}

// Offsets in the skeleton's local frame. Each stroke passes the target at the
// same time as its hit test. Rotations through full turns use unwrapped angles.
export function techniquePose(a){
 if(!a)return rest
 const {m,age:t,chain}=a,f=m.form,c=m.contact,d=m.duration
 const pose={...rest}
 const spin=f==='spin'||f==='cut'&&chain===2
 const weight=s(t,0,c*.55)*(1-s(t,d*.76,d))
 const stroke=at=>s(t,at-Math.min(.19,c*.72),at+.045)*(1-s(t,at+.08,Math.min(d,at+.36)))
 const hit=stroke(c),wind=weight-hit
 const end=a.beats.at(-1),finish=stroke(end)
 const slam=power=>Object.assign(pose,{lean:.49*power-.24*wind,sink:.15*power,right:-1.37*wind-.65*power,
   left:-.78*wind+.26*power,pitch:-1.18*wind+2.33*power,reach:.54*power,twist:.35*power-.21*wind})
 if(a.id==='staff'){
   const reverse=chain===1?-1:1
   const sweep=f==='cross'?hit-finish:hit*reverse
   Object.assign(pose,{twist:1.3*sweep-.64*weight*reverse,lean:.21*weight,bank:-.16*sweep,
     right:-.58*weight,left:.46*sweep-.33*wind,open:.56*weight,reach:.56*weight,
     pitch:1.26*weight,roll:1.37*sweep-.62*weight*reverse,sink:.088*weight})
   if(f==='thrust')Object.assign(pose,{lean:.46*hit-.17*wind,twist:.54*hit-.48*wind,
     pitch:1.49*weight,roll:-.22*weight,open:.13*weight,reach:.82*hit,right:-.82*hit,left:.57*hit,sink:.14*hit})
   if(spin)pose.turn=2*PI*s(t,c*.22,d*.9)
   if(f==='smash')slam(hit)
   if(f==='wheel'){
     const crush=s(t,.86,1.04)
     pose.turn=6*PI*s(t,.08,1.08)
     pose.pitch=1.48*weight
     pose.roll=.74*sin(23*t)*weight
     if(crush){
       const base={...pose}
       slam(finish)
       for(const k in pose)pose[k]=MathUtils.lerp(base[k],pose[k],crush)
     }
   }
 }else if(a.id==='warden'){
   const bash=f==='bash'||f==='return'
   pose.sink=.113*weight
   pose.twist=-.46*weight-.22*hit
   pose.left=-.95*weight-(bash?.52*hit:0)
   pose.right=-.64*weight
   pose.roll=-1.14*weight
   pose.pitch=.31*weight+(bash?hit:0)
   pose.lean=.32*hit
   if(f==='toll')slam(hit)
   if(['dome','heal'].includes(f)){
     pose.right=-1.58*wind-.6*hit;pose.left=-1.6*wind-.8*hit
     pose.roll=-.35*weight;pose.open=.93*hit;pose.twist=0
   }
 }else if(a.id==='sky'){
   const fall=f==='dive'||f==='comet'
   pose.turn=f==='gale'?4*PI*s(t,.02,d-.08):f==='wing'?2*PI*s(t,.015,d-.035):0
   pose.flip=f==='comet'?2*PI*s(t,.26,c-.05):0
   pose.knee=fall?wind:weight*.55
   pose.bank=f==='glide'?-.49*weight:.27*weight
   pose.open=.76*weight
   pose.right=f==='rise'?-1.64*hit:-.46*wind
   pose.left=-.77*wind+.33*hit
   pose.lean=f==='glide'?.8*weight:-.28*wind
   pose.pitch=f==='rise'?-1.17*hit+.83*wind:1.12*weight
   pose.roll=-1.3*weight
   if(fall){slam(hit);pose.roll=-.49*wind;pose.open*=.44}
 }else{
   const high=f==='orrery'||f==='hail'||f==='fork'
   const wave=f==='wave'||f==='flame'
   const draw=f==='volcano'?stroke(.48)+stroke(.9)+finish:hit
   pose.lean=.26*draw-.23*wind
   pose.twist=(wave?-.75:.52)*(draw-wind)
   pose.bank=high?.2*wind:-.23*weight
   pose.right=high?-1.83*wind-.8*hit:-.8*draw
   pose.left=wave?-1.41*draw:-1.21*wind-.74*draw
   pose.pitch=1.32*draw-(high?.88:.44)*wind
   pose.roll=wave?.83*wind-.72*draw:-.28*weight
   pose.reach=.58*draw;pose.open=.54*wind;pose.sink=.074*draw
   if(f==='fault')slam(hit)
 }
 // Let the shoulders lead the hips, then settle into the next guard.
 // Follow-through is driven by the actual last contact on multi-hit moves.
 const settle=s(t,end,end+.10)*(1-s(t,end+.10,d))
 const load=s(t,0,c*.5)*(1-s(t,c*.5,c))
 const emphasis=a.branch?1.5:1
 // Drive from the back foot just ahead of contact. Hips brake while the
 // wrists are still travelling. These channels blend across buffered links.
 if(a.id!=='sky'&&!spin&&f!=='wheel'&&!a.airborne){
   const drive=s(t,c*.43,c)*(1-s(t,c+.025,Math.min(d,c+.245)))
   const rear=a.id==='warden'?-1:1
   const heavy=f==='smash'||f==='toll'||f==='fault'
   pose.hipX=rear*(.055*drive-.058*load+.018*settle)
   pose.hipZ=(f==='thrust'?.14:.082)*drive-.057*load-.025*settle
   pose.hipTurn=rear*(.17*drive-.09*load-.07*settle)
   pose.sink+=.037*load+(heavy?.037:.013)*settle
 }
 if(a.id==='staff'){
   const side=f==='cross'?-1:chain===1?-1:1
   pose.bank+=side*(.14*load-.12*settle)*emphasis
   pose.twist+=side*(.27*settle-.22*load)*emphasis
   pose.left-=.41*load
   if(f==='smash'||f==='wheel'){
     pose.sink+=.079*settle*emphasis
     pose.pitch+=.12*settle
     pose.reach+=.16*finish
   }
   if(f==='cross'){
     pose.left+=.37*finish
     pose.roll+=.38*(hit-finish)*emphasis
     pose.bank+=.11*(finish-hit)
   }
   if(f==='cross'||f==='cut'&&!spin){
     const leading=chain===1&&f!=='cross'?-1:1
     const pass=leading*(hit-(f==='cross'?finish:0))
     pose.hipX=leading*(-.066*load)+.073*pass
     pose.hipTurn=.24*pass-.17*leading*load
     pose.twist+=.32*pass
     pose.reach+=.19*Math.abs(pass)
     pose.left+=.18*pass
   }
 }else if(a.id==='warden'){
   const brace=f==='guard'||f==='bash'
   pose.bank+=brace?-.17*weight:.15*load
   pose.sink+=brace?.079*weight:.046*settle
   if(f==='return'||f==='bash'){
     pose.twist+=(.68*hit-.22*load)*emphasis
     pose.reach+=.59*hit
     pose.left+=.46*settle
     pose.roll+=.59*hit
   }
   if(f==='toll'||f==='dome'){
     pose.open+=.39*settle
     pose.pitch+=.44*settle
     pose.sink+=.083*settle
   }
 }else if(a.id==='sky'){
   pose.knee+=.4*load
   if(f==='dive'||f==='comet'){
     pose.bank-=.28*load
     pose.lean+=.23*settle
     pose.sink+=.094*settle
   }else{
     const fan=f==='gale'?hit-finish:hit
     pose.roll+=.67*fan
     pose.bank+=.21*fan*emphasis
     pose.pitch-=.38*settle
     pose.left-=.48*settle
   }
 }else{
   if(f==='wave'||f==='flame'){
     pose.roll+=.35*settle
     pose.twist-=.34*settle
     pose.bank+=.21*load
   }else if(f==='fork'||f==='hail'||f==='orrery'){
     pose.pitch+=.43*settle
     pose.left-=.39*load
     pose.bank-=.17*settle
   }else if(f==='volcano'){
     pose.twist+=.52*(stroke(.9)-finish)
     pose.left-=.42*finish
   }
   pose.sink+=.053*finish*emphasis
   pose.reach+=.18*finish
 }
 // These channels feed the ankle targets before the leg IK solve. They
 // blend through early links using the very same clock as the upper body.
 if(!a.airborne&&a.id!=='sky'){
   const stride=Math.min(1,(a.travel||0)/.65)
   const vault=f==='thrust'
   const brace=f==='guard'||f==='bash'||f==='toll'||f==='smash'
   const plant=s(t,c*.19,c*.94)*(1-s(t,end+.035,d))
   const takeoff=s(t,0,c*.45)*(1-s(t,c*.46,c*.96))
   pose.plant=plant*(vault?.18:.086)*stride
   pose.stepLift=takeoff*(vault?.17:.076)*stride
   pose.trailLift=s(t,c*.37,c*.88)*(1-s(t,c,d))*(vault?.14:.071)*stride
   pose.spreadFeet=(brace?.076:.024)*weight
   if(vault){
     pose.sink+=.065*load+.048*settle
     pose.lean+=stride*(.22*takeoff-.095*settle)
     pose.left+=.31*stride*takeoff
   }
   if(spin||f==='wheel'){
     // The free leg sweeps under the pelvis while the pivot leg carries it.
     const sweep=Math.sin(.5*pose.turn)**2
     pose.stepLift=.116*sweep
     pose.plant=-.085*sweep
     pose.hipX-=.054*sweep
     pose.sink+=.045*sweep
   }
 }
 if(a.id==='sky'&&f==='glide'){
   pose.knee+=.48*load
   pose.left+=.46*weight
   pose.lean-=.29*settle
   pose.bank+=.31*settle
 }
 return pose
}

// Relax into a different guard when locked on. Blend back to the ordinary
// walk, traversal and work poses as soon as the stance is no longer useful.
const guards={
 staff:{twist:-.38,pitch:.75,roll:-.42,sink:.055,left:-.55,right:-.2},
 elements:{twist:.24,pitch:-.45,roll:.49,open:.34,left:-.92},
 warden:{twist:-.32,roll:-.72,sink:.068,left:-.7,right:-.45},
 sky:{lean:.17,bank:-.13,pitch:-.72,roll:-.43,open:.48,sink:.045}
}
export function combatPose(){
 const stance={...rest}
 let last=null,previous=null,from=null,time=0,duration=0
 return (state,dt)=>{
   const relaxed=state.technique||state.dodge||state.cast||state.parry||state.work||state.parkour||
     state.guarded||state.airborne||state.ride||!state.locked||state.speed>1
   const guard=!relaxed&&guards[state.style]
   const a=state.technique
   if(last&&last!==a&&previous){
     from=previous
     time=0
     duration=a?Math.min(.135,a.m.contact*.82):.095
   }
   last=a
   const pose=techniquePose(a)
   const out=pose===rest?{...rest}:pose
   for(const k in stance){
     stance[k]=MathUtils.damp(stance[k],guard?.[k]||0,relaxed?19:10,dt)
     out[k]+=stance[k]
   }
   // Blend the already displayed pose, including interrupted blends.
   // A completed spin is equivalent to zero, never rewind a full turn.
   if(from){
     time+=dt
     const alpha=s(time,0,duration)
     for(const k in from){
       let value=from[k]
       if(k==='turn'||k==='flip')value=Math.atan2(sin(value),Math.cos(value))
       out[k]=MathUtils.lerp(value,out[k],alpha)
     }
     if(time>=duration)from=null
   }
   previous=out
   return out
 }
}
