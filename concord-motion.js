// The dragon's contact clock also drives the hero. Keep the original
// locomotion, grip sockets and foot solver in control throughout the link.
const {sin,PI,min,max}=Math
function smooth(t,a,b){
 const x=max(0,min(1,(t-a)/(b-a)))
 return x*x*(3-2*x)
}
function pulse(t,peak,before,after){
 return smooth(t,peak-before,peak)*(1-smooth(t,peak,peak+after))
}
export function concordPose(act,t,cast,weight=1){
 const {start,contact,combo}=cast
 const age=t-start,h=age-contact
 const load=pulse(age,contact*.61,contact*.61,contact*.39)*weight
 const hit=pulse(h,0,.25,.29)*weight
 const hold=smooth(age,0,.27)*(1-smooth(h,.31,.63))*weight
 const beats=cast.beats??combo.beats
 let snap=0,side=0
 for(const [index,b] of beats.entries()){
   const k=pulse(h,b.delay,.11,.17)*weight
   snap+=k;side+=k*(index%2?-1:1)
 }
 // Follow-through comes from the actual strikes, including a single
 // answering soul when Night Choir has only one available target.
 if(combo.style==='magic'){
   act.left-=1.13*hold+.36*side
   act.right-=.96*load+.54*hold
   act.roll+=.61*load-.91*hit
   act.open+=.47*hold
   act.pitch+=.83*hit-.47*load
 }else if(combo.style==='staff'){
   act.right-=.77*hold
   act.pitch+=1.25*hold
   act.twist+=.56*hit-.54*load
   act.reach+=.54*hit
   act.plant+=.11*hold
 }else if(combo.style==='elements'){
   act.left-=.83*load+.43*hold
   act.right-=.96*hit
   act.twist+=.58*(load-hit)
   act.open+=.56*hold
   act.pitch+=.88*hit
 }else if(combo.style==='warden'){
   act.left-=1.16*hold
   act.roll-=.93*hold
   act.right-=.55*hold
   act.sink+=.12*hold
   act.spreadFeet+=.064*hold
   act.lean+=.18*hit
 }else{
   act.bank+=.33*load-.24*hit
   act.open+=.81*hold
   act.lean-=.25*load
   act.left-=.79*hold
   act.pitch-=.91*load
   act.knee+=.58*hold
 }
 switch(combo.id){
   case 'magic-fire':act.twist+=.51*side;act.roll+=.68*side;act.reach+=.43*snap;break
   case 'magic-ice':act.open-=.61*snap;act.lean+=.28*hit;act.left+=.72*snap;break
   case 'magic-dark':act.lean-=.18*snap;act.bank-=.23*side;act.pitch-=.79*snap;break
   case 'staff-fire':act.roll+=1.14*side;act.twist+=.66*side;act.bank-=.22*side;break
   case 'staff-ice':act.lean+=.39*snap;act.reach+=.78*snap;act.left+=.68*snap;act.sink+=.12*snap;break
   case 'staff-dark':act.twist-=.64*side;act.sink+=.11*hit;act.roll-=.84*side;act.hipX+=.09*side;break
   case 'elements-fire':act.right-=.8*side;act.pitch-=1.07*snap;act.sink+=.095*(hold-snap);break
   case 'elements-ice':act.roll+=.94*side;act.bank+=.25*side;act.left-=.6*snap;break
   case 'elements-dark':act.open-=.55*snap;act.twist+=.39*snap;act.lean-=.21*snap;break
   case 'warden-fire':act.twist+=.46*side;act.roll+=.8*snap;act.reach+=.6*hit;break
   case 'warden-ice':act.left-=.54*load;act.pitch-=1.04*load;act.open+=.66*snap;act.sink+=.075*snap;break
   case 'warden-dark':act.bank+=.24*side;act.twist-=.57*side;act.open+=.44*load;act.left+=.51*snap;break
   case 'sky-fire':act.right-=1.26*load;act.lean+=.36*hit;act.pitch+=1.64*snap;act.sink+=.1*snap;break
   case 'sky-ice':act.roll+=.62*side;act.right-=.81*snap;act.bank-=.15*snap;break
   case 'sky-dark':act.twist-=.7*side;act.roll-=.91*side;act.open-=.51*snap;act.lean+=.2*side;break
 }
 return act
}

export function dragonAccent(angles,t,cast){
 const {combo,start,contact}=cast
 const age=t-start,h=age-contact
 const wind=pulse(age,contact*.7,contact*.7,contact*.3)
 const release=pulse(h,0,.2,.32)
 const sign=combo.kind==='fire'?1:combo.kind==='dark'?-1:0
 const beats=cast.beats??combo.beats
 let tap=0
 for(const b of beats)tap+=pulse(h,b.delay,.095,.16)
 const {Skull,Neck,Nape,Withers}=angles
 Skull[0]-=.065*tap
 Nape[2]+=.085*sign*tap
 if(combo.style==='magic'){
   Neck[0]+=.107*wind
   Skull[1]+=.11*sign*wind-.067*release
 }else if(combo.style==='staff'){
   Neck[2]+=.15*sign*(wind-release)
   Withers[0]-=.065*release
   Nape[0]-=.078*tap
 }else if(combo.style==='elements'){
   Nape[2]+=.125*wind*sin(PI*age/contact)
   Neck[0]+=.079*tap
   Skull[1]-=.105*release
 }else if(combo.style==='warden'){
   Withers[0]-=.079*wind
   Neck[0]+=.076*release
   Skull[0]-=.072*wind
 }else{
   Neck[0]-=.101*release
   Nape[1]+=.16*sign*wind
   for(const s of [1,-1])angles[s===1?'WingL':'WingR'][1]-=s*.074*(wind-release)
 }
}
