import {duelPose} from './duel-motion.js'
import {branchPose} from './branch-motion.js'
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
 if(m.duel)return duelPose(a,pose)
 if(m.art)return branchPose(a,pose)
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
     pose.turn=6*PI*s(t,.08,m.variant===18?end+.07:1.08)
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
   if(f==='return'){
     // Catch on the left, unwind the backhand with the right shoulder.
     pose.left-=.41*load
     pose.twist+=.51*hit-.36*load
     pose.pitch-=.82*hit
     pose.roll+=.6*settle
   }else if(f==='heal'){
     pose.open+=.46*load
     pose.bank-=.22*load
     pose.lean-=.39*hit
     pose.left-=.45*settle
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
   if(f==='wave'){
     // Low, crossing palm. The weight follows the water to the lead foot.
     pose.hipX+=.12*hit-.06*load
     pose.roll-=.57*hit
     pose.sink+=.062*load
     pose.left+=.45*settle
   }else if(f==='flame'){
     pose.right-=.52*load
     pose.twist+=.36*load
     pose.pitch-=.81*hit
     pose.lean+=.18*hit-.15*settle
     pose.reach+=.24*hit
   }else if(f==='fork'){
     pose.left+=.76*load
     pose.roll+=.64*(load-hit)
     pose.bank-=.22*hit
     pose.twist+=.32*settle
   }else if(f==='hail'){
     pose.open+=.56*load
     pose.lean-=.31*load
     pose.left-=.55*hit
     pose.pitch+=.66*settle
     pose.sink+=.083*settle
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
 // Anticipation peaks just before the final beat. Keep the hands on the
 // same clock as the hit, then let the hips absorb the weight in recovery.
 if(m.variant){
   const first=m.variant===18
   const gather=s(t,0,end*.58)*(1-s(t,end-.21,end))
   const release=s(t,end-.19,end)*(1-s(t,end+.055,d-.035))
   const catchWeight=s(t,end-.02,end+.09)*(1-s(t,end+.09,d))
   if(f==='wheel'){
     if(first){
       // Let the outside elbow clear the body as the final spin slows.
       pose.open+=.44*s(t,end+.02,end+.22)*(1-s(t,end+.35,d))
       // Keep the cyclone horizontal through its fourth sweep.
       const arc=s(t,end-.33,end-.1)*(1-s(t,end+.09,d))
       pose.pitch=MathUtils.lerp(pose.pitch,1.39,arc)
       pose.lean-=.34*release
       pose.twist+=.63*release
       pose.roll+=.91*arc
       pose.open+=.48*arc
     }else{
       pose.open+=.44*s(t,.68,.9)*(1-s(t,.96,1.17))
       const lift=s(t,end-.39,end-.2)*(1-s(t,end-.2,end))
       pose.right-=.64*lift
       pose.pitch+=.94*release-.72*lift
       pose.lean+=.21*release
       pose.right+=.44*release
       pose.sink+=.09*catchWeight
       pose.left+=.53*release
     }
   }else if(f==='volcano'){
     // A sweeping wave changes hands. Caldera drives up on each beat.
     const pulse=stroke(c)-stroke(a.beats[1])+finish
     if(first){
       pose.bank-=.24*pulse
       pose.roll+=.86*pulse
       pose.twist-=.64*pulse
       pose.open+=.47*weight
     }else{
       pose.sink+=.084*(weight-Math.abs(pulse))
       pose.right-=.62*Math.abs(pulse)
       pose.pitch-=.87*Math.abs(pulse)
       pose.left-=.64*release
     }
   }else if(f==='dome'){
     if(first){
       pose.open-=.62*release
       pose.twist+=.59*release-.33*gather
       pose.lean+=.24*release
       pose.pitch+=1.25*release
       pose.sink+=.11*catchWeight
     }else{
       pose.lean-=.34*release
       pose.right-=.62*release
       pose.left-=.74*release
       pose.roll+=.65*(release-gather)
       pose.open+=.47*gather
     }
   }else if(f==='comet'){
     pose.bank+=(first?-.38:.28)*gather
     pose.knee+=(first?.31:-.49)*gather
     pose.open+=first?-.17*gather:.76*gather+.54*release
     pose.lean+=first?.17*release:-.35*release
     pose.roll+=(first?-.45:.86)*release
     pose.sink+=(first?.083:.026)*catchWeight
   }else if(f==='orrery'){
     // Fold one arm across the implosion or raise both to close the cage.
     pose.roll+=(first?-.68:.54)*gather
     pose.twist+=(first?.37:-.43)*release
     pose.right+=(first?.27:-.72)*release
     pose.left+=(first?.56:-.71)*release
     pose.pitch+=(first?.56:-1.28)*release
     pose.open+=(first?.68:.26)*gather+(first?.03:.73)*release
     pose.sink+=(first?.087*catchWeight:.068*gather)
   }
 }
 // Carry the shaft outside the head during Toll and past the lead
 // knee on the return to guard. Maintain a clear path on both branches.
 if(f==='toll'){
   pose.open+=.48*hit
   pose.right-=.36*hit
 }
 if(f==='smash')pose.roll-=.49*settle
 if(f==='cross')pose.right-=.32*settle
 // Sweep the grip wide of the shin when lifting from rest and when
 // returning to guard. Keep the overhead sun cast clear of the brow.
 if(f==='wheel'||f==='thrust'){
   pose.open+=.34*s(t,0,.048)*(1-s(t,.079,.19))
   if(f==='thrust')pose.open+=.35*settle
 }
 if(f==='return')pose.open+=.31*settle
 if(f==='orrery'&&m.variant===18)pose.open+=.61*finish
 // The torso catches up after the wrists pass through the contact plane.
 // Keep the accents inside each beat so the next windup stays readable.
 if(m.ultimate){
   const pull=s(t,0,c*.64)*(1-s(t,c*.64,c))
   const land=s(t,end-.115,end+.035)*(1-s(t,end+.07,d))
   const open=m.variant===18?-1:1
   if(f==='wheel'){
     // Sink on each sweep, then plant and drive through the last hit.
     for(let j=0;j<a.beats.length-1;j++){
       const at=a.beats[j]
       const beat=s(t,at-.12,at)*(1-s(t,at,at+.105))
       pose.sink+=.061*beat
       pose.reach+=.14*beat
       pose.bank-=.12*beat
     }
     pose.spreadFeet+=.083*land
     pose.left-=.45*pull
     pose.twist+=.29*open*land
   }else if(f==='volcano'){
     const middle=stroke(a.beats[1])
     pose.hipX+=.084*(hit-middle)
     pose.bank+=.22*(hit-middle)
     pose.left-=.47*middle
     pose.open+=.51*land
     pose.lean+=.18*land
   }else if(f==='dome'){
     pose.spreadFeet+=.084*weight
     pose.left-=.46*pull
     pose.twist+=.31*(pull-open*land)
     pose.lean+=.14*land-.17*pull
     pose.roll+=.28*open*settle
   }else if(f==='comet'){
     const tuck=s(t,.12,c*.5)*(1-s(t,c*.58,c*.88))
     pose.knee+=.43*tuck
     pose.open+=.62*(land-tuck*.52)
     pose.bank+=.26*open*tuck
     pose.left-=.47*land
     pose.sink+=.059*settle
   }else if(f==='orrery'){
     // Trace the orbit with the free hand, then close it into the release.
     pose.left+=.56*pull-.37*land
     pose.bank+=.21*open*(pull-land)
     pose.twist-=.41*pull
     pose.open+=.53*pull
     pose.lean-=.13*pull
   }
 }else if(!a.branch){
   const pass=hit-settle
   if(a.id==='staff'){
     const side=f==='cross'?hit-finish:chain===1?-pass:pass
     pose.left+=.26*side
     pose.bank+=f==='thrust'?.12*load:-.085*side
     pose.reach+=f==='smash'?.14*load:.092*hit
     if(f==='spin')pose.sink+=.065*hit
   }else if(a.id==='elements'){
     const high=f==='fork'||f==='hail'
     pose.left+=(high?-.34:.29)*pass
     pose.hipTurn+=.115*(high?load:hit)
     pose.open+=f==='wave'?.32*hit:.21*settle
     if(f==='flame')pose.bank+=.17*pass
   }else if(a.id==='warden'){
     const defend=f==='guard'||f==='bash'
     pose.left-=(defend?.28:.18)*load
     pose.hipZ+=defend?.044*pass:-.042*load
     pose.open+=f==='heal'?.34*hit:.21*settle
     pose.spreadFeet+=.036*weight
   }else if(a.id==='sky'){
     pose.left-=.31*(f==='gale'?finish:hit)
     pose.open+=f==='dive'?.48*settle:.27*hit
     pose.knee+=.25*load-.14*finish
     pose.bank-=f==='glide'?.15*pass:.13*settle
   }
 }
 // Commit the combo silhouette in anticipation. The hit reaction below
 // stays conditional on contact, including each half of a double strike.
 if(a.branch){
   const brake=hit-settle,reverse=hit-finish
   if(f==='smash'){
     // Iron Root plants the feet under a high, two-handed windup.
     pose.spreadFeet+=.064*weight
     pose.left-=.58*load+.35*hit
     pose.pitch-=.41*load
     pose.lean+=.14*hit
     pose.open+=.31*settle
   }else if(f==='cross'){
     pose.pitch+=.55*hit+.19*finish
     pose.hipX+=.06*reverse
     pose.right-=.22*finish
     pose.lean+=.18*finish
     pose.open-=.24*hit
   }else if(f==='hail'){
     // Gather high, then pull both hands apart to freeze the ring.
     pose.left-=.49*load
     pose.right-=.31*load
     pose.open+=.84*hit
     pose.bank+=.21*brake
     pose.roll+=.48*hit
   }else if(f==='fault'){
     pose.hipTurn-=.26*load
     pose.bank-=.28*hit
     pose.roll+=.75*(load-hit)
     pose.left+=.38*hit
     pose.reach+=.21*settle
   }else if(f==='bash'){
     pose.hipZ+=.058*hit
     pose.right-=.51*brake
     pose.left-=.36*settle
     pose.open+=.43*hit
     pose.lean-=.21*settle
   }else if(f==='toll'){
     pose.spreadFeet+=.055*weight
     pose.roll-=.22*load
     pose.twist-=.37*hit
     pose.left-=.67*hit
     pose.open+=.45*settle
   }else if(f==='dive'){
     // Fold for descent. Fan out just as the wings catch the landing.
     pose.knee+=.41*load
     pose.bank-=.24*load
     pose.open+=.86*hit+.38*settle
     pose.left-=.39*hit
     pose.right-=.44*settle
   }else if(f==='gale'){
     pose.open+=.33*(hit+finish)
     pose.left+=.48*reverse
     pose.right-=.49*reverse
     pose.knee+=.51*hit-.29*finish
     pose.lean-=.21*finish
   }
 }
 // The weapon checks against resistance only on a confirmed beat. The
 // shoulder absorbs the blow first, then the hips load for the next move.
 if(a.contactBeat!=null){
   const beat=a.contactBeat,at=a.beats[beat],age=t-at
   const span=Math.min(.235,(a.beats[beat+1]??d)-at)
   if(age<=0||age>=span)return pose
   const pulse=(peak,stop)=>s(age,0,peak)*(1-s(age,peak,stop))
   const side=(chain+beat)%2?-1:1
   const hard=f==='smash'||f==='toll'||f==='dive'||f==='comet'||f==='wheel'&&beat===3&&m.variant!==18
   // Short cuts glance off. A committed blow loads the grip for longer
   // before springing back. Make room for both halves of a double strike.
   const quick=f==='cut'||f==='wing'||f==='bash'||f==='thrust'
   const peak=hard?.052:quick?.028:.039
   const check=pulse(peak,span*(quick?.57:hard?.88:.74))
   const brace=pulse(hard?.105:quick?.063:.084,span)
   const rebound=s(age,peak*1.5,span*.66)*(1-s(age,span*.66,span))
   if(!m.ultimate){
     if(a.id==='staff'){
       pose.roll+=side*.088*rebound
       pose.reach+=(f==='thrust'?.074:.042)*rebound
     }else if(a.id==='warden'){
       pose.open+=.117*rebound
       pose.lean+=.052*rebound
     }else if(a.id==='sky'){
       pose.bank+=side*.069*rebound
       pose.open-=.136*rebound
     }else{
       pose.left+=(f==='wave'||f==='hail'?.12:-.12)*rebound
       pose.reach+=.067*rebound
     }
   }
   if(a.id==='staff'){
     pose.reach-=(hard?.19:.13)*check
     pose.roll-=side*.19*check
     pose.twist-=side*.15*brace
     pose.pitch-=(hard?.29:.085)*check
     pose.sink+=(hard?.048:.023)*brace
   }else if(a.id==='warden'){
     pose.lean-=.14*check
     pose.left+=.25*check-.11*brace
     pose.roll+=.16*brace
     pose.hipZ-=.046*brace
   }else if(a.id==='sky'){
     pose.open+=.24*check
     pose.bank-=side*.17*brace
     pose.knee+=.24*check
     pose.pitch-=(hard?.27:.14)*check
   }else{
     const draw=f==='wave'||f==='hail'||m.variant===19&&f==='orrery'
     pose.right+=.17*check
     pose.reach-=.16*check
     pose.left+=(draw?-.29:.24)*brace
     pose.bank+=(draw?.095:-.095)*brace
     pose.lean-=.09*check
   }
 }
 return pose
}

// Relax into a different guard when locked on. Blend back to the ordinary
// walk, traversal and work poses as soon as the stance is no longer useful.
const guards={
 magic:{twist:.18,pitch:-.23,roll:.37,left:-.63,right:-.32,open:.21},
 staff:{twist:-.38,pitch:.75,roll:-.42,sink:.055,left:-.55,right:-.2},
 elements:{twist:.24,pitch:-.45,roll:.49,open:.34,left:-.92},
 warden:{twist:-.32,roll:-.72,sink:.068,left:-.7,right:-.45},
 sky:{lean:.17,bank:-.13,pitch:-.72,roll:-.43,open:.48,sink:.045}
}
// Carry the outgoing angular velocity into the next windup. The Hermite
// tangent fades to zero with zero slope, leaving the contact pose exact.
// Clamp the extrapolation after a frame hitch or an interrupted spin.
export function carryMotion(){
 const speed={},tangent={}
 function capture(){
   for(const key in speed)tangent[key]=speed[key]
 }
 function sample(previous,current,elapsed){
   if(!previous||elapsed<=0)return
   for(const key in current){
     const delta=current[key]-previous[key]
     const angle=key==='turn'||key==='flip'?Math.atan2(sin(delta),Math.cos(delta)):delta
     speed[key]=MathUtils.clamp(angle/elapsed,-9,9)
   }
 }
 function offset(key,time,duration){
   if(time>=duration)return 0
   return (tangent[key]||0)*time*(1-time/duration)**2
 }
 return {capture,sample,offset}
}
export function combatPose(){
 const stance={...rest},carry=carryMotion()
 let last=null,previous=null,from=null,time=0,duration=0
 return (state,dt)=>{
   const relaxed=state.technique||state.dodge||state.cast||state.parry||state.work||state.parkour||
     state.guarded||state.airborne||state.ride||!state.locked||state.speed>1
   const guard=!relaxed&&guards[state.style]
   const a=state.technique
   if(last!==a&&previous&&(last||from&&a)){
     from=previous
     carry.capture()
     time=0
     // Allow the torso more time to decelerate after a heavy move.
     // A fast follow-up still has its entire contact window available.
     const heavy=last&&(last.m.ultimate||last.m.form==='smash'||last.m.form==='toll'||last.m.form==='dive')
     duration=a?Math.min(heavy?.166:.135,a.m.contact*.82):heavy&&!relaxed?.142:.095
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
     // The incoming action can start on the *end* of a long frame.
     // Follow its actual clock. Let the feet lead the weapon into guard.
     time=a?a.age:time+dt
     const base=s(time,0,duration),feet=s(time,0,duration*.76)
     const hands=s(time,duration*.12,duration)
     const reach=s(time,duration*.06,duration*.92)
     for(const k in from){
       const alpha=k==='hipTurn'||k==='hipX'||k==='hipZ'||k==='plant'||k==='spreadFeet'?feet:
         k==='pitch'||k==='roll'||k==='right'||k==='left'?hands:k==='reach'?reach:base
       let value=from[k]
       if(k==='turn'||k==='flip')value=Math.atan2(sin(value),Math.cos(value))
       out[k]=MathUtils.lerp(value,out[k],alpha)
       // Preserve the foot solve and the exact displacement of planted hips.
       // Keep some follow-through when a combo ends in guard. Cancel the
       // extra travel during a dodge, parry or other immediate interruption.
       if((a||!relaxed)&&(k==='right'||k==='left'||k==='pitch'||k==='roll'||k==='lean'||k==='bank'||k==='twist'||k==='open'||k==='reach'))
         out[k]+=carry.offset(k,time,duration)*(a?1:.55)
     }
     if(time>=duration)from=null
   }
   carry.sample(previous,out,dt)
   previous=out
   return out
 }
}
